/**
 * Stripe Checkout Session API Tests
 *
 * Tests for POST /api/stripe/create-checkout-session endpoint.
 */

import { POST } from "../route";
import { createServerClient } from "@/lib/supabase/server";
import { stripe, STRIPE_PRICE_IDS } from "@/lib/stripe/client";
import { NextRequest } from "next/server";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/stripe/client", () => ({
  stripe: {
    checkout: {
      sessions: {
        create: jest.fn(),
      },
    },
  },
  STRIPE_PRICE_IDS: {
    starter: "price_starter_test",
    pro: "price_pro_test",
    business: "price_business_test",
  },
  isStripeConfigured: jest.fn(() => true),
}));

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

const mockStripeCheckoutCreate = stripe.checkout.sessions
  .create as jest.MockedFunction<typeof stripe.checkout.sessions.create>;

describe("POST /api/stripe/create-checkout-session", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NEXT_PUBLIC_URL = "https://example.com";
  });

  it("should create checkout session for valid tier", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123", email: "test@example.com" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    mockStripeCheckoutCreate.mockResolvedValue({
      id: "cs_test_123",
      url: "https://checkout.stripe.com/test",
      customer: "cus_123",
      subscription: "sub_123",
      metadata: {},
    } as any);

    const request = new NextRequest("https://example.com/api/stripe/create-checkout-session", {
      method: "POST",
      body: JSON.stringify({ tier: "starter" }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.url).toBe("https://checkout.stripe.com/test");
    expect(data.requestId).toBeDefined();

    expect(mockStripeCheckoutCreate).toHaveBeenCalledWith({
      customer_email: "test@example.com",
      line_items: [{ price: "price_starter_test", quantity: 1 }],
      mode: "subscription",
      success_url: "https://example.com/settings?upgrade_success=true",
      cancel_url: "https://example.com/pricing?upgrade_cancelled=true",
      metadata: {
        user_id: "user-123",
        tier: "starter",
      },
    });
  });

  it("should return 401 for unauthenticated user", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: null },
          error: new Error("Not authenticated"),
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const request = new NextRequest("https://example.com/api/stripe/create-checkout-session", {
      method: "POST",
      body: JSON.stringify({ tier: "starter" }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.code).toBe("UNAUTHORIZED");
  });

  it("should return 400 for invalid tier", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123", email: "test@example.com" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const request = new NextRequest("https://example.com/api/stripe/create-checkout-session", {
      method: "POST",
      body: JSON.stringify({ tier: "invalid_tier" }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.code).toBe("BAD_REQUEST");
  });

  it("should handle missing tier in request body", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123", email: "test@example.com" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const request = new NextRequest("https://example.com/api/stripe/create-checkout-session", {
      method: "POST",
      body: JSON.stringify({}),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.code).toBe("BAD_REQUEST");
  });

  it("should handle Stripe API errors", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123", email: "test@example.com" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    mockStripeCheckoutCreate.mockRejectedValue(
      new Error("Stripe API error")
    );

    const request = new NextRequest("https://example.com/api/stripe/create-checkout-session", {
      method: "POST",
      body: JSON.stringify({ tier: "starter" }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(data.code).toBe("INTERNAL_ERROR");
  });
});
