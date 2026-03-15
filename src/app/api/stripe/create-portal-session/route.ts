import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { stripe, isStripeConfigured } from "@/lib/stripe/client";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

type PortalSuccess = { success: true; url: string; requestId: string };
type PortalError = {
  success: false;
  code: string;
  message: string;
  requestId: string;
};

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
  req: NextRequest,
): Promise<NextResponse<PortalSuccess | PortalError>> {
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
      {
        success: false,
        code: "SERVICE_UNAVAILABLE",
        message: "Payment processing is not available at this time",
        requestId,
      },
      { status: 503 },
    );
  }

  try {
    // Verify user is authenticated
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          code: "UNAUTHORIZED",
          message: "You must be logged in to manage your subscription",
          requestId,
        },
        { status: 401 },
      );
    }

    setSentryRequestContext({
      requestId,
      path: req.nextUrl.pathname,
      method: req.method,
      userId,
    });

    const supabase = await createServerClient();

    // Get user profile with Stripe customer ID
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("stripe_customer_id")
      .eq("user_id", userId)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        {
          success: false,
          code: "NOT_FOUND",
          message: "Profile not found",
          requestId,
        },
        { status: 404 },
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
        { status: 400 },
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
    log.error(error, {}, "create_portal_session_failed");
    captureException(error, { context: "create-portal-session" });
    return NextResponse.json(
      {
        success: false,
        code: "INTERNAL_ERROR",
        message:
          error instanceof Error ? error.message : "An unknown error occurred",
        requestId,
      },
      { status: 500 },
    );
  }
}
