import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  createServerClient,
  createServiceRoleClient,
} from "@/lib/supabase/server";
import { deleteAnonSessionCookie } from "@/lib/auth/anonymous";
import { routes, getValidatedNext } from "@/lib/routing";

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
  const validatedNext = getValidatedNext(requestUrl.searchParams);

  // Check for OAuth provider errors first
  if (errorDescription) {
    console.error("OAuth provider error:", errorDescription);
    return NextResponse.redirect(
      `${origin}${routes.login()}?error=${encodeURIComponent(errorDescription)}`
    );
  }

  // If there's a code, exchange it for a session
  if (code) {
    const supabase = await createServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // Get authenticated user
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return NextResponse.redirect(
          `${origin}${routes.login()}?error=${encodeURIComponent("No user found")}`
        );
      }

      // Check if profile exists (for existing OAuth users)
      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      // Create profile if missing (new OAuth signup)
      if (!profile) {
        const serviceSupabase = createServiceRoleClient();
        const { error: profileError } = await serviceSupabase
          .from("profiles")
          .insert({
            user_id: user.id,
            subscription_tier: "free",
            flex_credits_remaining: 40,
            flex_credits_monthly_allowance: 0,
            daily_slots: 0,
            weekly_slots: 0,
            history_retention_days: 14,
            email_delivery_enabled: false,
            has_completed_onboarding: false,
            first_brief_used: false,
          });

        if (profileError) {
          console.error("Failed to create profile for OAuth user:", profileError);
          return NextResponse.redirect(
            `${origin}${routes.login()}?error=${encodeURIComponent("Profile creation failed")}`
          );
        }
      }

      // Success - delete anonymous session cookie to prevent dual identity
      // Redirect to destination - proxy will handle onboarding check
      // New users: → /onboarding
      // Returning users: → /trackers or validatedNext
      const destination = validatedNext || routes.home();
      const response = NextResponse.redirect(`${origin}${destination}`);
      deleteAnonSessionCookie(response);
      return response;
    }

    // If there's an error during code exchange, redirect to login with error message
    console.error("Auth callback error:", error);
    return NextResponse.redirect(
      `${origin}${routes.login()}?error=${encodeURIComponent(error.message)}`
    );
  }

  // No code provided - redirect to login
  return NextResponse.redirect(`${origin}${routes.login()}`);
}
