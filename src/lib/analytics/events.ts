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
  TRACKERS_PAGE_VIEWED: "trackers_page_viewed",
  DIGEST_OPENED_FROM_TRACKERS: "digest_opened_from_trackers",
  TRACKER_SCHEDULE_CHANGED: "tracker_schedule_changed",
  TRACKER_DELETED: "tracker_deleted",
  TRACKER_UNFOLLOWED_FROM_TRACKERS: "tracker_unfollowed_from_trackers",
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
  source: "detail_page" | "followed_list" | "explore_card";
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

/**
 * Trackers page viewed event properties
 */
export interface TrackersPageViewedProperties {
  /** Internal user ID (UUID) */
  user_id: string;
  /** Number of custom trackers user owns */
  custom_tracker_count: number;
  /** Number of curated trackers user is following */
  followed_tracker_count: number;
  /** User's subscription tier */
  subscription_tier: string;
  /** Number of daily slots used */
  daily_slots_used: number;
  /** Number of weekly slots used */
  weekly_slots_used: number;
  /** Flex credits remaining */
  credits_remaining: number;
}

/**
 * Digest opened from trackers event properties
 */
export interface DigestOpenedFromTrackersProperties {
  /** Internal tracker ID (UUID) */
  tracker_id: string;
  /** Internal digest ID (UUID) */
  digest_id: string;
  /** Whether tracker is curated or custom */
  tracker_type: "custom" | "curated";
  /** Unread development count */
  unread_count: number;
  /** Generation cadence of the tracker */
  cadence: "daily" | "weekly" | "manual";
}

/**
 * Tracker schedule changed event properties
 */
export interface TrackerScheduleChangedProperties {
  /** Internal tracker ID (UUID) */
  tracker_id: string;
  /** Previous cadence */
  previous_cadence: "daily" | "weekly" | "manual";
  /** New cadence */
  new_cadence: "daily" | "weekly" | "manual";
  /** Source of the change */
  source: "trackers_page" | "tracker_detail";
}

/**
 * Tracker deleted event properties
 */
export interface TrackerDeletedProperties {
  /** Internal tracker ID (UUID) */
  tracker_id: string;
  /** Tracker cadence */
  cadence: "daily" | "weekly" | "manual";
  /** Whether tracker had any digests */
  had_digests: boolean;
  /** Source of the deletion */
  source: "trackers_page" | "tracker_detail";
}

/**
 * Tracker unfollowed from trackers page event properties
 */
export interface TrackerUnfollowedFromTrackersProperties {
  /** Internal tracker ID (UUID) */
  tracker_id: string;
  /** Tracker title (curated, not user-generated) */
  tracker_title: string;
  /** Template category */
  category: string;
}

/**
 * Track trackers page view
 *
 * Call this when the trackers page is loaded and data is fetched.
 *
 * @example
 * ```ts
 * // In TrackersContent component after data fetch
 * trackTrackersPageViewed({
 *   user_id: data.profile.user_id,
 *   custom_tracker_count: data.user_trackers.length,
 *   followed_tracker_count: data.followed_curated_trackers.length,
 *   subscription_tier: data.profile.subscription_tier,
 *   daily_slots_used: data.slot_usage.daily,
 *   weekly_slots_used: data.slot_usage.weekly,
 *   credits_remaining: data.profile.credits_remaining,
 * });
 * ```
 */
export function trackTrackersPageViewed(
  properties: TrackersPageViewedProperties
): void {
  trackEvent(AnalyticsEvent.TRACKERS_PAGE_VIEWED, properties as unknown as Record<string, unknown>);
}

/**
 * Track digest opened from trackers page
 *
 * Call this when a user clicks "View Latest Brief" or "View New Updates" from the trackers page.
 *
 * @example
 * ```ts
 * // In StatusTrackerCard when user clicks view digest button
 * trackDigestOpenedFromTrackers({
 *   tracker_id: tracker.id,
 *   digest_id: tracker.last_digest_id,
 *   tracker_type: tracker.owner_user_id ? "custom" : "curated",
 *   unread_count: tracker.unread_development_count,
 *   cadence: tracker.cadence,
 * });
 * ```
 */
export function trackDigestOpenedFromTrackers(
  properties: DigestOpenedFromTrackersProperties
): void {
  trackEvent(AnalyticsEvent.DIGEST_OPENED_FROM_TRACKERS, properties as unknown as Record<string, unknown>);
}

/**
 * Track tracker schedule change
 *
 * Call this after successfully changing a tracker's schedule.
 *
 * @example
 * ```ts
 * // In TrackersContent after successful schedule change
 * trackTrackerScheduleChanged({
 *   tracker_id: tracker.id,
 *   previous_cadence: tracker.cadence,
 *   new_cadence: newCadence,
 *   source: "trackers_page",
 * });
 * ```
 */
export function trackTrackerScheduleChanged(
  properties: TrackerScheduleChangedProperties
): void {
  trackEvent(AnalyticsEvent.TRACKER_SCHEDULE_CHANGED, properties as unknown as Record<string, unknown>);
}

/**
 * Track tracker deletion
 *
 * Call this after successfully deleting a tracker.
 *
 * @example
 * ```ts
 * // In TrackersContent after successful deletion
 * trackTrackerDeleted({
 *   tracker_id: tracker.id,
 *   cadence: tracker.cadence,
 *   had_digests: !!tracker.last_digest_id,
 *   source: "trackers_page",
 * });
 * ```
 */
export function trackTrackerDeleted(
  properties: TrackerDeletedProperties
): void {
  trackEvent(AnalyticsEvent.TRACKER_DELETED, properties as unknown as Record<string, unknown>);
}

/**
 * Track tracker unfollow from trackers page
 *
 * Call this after successfully unfollowing a curated tracker from the trackers page.
 *
 * @example
 * ```ts
 * // In TrackersContent after successful unfollow
 * trackTrackerUnfollowedFromTrackers({
 *   tracker_id: tracker.id,
 *   tracker_title: tracker.title,
 *   category: tracker.template_category ?? "Uncategorized",
 * });
 * ```
 */
export function trackTrackerUnfollowedFromTrackers(
  properties: TrackerUnfollowedFromTrackersProperties
): void {
  trackEvent(AnalyticsEvent.TRACKER_UNFOLLOWED_FROM_TRACKERS, properties as unknown as Record<string, unknown>);
}
