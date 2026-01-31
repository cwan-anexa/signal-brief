import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { serverEnv } from "@/lib/env";
import { clientEnv } from "@/lib/env";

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
 * 4. Set session cookie and redirect to /feed
 *
 * @see https://supabase.com/docs/guides/auth/server-side/oauth-with-pkce-flow-for-ssr
 */
export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const origin = requestUrl.origin;

  // If there's a code, exchange it for a session
  if (code) {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      clientEnv.NEXT_PUBLIC_SUPABASE_URL!,
      clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              );
            } catch {
              // The `setAll` method was called from a Server Component.
              // This can be ignored if you have middleware refreshing
              // user sessions.
            }
          },
        },
      }
    );

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // Success - redirect to feed (or onboarding if first time)
      return NextResponse.redirect(`${origin}/feed`);
    }

    // If there's an error, redirect to login with error message
    console.error("Auth callback error:", error);
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error.message)}`
    );
  }

  // No code provided - redirect to login
  return NextResponse.redirect(`${origin}/login`);
}
