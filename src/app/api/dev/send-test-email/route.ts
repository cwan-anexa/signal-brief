import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { render } from "@react-email/components";
import { resend, getFromEmail } from "@/lib/email/client";
import { serverEnv } from "@/lib/env";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";
import { BriefEmail } from "@/lib/email/templates/brief-email";
import { type BriefDeliveryResponse } from "@/contracts/digest";

export const dynamic = "force-dynamic";

const emailRequestSchema = z.object({
  to: z.string().email("Invalid email address"),
});

/**
 * Send a test email via Resend
 * POST /api/dev/send-test-email
 *
 * DEVELOPMENT ONLY: This endpoint is blocked in production
 *
 * Request body:
 * ```json
 * { "to": "user@example.com" }
 * ```
 *
 * Success response:
 * ```json
 * {
 *   "success": true,
 *   "data": {
 *     "message": "Test email sent successfully",
 *     "emailId": "...",
 *     "from": "...",
 *     "to": "..."
 *   },
 *   "requestId": "..."
 * }
 * ```
 */
export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });

  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: request.method,
  });

  log.info({}, "request_received");

  // Block in production
  if (serverEnv.NODE_ENV === "production") {
    log.warn({}, "request_blocked_production");
    return NextResponse.json(
      {
        success: false,
        code: "INTERNAL_ERROR",
        message: "Test email endpoint is not available in production",
        requestId,
      },
      { status: 403 },
    );
  }

  try {
    const body = await request.json();
    const validation = emailRequestSchema.safeParse(body);

    if (!validation.success) {
      const errors = validation.error.flatten().fieldErrors;
      log.warn({ errors }, "validation_failed");
      return NextResponse.json(
        {
          success: false,
          code: "BAD_REQUEST",
          message: "Invalid request body",
          requestId,
          details: { errors },
        },
        { status: 400 },
      );
    }

    const { to } = validation.data;
    const from = getFromEmail();

    log.info({ to }, "sending_test_email");

    // Generate mock digest for testing
    const digest: BriefDeliveryResponse = {
      id: "test-digest-123",
      generatedAt: new Date().toISOString(),
      topics: ["Technology", "Business", "Science"],
      locale: { country: "US" },
      geographicFocus: "US",
      timeframe: "24h",
      signals: [
        {
          id: "dev-1",
          title: "AI Breakthroughs in Healthcare",
          bullets: [
            "Major progress in diagnostic accuracy",
            "FDA approval pending",
          ],
          fullSummary: [
            "New AI system shows 95% accuracy in early cancer detection",
            "Clinical trials completed across 5 hospitals",
          ],
          whyItMatters: [
            "Could revolutionize early disease detection",
            "Potential to save millions of lives",
          ],
          sources: [
            { url: "https://example.com/ai-health", publisher: "Tech News" },
          ],
          sourceCount: 1,
          publishedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          imageUrl: "https://picsum.photos/seed/test1/800/400",
          topics: ["Technology"],
        },
        {
          id: "dev-2",
          title: "Global Market Shifts",
          bullets: [
            "Stock markets react to new policies",
            "Emerging markets show growth",
          ],
          fullSummary: [
            "Major indices up 3% following economic announcement",
            "Investor confidence reaches new highs",
          ],
          whyItMatters: [
            "Impacts retirement portfolios",
            "Signals economic recovery",
          ],
          sources: [
            { url: "https://example.com/markets", publisher: "Business Daily" },
          ],
          sourceCount: 1,
          publishedAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
          imageUrl: "https://picsum.photos/seed/test2/800/400",
          topics: ["Business"],
        },
      ],
      summary:
        "Your personalized digest covering 3 topics with 2 developments.",
    };

    // Render email template
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const html = await render(
      BriefEmail({
        digest,
        appUrl,
        unsubscribeUrl: `${appUrl}/api/unsubscribe?token=test-token`,
      }),
    );

    // Send test email
    const result = await resend.emails.send({
      from,
      to,
      subject: `AI Intelligence Briefing - ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
      html,
    });

    if (!result.data?.id) {
      const errorMessage = result.error?.message || "Failed to send email";
      log.error(result.error, { to }, "email_send_failed");
      return NextResponse.json(
        {
          success: false,
          code: "UPSTREAM_ERROR",
          message: errorMessage,
          requestId,
        },
        { status: 500 },
      );
    }

    log.info({ to, emailId: result.data.id }, "email_sent_successfully");

    return NextResponse.json(
      {
        success: true,
        data: {
          message: "Test email sent successfully",
          emailId: result.data.id,
          from,
          to,
        },
        requestId,
      },
      { status: 200 },
    );
  } catch (error) {
    // Handle errors
    if (error instanceof Error) {
      log.error(error, {}, "request_error");
      captureException(error, { context: "dev-send-test-email" });
      return NextResponse.json(
        {
          success: false,
          code: "INTERNAL_ERROR",
          message: "Failed to process request",
          requestId,
        },
        { status: 500 },
      );
    }

    // Handle unknown errors
    log.error(error, {}, "unexpected_error");
    captureException(error, { context: "dev-send-test-email-unknown" });
    return NextResponse.json(
      {
        success: false,
        code: "INTERNAL_ERROR",
        message: "Unexpected error occurred",
        requestId,
      },
      { status: 500 },
    );
  }
}
