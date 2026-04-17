/**
 * Centralized Routing Module
 *
 * Single source of truth for all app routes, navigation logic, and validation.
 *
 * @example
 * import { routes, isProtectedPath, isAllowedDestination } from "@/lib/routing";
 *
 * // Type-safe route building
 * router.push(routes.trackers());
 * redirect(routes.login());
 *
 * // Navigation decisions
 * const dest = getPostAuthDestination(hasOnboarded, next);
 *
 * // Security validation
 * if (isAllowedDestination(nextParam)) { ... }
 */

// Route constants
export {
  ROUTES,
  ROUTE_GROUPS,
  LEGACY_REDIRECTS,
  ONBOARDING_COOKIE_NAME,
} from "./constants";

// Type-safe route builders
export { routes } from "./routes";

// Individual route builders (for tree-shaking if needed)
export {
  home,
  pricing,
  contact,
  privacy,
  terms,
  signIn,
  signInWithNext,
  signUp,
  signUpWithNext,
  signUpWithDescription,
  login,
  loginWithNext,
  signup,
  signupWithNext,
  signupWithDescription, // backwards compatibility
  briefs,
  briefCreate,
  brief,
  briefEdit,
  briefConfigDetail,
  briefDetail,
  signal,
  signalChat,
  trackers,
  trackerDetail,
  trackerCreate, // backwards compatibility
  onboarding,
  settings,
  explore,
  exploreDetail,
  feed,
  development,
  developmentWithDigest,
  developmentChat, // backwards compatibility
  watch,
  watchEdit,
  watchCreate,
  digest, // backwards compatibility
} from "./routes";

// Navigation logic
export {
  isProtectedPath,
  shouldRedirectAuthenticated,
  getPostAuthDestination,
  getPostOnboardingDestination,
  setOnboardingCookie,
  clearOnboardingCookie,
  hasOnboardingCookie,
} from "./navigation";

// Validation
export { isAllowedDestination, getValidatedNext } from "./validation";

// Legacy redirects
export { getLegacyRedirect } from "./legacy";
