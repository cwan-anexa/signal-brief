/**
 * Next.js Proxy - Auth Protection, Route Redirects & Preview System
 *
 * Runs on the Edge runtime before routes are processed.
 * - Refreshes Supabase auth session cookies
 * - Protects authenticated routes
 * - Redirects unauthenticated users to /login
 * - Handles legacy route redirects (/story -> /development)
 * - Routes preview pages when preview mode is enabled (development-only)
 *
 * Key Concepts:
 * - Proxy runs BEFORE your page/route handler
 * - Must use Edge-compatible APIs (no Node.js modules)
 * - Always call getUser() to refresh session cookies
 * - Return NextResponse with updated cookies
 *
 * Protected Routes:
 * - /feed - News digest feed
 * - /tracker - Story tracker
 * - /settings - User settings
 *
 * Preview System (Development-Only):
 * - Routes to /preview/* pages when preview mode cookie is set
 * - Automatic fallback to production if preview doesn't exist
 * - Only active in development (NODE_ENV check)
 *
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/proxy
 * @see https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=environment&environment=middleware
 */

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { clientEnv } from "@/lib/env";
import type { Database } from "@/lib/db/types";
import { ensureAnonSessionCookie } from "@/lib/auth/anonymous";

/**
 * Protected route paths that require authentication
 */
const PROTECTED_PATHS = ["/feed", "/tracker", "/settings", "/onboarding"];

/**
 * Routes where a valid session should auto-redirect to /trackers
 * (authenticated users shouldn't see login/landing pages)
 */
const AUTH_REDIRECT_PATHS = ["/", "/login", "/signup"];

/**
 * Routes that have full page preview versions (development-only)
 *
 * Only add routes where a corresponding preview page exists:
 * - /feed → src/app/(app)/preview/feed/page.tsx
 */
const PREVIEW_ROUTES: string[] = [
  "/feed", // Has preview page
  // Add more routes as you create preview pages
  // "/onboarding",
];

/**
 * Check if the current path requires authentication
 */
function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATHS.some((path) => pathname.startsWith(path));
}

/**
 * Check if the current path should redirect to /trackers when user is authenticated
 */
function shouldRedirectAuthenticated(pathname: string): boolean {
  return AUTH_REDIRECT_PATHS.includes(pathname);
}

export async function proxy(request: NextRequest) {
  // ============================================================================
  // PREVIEW SYSTEM (Development-Only)
  // ============================================================================
  // Routes requests to /preview/* pages when preview mode is enabled.
  // Only active in development - automatically disabled in production.
  if (process.env.NODE_ENV === "development") {
    const isPreviewEnabled =
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW === "true";
    const previewModeCookie = request.cookies.get("preview-mode");
    const pathname = request.nextUrl.pathname;

    // Check if preview mode is active and route should use preview
    if (
      isPreviewEnabled &&
      previewModeCookie?.value === "true" &&
      !pathname.startsWith("/preview/")
    ) {
      const shouldUsePreview = PREVIEW_ROUTES.some(
        (route) => pathname === route || pathname.startsWith(`${route}/`)
      );

      if (shouldUsePreview) {
        // Rewrite to preview version
        const url = request.nextUrl.clone();
        url.pathname = `/preview${pathname}`;
        console.log(`[Preview] Rewriting ${pathname} → ${url.pathname}`);
        return NextResponse.rewrite(url);
      }
    }
  }

  // ============================================================================
  // LEGACY ROUTE REDIRECTS
  // ============================================================================
  // Handle redirects from old /story routes to new /development routes
  if (request.nextUrl.pathname.startsWith("/story/")) {
    const newPathname = request.nextUrl.pathname.replace(
      /^\/story\//,
      "/development/"
    );
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = newPathname;
    return NextResponse.redirect(redirectUrl, { status: 308 }); // 308 Permanent Redirect
  }

  // ============================================================================
  // AUTH SESSION REFRESH
  // ============================================================================

  const supabaseResponse = NextResponse.next({
    request,
  });

  // Create Supabase client for proxy (Edge runtime)
  // This is different from the server client - it uses request/response cookies
  const supabase = createServerClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL!,
    clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // Apply cookies to both the request and response
          // This ensures session is refreshed across the request lifecycle
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            supabaseResponse.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // Refresh session: validates JWT and refreshes expired tokens via cookies
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  // ── Flow 1: Stale cookie → clear cookies and redirect to /login ──
  // Refresh token was rotated/revoked (e.g., expired session).
  // Sign out to clear stale cookies so fresh auth can start cleanly.
  if (authError?.code === "refresh_token_not_found") {
    await supabase.auth.signOut();
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.delete("next");
    const redirectResponse = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  // ── Flow 2: Valid cookie → auto-redirect to /trackers or /onboarding ──
  // Authenticated users shouldn't see landing/login/signup pages.
  if (user && shouldRedirectAuthenticated(pathname)) {
    const onboardingCookie = request.cookies.get("onboarding-complete");
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = onboardingCookie ? "/trackers" : "/onboarding";
    const redirectResponse = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  // ── Flow 2b: Onboarding redirect for authenticated users ──
  // Check if user has completed onboarding. Cookie optimization:
  // - If "onboarding-complete" cookie exists → skip DB query
  // - If not → query profiles.has_completed_onboarding
  //   → true: set cookie, proceed normally
  //   → false: redirect to /onboarding
  if (user && !pathname.startsWith("/onboarding") && !pathname.startsWith("/api/")) {
    const onboardingCookie = request.cookies.get("onboarding-complete");

    if (!onboardingCookie) {
      // No cookie — check DB
      const { data: profile } = await supabase
        .from("profiles")
        .select("has_completed_onboarding")
        .eq("user_id", user.id)
        .single();

      if (profile?.has_completed_onboarding) {
        // User is onboarded — set session cookie (clears on browser close)
        // Session-scoped prevents cross-account pollution
        supabaseResponse.cookies.set("onboarding-complete", "true", {
          path: "/",
          httpOnly: false,
          sameSite: "lax",
          // No maxAge = session cookie (auto-clears on browser close)
        });
      } else {
        // User NOT onboarded — redirect to onboarding
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/onboarding";
        const redirectResponse = NextResponse.redirect(redirectUrl);
        supabaseResponse.cookies.getAll().forEach((cookie) => {
          redirectResponse.cookies.set(cookie);
        });
        return redirectResponse;
      }
    }
  }

  // ── Flow 3: No cookie / unauthenticated ──
  if (!user) {
    // Create anonymous session for unauthenticated users
    ensureAnonSessionCookie(request, supabaseResponse);

    // Protected routes require auth → redirect to login
    if (isProtectedPath(pathname)) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      redirectUrl.searchParams.set("next", pathname);
      const redirectResponse = NextResponse.redirect(redirectUrl);
      supabaseResponse.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie);
      });
      return redirectResponse;
    }
  }

  return supabaseResponse;
}

/**
 * Proxy matcher configuration
 *
 * Runs proxy only for paths that need it.
 * Excludes static assets and internal Next.js routes for performance.
 *
 * Matcher patterns:
 * - Runs on: /feed, /tracker, /settings, etc.
 * - Skips: /_next/*, /api/*, /favicon.ico, /images/*, etc.
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico (favicon)
     * - Public files with extensions (images, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
