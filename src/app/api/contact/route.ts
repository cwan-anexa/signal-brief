import { NextRequest, NextResponse } from "next/server";
import {
  generateRequestId,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";
import { ContactFormSchema } from "@/contracts/contact";
import { resend, getFromEmail } from "@/lib/email/client";
import {
  ContactSubmissionEmail,
  getContactEmailSubject,
} from "@/lib/email/templates/contact-submission";
import { serverEnv } from "@/lib/env";
import { checkRateLimit, CONTACT_RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/rate-limit/get-identifier";
import type { Actor } from "@/lib/auth/get-user";

export const dynamic = "force-dynamic";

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

  try {
    // Rate limit check (IP-based for anonymous contact form)
    const ip = getClientIp(request);
    const actor: Actor = { actorType: "anon", anonId: ip };

    const rateStatus = await checkRateLimit(
      actor,
      "contact",
      CONTACT_RATE_LIMITS,
    );
    if (rateStatus.exceeded) {
      return NextResponse.json(
        createErrorResponse(
          "RATE_LIMITED",
          "Too many contact form submissions. Please try again tomorrow.",
          requestId,
        ),
        { status: 429 },
      );
    }

    // Parse request body
    const body = await request.json();

    // Validate request body
    const parsed = ContactFormSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        createErrorResponse("BAD_REQUEST", "Invalid request body", requestId, {
          validationErrors: parsed.error.flatten().fieldErrors,
        }),
        { status: 400 },
      );
    }

    // Send email via Resend
    const from = getFromEmail();
    const subject = getContactEmailSubject(parsed.data.inquiry_type);

    await resend.emails.send({
      from,
      to: serverEnv.SUPPORT_EMAIL || "support@anexalabs.ai",
      subject,
      react: ContactSubmissionEmail({
        name: parsed.data.name,
        email: parsed.data.email,
        company: parsed.data.company,
        inquiryType: parsed.data.inquiry_type,
        message: parsed.data.message,
      }),
    });

    // Return success response
    return NextResponse.json(createSuccessResponse({ sent: true }, requestId), {
      status: 200,
    });
  } catch (error) {
    log.error(error, {}, "contact_form_submission_failed");
    captureException(error, { context: "contact" });
    return NextResponse.json(
      createErrorResponse(
        "INTERNAL_ERROR",
        "Failed to send contact form",
        requestId,
      ),
      { status: 500 },
    );
  }
}
