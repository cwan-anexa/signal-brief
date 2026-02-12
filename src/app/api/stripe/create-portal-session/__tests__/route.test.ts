/**
 * Stripe Billing Portal Session API Tests
 *
 * Tests for POST /api/stripe/create-portal-session endpoint.
 */

import { POST } from "../route";
import { createServerClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe/client";
import { NextRequest } from "next/server";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/stripe/client", () => ({
  stripe: {
    billingPortal: {
      sessions: {
        create: jest.fn(),
      },
    },
  },
  isStripeConfigured: jest.fn(() => true),
}));

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

const mockStripePortalCreate = stripe.billingPortal.sessions
  .create as jest.MockedFunction<typeof stripe.billingPortal.sessions.create>;

describe("POST /api/stripe/create-portal-session", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NEXT_PUBLIC_URL = "https://example.com";
  });

  it("should create billing portal session for authenticated user", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: { stripe_customer_id: "cus_123" },
        error: null,
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    mockStripePortalCreate.mockResolvedValue({
      id: "bps_test_123",
      url: "https://billing.stripe.com/portal",
    } as any);

    const request = new NextRequest("https://example.com/api/stripe/create-portal-session", {
      method: "POST",
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.url).toBe("https://billing.stripe.com/portal");
    expect(data.requestId).toBeDefined();

    expect(mockStripePortalCreate).toHaveBeenCalledWith({
      customer: "cus_123",
      return_url: "https://example.com/settings",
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

    const request = new NextRequest("https://example.com/api/stripe/create-portal-session", {
      method: "POST",
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.code).toBe("UNAUTHORIZED");
  });

  it("should return 400 for user without stripe customer id", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: { stripe_customer_id: null },
        error: null,
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const request = new NextRequest("https://example.com/api/stripe/create-portal-session", {
      method: "POST",
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.code).toBe("BAD_REQUEST");
    expect(data.message).toBe("No active subscription found");
  });

  it("should return 404 for missing profile", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: null,
        error: new Error("Profile not found"),
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const request = new NextRequest("https://example.com/api/stripe/create-portal-session", {
      method: "POST",
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.code).toBe("NOT_FOUND");
  });

  it("should handle Stripe API errors", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: { stripe_customer_id: "cus_123" },
        error: null,
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    mockStripePortalCreate.mockRejectedValue(new Error("Stripe API error"));

    const request = new NextRequest("https://example.com/api/stripe/create-portal-session", {
      method: "POST",
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(data.code).toBe("INTERNAL_ERROR");
  });
});
