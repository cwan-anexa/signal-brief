/**
 * Centralized Route Constants
 * Single source of truth for all app routes and classifications.
 */

/** All app route paths */
export const ROUTES = {
  // Marketing
  HOME: "/",
  PRICING: "/pricing",
  CONTACT: "/contact",
  PRIVACY: "/privacy",
  TERMS: "/terms",

  // Auth (Clerk)
  SIGN_IN: "/sign-in",
  SIGN_UP: "/sign-up",

  // Protected app pages
  TRACKERS: "/trackers",
  ONBOARDING: "/onboarding",
  SETTINGS: "/settings",
  EXPLORE: "/explore",
  FEED: "/feed",
  TRACKER_CREATE: "/tracker/create", // Legacy - use WATCH_CREATE instead
  WATCH_CREATE: "/watch/create",

  // Dynamic route prefixes (used with builder functions)
  DEVELOPMENT: "/development",
  WATCH: "/watch",
  DIGEST: "/digest",
} as const;

/** Route groups for classification */
export const ROUTE_GROUPS = {
  /** Marketing/public pages */
  marketing: [ROUTES.HOME, ROUTES.PRICING, ROUTES.CONTACT, ROUTES.PRIVACY, ROUTES.TERMS] as readonly string[],

  /** Auth pages */
  auth: [ROUTES.SIGN_IN, ROUTES.SIGN_UP] as readonly string[],

  /** Protected pages requiring authentication */
  protected: [
    ROUTES.TRACKERS, ROUTES.ONBOARDING, ROUTES.SETTINGS, ROUTES.EXPLORE,
    ROUTES.FEED, ROUTES.WATCH_CREATE, ROUTES.DEVELOPMENT, ROUTES.WATCH, ROUTES.DIGEST,
  ] as readonly string[],

  /** Pages where authenticated users should be redirected away */
  authRedirect: [ROUTES.HOME, ROUTES.SIGN_IN, ROUTES.SIGN_UP] as readonly string[],
} as const;

/** Legacy route mappings (old path → new path prefix) */
export const LEGACY_REDIRECTS: Record<string, string> = {
  "/story": ROUTES.DEVELOPMENT,
  "/tracker/create": ROUTES.WATCH_CREATE,
};

/** Cookie name for onboarding completion tracking */
export const ONBOARDING_COOKIE_NAME = "onboarding-complete";
