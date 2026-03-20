import { NextRequest } from "next/server";
import { updateEmailDeliveryEnabled } from "@/lib/db/repositories/profile-repository";
import { verifyUnsubscribeToken } from "@/lib/email/unsubscribe-token";
import * as briefConfigRepo from "@/lib/db/repositories/brief-config-repository";
import * as subscriptionRepo from "@/lib/db/repositories/user-brief-config-subscription-repository";
import { getSupabaseServerClient } from "@/lib/db/client";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

export const dynamic = "force-dynamic";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function htmlPage(
  title: string,
  heading: string,
  body: string,
  statusCode = 200,
): Response {
  const settingsUrl = `${process.env.NEXT_PUBLIC_URL}/settings`;
  const headingColor = statusCode === 200 ? "#16a34a" : "#dc2626";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 480px; margin: 80px auto; padding: 0 24px; color: #111; }
    h1 { color: ${headingColor}; font-size: 1.5rem; margin-bottom: 0.5rem; }
    p { color: #555; line-height: 1.6; }
    a { color: #2563eb; }
  </style>
</head>
<body>
  <h1>${escapeHtml(heading)}</h1>
  <p>${escapeHtml(body)}</p>
  <p><a href="${settingsUrl}">Manage email preferences</a></p>
</body>
</html>`;

  return new Response(html, {
    status: statusCode,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

/**
 * Unsubscribe endpoint — no auth required, called directly from email links.
 * GET /api/unsubscribe?userId=user_xxx&token=<hmac>
 *
 * Security: HMAC-signed token prevents unauthenticated writes.
 * The token is generated at email-send time using CLERK_SECRET_KEY.
 */
export async function GET(request: NextRequest): Promise<Response> {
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

  const { searchParams } = request.nextUrl;
  const userId = searchParams.get("userId");
  const token = searchParams.get("token");

  // Clerk user IDs look like "user_2abc123..." — validate accordingly
  if (!userId || !userId.startsWith("user_")) {
    return htmlPage(
      "Invalid unsubscribe link",
      "Invalid unsubscribe link",
      "This unsubscribe link is invalid or has expired. Please log in and manage your email preferences from your settings page.",
      400,
    );
  }

  // Validate HMAC token to prevent unauthenticated writes
  if (!token || !verifyUnsubscribeToken(userId, token)) {
    return htmlPage(
      "Invalid unsubscribe link",
      "Invalid unsubscribe link",
      "This unsubscribe link is invalid or has expired. Please log in and manage your email preferences from your settings page.",
      400,
    );
  }

  let totalWatches = 0;
  try {
    await updateEmailDeliveryEnabled(userId, false);

    // Only fetch watch count if unsubscribe succeeded
    try {
      const supabase = getSupabaseServerClient();
      const customTrackers = await briefConfigRepo.findActive(supabase, userId);
      const followedIds =
        await subscriptionRepo.findSubscribedBriefConfigIds(userId);
      totalWatches = customTrackers.length + followedIds.length;
    } catch {
      // Non-critical — proceed with generic message
    }
  } catch (error) {
    // Return success page regardless — don't reveal if user exists (enumeration oracle)
    log.error(error, {}, "unsubscribe_failed");
    captureException(error, { context: "unsubscribe" });
  }

  const watchMessage =
    totalWatches > 0
      ? `Your ${totalWatches} active watch${totalWatches === 1 ? "" : "es"} ${totalWatches === 1 ? "is" : "are"} still running and collecting signals. You can access them anytime in the app.`
      : "";

  // Always return success page
  return htmlPage(
    "Unsubscribed",
    "You have been unsubscribed from daily brief emails",
    `${watchMessage ? watchMessage + " " : ""}To re-enable email delivery, visit your settings page.`,
  );
}
