import { Webhook } from "svix";
import { headers } from "next/headers";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { WebhookEvent } from "@clerk/nextjs/server";

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!WEBHOOK_SECRET) {
    console.error("[Clerk Webhook] CLERK_WEBHOOK_SECRET is not set");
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
    console.error("[Clerk Webhook] Signature verification failed:", err);
    return new Response("Invalid signature", { status: 401 });
  }

  // Handle events
  const eventType = evt.type;

  try {
    switch (eventType) {
      case "user.created": {
        await handleUserCreated(evt.data);
        break;
      }
      case "user.updated": {
        await handleUserUpdated(evt.data);
        break;
      }
      case "user.deleted": {
        await handleUserDeleted(evt.data);
        break;
      }
      default: {
        console.log(`[Clerk Webhook] Unhandled event type: ${eventType}`);
      }
    }

    return new Response("OK", { status: 200 });
  } catch (error) {
    console.error(`[Clerk Webhook] Error handling ${eventType}:`, error);
    return new Response("Internal error", { status: 500 });
  }
}

async function handleUserCreated(data: WebhookEvent["data"]) {
  if (!("id" in data) || !data.id) {
    console.error("[Clerk Webhook] user.created: Missing user ID");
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
      console.log(`[Clerk Webhook] Profile already exists for user ${data.id}`);
      return;
    }
    console.error("[Clerk Webhook] Error creating profile:", error);
    throw error;
  }

  console.log(`[Clerk Webhook] Profile created for user ${data.id}`);
}

async function handleUserUpdated(data: WebhookEvent["data"]) {
  if (!("id" in data) || !data.id) {
    console.error("[Clerk Webhook] user.updated: Missing user ID");
    return;
  }

  // Currently we don't sync any Clerk user fields to profiles
  // This handler is here for future use (e.g., syncing email, name)
  console.log(`[Clerk Webhook] User updated: ${data.id}`);
}

async function handleUserDeleted(data: WebhookEvent["data"]) {
  if (!("id" in data) || !data.id) {
    console.error("[Clerk Webhook] user.deleted: Missing user ID");
    return;
  }

  const supabase = createServiceRoleClient();

  // Soft delete: We could delete or just mark inactive
  // For now, delete the profile (cascade will handle related data)
  const { error } = await supabase
    .from("profiles")
    .delete()
    .eq("user_id", data.id);

  if (error) {
    console.error("[Clerk Webhook] Error deleting profile:", error);
    throw error;
  }

  console.log(`[Clerk Webhook] Profile deleted for user ${data.id}`);
}
