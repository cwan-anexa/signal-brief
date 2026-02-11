import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Preview System Middleware
 *
 * Routes requests to preview pages when preview mode is enabled.
 * Provides automatic fallback to production pages if preview doesn't exist.
 *
 * PRODUCTION SAFETY:
 * - Only active in development (checks NODE_ENV)
 * - Always returns NextResponse.next() in production
 * - No side effects or API calls
 *
 * HOW IT WORKS:
 * 1. Checks if preview mode is enabled (via "preview-mode" cookie)
 * 2. If enabled and route is in PREVIEW_ROUTES, rewrites to /preview/[route]
 * 3. If preview page doesn't exist, automatically falls back to production
 * 4. Only active in development mode
 *
 * EXAMPLE:
 * - Preview mode ON + /feed → rewrites to /preview/feed/page.tsx
 * - Preview mode OFF + /feed → serves /feed/page.tsx (production)
 * - Preview mode ON + /development → serves /development/page.tsx (no preview, fallback)
 */

/**
 * Routes that have full page preview versions
 *
 * Only add routes where a corresponding preview page exists:
 * - /feed → src/app/(app)/preview/feed/page.tsx
 * - /onboarding → src/app/(app)/preview/onboarding/page.tsx
 *
 * Routes NOT in this list will use component-level previews (PreviewResolver)
 */
const PREVIEW_ROUTES: string[] = [
  "/feed", // Has preview page
  // Add more routes as you create preview pages
  // "/onboarding",
  // "/story",
];

/**
 * Middleware function for preview routing
 *
 * This middleware is production-safe and will always return NextResponse.next()
 * when NODE_ENV is not "development".
 */
export function middleware(request: NextRequest): NextResponse {
  // PRODUCTION SAFETY: Skip all preview logic in production
  // This check happens at runtime, not build time
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.next();
  }

  // Check if preview system is enabled via environment variable
  if (process.env.NEXT_PUBLIC_ENABLE_PREVIEW !== "true") {
    return NextResponse.next();
  }

  // Check if preview mode is enabled via cookie
  const previewModeCookie = request.cookies.get("preview-mode");
  if (!previewModeCookie || previewModeCookie.value !== "true") {
    return NextResponse.next();
  }

  const pathname = request.nextUrl.pathname;

  // Don't rewrite if already on a preview route
  if (pathname.startsWith("/preview/")) {
    return NextResponse.next();
  }

  // Check if this route has a preview version
  const shouldUsePreview = PREVIEW_ROUTES.some((route) => {
    // Exact match or starts with route + /
    return pathname === route || pathname.startsWith(`${route}/`);
  });

  if (shouldUsePreview) {
    // Rewrite to preview version
    const url = request.nextUrl.clone();
    url.pathname = `/preview${pathname}`;

    // Log only in development
    if (process.env.NODE_ENV === "development") {
      console.log(
        `[Preview Middleware] Rewriting ${pathname} → ${url.pathname}`
      );
    }

    return NextResponse.rewrite(url);
  }

  // Not in PREVIEW_ROUTES - serve production page
  // (Can still use component-level PreviewResolver)
  return NextResponse.next();
}

/**
 * Middleware configuration
 *
 * Matcher determines which routes run the middleware.
 * We exclude API routes, static files, and Next.js internals.
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};
