/**
 * Analytics library - Public API
 *
 * Centralized product analytics using PostHog.
 * Provides type-safe event tracking with privacy-first design.
 */

// Core client functions
export {
  initPostHog,
  initPostHogIfConsented,
  revokeAnalyticsConsent,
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
  trackCuratedBriefViewed,
  trackBriefFollowed,
  trackBriefUnfollowed,
  trackBriefCloned,
  trackBriefsPageViewed,
  trackBriefDeliveryOpened,
  trackBriefScheduleChanged,
  trackBriefDeleted,
  trackBriefUnfollowedFromBriefs,
  AnalyticsEvent,
  type AnalyticsEventName,
  type BriefGeneratedProperties,
  type ShareCreatedProperties,
  type ExplorePageViewedProperties,
  type CuratedBriefViewedProperties,
  type BriefFollowedProperties,
  type BriefClonedProperties,
  type BriefsPageViewedProperties,
  type BriefDeliveryOpenedProperties,
  type BriefScheduleChangedProperties,
  type BriefDeletedProperties,
  type BriefUnfollowedFromBriefsProperties,
} from "./events";
