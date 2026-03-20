/**
 * Database Helpers for E2E Tests
 *
 * Utilities for querying and verifying database state during tests.
 */

import { randomUUID } from "crypto";
import { getSupabaseAdmin } from "./auth";
import type { Database } from "@/lib/db/types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

/**
 * Get user profile by user_id
 */
export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle(); // Use maybeSingle to avoid throwing on not found

  if (error) {
    console.warn(`Failed to get profile for ${userId}:`, error.message);
    return null;
  }

  return data;
}

/**
 * Verify profile has expected subscription tier
 */
export async function verifySubscriptionTier(
  userId: string,
  expectedTier: "free" | "starter" | "pro" | "business",
): Promise<boolean> {
  const profile = await getProfile(userId);
  return profile?.subscription_tier === expectedTier;
}

/**
 * Verify profile has Stripe customer ID
 */
export async function verifyStripeCustomerId(userId: string): Promise<boolean> {
  const profile = await getProfile(userId);
  return !!profile?.stripe_customer_id;
}

/**
 * Verify profile has expected tier limits
 */
export async function verifyTierLimits(
  userId: string,
  expectedLimits: {
    daily_slots?: number;
    weekly_slots?: number;
    flex_credits_remaining?: number;
    flex_credits_monthly_allowance?: number;
    history_retention_days?: number;
  },
): Promise<boolean> {
  const profile = await getProfile(userId);

  if (!profile) return false;

  return Object.entries(expectedLimits).every(([key, value]) => {
    return profile[key as keyof Profile] === value;
  });
}

/**
 * Update profile for test setup (e.g., set initial tier)
 */
export async function updateProfile(
  userId: string,
  updates: Partial<Profile>,
): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("user_id", userId);

  if (error) {
    throw new Error(`Failed to update profile: ${error.message}`);
  }
}

/**
 * Wait for profile to match expected state
 * Useful for async operations like webhook processing
 */
export async function waitForProfileState(
  userId: string,
  checkFn: (profile: Profile) => boolean,
  options: {
    timeout?: number; // milliseconds
    interval?: number; // milliseconds
  } = {},
): Promise<Profile | null> {
  const { timeout = 10000, interval = 500 } = options;
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    const profile = await getProfile(userId);

    if (profile && checkFn(profile)) {
      return profile;
    }

    await new Promise((resolve) => setTimeout(resolve, interval));
  }

  return null;
}

/**
 * Create a tracker for testing
 * Uses service role to bypass RLS
 */
export async function createTracker(
  userId: string,
  data: {
    title: string;
    description?: string;
    settings?: any;
    template_type: string;
  },
) {
  const supabase = getSupabaseAdmin();

  // Ensure settings always satisfy WatchSettingsSchema (watchFor + whyItMatters required)
  const settings = {
    watchFor: `Track developments related to ${data.title}`,
    whyItMatters: "Important for business monitoring and decision making",
    industry: null,
    actionsFor: null,
    ...(data.settings ?? {}),
  };

  const { data: tracker, error } = await supabase
    .from("briefs")
    .insert({
      owner_user_id: userId,
      title: data.title,
      description: data.description ?? null,
      settings,
      template_type: data.template_type,
      is_active: true,
      is_curated: false,
      generation_cadence: null,
      title_source: "user_edited",
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create tracker: ${error.message}`);
  }

  return tracker;
}

/**
 * Delete a tracker by ID
 */
export async function deleteTracker(trackerId: string): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase.from("briefs").delete().eq("id", trackerId);

  if (error) {
    throw new Error(`Failed to delete tracker: ${error.message}`);
  }
}

/**
 * Get trackers for a user
 */
export async function getTrackers(userId: string) {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("briefs")
    .select("*")
    .eq("owner_user_id", userId);

  if (error) {
    throw new Error(`Failed to get trackers: ${error.message}`);
  }

  return data;
}

/**
 * Delete all trackers for a user (cleanup)
 */
export async function deleteAllTrackers(userId: string): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase
    .from("briefs")
    .delete()
    .eq("owner_user_id", userId);

  if (error) {
    console.warn(`Failed to delete trackers for ${userId}:`, error.message);
  }
}

/**
 * Create a curated tracker with optional digest
 */
export async function createCuratedTracker(data: {
  title: string;
  description?: string;
  settings?: any;
  template_type: string;
  template_category?: string;
  template_outcome?: string;
  is_featured?: boolean;
  createDigest?: boolean;
}) {
  const supabase = getSupabaseAdmin();

  // Ensure settings always satisfy WatchSettingsSchema (watchFor + whyItMatters required)
  const settings = {
    watchFor: `Track developments related to ${data.title}`,
    whyItMatters:
      "Important for monitoring industry trends and strategic decisions",
    industry: null,
    actionsFor: null,
    ...(data.settings ?? {}),
  };

  // Create curated tracker (no owner)
  const { data: tracker, error } = await supabase
    .from("briefs")
    .insert({
      title: data.title,
      description: data.description ?? null,
      settings,
      template_type: data.template_type,
      template_category: data.template_category ?? null,
      template_outcome: data.template_outcome ?? null,
      is_active: true,
      is_curated: true,
      is_featured: data.is_featured ?? false,
      owner_user_id: null, // Curated trackers have no owner
      generation_cadence: "daily",
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create curated tracker: ${error.message}`);
  }

  // Optionally create a digest
  let digest = null;
  if (data.createDigest) {
    digest = await createDigestForTracker(tracker.id, {
      content: {
        title: "Test Digest",
        summary: {
          bottomLine:
            "This is the most important takeaway from this test digest.",
          whyItMatters:
            "This matters because it demonstrates the structured summary format for testing purposes.",
          actionNeeded:
            "Engineering should review test results and ensure all assertions pass.",
          whatToWatch:
            "Monitor for any additional test failures or schema validation issues.",
        },
        trackerTitle: tracker.title,
        trackerDescription: tracker.description ?? undefined,
        generatedAt: new Date().toISOString(),
        signals: [
          {
            id: randomUUID(),
            title: "Test Development",
            bullets: ["Key point 1", "Key point 2"],
            fullSummary: [
              "Summary point 1",
              "Summary point 2",
              "Summary point 3",
            ],
            whyItMatters: [
              "Why it matters 1",
              "Why it matters 2",
              "Why it matters 3",
            ],
            significance:
              "This test development demonstrates the significance-based rendering with synthesized facts and business impact.",
            actionHint:
              "Engineering team should verify this test passes successfully.",
            sourceCount: 2,
            sources: [
              { url: "https://example.com/1", title: "Source 1" },
              { url: "https://example.com/2", title: "Source 2" },
            ],
            publishedAt: new Date().toISOString(),
          },
        ],
      },
    });
  }

  return { tracker, digest };
}

/**
 * Create a digest for a tracker
 */
export async function createDigestForTracker(
  trackerId: string,
  options: {
    status?: "pending" | "completed" | "failed";
    run_date?: string;
    content?: any;
  } = {},
) {
  const supabase = getSupabaseAdmin();

  const {
    status = "completed",
    run_date = new Date().toISOString().split("T")[0],
    content = {
      title: "Test Digest",
      summary: {
        bottomLine:
          "This is the most important takeaway from this test digest.",
        whyItMatters:
          "This matters because it demonstrates the structured summary format for testing purposes.",
        actionNeeded:
          "Engineering should review test results and ensure all assertions pass.",
        whatToWatch:
          "Monitor for any additional test failures or schema validation issues.",
      },
      trackerTitle: "Test Tracker",
      trackerDescription: "Test tracker description",
      generatedAt: new Date().toISOString(),
      signals: [
        {
          id: randomUUID(),
          title: "Test Development",
          bullets: ["Key point 1", "Key point 2"],
          fullSummary: [
            "Summary point 1",
            "Summary point 2",
            "Summary point 3",
          ],
          whyItMatters: [
            "Why it matters 1",
            "Why it matters 2",
            "Why it matters 3",
          ],
          significance:
            "This test development demonstrates the significance-based rendering with synthesized facts and business impact.",
          actionHint:
            "Engineering team should verify this test passes successfully.",
          sourceCount: 2,
          sources: [
            { url: "https://example.com/1", title: "Source 1" },
            { url: "https://example.com/2", title: "Source 2" },
          ],
          publishedAt: new Date().toISOString(),
        },
      ],
    },
  } = options;

  const { data: digest, error } = await supabase
    .from("brief_deliveries")
    .insert({
      brief_id: trackerId,
      status,
      run_date,
      content,
      sources: [],
      token_usage: 0,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create digest: ${error.message}`);
  }

  // Update brief's last_brief_delivery_id so the tracker card shows "View Brief"
  const { error: updateError } = await supabase
    .from("briefs")
    .update({ last_brief_delivery_id: digest.id })
    .eq("id", trackerId);

  if (updateError) {
    console.warn(
      `Failed to update brief last_brief_delivery_id: ${updateError.message}`,
    );
  }

  return digest;
}

/**
 * Follow a curated tracker (idempotent)
 */
export async function followTracker(
  userId: string,
  trackerId: string,
): Promise<void> {
  const supabase = getSupabaseAdmin();

  // Check if already following
  const { data: existing } = await supabase
    .from("user_brief_subscriptions")
    .select("id")
    .eq("user_id", userId)
    .eq("brief_id", trackerId)
    .maybeSingle();

  if (existing) {
    return; // Already following, idempotent
  }

  const { error } = await supabase.from("user_brief_subscriptions").insert({
    user_id: userId,
    brief_id: trackerId,
  });

  if (error) {
    throw new Error(`Failed to follow tracker: ${error.message}`);
  }
}

/**
 * Unfollow a tracker (idempotent)
 */
export async function unfollowTracker(
  userId: string,
  trackerId: string,
): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase
    .from("user_brief_subscriptions")
    .delete()
    .eq("user_id", userId)
    .eq("brief_id", trackerId);

  if (error) {
    throw new Error(`Failed to unfollow tracker: ${error.message}`);
  }
}

/**
 * Check if a subscription exists
 */
export async function getSubscription(
  userId: string,
  trackerId: string,
): Promise<
  Database["public"]["Tables"]["user_brief_subscriptions"]["Row"] | null
> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("user_brief_subscriptions")
    .select("*")
    .eq("user_id", userId)
    .eq("brief_id", trackerId)
    .maybeSingle();

  if (error) {
    return null;
  }

  return data;
}

/**
 * Get user's credit balance
 */
export async function getCreditBalance(userId: string): Promise<number | null> {
  const profile = await getProfile(userId);
  return profile?.flex_credits_remaining ?? null;
}

/**
 * Set credit balance for test setup
 */
export async function setCreditBalance(
  userId: string,
  credits: number,
): Promise<void> {
  await updateProfile(userId, {
    flex_credits_remaining: credits,
  });
}

/**
 * Get user's automation slot usage
 */
export async function getAutomationSlots(userId: string) {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("automation_slots")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true);

  if (error) {
    throw new Error(`Failed to get automation slots: ${error.message}`);
  }

  return data;
}

/**
 * Assign tracker to automation slot
 */
export async function assignSlot(
  userId: string,
  trackerId: string,
  slotType: "daily" | "weekly",
): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase.from("automation_slots").insert({
    user_id: userId,
    brief_id: trackerId,
    slot_type: slotType,
    is_active: true,
  });

  if (error) {
    throw new Error(`Failed to assign slot: ${error.message}`);
  }
}

/**
 * Create multiple trackers for limit testing
 */
export async function createTrackersBulk(
  userId: string,
  count: number,
  baseData: {
    titlePrefix?: string;
    template_type?: string;
    settings?: any;
  } = {},
) {
  const {
    titlePrefix = "Test Tracker",
    template_type = "general_news",
    settings = { topics: ["test"] },
  } = baseData;

  const trackers = [];

  for (let i = 0; i < count; i++) {
    const tracker = await createTracker(userId, {
      title: `${titlePrefix} ${i + 1}`,
      settings,
      template_type,
    });
    trackers.push(tracker);
  }

  return trackers;
}

/**
 * Create a share link for a digest
 */
export async function createShare(
  digestId: string,
  createdBy: string | null = null,
  signalId: string | null = null,
) {
  const supabase = getSupabaseAdmin();

  // Generate a secure token
  const token = Array.from({ length: 21 }, () =>
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-".charAt(
      Math.floor(Math.random() * 64),
    ),
  ).join("");

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + (createdBy ? 30 : 7));

  const { data: share, error } = await supabase
    .from("shares")
    .insert({
      share_token: token,
      brief_delivery_id: digestId,
      created_by: createdBy,
      signal_id: signalId,
      expires_at: expiresAt.toISOString(),
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create share: ${error.message}`);
  }

  return share;
}

/**
 * Revoke a share link
 */
export async function revokeShare(shareId: string): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase
    .from("shares")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", shareId);

  if (error) {
    throw new Error(`Failed to revoke share: ${error.message}`);
  }
}

/**
 * Delete a share link (cleanup)
 */
export async function deleteShare(shareId: string): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase.from("shares").delete().eq("id", shareId);

  if (error) {
    throw new Error(`Failed to delete share: ${error.message}`);
  }
}

// Renamed exports (taxonomy update): new canonical names
export const deleteBriefConfig = deleteTracker;
export const createCuratedBriefConfig = createCuratedTracker;
export const createBriefForConfig = createDigestForTracker;
export const followBriefConfig = followTracker;
export const unfollowBriefConfig = unfollowTracker;
export const createBriefConfigsBulk = createTrackersBulk;
