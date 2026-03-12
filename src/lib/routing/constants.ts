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
  BRIEFS: "/briefs",
  ONBOARDING: "/onboarding",
  SETTINGS: "/settings",
  EXPLORE: "/explore",
  FEED: "/feed",
  TRACKER_CREATE: "/tracker/create", // Legacy - use BRIEF_CREATE instead
  BRIEF_CREATE: "/brief/create",
  WATCH_CREATE: "/watch/create", // Legacy - use BRIEF_CREATE instead

  // Dynamic route prefixes (used with builder functions)
  SIGNAL: "/signal",
  DEVELOPMENT: "/development", // Legacy - use SIGNAL instead
  WATCH: "/watch",
  BRIEF: "/brief",
  BRIEF_DELIVERY: "/brief", // Alias for BRIEF (digest detail pages)
  DIGEST: "/digest", // Legacy - use BRIEF_DELIVERY instead

  // Legacy
  TRACKERS: "/trackers", // Legacy - use BRIEFS instead
} as const;

/** Route groups for classification */
export const ROUTE_GROUPS = {
  /** Marketing/public pages */
  marketing: [ROUTES.HOME, ROUTES.PRICING, ROUTES.CONTACT, ROUTES.PRIVACY, ROUTES.TERMS] as readonly string[],

  /** Auth pages */
  auth: [ROUTES.SIGN_IN, ROUTES.SIGN_UP] as readonly string[],

  /** Protected pages requiring authentication */
  protected: [
    ROUTES.BRIEFS, ROUTES.ONBOARDING, ROUTES.SETTINGS, ROUTES.EXPLORE,
    ROUTES.FEED, ROUTES.BRIEF_CREATE, ROUTES.SIGNAL, ROUTES.WATCH, ROUTES.BRIEF,
  ] as readonly string[],

  /** Pages where authenticated users should be redirected away */
  authRedirect: [ROUTES.HOME, ROUTES.SIGN_IN, ROUTES.SIGN_UP] as readonly string[],
} as const;

/** Legacy route mappings (old path → new path prefix) */
export const LEGACY_REDIRECTS: Record<string, string> = {
  "/story": ROUTES.SIGNAL,
  "/tracker/create": ROUTES.BRIEF_CREATE,
  "/trackers": ROUTES.BRIEFS,
  "/watch/create": ROUTES.BRIEF_CREATE,
  "/digest": ROUTES.BRIEF,
  "/development": ROUTES.SIGNAL,
};

/** Cookie name for onboarding completion tracking */
export const ONBOARDING_COOKIE_NAME = "onboarding-complete";
