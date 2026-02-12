/**
 * Stripe Helpers for E2E Tests
 *
 * Utilities for testing Stripe integration including webhook simulation.
 */

import { Page } from "@playwright/test";
import Stripe from "stripe";

/**
 * Trigger a Stripe webhook event
 * Useful for testing webhook handling without Stripe CLI
 */
export async function triggerStripeWebhook(
  page: Page,
  event: Stripe.Event
): Promise<void> {
  // Call the webhook endpoint directly
  const response = await page.request.post("/api/webhooks/stripe", {
    data: event,
    headers: {
      "stripe-signature": "test_signature", // This will fail signature verification
    },
  });

  if (!response.ok()) {
    throw new Error(`Webhook failed: ${response.status()}`);
  }
}

/**
 * Simulate checkout completion webhook
 * Bypasses Stripe checkout UI by directly updating database via webhook
 */
export async function simulateCheckoutCompleted(
  baseURL: string,
  userId: string,
  tier: "starter" | "pro" | "business",
  stripeCustomerId: string = "cus_test_" + Date.now(),
  stripeSubscriptionId: string = "sub_test_" + Date.now()
): Promise<void> {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

  if (!webhookSecret) {
    throw new Error("STRIPE_WEBHOOK_SECRET not set for E2E tests");
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2026-01-28.clover",
  });

  const event: Stripe.Event = {
    id: "evt_test_" + Date.now(),
    object: "event",
    api_version: "2026-01-28.clover",
    created: Math.floor(Date.now() / 1000),
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_" + Date.now(),
        object: "checkout.session",
        customer: stripeCustomerId,
        subscription: stripeSubscriptionId,
        metadata: {
          user_id: userId,
          tier: tier,
        },
      } as unknown as Stripe.Checkout.Session,
    },
    livemode: false,
    pending_webhooks: 0,
    request: {
      id: null,
      idempotency_key: null,
    },
  };

  // Create signature
  const payload = JSON.stringify(event);
  const signature = stripe.webhooks.generateTestHeaderString({
    payload,
    secret: webhookSecret,
  });

  // Send webhook
  const response = await fetch(`${baseURL}/api/webhooks/stripe`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "stripe-signature": signature,
    },
    body: payload,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Webhook failed: ${response.status} ${error}`);
  }
}

/**
 * Simulate subscription cancellation webhook
 */
export async function simulateSubscriptionDeleted(
  baseURL: string,
  stripeSubscriptionId: string,
  stripeCustomerId: string
): Promise<void> {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2026-01-28.clover",
  });

  const event: Stripe.Event = {
    id: "evt_test_" + Date.now(),
    object: "event",
    api_version: "2026-01-28.clover",
    created: Math.floor(Date.now() / 1000),
    type: "customer.subscription.deleted",
    data: {
      object: {
        id: stripeSubscriptionId,
        object: "subscription",
        customer: stripeCustomerId,
      } as unknown as Stripe.Subscription,
    },
    livemode: false,
    pending_webhooks: 0,
    request: {
      id: null,
      idempotency_key: null,
    },
  };

  const payload = JSON.stringify(event);
  const signature = stripe.webhooks.generateTestHeaderString({
    payload,
    secret: webhookSecret,
  });

  const response = await fetch(`${baseURL}/api/webhooks/stripe`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "stripe-signature": signature,
    },
    body: payload,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Webhook failed: ${response.status} ${error}`);
  }
}

/**
 * Fill Stripe checkout form (for UI testing with test mode)
 * Note: Only works with Stripe test mode
 */
export async function fillStripeCheckout(page: Page): Promise<void> {
  // Wait for Stripe checkout iframe to load
  await page.waitForLoadState("networkidle");

  // Stripe test card details
  const testCard = {
    number: "4242424242424242",
    expiry: "12/34",
    cvc: "123",
    zip: "12345",
  };

  // Fill in test card details
  // Note: Stripe uses iframes, may need to switch context
  // This is a simplified version - actual implementation depends on Stripe's UI
  await page.fill('input[name="cardNumber"]', testCard.number);
  await page.fill('input[name="cardExpiry"]', testCard.expiry);
  await page.fill('input[name="cardCvc"]', testCard.cvc);
  await page.fill('input[name="billingPostalCode"]', testCard.zip);

  // Submit payment
  await page.click('button[type="submit"]');
}
