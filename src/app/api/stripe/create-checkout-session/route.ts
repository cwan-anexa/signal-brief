import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { stripe, STRIPE_PRICE_IDS, isStripeConfigured } from "@/lib/stripe/client";

/**
 * Request schema for creating a Stripe checkout session
 */
const CheckoutRequestSchema = z.object({
  tier: z.enum(["starter", "pro", "business"], {
    message: "Tier must be one of: starter, pro, business",
  }),
  returnUrl: z.string().optional(),
});

/**
 * Success response schema
 */
const CheckoutSuccessSchema = z.object({
  success: z.literal(true),
  url: z.string().url(),
  requestId: z.string(),
});

/**
 * Error response schema
 */
const CheckoutErrorSchema = z.object({
  success: z.literal(false),
  code: z.string(),
  message: z.string(),
  requestId: z.string(),
});

type CheckoutSuccess = z.infer<typeof CheckoutSuccessSchema>;
type CheckoutError = z.infer<typeof CheckoutErrorSchema>;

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
  req: NextRequest
): Promise<NextResponse<CheckoutSuccess | CheckoutError>> {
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
        { status: 400 }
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
        { status: 401 }
      );
    }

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
        { status: 400 }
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
        { status: 500 }
      );
    }

    const safeReturnUrl = returnUrl && isValidReturnUrl(returnUrl) ? returnUrl : null;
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
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      url: session.url,
      requestId,
    });
  } catch (error) {
    console.error("[create-checkout-session] Error:", error);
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
