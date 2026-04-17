/**
 * Type-Safe Route Builders
 *
 * Use these instead of hardcoded route strings.
 * Example: routes.signIn() instead of "/sign-in"
 */
import { ROUTES } from "./constants";

// ── Marketing Routes ──

export function home(): string {
  return ROUTES.HOME;
}

export function pricing(): string {
  return ROUTES.PRICING;
}

export function contact(): string {
  return ROUTES.CONTACT;
}

export function privacy(): string {
  return ROUTES.PRIVACY;
}

export function terms(): string {
  return ROUTES.TERMS;
}

// ── Auth Routes (Clerk) ──

export function signIn(): string {
  return ROUTES.SIGN_IN;
}

export function signInWithNext(nextPath: string): string {
  return `${ROUTES.SIGN_IN}?redirect_url=${encodeURIComponent(nextPath)}`;
}

export function signUp(): string {
  return ROUTES.SIGN_UP;
}

export function signUpWithNext(nextPath: string): string {
  return `${ROUTES.SIGN_UP}?redirect_url=${encodeURIComponent(nextPath)}`;
}

export function signUpWithDescription(description: string): string {
  return `${ROUTES.SIGN_UP}?description=${encodeURIComponent(description)}`;
}

// Backwards compatibility aliases
export function login(): string {
  return ROUTES.SIGN_IN;
}

export function loginWithNext(nextPath: string): string {
  return `${ROUTES.SIGN_IN}?redirect_url=${encodeURIComponent(nextPath)}`;
}

export function signup(): string {
  return ROUTES.SIGN_UP;
}

export function signupWithNext(nextPath: string): string {
  return `${ROUTES.SIGN_UP}?redirect_url=${encodeURIComponent(nextPath)}`;
}

export function signupWithDescription(description: string): string {
  return `${ROUTES.SIGN_UP}?description=${encodeURIComponent(description)}`;
}

// ── Protected App Routes ──

export function briefs(): string {
  return ROUTES.BRIEFS;
}

export function briefCreate(): string {
  return ROUTES.BRIEF_CREATE;
}

export function brief(id: string): string {
  return `${ROUTES.BRIEF}/${id}`;
}

export function briefEdit(id: string): string {
  return `${ROUTES.BRIEF}/${id}/edit`;
}

export function signal(id: string): string {
  return `${ROUTES.SIGNAL}/${id}`;
}

export function signalChat(id: string): string {
  return `${ROUTES.SIGNAL}/${id}/chat`;
}

export function briefConfigDetail(id: string): string {
  return `${ROUTES.BRIEFS}/${id}`;
}

export function briefDetail(id: string): string {
  return `${ROUTES.BRIEF}/${id}`;
}

/** @deprecated Use briefs() instead */
export function trackers(): string {
  return ROUTES.TRACKERS;
}

/** @deprecated Use briefConfigDetail() instead */
export function trackerDetail(id: string): string {
  return `${ROUTES.TRACKERS}/${id}`;
}

/** @deprecated Use briefCreate() instead */
export function trackerCreate(): string {
  return ROUTES.TRACKER_CREATE;
}

export function onboarding(): string {
  return ROUTES.ONBOARDING;
}

export function settings(): string {
  return ROUTES.SETTINGS;
}

export function explore(): string {
  return ROUTES.EXPLORE;
}

export function exploreDetail(id: string): string {
  return `${ROUTES.EXPLORE}/${id}`;
}

export function feed(): string {
  return ROUTES.FEED;
}

// ── Dynamic Routes ──

/** @deprecated Use signal() instead */
export function development(id: string): string {
  return `${ROUTES.DEVELOPMENT}/${id}`;
}

/** @deprecated Use signal() instead */
export function developmentWithDigest(id: string, digestId: string): string {
  return `${ROUTES.DEVELOPMENT}/${id}?digestId=${encodeURIComponent(digestId)}`;
}

/** @deprecated Use signalChat() instead */
export function developmentChat(id: string): string {
  return `${ROUTES.DEVELOPMENT}/${id}/chat`;
}

export function watch(id: string): string {
  return `${ROUTES.WATCH}/${id}`;
}

export function watchEdit(id: string): string {
  return `${ROUTES.WATCH}/${id}/edit`;
}

/** @deprecated Use briefCreate() instead */
export function watchCreate(): string {
  return ROUTES.WATCH_CREATE;
}

/** @deprecated Use brief() instead */
export function digest(id: string): string {
  return `${ROUTES.DIGEST}/${id}`;
}

/**
 * Namespace object for convenient dot-notation access.
 * Usage: routes.signIn(), routes.brief(id)
 */
export const routes = {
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
  login, // backwards compatibility
  loginWithNext, // backwards compatibility
  signup, // backwards compatibility
  signupWithNext, // backwards compatibility
  signupWithDescription, // backwards compatibility
  briefs,
  briefCreate,
  brief,
  briefEdit,
  briefConfigDetail,
  briefDetail,
  signal,
  signalChat,
  trackers, // backwards compatibility
  trackerDetail, // backwards compatibility
  trackerCreate, // backwards compatibility
  onboarding,
  settings,
  explore,
  exploreDetail,
  feed,
  development, // backwards compatibility
  developmentWithDigest, // backwards compatibility
  developmentChat, // backwards compatibility
  watch,
  watchEdit,
  watchCreate, // backwards compatibility
  digest, // backwards compatibility
} as const;
