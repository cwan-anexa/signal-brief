/**
 * Types for the trackers page API and UI
 */

/**
 * Status information for a single tracker (user-created or curated)
 */
export interface TrackerStatus {
  id: string;
  title: string;
  description: string | null;
  is_active: boolean;

  // Cadence information
  cadence: "daily" | "weekly" | "manual" | "curated";
  next_scheduled_at: string | null; // ISO timestamp, null for manual/curated

  // Latest digest information
  last_digest_id: string | null;
  last_digest_generated_at: string | null; // ISO timestamp
  unread_development_count: number;
  last_digest_source_count: number;

  // Today's digest generation status (null = no digest row exists for today)
  digestStatus: "pending" | "processing" | "completed" | "failed" | null;

  // User tracker fields (null for curated trackers)
  owner_user_id: string | null;

  // Curated tracker fields (null for user trackers)
  follower_count?: number | null;
  is_followed?: boolean;
  template_category?: string | null;
}

/**
 * Complete data structure for the trackers page
 */
export interface TrackersPageData {
  // User's trackers (created by user)
  user_trackers: TrackerStatus[];

  // Followed curated trackers
  followed_trackers: TrackerStatus[];

  // Slot usage statistics
  daily_slots_used: number;
  weekly_slots_used: number;

  // Tier limits (from profile)
  tier_limits: {
    max_trackers: number;
    daily_automation_slots: number;
    weekly_automation_slots: number;
    flex_credits: number;
    flex_credits_allowance: number;
  };

  // User profile info
  subscription_tier: string;
  user_id: string;
}
