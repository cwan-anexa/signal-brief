import { Webhook } from "svix";
import { headers } from "next/headers";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { WebhookEvent } from "@clerk/nextjs/server";
import { createLogger } from "@/lib/logging/logger";
import { generateRequestId } from "@/lib/api-response";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

export async function POST(req: Request) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: req.method,
    path: "/api/webhooks/clerk",
  });

  setSentryRequestContext({
    requestId,
    path: "/api/webhooks/clerk",
    method: req.method,
  });

  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!WEBHOOK_SECRET) {
    const err = new Error("CLERK_WEBHOOK_SECRET is not set");
    log.error(err, {}, "webhook_secret_missing");
    captureException(err, { context: "clerk-webhook" });
    return new Response("Webhook secret not configured", { status: 500 });
  }

  // Get headers for signature verification
  const headerPayload = await headers();
  const svix_id = headerPayload.get("svix-id");
  const svix_timestamp = headerPayload.get("svix-timestamp");
  const svix_signature = headerPayload.get("svix-signature");

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response("Missing svix headers", { status: 400 });
  }

  // Get the body
  const payload = await req.json();
  const body = JSON.stringify(payload);

  // Verify webhook signature
  const wh = new Webhook(WEBHOOK_SECRET);
  let evt: WebhookEvent;

  try {
    evt = wh.verify(body, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    }) as WebhookEvent;
  } catch (err) {
    log.error(err, {}, "signature_verification_failed");
    captureException(err, { context: "clerk-webhook-signature" });
    return new Response("Invalid signature", { status: 401 });
  }

  // Handle events
  const eventType = evt.type;

  try {
    switch (eventType) {
      case "user.created": {
        await handleUserCreated(evt.data, log);
        break;
      }
      case "user.updated": {
        await handleUserUpdated(evt.data, log);
        break;
      }
      case "user.deleted": {
        await handleUserDeleted(evt.data, log);
        break;
      }
      default: {
        log.info({ eventType }, "unhandled_event_type");
      }
    }

    return new Response("OK", { status: 200 });
  } catch (error) {
    log.error(error, { eventType }, "event_handler_failed");
    captureException(error, { context: "clerk-webhook", eventType });
    return new Response("Internal error", { status: 500 });
  }
}

async function handleUserCreated(
  data: WebhookEvent["data"],
  log: ReturnType<typeof createLogger>,
) {
  if (!("id" in data) || !data.id) {
    const err = new Error("user.created: Missing user ID");
    log.error(err, {}, "user_created_missing_id");
    captureException(err, { context: "clerk-user-created" });
    return;
  }

  const supabase = createServiceRoleClient();

  const { error } = await supabase.from("profiles").insert({
    user_id: data.id,
    subscription_tier: "free",
    flex_credits_remaining: 40,
    email_delivery_enabled: false,
    has_completed_onboarding: false,
    first_brief_used: false,
  });

  if (error) {
    // Handle duplicate - idempotent (Clerk may retry)
    if (error.code === "23505") {
      log.info({ userId: data.id }, "profile_already_exists");
      return;
    }
    log.error(error, { userId: data.id }, "profile_create_failed");
    captureException(error, { context: "clerk-user-created", userId: data.id });
    throw error;
  }

  log.info({ userId: data.id }, "profile_created");
}

async function handleUserUpdated(
  data: WebhookEvent["data"],
  log: ReturnType<typeof createLogger>,
) {
  if (!("id" in data) || !data.id) {
    const err = new Error("user.updated: Missing user ID");
    log.error(err, {}, "user_updated_missing_id");
    captureException(err, { context: "clerk-user-updated" });
    return;
  }

  // Currently we don't sync any Clerk user fields to profiles
  // This handler is here for future use (e.g., syncing email, name)
  log.info({ userId: data.id }, "user_updated");
}

async function handleUserDeleted(
  data: WebhookEvent["data"],
  log: ReturnType<typeof createLogger>,
) {
  if (!("id" in data) || !data.id) {
    const err = new Error("user.deleted: Missing user ID");
    log.error(err, {}, "user_deleted_missing_id");
    captureException(err, { context: "clerk-user-deleted" });
    return;
  }

  const userId = data.id;
  const supabase = createServiceRoleClient();

  // Delete shares explicitly: shares.created_by has no FK to profiles
  // (shares can be anonymous, so a CASCADE FK isn't appropriate there)
  const { error: sharesError } = await supabase
    .from("shares")
    .delete()
    .eq("created_by", userId);

  if (sharesError) {
    log.error(sharesError, { userId }, "shares_delete_failed");
    captureException(sharesError, {
      context: "clerk-user-deleted-shares",
      userId,
    });
    throw sharesError;
  }

  log.info({ userId }, "user_shares_deleted");

  // Delete profile — DB CASCADE handles: briefs, user_brief_subscriptions,
  // credit_transactions, automation_slots, user_brief_clones
  // (via FKs added in migration 20260314000003_cascade_user_deletes)
  const { error: profileError } = await supabase
    .from("profiles")
    .delete()
    .eq("user_id", userId);

  if (profileError) {
    log.error(profileError, { userId }, "profile_delete_failed");
    captureException(profileError, { context: "clerk-user-deleted", userId });
    throw profileError;
  }

  log.info({ userId }, "user_data_purged");
}
