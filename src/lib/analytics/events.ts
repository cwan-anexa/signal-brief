/**
 * Typed analytics event helpers
 *
 * Type-safe wrappers for PostHog events.
 * All events follow privacy-first principles: no PII, only internal IDs.
 */

import { trackEvent } from "./posthog";

/**
 * Event names
 *
 * Use const enum for zero-cost type safety and autocomplete.
 */
export const AnalyticsEvent = {
  BRIEF_GENERATED: "brief_generated",
  SHARE_CREATED: "share_created",
} as const;

export type AnalyticsEventName =
  (typeof AnalyticsEvent)[keyof typeof AnalyticsEvent];

/**
 * Brief generation event properties
 */
export interface BriefGeneratedProperties {
  /** Internal tracker ID (UUID) */
  tracker_id: string;
  /** Internal digest ID (UUID) */
  digest_id: string;
  /** Number of stories in the digest */
  story_count: number;
  /** User's locale (e.g., "en-US", "zh-TW") */
  locale: string;
  /** Timeframe (e.g., "24h", "7d") */
  timeframe: string;
  /** Number of news sources used */
  source_count: number;
}

/**
 * Share creation event properties
 */
export interface ShareCreatedProperties {
  /** Internal digest ID (UUID) */
  digest_id: string;
  /** Share token (hashed, not full URL) */
  share_token: string;
  /** Number of stories in the shared digest */
  story_count: number;
}

/**
 * Track brief generation
 *
 * Call this after a digest is successfully generated and saved to database.
 *
 * @example
 * ```ts
 * // In digest generation API route or component
 * trackBriefGenerated({
 *   tracker_id: tracker.id,
 *   digest_id: digest.id,
 *   story_count: digest.stories.length,
 *   locale: tracker.locale,
 *   timeframe: tracker.timeframe,
 *   source_count: digest.sources.length,
 * });
 * ```
 */
export function trackBriefGenerated(
  properties: BriefGeneratedProperties
): void {
  trackEvent(AnalyticsEvent.BRIEF_GENERATED, properties as unknown as Record<string, unknown>);
}

/**
 * Track share creation
 *
 * Call this after a share link is successfully created.
 *
 * @example
 * ```ts
 * // After successful share creation
 * trackShareCreated({
 *   digest_id: digest.id,
 *   share_token: shareToken,
 *   story_count: digest.stories.length,
 * });
 * ```
 */
export function trackShareCreated(properties: ShareCreatedProperties): void {
  trackEvent(AnalyticsEvent.SHARE_CREATED, properties as unknown as Record<string, unknown>);
}
