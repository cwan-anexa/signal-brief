import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth, currentUser } from "@clerk/nextjs/server";
import {
  stripe,
  STRIPE_PRICE_IDS,
  isStripeConfigured,
} from "@/lib/stripe/client";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

/**
 * Request schema for creating a Stripe checkout session
 */
const CheckoutRequestSchema = z.object({
  tier: z.enum(["starter", "pro", "business"], {
    message: "Tier must be one of: starter, pro, business",
  }),
  returnUrl: z.string().optional(),
});

type CheckoutSuccess = { success: true; url: string; requestId: string };
type CheckoutError = {
  success: false;
  code: string;
  message: string;
  requestId: string;
};

function isValidReturnUrl(url: string): boolean {
  try {
    const { origin } = new URL(url, "https://placeholder.internal");
    return origin === "https://placeholder.internal";
  } catch {
    return false;
  }
}

/**
 * POST /api/stripe/create-checkout-session
 *
 * Creates a Stripe checkout session for subscription upgrade
 *
 * Request body:
 * - tier: "starter" | "pro" | "business"
 *
 * Response:
 * - success: { success: true, url: string, requestId: string }
 * - error: { success: false, code: string, message: string, requestId: string }
 */
export async function POST(
  req: NextRequest,
): Promise<NextResponse<CheckoutSuccess | CheckoutError>> {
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
    // Parse and validate request body
    const body = await req.json();
    const validationResult = CheckoutRequestSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          code: "BAD_REQUEST",
          message: "Invalid request body",
          requestId,
        },
        { status: 400 },
      );
    }

    const { tier, returnUrl } = validationResult.data;

    // Verify user is authenticated
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          code: "UNAUTHORIZED",
          message: "You must be logged in to upgrade",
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

    // Get user email from Clerk
    const clerkUser = await currentUser();
    const userEmail = clerkUser?.emailAddresses?.[0]?.emailAddress;

    if (!userEmail) {
      return NextResponse.json(
        {
          success: false,
          code: "BAD_REQUEST",
          message: "User email not found",
          requestId,
        },
        { status: 400 },
      );
    }

    // Get price ID from mapping
    const priceId = STRIPE_PRICE_IDS[tier];
    if (!priceId) {
      return NextResponse.json(
        {
          success: false,
          code: "INTERNAL_ERROR",
          message: `Price ID not configured for tier: ${tier}`,
          requestId,
        },
        { status: 500 },
      );
    }

    const safeReturnUrl =
      returnUrl && isValidReturnUrl(returnUrl) ? returnUrl : null;
    const returnPath = safeReturnUrl ?? "/settings";
    const separator = returnPath.includes("?") ? "&" : "?";

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      customer_email: userEmail,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: "subscription",
      success_url: `${process.env.NEXT_PUBLIC_URL}${returnPath}${separator}upgrade_success=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_URL}/pricing?upgrade_cancelled=true${safeReturnUrl ? `&returnUrl=${encodeURIComponent(safeReturnUrl)}` : ""}`,
      metadata: {
        user_id: userId,
        tier: tier,
      },
    });

    if (!session.url) {
      return NextResponse.json(
        {
          success: false,
          code: "INTERNAL_ERROR",
          message: "Failed to create checkout session",
          requestId,
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      url: session.url,
      requestId,
    });
  } catch (error) {
    log.error(error, {}, "create_checkout_session_failed");
    captureException(error, { context: "create-checkout-session" });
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
