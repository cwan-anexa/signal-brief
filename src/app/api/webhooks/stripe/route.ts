import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe, getTierLimits, getNextResetDate } from "@/lib/stripe/client";
import { createServerClient } from "@/lib/supabase/server";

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
  const requestId = crypto.randomUUID();

  try {
    // Get raw body for signature verification
    const body = await req.text();
    const signature = req.headers.get("stripe-signature");

    if (!signature) {
      console.error("[stripe-webhook] Missing stripe-signature header");
      return NextResponse.json(
        { error: "Missing signature" },
        { status: 400 }
      );
    }

    // Verify webhook signature
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(
        body,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET!
      );
    } catch (err) {
      console.error("[stripe-webhook] Signature verification failed:", err);
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 400 }
      );
    }

    console.log(`[stripe-webhook] Received event: ${event.type}`);

    // Handle events
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutCompleted(event.data.object);
        break;

      case "customer.subscription.created":
        // Subscription created - provision tier
        await handleSubscriptionCreated(event.data.object);
        break;

      case "customer.subscription.updated":
        await handleSubscriptionUpdated(event.data.object);
        break;

      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event.data.object);
        break;

      default:
        console.log(`[stripe-webhook] Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true, requestId });
  } catch (error) {
    console.error("[stripe-webhook] Error processing webhook:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "An unknown error occurred",
        requestId,
      },
      { status: 500 }
    );
  }
}

/**
 * Handle successful checkout completion
 * Provisions tier, slots, credits, and sets reset date
 */
async function handleCheckoutCompleted(
  session: Stripe.Checkout.Session
): Promise<void> {
  const { user_id, tier } = session.metadata || {};

  if (!user_id || !tier) {
    console.error(
      "[stripe-webhook] Missing metadata in checkout session:",
      session.id
    );
    return;
  }

  const tierKey = tier as "starter" | "pro" | "business";
  const limits = getTierLimits(tierKey);

  console.log(
    `[stripe-webhook] Provisioning ${tier} for user ${user_id}`,
    limits
  );

  // Update user profile with new tier and Stripe IDs
  const supabase = await createServerClient();
  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      subscription_tier: tier,
      stripe_customer_id: session.customer as string,
      stripe_subscription_id: session.subscription as string,
      daily_slots: limits.daily_slots,
      weekly_slots: limits.weekly_slots,
      flex_credits_remaining: limits.flex_credits_remaining,
      flex_credits_monthly_allowance: limits.flex_credits_monthly_allowance,
      history_retention_days: limits.history_retention_days,
      credits_reset_date: getNextResetDate().toISOString(),
    })
    .eq("user_id", user_id);

  if (updateError) {
    console.error(
      "[stripe-webhook] Failed to update profile:",
      updateError.message
    );
    throw updateError;
  }

  console.log(`[stripe-webhook] Successfully provisioned ${tier} for user ${user_id}`);
}

/**
 * Handle subscription creation
 * Fallback for when checkout.session.completed is missed
 */
async function handleSubscriptionCreated(
  subscription: Stripe.Subscription
): Promise<void> {
  const customerId = subscription.customer as string;
  const subscriptionId = subscription.id;

  console.log(
    `[stripe-webhook] Processing subscription.created for customer ${customerId}`
  );

  // Get the price ID and map to tier
  const priceId = subscription.items.data[0]?.price.id;
  if (!priceId) {
    console.error(
      "[stripe-webhook] No price ID found in subscription:",
      subscriptionId
    );
    return;
  }

  let tier: "starter" | "pro" | "business" | null = null;
  if (priceId === process.env.STRIPE_STARTER_PRICE_ID) {
    tier = "starter";
  } else if (priceId === process.env.STRIPE_PRO_PRICE_ID) {
    tier = "pro";
  } else if (priceId === process.env.STRIPE_BUSINESS_PRICE_ID) {
    tier = "business";
  }

  if (!tier) {
    console.error("[stripe-webhook] Unknown price ID:", priceId);
    return;
  }

  // Find user by Stripe customer ID
  const supabase = await createServerClient();
  const { data: profile, error: fetchError } = await supabase
    .from("profiles")
    .select("user_id")
    .eq("stripe_customer_id", customerId)
    .single();

  // If profile not found by customer_id, this might be a new subscription
  // Try to find by checking metadata (if available)
  if (fetchError || !profile) {
    console.log(
      "[stripe-webhook] Profile not found by customer_id, may need manual linking"
    );
    return;
  }

  const limits = getTierLimits(tier);

  console.log(
    `[stripe-webhook] Provisioning ${tier} for user ${profile.user_id} via subscription.created`
  );

  // Update profile with subscription details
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
    .eq("user_id", profile.user_id);

  if (updateError) {
    console.error(
      "[stripe-webhook] Failed to update profile:",
      updateError.message
    );
    throw updateError;
  }

  console.log(
    `[stripe-webhook] Successfully provisioned ${tier} for user ${profile.user_id}`
  );
}

/**
 * Handle subscription update (tier change, renewal, etc.)
 */
async function handleSubscriptionUpdated(
  subscription: Stripe.Subscription
): Promise<void> {
  const customerId = subscription.customer as string;

  // Find user by Stripe customer ID
  const supabase = await createServerClient();
  const { data: profile, error: fetchError } = await supabase
    .from("profiles")
    .select("user_id, subscription_tier")
    .eq("stripe_customer_id", customerId)
    .single();

  if (fetchError || !profile) {
    console.error(
      "[stripe-webhook] Failed to find profile for customer:",
      customerId,
      fetchError
    );
    return;
  }

  // Get the price ID from the subscription
  const priceId = subscription.items.data[0]?.price.id;
  if (!priceId) {
    console.error(
      "[stripe-webhook] No price ID found in subscription:",
      subscription.id
    );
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
    console.error("[stripe-webhook] Unknown price ID:", priceId);
    return;
  }

  // Only update if tier actually changed
  if (newTier === profile.subscription_tier) {
    console.log(
      `[stripe-webhook] Tier unchanged for user ${profile.user_id}, skipping update`
    );
    return;
  }

  const limits = getTierLimits(newTier);

  console.log(
    `[stripe-webhook] Updating tier from ${profile.subscription_tier} to ${newTier} for user ${profile.user_id}`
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
    console.error(
      "[stripe-webhook] Failed to update tier:",
      updateError.message
    );
    throw updateError;
  }

  console.log(
    `[stripe-webhook] Successfully updated tier to ${newTier} for user ${profile.user_id}`
  );
}

/**
 * Handle subscription deletion (cancellation)
 * Downgrade user to free tier
 */
async function handleSubscriptionDeleted(
  subscription: Stripe.Subscription
): Promise<void> {
  const customerId = subscription.customer as string;

  // Find user by Stripe customer ID
  const supabase = await createServerClient();
  const { data: profile, error: fetchError } = await supabase
    .from("profiles")
    .select("user_id")
    .eq("stripe_customer_id", customerId)
    .single();

  if (fetchError || !profile) {
    console.error(
      "[stripe-webhook] Failed to find profile for customer:",
      customerId,
      fetchError
    );
    return;
  }

  console.log(
    `[stripe-webhook] Downgrading to free tier for user ${profile.user_id}`
  );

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
    console.error(
      "[stripe-webhook] Failed to downgrade to free:",
      updateError.message
    );
    throw updateError;
  }

  console.log(
    `[stripe-webhook] Successfully downgraded to free tier for user ${profile.user_id}`
  );
}
