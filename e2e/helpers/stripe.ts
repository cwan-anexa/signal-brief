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
  // Wait for Stripe checkout form to be ready
  await page.waitForSelector('input[name="cardNumber"]', { state: "visible", timeout: 30000 });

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

/**
 * Create a Stripe Test Clock for subscription lifecycle testing
 * Test Clocks allow advancing time to test billing cycles
 * @see https://docs.stripe.com/billing/testing/test-clocks
 */
export async function createTestClock(
  label: string = "e2e-test"
): Promise<Stripe.TestHelpers.TestClock> {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2026-01-28.clover",
  });

  return await stripe.testHelpers.testClocks.create({
    frozen_time: Math.floor(Date.now() / 1000),
    name: `${label}-${Date.now()}`,
  });
}

/**
 * Advance a Test Clock to a target time
 * Stripe processes this asynchronously, so we poll until complete
 */
export async function advanceTestClock(
  clockId: string,
  targetTime: number
): Promise<void> {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2026-01-28.clover",
  });

  await stripe.testHelpers.testClocks.advance(clockId, {
    frozen_time: targetTime,
  });

  await waitForClockAdvance(clockId, targetTime);
}

/**
 * Poll until Test Clock reaches the target time
 * Stripe processes clock advancement asynchronously
 */
async function waitForClockAdvance(
  clockId: string,
  targetTime: number,
  timeoutMs: number = 30000
): Promise<void> {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2026-01-28.clover",
  });

  const startTime = Date.now();

  while (Date.now() - startTime < timeoutMs) {
    const clock = await stripe.testHelpers.testClocks.retrieve(clockId);

    if (clock.status === "ready" && clock.frozen_time >= targetTime) {
      return;
    }

    if (clock.status === "advancing") {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      continue;
    }

    if (clock.status === "internal_failure") {
      throw new Error(`Test Clock ${clockId} failed to advance`);
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  throw new Error(
    `Test Clock ${clockId} did not reach target time within ${timeoutMs}ms`
  );
}

/**
 * Delete a Test Clock and all associated resources
 * Call in test cleanup to avoid hitting Stripe's test clock limit
 */
export async function deleteTestClock(clockId: string): Promise<void> {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2026-01-28.clover",
  });

  try {
    await stripe.testHelpers.testClocks.del(clockId);
  } catch (err) {
    console.warn(`Failed to delete Test Clock ${clockId}:`, err);
  }
}

/**
 * Create a Stripe customer attached to a Test Clock
 * Customers attached to test clocks can have their subscriptions time-advanced
 */
export async function createTestClockCustomer(
  clockId: string,
  metadata?: Record<string, string>
): Promise<Stripe.Customer> {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2026-01-28.clover",
  });

  return await stripe.customers.create({
    test_clock: clockId,
    metadata: metadata || {},
  });
}
