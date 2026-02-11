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
 * Public routes (no authentication required)
 *
 * Auth pages:
 * - /login - Email/password and OAuth login
 * - /signup - User registration
 * - /forgot-password - Password reset request
 * - /reset-password - Set new password
 *
 * Other public routes:
 * - / - Landing page
 * - /pricing - Pricing page
 * - /about, /terms, /privacy - Marketing pages
 */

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

  let supabaseResponse = NextResponse.next({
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

  // IMPORTANT: Always call getUser() to refresh session
  // This validates the JWT and refreshes expired tokens
  // Even if you don't use the result, this updates cookies
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Only create anonymous session cookie for unauthenticated users
  // After OAuth login, the cookie is deleted to prevent dual identity
  // (prevents both user.id and anonSessionId existing simultaneously)
  if (!user) {
    ensureAnonSessionCookie(request, supabaseResponse);
  }

  // Check if current path requires authentication
  if (isProtectedPath(request.nextUrl.pathname)) {
    // No authenticated user → redirect to login
    if (!user) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      // Preserve the original path for post-login redirect
      redirectUrl.searchParams.set("next", request.nextUrl.pathname);

      // Create redirect response and copy cookies from supabaseResponse
      const redirectResponse = NextResponse.redirect(redirectUrl);

      // Copy all cookies (Supabase session + anonymous session) to redirect response
      supabaseResponse.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie);
      });

      return redirectResponse;
    }
  }

  // Return response with potentially updated cookies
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
