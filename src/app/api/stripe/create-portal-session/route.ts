import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServerClient } from "@/lib/supabase/server";
import { stripe, isStripeConfigured } from "@/lib/stripe/client";

/**
 * Success response schema
 */
const PortalSuccessSchema = z.object({
  success: z.literal(true),
  url: z.string().url(),
  requestId: z.string(),
});

/**
 * Error response schema
 */
const PortalErrorSchema = z.object({
  success: z.literal(false),
  code: z.string(),
  message: z.string(),
  requestId: z.string(),
});

type PortalSuccess = z.infer<typeof PortalSuccessSchema>;
type PortalError = z.infer<typeof PortalErrorSchema>;

/**
 * POST /api/stripe/create-portal-session
 *
 * Creates a Stripe billing portal session for subscription management
 *
 * Allows users to:
 * - Update payment methods
 * - View invoices
 * - Cancel subscription
 * - Change subscription tier
 *
 * Response:
 * - success: { success: true, url: string, requestId: string }
 * - error: { success: false, code: string, message: string, requestId: string }
 */
export async function POST(
  req: NextRequest
): Promise<NextResponse<PortalSuccess | PortalError>> {
  const requestId = crypto.randomUUID();

  // Check if Stripe is configured
  if (!isStripeConfigured()) {
    return NextResponse.json(
      {
        success: false,
        code: "SERVICE_UNAVAILABLE",
        message: "Payment processing is not available at this time",
        requestId,
      },
      { status: 503 }
    );
  }

  try {
    // Verify user is authenticated
    const supabase = await createServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          code: "UNAUTHORIZED",
          message: "You must be logged in to manage your subscription",
          requestId,
        },
        { status: 401 }
      );
    }

    // Get user profile with Stripe customer ID
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        {
          success: false,
          code: "NOT_FOUND",
          message: "Profile not found",
          requestId,
        },
        { status: 404 }
      );
    }

    if (!profile.stripe_customer_id) {
      return NextResponse.json(
        {
          success: false,
          code: "BAD_REQUEST",
          message: "No active subscription found",
          requestId,
        },
        { status: 400 }
      );
    }

    // Create Stripe billing portal session
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: profile.stripe_customer_id,
      return_url: `${process.env.NEXT_PUBLIC_URL}/settings`,
    });

    return NextResponse.json({
      success: true,
      url: portalSession.url,
      requestId,
    });
  } catch (error) {
    console.error("[create-portal-session] Error:", error);
    return NextResponse.json(
      {
        success: false,
        code: "INTERNAL_ERROR",
        message:
          error instanceof Error ? error.message : "An unknown error occurred",
        requestId,
      },
      { status: 500 }
    );
  }
}
