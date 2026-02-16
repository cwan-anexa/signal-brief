/**
 * Type-Safe Route Builders
 *
 * Use these instead of hardcoded route strings.
 * Example: routes.login() instead of "/login"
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

// ── Auth Routes ──

export function login(): string {
  return ROUTES.LOGIN;
}

export function loginWithNext(nextPath: string): string {
  return `${ROUTES.LOGIN}?next=${encodeURIComponent(nextPath)}`;
}

export function signup(): string {
  return ROUTES.SIGNUP;
}

export function signupWithNext(nextPath: string): string {
  return `${ROUTES.SIGNUP}?next=${encodeURIComponent(nextPath)}`;
}

export function signupWithDescription(description: string): string {
  return `${ROUTES.SIGNUP}?description=${encodeURIComponent(description)}`;
}

export function forgotPassword(): string {
  return ROUTES.FORGOT_PASSWORD;
}

export function resetPassword(): string {
  return ROUTES.RESET_PASSWORD;
}

export function authCallback(): string {
  return ROUTES.AUTH_CALLBACK;
}

// ── Protected App Routes ──

export function trackers(): string {
  return ROUTES.TRACKERS;
}

export function trackerDetail(id: string): string {
  return `${ROUTES.TRACKERS}/${id}`;
}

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

export function development(id: string): string {
  return `${ROUTES.DEVELOPMENT}/${id}`;
}

export function developmentWithDigest(id: string, digestId: string): string {
  return `${ROUTES.DEVELOPMENT}/${id}?digestId=${encodeURIComponent(digestId)}`;
}

export function developmentChat(id: string): string {
  return `${ROUTES.DEVELOPMENT}/${id}/chat`;
}

export function watch(id: string): string {
  return `${ROUTES.WATCH}/${id}`;
}

export function watchEdit(id: string): string {
  return `${ROUTES.WATCH}/${id}/edit`;
}

export function digest(id: string): string {
  return `${ROUTES.DIGEST}/${id}`;
}

/**
 * Namespace object for convenient dot-notation access.
 * Usage: routes.login(), routes.development(id)
 */
export const routes = {
  home,
  pricing,
  contact,
  privacy,
  terms,
  login,
  loginWithNext,
  signup,
  signupWithNext,
  signupWithDescription,
  forgotPassword,
  resetPassword,
  authCallback,
  trackers,
  trackerDetail,
  trackerCreate,
  onboarding,
  settings,
  explore,
  exploreDetail,
  feed,
  development,
  developmentWithDigest,
  developmentChat,
  watch,
  watchEdit,
  digest,
} as const;
