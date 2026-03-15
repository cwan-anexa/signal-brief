/**
 * Stripe Webhook Handler Tests
 *
 * Tests for POST /api/webhooks/stripe endpoint.
 */

import { POST } from "../route";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe/client";
import { NextRequest } from "next/server";
import Stripe from "stripe";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/stripe/client", () => ({
  stripe: {
    webhooks: {
      constructEvent: jest.fn(),
    },
  },
  getTierLimits: jest.fn(),
  getNextResetDate: jest.fn(),
  isStripeConfigured: jest.fn(() => true),
  TIER_CONFIG: {
    starter: {
      name: "Starter",
      price: "$7.99/mo",
      daily_slots: 1,
      weekly_slots: 4,
      flex_credits_monthly: 300,
      history_retention_days: 90,
    },
    pro: {
      name: "Pro",
      price: "$19.99/mo",
      daily_slots: 5,
      weekly_slots: 20,
      flex_credits_monthly: 1500,
      history_retention_days: 365,
    },
    business: {
      name: "Business",
      price: "$49.99/mo",
      daily_slots: 15,
      weekly_slots: 85,
      flex_credits_monthly: 5000,
      history_retention_days: 730,
    },
  },
}));

const mockCreateServiceRoleClient =
  createServiceRoleClient as jest.MockedFunction<
    typeof createServiceRoleClient
  >;

const mockConstructEvent = stripe.webhooks
  .constructEvent as jest.MockedFunction<typeof stripe.webhooks.constructEvent>;

import { getTierLimits, getNextResetDate } from "@/lib/stripe/client";

const mockGetTierLimits = getTierLimits as jest.MockedFunction<
  typeof getTierLimits
>;

const mockGetNextResetDate = getNextResetDate as jest.MockedFunction<
  typeof getNextResetDate
>;

describe("POST /api/webhooks/stripe", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_secret";
  });

  describe("signature verification", () => {
    it("should return 400 for missing signature", async () => {
      const request = new NextRequest(
        "https://example.com/api/webhooks/stripe",
        {
          method: "POST",
          body: JSON.stringify({}),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Missing signature");
    });

    it("should return 400 for invalid signature", async () => {
      mockConstructEvent.mockImplementation(() => {
        throw new Error("Invalid signature");
      });

      const request = new NextRequest(
        "https://example.com/api/webhooks/stripe",
        {
          method: "POST",
          body: JSON.stringify({}),
          headers: {
            "stripe-signature": "invalid_signature",
          },
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Invalid signature");
    });
  });

  describe("checkout.session.completed", () => {
    it("should provision tier on successful checkout", async () => {
      const mockSupabase = {
        from: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockResolvedValue({ error: null }),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any;

      mockCreateServiceRoleClient.mockReturnValue(mockSupabase);

      mockGetTierLimits.mockReturnValue({
        daily_slots: 1,
        weekly_slots: 4,
        flex_credits_remaining: 300,
        flex_credits_monthly_allowance: 300,
        history_retention_days: 90,
      });

      mockGetNextResetDate.mockReturnValue(new Date("2026-03-11T00:00:00Z"));

      const event: Stripe.Event = {
        id: "evt_test",
        type: "checkout.session.completed",
        data: {
          object: {
            id: "cs_test",
            customer: "cus_123",
            subscription: "sub_123",
            metadata: {
              user_id: "user-123",
              tier: "starter",
            },
          } as Stripe.Checkout.Session,
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any;

      mockConstructEvent.mockReturnValue(event);

      const request = new NextRequest(
        "https://example.com/api/webhooks/stripe",
        {
          method: "POST",
          body: JSON.stringify({}),
          headers: {
            "stripe-signature": "valid_signature",
          },
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.received).toBe(true);

      expect(mockSupabase.from).toHaveBeenCalledWith("profiles");
      expect(mockSupabase.update).toHaveBeenCalledWith({
        subscription_tier: "starter",
        stripe_customer_id: "cus_123",
        stripe_subscription_id: "sub_123",
        daily_slots: 1,
        weekly_slots: 4,
        flex_credits_remaining: 300,
        flex_credits_monthly_allowance: 300,
        history_retention_days: 90,
        credits_reset_date: "2026-03-11T00:00:00.000Z",
      });
    });

    it("should handle missing metadata gracefully", async () => {
      const event: Stripe.Event = {
        id: "evt_test",
        type: "checkout.session.completed",
        data: {
          object: {
            id: "cs_test",
            customer: "cus_123",
            subscription: "sub_123",
            metadata: {},
          } as Stripe.Checkout.Session,
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any;

      mockConstructEvent.mockReturnValue(event);

      const request = new NextRequest(
        "https://example.com/api/webhooks/stripe",
        {
          method: "POST",
          body: JSON.stringify({}),
          headers: {
            "stripe-signature": "valid_signature",
          },
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.received).toBe(true);
      expect(mockCreateServiceRoleClient).not.toHaveBeenCalled();
    });

    it("should reject invalid tier in metadata", async () => {
      const consoleSpy = jest.spyOn(console, "error").mockImplementation();

      const event: Stripe.Event = {
        id: "evt_test",
        type: "checkout.session.completed",
        data: {
          object: {
            id: "cs_test",
            customer: "cus_123",
            subscription: "sub_123",
            metadata: {
              user_id: "user-123",
              tier: "invalid_tier",
            },
          } as Stripe.Checkout.Session,
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any;

      mockConstructEvent.mockReturnValue(event);

      const request = new NextRequest(
        "https://example.com/api/webhooks/stripe",
        {
          method: "POST",
          body: JSON.stringify({}),
          headers: {
            "stripe-signature": "valid_signature",
          },
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.received).toBe(true);
      expect(mockCreateServiceRoleClient).not.toHaveBeenCalled();
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining("checkout_invalid_tier"),
      );

      consoleSpy.mockRestore();
    });
  });

  describe("customer.subscription.updated", () => {
    it("should update tier on subscription change", async () => {
      const mockSupabase = {
        from: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: { user_id: "user-123", subscription_tier: "starter" },
          error: null,
        }),
        update: jest.fn().mockReturnThis(),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any;

      mockCreateServiceRoleClient.mockReturnValue(mockSupabase);

      mockGetTierLimits.mockReturnValue({
        daily_slots: 5,
        weekly_slots: 20,
        flex_credits_remaining: 1500,
        flex_credits_monthly_allowance: 1500,
        history_retention_days: 365,
      });

      process.env.STRIPE_PRO_PRICE_ID = "price_pro_test";

      const event: Stripe.Event = {
        id: "evt_test",
        type: "customer.subscription.updated",
        data: {
          object: {
            id: "sub_123",
            customer: "cus_123",
            items: {
              data: [
                {
                  price: {
                    id: "price_pro_test",
                  },
                },
              ],
            },
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
          } as any,
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any;

      mockConstructEvent.mockReturnValue(event);

      const request = new NextRequest(
        "https://example.com/api/webhooks/stripe",
        {
          method: "POST",
          body: JSON.stringify({}),
          headers: {
            "stripe-signature": "valid_signature",
          },
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.received).toBe(true);

      expect(mockSupabase.update).toHaveBeenCalledWith({
        subscription_tier: "pro",
        daily_slots: 5,
        weekly_slots: 20,
        flex_credits_remaining: 1500,
        flex_credits_monthly_allowance: 1500,
        history_retention_days: 365,
      });
    });
  });

  describe("error response sanitization", () => {
    it("should not leak internal error details in response", async () => {
      const consoleSpy = jest.spyOn(console, "error").mockImplementation();

      // constructEvent succeeds but handler throws
      const event: Stripe.Event = {
        id: "evt_test",
        type: "checkout.session.completed",
        data: {
          object: {
            id: "cs_test",
            customer: "cus_123",
            subscription: "sub_123",
            metadata: {
              user_id: "user-123",
              tier: "pro",
            },
          } as Stripe.Checkout.Session,
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any;

      mockConstructEvent.mockReturnValue(event);

      mockGetTierLimits.mockReturnValue({
        daily_slots: 5,
        weekly_slots: 20,
        flex_credits_remaining: 1500,
        flex_credits_monthly_allowance: 1500,
        history_retention_days: 365,
      });

      mockGetNextResetDate.mockReturnValue(new Date("2026-03-11T00:00:00Z"));

      // Supabase throws an internal error with sensitive details
      const mockSupabase = {
        from: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockResolvedValue({
          error: {
            message: "connection to database host 10.0.0.5:5432 refused",
          },
        }),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any;

      mockCreateServiceRoleClient.mockReturnValue(mockSupabase);

      const request = new NextRequest(
        "https://example.com/api/webhooks/stripe",
        {
          method: "POST",
          body: JSON.stringify({}),
          headers: {
            "stripe-signature": "valid_signature",
          },
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("Webhook processing failed");
      expect(data.error).not.toContain("10.0.0.5");
      expect(data.error).not.toContain("database");

      consoleSpy.mockRestore();
    });
  });

  describe("customer.subscription.deleted", () => {
    it("should downgrade to free tier on cancellation", async () => {
      const mockSupabase = {
        from: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: { user_id: "user-123" },
          error: null,
        }),
        update: jest.fn().mockReturnThis(),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any;

      mockCreateServiceRoleClient.mockReturnValue(mockSupabase);

      const event: Stripe.Event = {
        id: "evt_test",
        type: "customer.subscription.deleted",
        data: {
          object: {
            id: "sub_123",
            customer: "cus_123",
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
          } as any,
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any;

      mockConstructEvent.mockReturnValue(event);

      const request = new NextRequest(
        "https://example.com/api/webhooks/stripe",
        {
          method: "POST",
          body: JSON.stringify({}),
          headers: {
            "stripe-signature": "valid_signature",
          },
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.received).toBe(true);

      expect(mockSupabase.update).toHaveBeenCalledWith({
        subscription_tier: "free",
        stripe_subscription_id: null,
        daily_slots: 0,
        weekly_slots: 0,
        flex_credits_monthly_allowance: 0,
        history_retention_days: 14,
        credits_reset_date: null,
      });
    });
  });
});
