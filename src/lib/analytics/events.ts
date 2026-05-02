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
  CURATED_BRIEF_VIEWED: "curated_brief_viewed",
  BRIEF_FOLLOWED: "brief_followed",
  BRIEF_UNFOLLOWED: "brief_unfollowed",
  BRIEF_CLONED: "brief_cloned",
  BRIEFS_PAGE_VIEWED: "briefs_page_viewed",
  BRIEF_DELIVERY_OPENED: "brief_delivery_opened",
  BRIEF_SCHEDULE_CHANGED: "brief_schedule_changed",
  BRIEF_DELETED: "brief_deleted",
  BRIEF_UNFOLLOWED_FROM_BRIEFS: "brief_unfollowed_from_briefs",
} as const;

export type AnalyticsEventName =
  (typeof AnalyticsEvent)[keyof typeof AnalyticsEvent];

/**
 * Brief generation event properties
 */
export interface BriefGeneratedProperties {
  /** Internal brief ID (UUID) */
  brief_id: string;
  /** Internal brief delivery ID (UUID) */
  brief_delivery_id: string;
  /** Number of stories in the delivery */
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
  /** Internal brief delivery ID (UUID) */
  brief_delivery_id: string;
  /** Share token (hashed, not full URL) */
  share_token: string;
  /** Number of stories in the shared delivery */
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
  /** Number of briefs user is following */
  followed_count: number;
}

/**
 * Curated brief viewed event properties
 */
export interface CuratedBriefViewedProperties {
  /** Internal brief ID (UUID) */
  brief_id: string;
  /** Brief title (curated, not user-generated) */
  brief_title: string;
  /** Template category (e.g., "Technology", "Finance") */
  category: string;
  /** Whether user is following this brief */
  is_followed: boolean;
  /** Whether brief has at least one delivery */
  has_digest: boolean;
}

/**
 * Brief follow/unfollow event properties
 */
export interface BriefFollowedProperties {
  /** Internal brief ID (UUID) */
  brief_id: string;
  /** Brief title (curated, not user-generated) */
  brief_title: string;
  /** Template category (e.g., "Technology", "Finance") */
  category: string;
  /** Source of the follow action */
  source: "detail_page" | "followed_list" | "explore_card";
}

/**
 * Brief cloned event properties
 */
export interface BriefClonedProperties {
  /** Internal source brief ID (UUID) */
  brief_id: string;
  /** Brief title (curated, not user-generated) */
  brief_title: string;
  /** Template category (e.g., "Technology", "Finance") */
  category: string;
  /** Schedule selected for cloned brief */
  schedule: "daily" | "weekly" | "manual";
  /** Whether user customized title */
  customized_title: boolean;
  /** Whether user customized topics */
  customized_topics: boolean;
  /** Whether user replaced an existing brief */
  is_replacement: boolean;
}

/**
 * Track brief generation
 */
export function trackBriefGenerated(
  properties: BriefGeneratedProperties,
): void {
  trackEvent(
    AnalyticsEvent.BRIEF_GENERATED,
    properties as unknown as Record<string, unknown>,
  );
}

/**
 * Track share creation
 */
export function trackShareCreated(properties: ShareCreatedProperties): void {
  trackEvent(
    AnalyticsEvent.SHARE_CREATED,
    properties as unknown as Record<string, unknown>,
  );
}

/**
 * Track explore page view
 */
export function trackExplorePageViewed(
  properties: ExplorePageViewedProperties,
): void {
  trackEvent(
    AnalyticsEvent.EXPLORE_PAGE_VIEWED,
    properties as unknown as Record<string, unknown>,
  );
}

/**
 * Track curated brief view
 */
export function trackCuratedBriefViewed(
  properties: CuratedBriefViewedProperties,
): void {
  trackEvent(
    AnalyticsEvent.CURATED_BRIEF_VIEWED,
    properties as unknown as Record<string, unknown>,
  );
}

/**
 * Track brief follow
 */
export function trackBriefFollowed(properties: BriefFollowedProperties): void {
  trackEvent(
    AnalyticsEvent.BRIEF_FOLLOWED,
    properties as unknown as Record<string, unknown>,
  );
}

/**
 * Track brief unfollow
 */
export function trackBriefUnfollowed(
  properties: BriefFollowedProperties,
): void {
  trackEvent(
    AnalyticsEvent.BRIEF_UNFOLLOWED,
    properties as unknown as Record<string, unknown>,
  );
}

/**
 * Track brief clone
 */
export function trackBriefCloned(properties: BriefClonedProperties): void {
  trackEvent(
    AnalyticsEvent.BRIEF_CLONED,
    properties as unknown as Record<string, unknown>,
  );
}

/**
 * Briefs page viewed event properties
 */
export interface BriefsPageViewedProperties {
  /** Internal user ID (UUID) */
  user_id: string;
  /** Number of custom briefs user owns */
  custom_brief_count: number;
  /** Number of curated briefs user is following */
  followed_brief_count: number;
  /** User's subscription tier */
  subscription_tier: string;
  /** Number of daily slots used (always 0 in v3.1) */
  daily_slots_used: number;
  /** Number of weekly slots used */
  weekly_slots_used: number;
  /** Flex credits remaining */
  credits_remaining: number;
}

/**
 * Brief delivery opened event properties
 */
export interface BriefDeliveryOpenedProperties {
  /** Internal brief ID (UUID) */
  brief_id: string;
  /** Internal brief delivery ID (UUID) */
  brief_delivery_id: string;
  /** Whether brief is curated or custom */
  brief_type: "custom" | "curated";
  /** Unread signal count */
  unread_count: number;
  /** Generation cadence of the brief */
  cadence: "daily" | "weekly" | "manual";
}

/**
 * Brief schedule changed event properties
 */
export interface BriefScheduleChangedProperties {
  /** Internal brief ID (UUID) */
  brief_id: string;
  /** Previous cadence */
  previous_cadence: "daily" | "weekly" | "manual";
  /** New cadence */
  new_cadence: "daily" | "weekly" | "manual";
  /** Source of the change */
  source: "trackers_page" | "tracker_detail";
}

/**
 * Brief deleted event properties
 */
export interface BriefDeletedProperties {
  /** Internal brief ID (UUID) */
  brief_id: string;
  /** Brief cadence */
  cadence: "daily" | "weekly" | "manual";
  /** Whether brief had any deliveries */
  had_digests: boolean;
  /** Source of the deletion */
  source: "trackers_page" | "tracker_detail";
}

/**
 * Brief unfollowed from briefs page event properties
 */
export interface BriefUnfollowedFromBriefsProperties {
  /** Internal brief ID (UUID) */
  brief_id: string;
  /** Brief title (curated, not user-generated) */
  brief_title: string;
  /** Template category */
  category: string;
}

/**
 * Track briefs page view
 */
export function trackBriefsPageViewed(
  properties: BriefsPageViewedProperties,
): void {
  trackEvent(
    AnalyticsEvent.BRIEFS_PAGE_VIEWED,
    properties as unknown as Record<string, unknown>,
  );
}

/**
 * Track brief delivery opened
 */
export function trackBriefDeliveryOpened(
  properties: BriefDeliveryOpenedProperties,
): void {
  trackEvent(
    AnalyticsEvent.BRIEF_DELIVERY_OPENED,
    properties as unknown as Record<string, unknown>,
  );
}

/**
 * Track brief schedule change
 */
export function trackBriefScheduleChanged(
  properties: BriefScheduleChangedProperties,
): void {
  trackEvent(
    AnalyticsEvent.BRIEF_SCHEDULE_CHANGED,
    properties as unknown as Record<string, unknown>,
  );
}

/**
 * Track brief deletion
 */
export function trackBriefDeleted(properties: BriefDeletedProperties): void {
  trackEvent(
    AnalyticsEvent.BRIEF_DELETED,
    properties as unknown as Record<string, unknown>,
  );
}

/**
 * Track brief unfollow from briefs page
 */
export function trackBriefUnfollowedFromBriefs(
  properties: BriefUnfollowedFromBriefsProperties,
): void {
  trackEvent(
    AnalyticsEvent.BRIEF_UNFOLLOWED_FROM_BRIEFS,
    properties as unknown as Record<string, unknown>,
  );
}
