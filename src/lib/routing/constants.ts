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

  // Auth
  LOGIN: "/login",
  SIGNUP: "/signup",
  FORGOT_PASSWORD: "/forgot-password",
  RESET_PASSWORD: "/reset-password",
  AUTH_CALLBACK: "/auth/callback",

  // Protected app pages
  TRACKERS: "/trackers",
  ONBOARDING: "/onboarding",
  SETTINGS: "/settings",
  EXPLORE: "/explore",
  FEED: "/feed",
  TRACKER_CREATE: "/tracker/create",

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
  auth: [ROUTES.LOGIN, ROUTES.SIGNUP, ROUTES.FORGOT_PASSWORD, ROUTES.RESET_PASSWORD] as readonly string[],

  /** Protected pages requiring authentication */
  protected: [
    ROUTES.TRACKERS, ROUTES.ONBOARDING, ROUTES.SETTINGS, ROUTES.EXPLORE,
    ROUTES.FEED, ROUTES.TRACKER_CREATE, ROUTES.DEVELOPMENT, ROUTES.WATCH, ROUTES.DIGEST,
  ] as readonly string[],

  /** Pages where authenticated users should be redirected away */
  authRedirect: [ROUTES.HOME, ROUTES.LOGIN, ROUTES.SIGNUP] as readonly string[],
} as const;

/** Legacy route mappings (old path → new path prefix) */
export const LEGACY_REDIRECTS: Record<string, string> = {
  "/story": ROUTES.DEVELOPMENT,
};

/** Cookie name for onboarding completion tracking */
export const ONBOARDING_COOKIE_NAME = "onboarding-complete";
