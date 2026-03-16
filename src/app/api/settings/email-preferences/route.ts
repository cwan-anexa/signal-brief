import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { updateEmailDeliveryEnabled } from "@/lib/db/repositories/profile-repository";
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

export const dynamic = "force-dynamic";

const EmailPreferencesSchema = z.object({
  emailDeliveryEnabled: z.boolean(),
});

export async function PATCH(req: NextRequest) {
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

  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        createErrorResponse(
          "BAD_REQUEST",
          "Authentication required",
          requestId,
        ),
        { status: 401 },
      );
    }

    setSentryRequestContext({
      requestId,
      path: req.nextUrl.pathname,
      method: req.method,
      userId,
    });

    const body = await req.json();
    const parsed = EmailPreferencesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createErrorResponse("BAD_REQUEST", "Invalid request body", requestId),
        { status: 400 },
      );
    }

    const profile = await updateEmailDeliveryEnabled(
      userId,
      parsed.data.emailDeliveryEnabled,
    );

    return NextResponse.json(
      createSuccessResponse(
        { emailDeliveryEnabled: profile.email_delivery_enabled },
        requestId,
      ),
    );
  } catch (error) {
    log.error(error, {}, "email_preferences_update_failed");
    captureException(error, { context: "email-preferences" });
    return NextResponse.json(
      createErrorResponse(
        "INTERNAL_ERROR",
        "Failed to update email preferences",
        requestId,
      ),
      { status: 500 },
    );
  }
}
