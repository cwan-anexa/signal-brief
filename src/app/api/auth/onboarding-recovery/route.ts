/**
 * Onboarding Cookie Recovery
 *
 * When a user has completed onboarding in the database but their
 * browser cookie is missing (cleared cookies, new browser, etc.),
 * the onboarding page redirects here to restore the cookie before
 * sending them to /briefs.
 */
import { NextResponse } from "next/server";
import { setOnboardingCookie } from "@/lib/routing";
import { ROUTES } from "@/lib/routing";

export function GET(request: Request) {
  const response = NextResponse.redirect(new URL(ROUTES.BRIEFS, request.url));
  setOnboardingCookie(response);
  return response;
}
