/**
 * Analytics library - Public API
 *
 * Centralized product analytics using PostHog.
 * Provides type-safe event tracking with privacy-first design.
 *
 * @example
 * ```tsx
 * // In root layout (client component)
 * import { initPostHog, identifyUser } from "@/lib/analytics";
 *
 * useEffect(() => {
 *   initPostHog();
 *   if (user) {
 *     identifyUser(user.id, {
 *       subscription_tier: user.subscription_tier,
 *       locale: user.locale,
 *     });
 *   }
 * }, [user]);
 *
 * // In feature components
 * import { trackBriefGenerated } from "@/lib/analytics";
 *
 * trackBriefGenerated({
 *   tracker_id: tracker.id,
 *   digest_id: digest.id,
 *   story_count: 5,
 *   locale: "en-US",
 *   timeframe: "24h",
 *   source_count: 10,
 * });
 * ```
 */

// Core client functions
export {
  initPostHog,
  identifyUser,
  resetUser,
  trackEvent,
  isPostHogReady,
  getAnalyticsConsent,
  setAnalyticsConsent,
  type ConsentValue,
} from "./posthog";

// Typed event helpers (preferred API)
export {
  trackBriefGenerated,
  trackShareCreated,
  trackExplorePageViewed,
  trackCuratedTrackerViewed,
  trackTrackerFollowed,
  trackTrackerUnfollowed,
  trackTrackerCloned,
  trackTrackersPageViewed,
  trackDigestOpenedFromTrackers,
  trackTrackerScheduleChanged,
  trackTrackerDeleted,
  trackTrackerUnfollowedFromTrackers,
  AnalyticsEvent,
  type AnalyticsEventName,
  type BriefGeneratedProperties,
  type ShareCreatedProperties,
  type ExplorePageViewedProperties,
  type CuratedTrackerViewedProperties,
  type TrackerFollowProperties,
  type TrackerClonedProperties,
  type TrackersPageViewedProperties,
  type DigestOpenedFromTrackersProperties,
  type TrackerScheduleChangedProperties,
  type TrackerDeletedProperties,
  type TrackerUnfollowedFromTrackersProperties,
} from "./events";
