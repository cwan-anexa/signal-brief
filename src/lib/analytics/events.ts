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
  EXPLORE_PAGE_VIEWED: "explore_page_viewed",
  CURATED_TRACKER_VIEWED: "curated_tracker_viewed",
  TRACKER_FOLLOWED: "tracker_followed",
  TRACKER_UNFOLLOWED: "tracker_unfollowed",
  TRACKER_CLONED: "tracker_cloned",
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
 * Explore page viewed event properties
 */
export interface ExplorePageViewedProperties {
  /** Internal user ID (UUID) - undefined if not authenticated */
  user_id?: string;
  /** Whether user is authenticated */
  is_authenticated: boolean;
  /** Number of trackers user is following */
  followed_count: number;
}

/**
 * Curated tracker viewed event properties
 */
export interface CuratedTrackerViewedProperties {
  /** Internal tracker ID (UUID) */
  tracker_id: string;
  /** Tracker title (curated, not user-generated) */
  tracker_title: string;
  /** Template category (e.g., "Technology", "Finance") */
  category: string;
  /** Whether user is following this tracker */
  is_followed: boolean;
  /** Whether tracker has at least one digest */
  has_digest: boolean;
}

/**
 * Tracker follow/unfollow event properties
 */
export interface TrackerFollowProperties {
  /** Internal tracker ID (UUID) */
  tracker_id: string;
  /** Tracker title (curated, not user-generated) */
  tracker_title: string;
  /** Template category (e.g., "Technology", "Finance") */
  category: string;
  /** Source of the follow action */
  source: "detail_page" | "followed_list";
}

/**
 * Tracker cloned event properties
 */
export interface TrackerClonedProperties {
  /** Internal source tracker ID (UUID) */
  tracker_id: string;
  /** Tracker title (curated, not user-generated) */
  tracker_title: string;
  /** Template category (e.g., "Technology", "Finance") */
  category: string;
  /** Schedule selected for cloned tracker */
  schedule: "daily" | "weekly" | "manual";
  /** Whether user customized title */
  customized_title: boolean;
  /** Whether user customized topics */
  customized_topics: boolean;
  /** Whether user replaced an existing tracker */
  is_replacement: boolean;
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

/**
 * Track explore page view
 *
 * Call this when the explore page is loaded.
 *
 * @example
 * ```ts
 * // In ExploreContent component after data fetch
 * trackExplorePageViewed({
 *   user_id: user?.id,
 *   is_authenticated: !!user,
 *   followed_count: followedTrackers.length,
 * });
 * ```
 */
export function trackExplorePageViewed(
  properties: ExplorePageViewedProperties
): void {
  trackEvent(AnalyticsEvent.EXPLORE_PAGE_VIEWED, properties as unknown as Record<string, unknown>);
}

/**
 * Track curated tracker view
 *
 * Call this when a user views a curated tracker detail page.
 *
 * @example
 * ```ts
 * // In CuratedTrackerDetail component after data fetch
 * trackCuratedTrackerViewed({
 *   tracker_id: tracker.id,
 *   tracker_title: tracker.title,
 *   category: tracker.template_category ?? "Uncategorized",
 *   is_followed: isFollowing,
 *   has_digest: !!latestDigest,
 * });
 * ```
 */
export function trackCuratedTrackerViewed(
  properties: CuratedTrackerViewedProperties
): void {
  trackEvent(AnalyticsEvent.CURATED_TRACKER_VIEWED, properties as unknown as Record<string, unknown>);
}

/**
 * Track tracker follow
 *
 * Call this after successfully following a curated tracker.
 *
 * @example
 * ```ts
 * // In FollowButton component after successful follow
 * trackTrackerFollowed({
 *   tracker_id: tracker.id,
 *   tracker_title: tracker.title,
 *   category: tracker.template_category ?? "Uncategorized",
 *   source: "detail_page",
 * });
 * ```
 */
export function trackTrackerFollowed(
  properties: TrackerFollowProperties
): void {
  trackEvent(AnalyticsEvent.TRACKER_FOLLOWED, properties as unknown as Record<string, unknown>);
}

/**
 * Track tracker unfollow
 *
 * Call this after successfully unfollowing a curated tracker.
 *
 * @example
 * ```ts
 * // In FollowButton component after successful unfollow
 * trackTrackerUnfollowed({
 *   tracker_id: tracker.id,
 *   tracker_title: tracker.title,
 *   category: tracker.template_category ?? "Uncategorized",
 *   source: "detail_page",
 * });
 * ```
 */
export function trackTrackerUnfollowed(
  properties: TrackerFollowProperties
): void {
  trackEvent(AnalyticsEvent.TRACKER_UNFOLLOWED, properties as unknown as Record<string, unknown>);
}

/**
 * Track tracker clone
 *
 * Call this after successfully cloning a curated tracker.
 *
 * @example
 * ```ts
 * // In CloneTrackerModal after successful clone
 * trackTrackerCloned({
 *   tracker_id: tracker.id,
 *   tracker_title: tracker.title,
 *   category: tracker.template_category ?? "Uncategorized",
 *   schedule: clonedTracker.schedule,
 *   customized_title: title !== tracker.title,
 *   customized_topics: topics !== defaultTopics,
 *   is_replacement: !!replaceTrackerId,
 * });
 * ```
 */
export function trackTrackerCloned(
  properties: TrackerClonedProperties
): void {
  trackEvent(AnalyticsEvent.TRACKER_CLONED, properties as unknown as Record<string, unknown>);
}
