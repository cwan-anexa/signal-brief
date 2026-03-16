import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import {
  stripe,
  getTierLimits,
  getNextResetDate,
  isStripeConfigured,
  TIER_CONFIG,
  type SubscriptionTier,
} from "@/lib/stripe/client";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { createLogger } from "@/lib/logging/logger";
import { generateRequestId } from "@/lib/api-response";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

// "free" is intentionally excluded — free tier is never provisioned via checkout
const VALID_TIERS = new Set(Object.keys(TIER_CONFIG));

/**
 * POST /api/webhooks/stripe
 *
 * Handles Stripe webhook events for subscription management
 *
 * Events handled:
 * - checkout.session.completed: User completed checkout, provision tier
 * - customer.subscription.updated: Subscription changed (upgrade/downgrade)
 * - customer.subscription.deleted: Subscription cancelled, downgrade to free
 *
 * Security:
 * - Verifies webhook signature using STRIPE_WEBHOOK_SECRET
 * - Returns 400 if signature is invalid
 */
export async function POST(req: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: req.method,
    path: req.nextUrl.pathname,
  });

  setSentryRequestContext({
    requestId,
    path: req.nextUrl.pathname,
    method: req.method,
  });

  // Check if Stripe is configured
  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: "Stripe webhooks not configured" },
      { status: 503 },
    );
  }

  try {
    // Get raw body for signature verification
    const body = await req.text();
    const signature = req.headers.get("stripe-signature");

    if (!signature) {
      const err = new Error("Missing stripe-signature header");
      log.error(err, {}, "missing_signature_header");
      captureException(err, { context: "stripe-webhook" });
      return NextResponse.json({ error: "Missing signature" }, { status: 400 });
    }

    // Guard: ensure webhook secret is configured before attempting signature verification
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      const err = new Error("STRIPE_WEBHOOK_SECRET not configured");
      log.error(err, {}, "stripe_webhook_secret_missing");
      captureException(err, { context: "stripe-webhook" });
      return NextResponse.json(
        { error: "Webhook not configured" },
        { status: 500 },
      );
    }

    // Verify webhook signature
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      log.error(err, {}, "signature_verification_failed");
      captureException(err, { context: "stripe-webhook-signature" });
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    log.info({ eventType: event.type }, "event_received");

    // Handle events
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutCompleted(event.data.object, log);
        break;

      case "customer.subscription.updated":
        await handleSubscriptionUpdated(event.data.object, log);
        break;

      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event.data.object, log);
        break;

      default:
        log.info({ eventType: event.type }, "unhandled_event_type");
    }

    return NextResponse.json({ received: true, requestId });
  } catch (error) {
    log.error(error, {}, "webhook_processing_failed");
    captureException(error, { context: "stripe-webhook" });
    return NextResponse.json(
      {
        error: "Webhook processing failed",
        requestId,
      },
      { status: 500 },
    );
  }
}

/**
 * Handle successful checkout completion
 * Provisions tier, slots, credits, and sets reset date
 */
async function handleCheckoutCompleted(
  session: Stripe.Checkout.Session,
  log: ReturnType<typeof createLogger>,
): Promise<void> {
  const { user_id, tier } = session.metadata || {};

  if (!user_id || !tier) {
    const err = new Error("Missing metadata in checkout session");
    log.error(err, { sessionId: session.id }, "checkout_missing_metadata");
    captureException(err, {
      context: "stripe-checkout-completed",
      sessionId: session.id,
    });
    return;
  }

  // Validate tier is a known subscription tier
  if (!VALID_TIERS.has(tier)) {
    const err = new Error("Invalid tier in metadata");
    log.error(err, { tier, sessionId: session.id }, "checkout_invalid_tier");
    captureException(err, {
      context: "stripe-checkout-completed",
      tier,
      sessionId: session.id,
    });
    return;
  }

  const tierKey = tier as SubscriptionTier;
  const limits = getTierLimits(tierKey);

  // Extract Stripe IDs (can be string or object)
  const customerId =
    typeof session.customer === "string"
      ? session.customer
      : session.customer?.id;
  const subscriptionId =
    typeof session.subscription === "string"
      ? session.subscription
      : session.subscription?.id;

  log.info(
    {
      tier,
      userId: user_id,
      customerId,
      subscriptionId,
      sessionId: session.id,
    },
    "provisioning_tier",
  );

  // Update user profile with new tier and Stripe IDs
  const supabase = createServiceRoleClient();
  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      subscription_tier: tier,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId,
      daily_slots: limits.daily_slots,
      weekly_slots: limits.weekly_slots,
      flex_credits_remaining: limits.flex_credits_remaining,
      flex_credits_monthly_allowance: limits.flex_credits_monthly_allowance,
      history_retention_days: limits.history_retention_days,
      credits_reset_date: getNextResetDate().toISOString(),
    })
    .eq("user_id", user_id);

  if (updateError) {
    log.error(updateError, { userId: user_id }, "profile_update_failed");
    captureException(updateError, {
      context: "stripe-checkout-completed",
      userId: user_id,
    });
    throw updateError;
  }

  log.info({ tier, userId: user_id }, "tier_provisioned");
}

/**
 * Handle subscription update (tier change, renewal, etc.)
 */
async function handleSubscriptionUpdated(
  subscription: Stripe.Subscription,
  log: ReturnType<typeof createLogger>,
): Promise<void> {
  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;

  // Find user by Stripe customer ID
  const supabase = createServiceRoleClient();
  const { data: profile, error: fetchError } = await supabase
    .from("profiles")
    .select("user_id, subscription_tier")
    .eq("stripe_customer_id", customerId)
    .single();

  if (fetchError || !profile) {
    const err = fetchError ?? new Error("Profile not found");
    log.error(err, { customerId }, "profile_not_found");
    captureException(err, {
      context: "stripe-subscription-updated",
      customerId,
    });
    return;
  }

  // Get the price ID from the subscription
  const priceId = subscription.items.data[0]?.price.id;
  if (!priceId) {
    const err = new Error("No price ID found in subscription");
    log.error(err, { subscriptionId: subscription.id }, "no_price_id");
    captureException(err, {
      context: "stripe-subscription-updated",
      subscriptionId: subscription.id,
    });
    return;
  }

  // Map price ID to tier
  let newTier: "starter" | "pro" | "business" | null = null;
  if (priceId === process.env.STRIPE_STARTER_PRICE_ID) {
    newTier = "starter";
  } else if (priceId === process.env.STRIPE_PRO_PRICE_ID) {
    newTier = "pro";
  } else if (priceId === process.env.STRIPE_BUSINESS_PRICE_ID) {
    newTier = "business";
  }

  if (!newTier) {
    const err = new Error("Unknown price ID");
    log.error(err, { priceId }, "unknown_price_id");
    captureException(err, { context: "stripe-subscription-updated", priceId });
    return;
  }

  // Only update if tier actually changed
  if (newTier === profile.subscription_tier) {
    log.info({ userId: profile.user_id }, "tier_unchanged_skipping");
    return;
  }

  const limits = getTierLimits(newTier);

  log.info(
    {
      fromTier: profile.subscription_tier,
      toTier: newTier,
      userId: profile.user_id,
    },
    "updating_tier",
  );

  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      subscription_tier: newTier,
      daily_slots: limits.daily_slots,
      weekly_slots: limits.weekly_slots,
      flex_credits_remaining: limits.flex_credits_remaining,
      flex_credits_monthly_allowance: limits.flex_credits_monthly_allowance,
      history_retention_days: limits.history_retention_days,
    })
    .eq("user_id", profile.user_id);

  if (updateError) {
    log.error(updateError, { userId: profile.user_id }, "tier_update_failed");
    captureException(updateError, {
      context: "stripe-subscription-updated",
      userId: profile.user_id,
    });
    throw updateError;
  }

  log.info({ newTier, userId: profile.user_id }, "tier_updated");
}

/**
 * Handle subscription deletion (cancellation)
 * Downgrade user to free tier
 */
async function handleSubscriptionDeleted(
  subscription: Stripe.Subscription,
  log: ReturnType<typeof createLogger>,
): Promise<void> {
  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;

  // Find user by Stripe customer ID
  const supabase = createServiceRoleClient();
  const { data: profile, error: fetchError } = await supabase
    .from("profiles")
    .select("user_id")
    .eq("stripe_customer_id", customerId)
    .single();

  if (fetchError || !profile) {
    const err = fetchError ?? new Error("Profile not found");
    log.error(err, { customerId }, "profile_not_found");
    captureException(err, {
      context: "stripe-subscription-deleted",
      customerId,
    });
    return;
  }

  log.info({ userId: profile.user_id }, "downgrading_to_free");

  // Downgrade to free tier
  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      subscription_tier: "free",
      stripe_subscription_id: null,
      daily_slots: 0,
      weekly_slots: 0,
      flex_credits_monthly_allowance: 0,
      history_retention_days: 14,
      credits_reset_date: null,
    })
    .eq("user_id", profile.user_id);

  if (updateError) {
    log.error(updateError, { userId: profile.user_id }, "downgrade_failed");
    captureException(updateError, {
      context: "stripe-subscription-deleted",
      userId: profile.user_id,
    });
    throw updateError;
  }

  log.info({ userId: profile.user_id }, "downgraded_to_free");
}
