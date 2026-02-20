/**
 * Next.js Proxy - Auth Protection, Route Redirects & Preview System
 *
 * Runs on the Edge runtime before routes are processed.
 * - Uses Clerk for authentication
 * - Protects authenticated routes
 * - Redirects unauthenticated users to /sign-in
 * - Redirects authenticated users without onboarding cookie to /onboarding
 * - Handles legacy route redirects (/story -> /development)
 * - Routes preview pages when preview mode is enabled (development-only)
 *
 * Key Concepts:
 * - Proxy runs BEFORE your page/route handler
 * - Must use Edge-compatible APIs (no Node.js modules)
 * - Clerk handles session refresh via middleware
 * - Return NextResponse with appropriate redirects
 *
 * Protected Routes:
 * - /feed - News digest feed
 * - /briefs - Brief management (was /trackers)
 * - /settings - User settings
 *
 * Preview System (Development-Only):
 * - Routes to /preview/* pages when preview mode cookie is set
 * - Automatic fallback to production if preview doesn't exist
 * - Only active in development (NODE_ENV check)
 *
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/proxy
 * @see https://clerk.com/docs/references/nextjs/clerk-middleware
 */

import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { ensureAnonSessionCookie } from "@/lib/auth/anonymous";

/**
 * Routes that have full page preview versions (development-only)
 *
 * Only add routes where a corresponding preview page exists:
 * - /feed → src/app/(app)/preview/feed/page.tsx
 */
const PREVIEW_ROUTES: string[] = [
  "/feed", // Has preview page
  "/briefs", // Has preview page (v3 briefs design)
  "/trackers", // Legacy - has preview page (v3 watches design)
  "/brief", // Has preview page (v2 brief design)
  "/digest", // Legacy - has preview page (v2 design)
  // Add more routes as you create preview pages
  // "/onboarding",
];

/**
 * Protected routes that require authentication
 */
const isProtectedRoute = createRouteMatcher([
  "/feed(.*)",
  "/briefs(.*)",
  "/brief(.*)",
  "/trackers(.*)",
  "/settings(.*)",
  "/onboarding(.*)",
  "/watch(.*)",
  "/tracker/create(.*)",
  // /explore, /signal, /digest, /development are intentionally public — anon users can
  // read briefs and signals; each page surfaces a CTA to sign up
]);

/**
 * Routes where authenticated users should be redirected to /trackers
 */
const isAuthRedirectRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
]);

/**
 * Legacy route redirects that run BEFORE auth checks (public/non-protected paths).
 * These routes do not require auth, so redirect immediately.
 */
const PRE_AUTH_LEGACY_REDIRECTS: Record<string, string> = {
  "/story": "/signal", // Legacy story route → signal
  "/development": "/signal", // Taxonomy migration: development → signal
  "/signup": "/sign-up", // Clerk sometimes uses non-hyphenated version
  "/signin": "/sign-in", // Clerk sometimes uses non-hyphenated version
  "/tracker/create": "/watch/create", // Legacy tracker route → watch route
};

/**
 * Legacy route redirects that run AFTER auth/onboarding checks (protected paths).
 * Auth and onboarding guards fire first so authenticated users are properly handled.
 */
const POST_AUTH_LEGACY_REDIRECTS: Record<string, string> = {
  "/trackers": "/briefs", // Taxonomy migration: trackers → briefs
  "/watch/create": "/brief/create", // Taxonomy migration: watch/create → brief/create
  "/digest": "/brief", // Taxonomy migration: digest → brief
};

export const proxy = clerkMiddleware(async (auth, request) => {
  const pathname = request.nextUrl.pathname;

  // ============================================================================
  // PREVIEW SYSTEM (Development-Only)
  // ============================================================================
  // Routes requests to /preview/* pages when preview mode is enabled.
  // Only active in development - automatically disabled in production.
  if (process.env.NODE_ENV === "development") {
    const isPreviewEnabled =
      process.env.NEXT_PUBLIC_ENABLE_PREVIEW === "true";
    const previewModeCookie = request.cookies.get("preview-mode");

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
  // PRE-AUTH LEGACY ROUTE REDIRECTS (public paths, no auth needed)
  // ============================================================================
  for (const [oldPrefix, newPrefix] of Object.entries(PRE_AUTH_LEGACY_REDIRECTS)) {
    if (pathname === oldPrefix || pathname.startsWith(`${oldPrefix}/`)) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = pathname.replace(oldPrefix, newPrefix);
      return NextResponse.redirect(redirectUrl, { status: 308 }); // 308 Permanent Redirect
    }
  }

  const { userId } = await auth();

  // ============================================================================
  // AUTHENTICATED USER ON AUTH PAGES → REDIRECT TO /TRACKERS
  // ============================================================================
  // Authenticated users shouldn't see landing/login/signup pages.
  if (userId && isAuthRedirectRoute(request)) {
    const redirectUrl = request.nextUrl.clone();
    // Check onboarding cookie to determine redirect destination
    const hasOnboarded =
      request.cookies.get("onboarding-complete")?.value === "true";
    redirectUrl.pathname = hasOnboarded ? "/briefs" : "/onboarding";
    return NextResponse.redirect(redirectUrl);
  }

  // ============================================================================
  // ONBOARDING GUARD FOR PROTECTED ROUTES
  // ============================================================================
  // Authenticated users who haven't completed onboarding are redirected to
  // /onboarding. The /onboarding route itself is excluded to prevent an
  // infinite redirect loop.
  if (userId && isProtectedRoute(request)) {
    const isOnboarding = pathname.startsWith("/onboarding");
    if (!isOnboarding) {
      const hasOnboarded =
        request.cookies.get("onboarding-complete")?.value === "true";
      if (!hasOnboarded) {
        const onboardingUrl = request.nextUrl.clone();
        onboardingUrl.pathname = "/onboarding";
        return NextResponse.redirect(onboardingUrl);
      }
    }
  }

  // ============================================================================
  // PROTECTED ROUTES REQUIRE AUTH
  // ============================================================================
  // Redirect unauthenticated users to sign-in with redirect_url
  if (!userId && isProtectedRoute(request)) {
    const signInUrl = request.nextUrl.clone();
    signInUrl.pathname = "/sign-in";
    signInUrl.searchParams.set("redirect_url", pathname);
    return NextResponse.redirect(signInUrl);
  }

  // ============================================================================
  // POST-AUTH LEGACY ROUTE REDIRECTS (protected paths, auth already checked)
  // ============================================================================
  // These run after auth/onboarding guards so authenticated users are properly
  // redirected to onboarding before being sent to the new route.
  for (const [oldPrefix, newPrefix] of Object.entries(POST_AUTH_LEGACY_REDIRECTS)) {
    if (pathname === oldPrefix || pathname.startsWith(`${oldPrefix}/`)) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = pathname.replace(oldPrefix, newPrefix);
      return NextResponse.redirect(redirectUrl, { status: 308 }); // 308 Permanent Redirect
    }
  }

  // ============================================================================
  // ANONYMOUS SESSION FOR UNAUTHENTICATED USERS
  // ============================================================================
  // Create anonymous session for unauthenticated users (non-auth pages)
  if (!userId) {
    const response = NextResponse.next();
    ensureAnonSessionCookie(request, response);
    return response;
  }

  return NextResponse.next();
});

/**
 * Proxy matcher configuration
 *
 * Runs proxy only for paths that need it.
 * Excludes static assets and internal Next.js routes for performance.
 *
 * Matcher patterns:
 * - Runs on: /feed, /trackers, /settings, etc.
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
