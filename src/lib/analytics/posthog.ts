/**
 * PostHog analytics client
 *
 * Browser-only analytics client for product usage tracking.
 * Ensures SSR-safe initialization and graceful degradation.
 */

import posthog from "posthog-js";

/**
 * Initialize PostHog client
 *
 * Call this once in the browser (e.g., in root layout useEffect).
 * Safe to call multiple times - will only initialize once.
 *
 * @example
 * ```tsx
 * "use client";
 *
 * useEffect(() => {
 *   initPostHog();
 * }, []);
 * ```
 */
export function initPostHog(): void {
  // Only run in browser
  if (typeof window === "undefined") return;

  // Don't initialize if already initialized
  if (posthog.__loaded) return;

  const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const apiHost = process.env.NEXT_PUBLIC_POSTHOG_HOST;

  // Don't initialize if missing credentials
  if (!apiKey || !apiHost) {
    if (process.env.NODE_ENV === "development") {
      console.warn(
        "[PostHog] Missing NEXT_PUBLIC_POSTHOG_KEY or NEXT_PUBLIC_POSTHOG_HOST. Analytics disabled."
      );
    }
    return;
  }

  // NEXT_PUBLIC_IS_E2E is baked into the production build when set in .env.local.
  // This allows E2E tests (which run against `pnpm start`) to bypass bot detection
  // and request batching — both of which are silently active in production builds.
  const isE2E = process.env.NEXT_PUBLIC_IS_E2E === "true";
  const isDev = process.env.NODE_ENV === "development";

  posthog.init(apiKey, {
    api_host: apiHost,
    // GDPR: Don't capture until user explicitly consents
    opt_out_capturing_by_default: true,
    // Disable automatic pageview tracking - we'll track manually if needed
    capture_pageview: false,
    // Disable autocapture to avoid noise - only track intentional events
    autocapture: false,
    // Enable session recording on errors only (100% sampling for errors)
    session_recording: {
      recordCrossOriginIframes: false,
    },
    // Respect user privacy
    respect_dnt: true,
    // Mask all text and inputs by default (privacy-first)
    mask_all_text: true,
    mask_all_element_attributes: true,
    // E2E / dev: bypass headless-browser bot detection and flush events immediately
    ...((isE2E || isDev) && {
      opt_out_useragent_filter: true,
      request_batching: false,
    }),
  });

  // Expose the posthog singleton for E2E test fixtures.
  // posthog-js ESM never sets window.posthog, so fixtures must use this handle.
  if (isE2E) {
    (window as any).__posthog = posthog;
  }

  if (isDev) {
    console.log("[PostHog] Initialized successfully");
  }
}

/**
 * Identify a user for analytics
 *
 * Call this after authentication to associate events with a user.
 * Uses internal user ID (UUID) - never use email or PII.
 *
 * @param userId - Internal user ID from database
 * @param properties - Non-PII user properties (tier, locale, etc.)
 *
 * @example
 * ```ts
 * identifyUser(user.id, {
 *   subscription_tier: user.subscription_tier,
 *   locale: user.locale,
 * });
 * ```
 */
export function identifyUser(
  userId: string,
  properties?: Record<string, string | number | boolean>
): void {
  if (typeof window === "undefined") return;
  if (!posthog.__loaded) return;

  posthog.identify(userId, properties);
}

/**
 * Reset user identification
 *
 * Call this on logout to clear user context.
 */
export function resetUser(): void {
  if (typeof window === "undefined") return;
  if (!posthog.__loaded) return;

  posthog.reset();
}

/**
 * Track a custom event
 *
 * Low-level event tracking. Prefer using typed helpers from events.ts.
 *
 * @param eventName - Event name (use snake_case)
 * @param properties - Event properties (no PII!)
 *
 * @example
 * ```ts
 * trackEvent("brief_generated", {
 *   tracker_id: "uuid",
 *   story_count: 5,
 * });
 * ```
 */
export function trackEvent(
  eventName: string,
  properties?: Record<string, unknown>
): void {
  if (typeof window === "undefined") return;
  if (!posthog.__loaded) return;

  posthog.capture(eventName, properties);
}

/**
 * Check if PostHog is initialized and ready
 *
 * Useful for conditional analytics in components.
 */
export function isPostHogReady(): boolean {
  if (typeof window === "undefined") return false;
  return posthog.__loaded === true;
}

const CONSENT_KEY = "cookie-consent";

export type ConsentValue = "accepted" | "declined";

/**
 * Read cookie consent state from localStorage.
 * Returns null if user hasn't made a choice yet or localStorage is unavailable.
 */
export function getAnalyticsConsent(): ConsentValue | null {
  if (typeof window === "undefined") return null;
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    if (value === "accepted" || value === "declined") return value;
    return null;
  } catch {
    // SecurityError in strict privacy mode — no-op
    return null;
  }
}

/**
 * Initialize PostHog only if user has previously accepted analytics consent.
 * If consent is null (undecided) or "declined", PostHog never initializes — zero cookies.
 */
export function initPostHogIfConsented(): void {
  if (typeof window === "undefined") return;
  const consent = getAnalyticsConsent();
  if (consent === "accepted") {
    initPostHog();
    if (posthog.__loaded) {
      posthog.opt_in_capturing();
    }
  }
  // If null or "declined", PostHog never initializes — zero cookies
}

/**
 * Revoke analytics consent: marks consent as declined and resets PostHog state.
 */
export function revokeAnalyticsConsent(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CONSENT_KEY, "declined");
  } catch {
    // SecurityError in strict privacy mode — no-op
  }
  if (posthog.__loaded) {
    posthog.opt_out_capturing();
    posthog.reset();
  }
}

/**
 * Set cookie consent and update PostHog accordingly.
 * When accepted: initializes PostHog and opts in to capturing.
 * When declined: delegates to revokeAnalyticsConsent to clear all PostHog state.
 */
export function setAnalyticsConsent(value: ConsentValue): void {
  if (typeof window === "undefined") return;

  if (value === "declined") {
    revokeAnalyticsConsent();
    return;
  }

  // value === "accepted"
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    // SecurityError — no-op
  }
  initPostHog();
  if (posthog.__loaded) {
    posthog.opt_in_capturing();
  }
}
