/**
 * Types for the briefs page API and UI
 */

/**
 * Status information for a single brief (user-created or curated)
 */
export interface BriefStatus {
  id: string;
  title: string;
  description: string | null;
  is_active: boolean;

  // Cadence information
  cadence: "daily" | "weekly" | "manual" | "curated";
  next_scheduled_at: string | null; // ISO timestamp, null for manual/curated

  // Latest brief delivery information
  last_brief_delivery_id: string | null;
  last_brief_delivery_generated_at: string | null; // ISO timestamp
  unread_signal_count: number;
  last_digest_source_count: number;

  // User brief fields (null for curated briefs)
  owner_user_id: string | null;

  // Curated brief fields (null for user briefs)
  follower_count?: number | null;
  is_followed?: boolean;
  template_category?: string | null;
}

/**
 * Complete data structure for the briefs page
 */
export interface BriefsPageData {
  // User's briefs (created by user)
  user_briefs: BriefStatus[];

  // Followed curated briefs
  followed_briefs: BriefStatus[];

  // Slot usage statistics (daily removed in v3.1)
  daily_slots_used: number; // always 0 in v3.1
  weekly_slots_used: number;

  // Tier limits (from profile)
  tier_limits: {
    max_briefs: number; // always Infinity in v3.1 (unlimited brief configs)
    weekly_automation_slots: number;
    flex_credits: number;
    flex_credits_allowance: number;
  };

  // User profile info
  subscription_tier: string;
  user_id: string;
}
