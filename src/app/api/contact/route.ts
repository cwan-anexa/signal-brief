import { NextRequest, NextResponse } from "next/server";
import {
  generateRequestId,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/api-response";
import { ContactFormSchema } from "@/contracts/contact";
import { resend, getFromEmail } from "@/lib/email/client";
import {
  ContactSubmissionEmail,
  getContactEmailSubject,
} from "@/lib/email/templates/contact-submission";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();

  try {
    // Parse request body
    const body = await request.json();

    // Validate request body
    const parsed = ContactFormSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        createErrorResponse(
          "BAD_REQUEST",
          "Invalid request body",
          requestId,
          { validationErrors: parsed.error.flatten().fieldErrors }
        ),
        { status: 400 }
      );
    }

    // Send email via Resend
    const from = getFromEmail();
    const subject = getContactEmailSubject(parsed.data.inquiry_type);

    await resend.emails.send({
      from,
      to: process.env.SUPPORT_EMAIL!,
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
    return NextResponse.json(
      createSuccessResponse({ sent: true }, requestId),
      { status: 200 }
    );
  } catch (error) {
    console.error("Contact form submission error:", error);
    return NextResponse.json(
      createErrorResponse(
        "INTERNAL_ERROR",
        "Failed to send contact form",
        requestId
      ),
      { status: 500 }
    );
  }
}
