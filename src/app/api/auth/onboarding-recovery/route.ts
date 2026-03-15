/**
 * Onboarding Cookie Recovery
 *
 * When a user has completed onboarding in the database but their
 * browser cookie is missing (cleared cookies, new browser, etc.),
 * the onboarding page redirects here to restore the cookie before
 * sending them to /briefs.
 */
import { NextRequest, NextResponse } from "next/server";
import { setOnboardingCookie } from "@/lib/routing";
import { ROUTES } from "@/lib/routing";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import { setSentryRequestContext } from "@/lib/monitoring/sentry";

export function GET(request: NextRequest) {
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

  log.info({}, "onboarding_recovery_redirect");

  const response = NextResponse.redirect(new URL(ROUTES.BRIEFS, request.url));
  setOnboardingCookie(response);
  return response;
}
