import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { render } from "@react-email/components";
import { resend, getFromEmail } from "@/lib/email/client";
import { serverEnv } from "@/lib/env";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import { DigestEmail } from "@/lib/email/templates/digest";
import { generateMockDigest } from "@/lib/mockDigest";
import { type TopicConfig } from "@/contracts/news";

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
      { status: 403 }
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
        { status: 400 }
      );
    }

    const { to } = validation.data;
    const from = getFromEmail();

    log.info({ to }, "sending_test_email");

    // Generate mock digest with sample topics
    const sampleTopics: TopicConfig[] = [
      { topic: "Technology", locale: "en-US", timeframe: "24h" },
      { topic: "Business", locale: "en-US", timeframe: "24h" },
      { topic: "Science", locale: "en-US", timeframe: "24h" },
    ];
    const digest = generateMockDigest(sampleTopics);

    // Render email template
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const html = await render(
      DigestEmail({
        digest,
        appUrl,
        unsubscribeUrl: `${appUrl}/api/unsubscribe?token=test-token`,
      })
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
        { status: 500 }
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
      { status: 200 }
    );
  } catch (error) {
    // Handle errors
    if (error instanceof Error) {
      log.error(error, {}, "request_error");
      return NextResponse.json(
        {
          success: false,
          code: "INTERNAL_ERROR",
          message: "Failed to process request",
          requestId,
        },
        { status: 500 }
      );
    }

    // Handle unknown errors
    log.error(error, {}, "unexpected_error");
    return NextResponse.json(
      {
        success: false,
        code: "INTERNAL_ERROR",
        message: "Unexpected error occurred",
        requestId,
      },
      { status: 500 }
    );
  }
}
