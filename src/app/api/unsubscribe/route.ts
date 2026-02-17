import { NextRequest } from "next/server";
import { updateEmailDeliveryEnabled } from "@/lib/db/repositories/profile-repository";

export const dynamic = "force-dynamic";

function htmlPage(
  title: string,
  heading: string,
  body: string,
  statusCode = 200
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
  <h1>${heading}</h1>
  <p>${body}</p>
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
 * GET /api/unsubscribe?userId=user_xxx
 */
export async function GET(request: NextRequest): Promise<Response> {
  const { searchParams } = request.nextUrl;
  const userId = searchParams.get("userId");

  // Clerk user IDs look like "user_2abc123..." — validate accordingly
  if (!userId || !userId.startsWith("user_")) {
    return htmlPage(
      "Invalid unsubscribe link",
      "Invalid unsubscribe link",
      "This unsubscribe link is invalid or has expired. Please log in and manage your email preferences from your settings page.",
      400
    );
  }

  try {
    await updateEmailDeliveryEnabled(userId, false);

    return htmlPage(
      "Unsubscribed",
      "You have been unsubscribed from email notifications",
      "You will no longer receive daily digest emails. You can re-enable email delivery at any time from your settings page."
    );
  } catch {
    return htmlPage(
      "Something went wrong",
      "Something went wrong",
      "We were unable to process your unsubscribe request. Please try again later or manage your preferences from your settings page.",
      500
    );
  }
}
