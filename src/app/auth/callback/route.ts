import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { deleteAnonSessionCookie } from "@/lib/auth/anonymous";

/**
 * Auth Callback Route Handler
 *
 * Handles OAuth callbacks from providers (Google, Facebook, etc.)
 * After successful OAuth, Supabase redirects here with a code.
 * We exchange the code for a session and redirect to the app.
 *
 * Flow:
 * 1. User clicks "Sign in with Google" on /login
 * 2. OAuth provider authenticates user and redirects to this route
 * 3. We exchange the auth code for a session
 * 4. Set session cookie and redirect to /trackers
 *
 * Error handling:
 * - OAuth provider errors: error_description query param
 * - Code exchange errors: Supabase auth error
 *
 * @see https://supabase.com/docs/guides/auth/server-side/oauth-with-pkce-flow-for-ssr
 */
export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const errorDescription = requestUrl.searchParams.get("error_description");
  const origin = requestUrl.origin;

  // Check for OAuth provider errors first
  if (errorDescription) {
    console.error("OAuth provider error:", errorDescription);
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(errorDescription)}`
    );
  }

  // If there's a code, exchange it for a session
  if (code) {
    const supabase = await createServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // Success - delete anonymous session cookie to prevent dual identity
      // Only authenticated user.id should be used for rate limiting after login
      const response = NextResponse.redirect(`${origin}/trackers`);
      deleteAnonSessionCookie(response);
      return response;
    }

    // If there's an error during code exchange, redirect to login with error message
    console.error("Auth callback error:", error);
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error.message)}`
    );
  }

  // No code provided - redirect to login
  return NextResponse.redirect(`${origin}/login`);
}
