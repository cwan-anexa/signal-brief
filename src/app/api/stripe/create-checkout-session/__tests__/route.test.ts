/**
 * Stripe Checkout Session API Tests
 *
 * Tests for POST /api/stripe/create-checkout-session endpoint.
 */

import { POST } from "../route";
import { auth, currentUser } from "@clerk/nextjs/server";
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
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    jest.mocked(currentUser).mockResolvedValue({
      emailAddresses: [{ emailAddress: "test@example.com" }],
    } as any);

    const mockSupabase = {} as any;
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
    jest.mocked(auth).mockResolvedValue({ userId: null } as any);

    const mockSupabase = {} as any;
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
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    jest.mocked(currentUser).mockResolvedValue({
      emailAddresses: [{ emailAddress: "test@example.com" }],
    } as any);

    const mockSupabase = {} as any;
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
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    jest.mocked(currentUser).mockResolvedValue({
      emailAddresses: [{ emailAddress: "test@example.com" }],
    } as any);

    const mockSupabase = {} as any;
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
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    jest.mocked(currentUser).mockResolvedValue({
      emailAddresses: [{ emailAddress: "test@example.com" }],
    } as any);

    const mockSupabase = {} as any;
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

  it("should use valid returnUrl in success_url", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    jest.mocked(currentUser).mockResolvedValue({
      emailAddresses: [{ emailAddress: "test@example.com" }],
    } as any);

    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    mockStripeCheckoutCreate.mockResolvedValue({
      id: "cs_test_123",
      url: "https://checkout.stripe.com/test",
    } as any);

    const request = new NextRequest("https://example.com/api/stripe/create-checkout-session", {
      method: "POST",
      body: JSON.stringify({ tier: "starter", returnUrl: "/watch/create" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(200);

    expect(mockStripeCheckoutCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        success_url: "https://example.com/watch/create?upgrade_success=true",
        cancel_url: "https://example.com/pricing?upgrade_cancelled=true&returnUrl=%2Fwatch%2Fcreate",
      })
    );
  });

  it("should reject malicious returnUrl and fall back to /settings", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    jest.mocked(currentUser).mockResolvedValue({
      emailAddresses: [{ emailAddress: "test@example.com" }],
    } as any);

    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    mockStripeCheckoutCreate.mockResolvedValue({
      id: "cs_test_123",
      url: "https://checkout.stripe.com/test",
    } as any);

    const request1 = new NextRequest("https://example.com/api/stripe/create-checkout-session", {
      method: "POST",
      body: JSON.stringify({ tier: "starter", returnUrl: "https://evil.com" }),
    });

    await POST(request1);
    expect(mockStripeCheckoutCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        success_url: "https://example.com/settings?upgrade_success=true",
      })
    );

    mockStripeCheckoutCreate.mockClear();

    const request2 = new NextRequest("https://example.com/api/stripe/create-checkout-session", {
      method: "POST",
      body: JSON.stringify({ tier: "starter", returnUrl: "//evil.com" }),
    });

    await POST(request2);
    expect(mockStripeCheckoutCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        success_url: "https://example.com/settings?upgrade_success=true",
      })
    );

    mockStripeCheckoutCreate.mockClear();

    const request3 = new NextRequest("https://example.com/api/stripe/create-checkout-session", {
      method: "POST",
      body: JSON.stringify({ tier: "starter", returnUrl: "/\\evil.com" }),
    });

    await POST(request3);
    expect(mockStripeCheckoutCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        success_url: "https://example.com/settings?upgrade_success=true",
      })
    );
  });

  it("should default to /settings when returnUrl is missing", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    jest.mocked(currentUser).mockResolvedValue({
      emailAddresses: [{ emailAddress: "test@example.com" }],
    } as any);

    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    mockStripeCheckoutCreate.mockResolvedValue({
      id: "cs_test_123",
      url: "https://checkout.stripe.com/test",
    } as any);

    const request = new NextRequest("https://example.com/api/stripe/create-checkout-session", {
      method: "POST",
      body: JSON.stringify({ tier: "starter" }),
    });

    await POST(request);
    expect(mockStripeCheckoutCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        success_url: "https://example.com/settings?upgrade_success=true",
      })
    );
  });
});
