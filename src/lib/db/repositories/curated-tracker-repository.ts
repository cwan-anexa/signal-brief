/**
 * Curated Tracker Repository
 *
 * Repository for curated/template tracker operations.
 * Handles browsing curated trackers and cloning them to user accounts.
 *
 * Key Concepts:
 * - Curated trackers are pre-configured templates (is_curated = true)
 * - Featured trackers appear on explore page (is_featured = true)
 * - Cloning creates a copy owned by user with tier limit enforcement
 * - Clone audit trail logged in user_tracker_clones table
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";
import { DatabaseError } from "./tracker-repository";
import * as trackerRepo from "./tracker-repository";
import type { Tables, TablesInsert } from "@/lib/db/client";

type Tracker = Database["public"]["Tables"]["trackers"]["Row"];
type TrackerInsert = Database["public"]["Tables"]["trackers"]["Insert"];
type Digest = Database["public"]["Tables"]["digests"]["Row"];
type UserTrackerClone = Database["public"]["Tables"]["user_tracker_clones"]["Insert"];

/**
 * Extended tracker type with latest digest
 */
export type TrackerWithDigest = Tracker & {
  latestDigest: Digest | null;
};

/**
 * Get all featured curated trackers with their latest digest
 *
 * @param supabase - Supabase client
 * @returns Array of featured trackers with latest digest
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const featured = await getFeaturedTrackers(supabase);
 * featured.forEach(tracker => {
 *   console.log(tracker.title);
 *   if (tracker.latestDigest) {
 *     console.log("Last updated:", tracker.latestDigest.created_at);
 *   }
 * });
 * ```
 */
export async function getFeaturedTrackers(
  supabase: SupabaseClient<Database>
): Promise<TrackerWithDigest[]> {
  // Get featured trackers
  const { data: trackers, error } = await supabase
    .from("trackers")
    .select("*")
    .eq("is_curated", true)
    .eq("is_featured", true)
    .order("created_at", { ascending: false });

  if (error) {
    throw new DatabaseError(
      `Failed to fetch featured trackers: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  if (!trackers || trackers.length === 0) {
    return [];
  }

  // Get latest digest for each tracker
  const trackerIds = trackers.map((t) => t.id);

  const { data: digests, error: digestsError } = await supabase
    .from("digests")
    .select("*")
    .in("tracker_id", trackerIds)
    .eq("status", "completed")
    .order("created_at", { ascending: false });

  if (digestsError) {
    throw new DatabaseError(
      `Failed to fetch digests: ${digestsError.message}`,
      digestsError.code,
      digestsError.details,
      digestsError.hint
    );
  }

  // Create a map of tracker_id -> latest digest
  const digestMap = new Map<string, Digest>();
  (digests ?? []).forEach((digest) => {
    if (!digestMap.has(digest.tracker_id)) {
      digestMap.set(digest.tracker_id, digest);
    }
  });

  // Combine trackers with their latest digest
  return trackers.map((tracker) => ({
    ...tracker,
    latestDigest: digestMap.get(tracker.id) ?? null,
  }));
}

/**
 * Get all curated trackers, optionally filtered by category or featured status
 *
 * @param supabase - Supabase client
 * @param filters - Optional filters
 * @returns Array of curated trackers
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * // Get all curated trackers
 * const all = await getCuratedTrackers(supabase);
 *
 * // Filter by category
 * const tech = await getCuratedTrackers(supabase, { category: "Technology" });
 *
 * // Filter by featured status
 * const featured = await getCuratedTrackers(supabase, { featured: true });
 * ```
 */
export async function getCuratedTrackers(
  supabase: SupabaseClient<Database>,
  filters?: { category?: string; featured?: boolean }
): Promise<Tracker[]> {
  let query = supabase
    .from("trackers")
    .select("*")
    .eq("is_curated", true)
    .order("created_at", { ascending: false });

  if (filters?.category) {
    query = query.eq("template_category", filters.category);
  }

  if (filters?.featured !== undefined) {
    query = query.eq("is_featured", filters.featured);
  }

  const { data, error } = await query;

  if (error) {
    throw new DatabaseError(
      `Failed to fetch curated trackers: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data ?? [];
}

/**
 * Get single curated tracker with its latest digest
 *
 * @param supabase - Supabase client
 * @param trackerId - Tracker UUID
 * @returns Tracker with latest digest, or null if not found
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const tracker = await getCuratedTrackerWithDigest(supabase, "tracker-id");
 * if (tracker) {
 *   console.log(tracker.title);
 *   if (tracker.latestDigest) {
 *     console.log(tracker.latestDigest.content);
 *   }
 * }
 * ```
 */
export async function getCuratedTrackerWithDigest(
  supabase: SupabaseClient<Database>,
  trackerId: string
): Promise<TrackerWithDigest | null> {
  // Get tracker
  const { data: tracker, error } = await supabase
    .from("trackers")
    .select("*")
    .eq("id", trackerId)
    .eq("is_curated", true)
    .single();

  // PGRST116 = no rows match .single()
  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to fetch curated tracker: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  // Get latest digest
  const { data: digest, error: digestError } = await supabase
    .from("digests")
    .select("*")
    .eq("tracker_id", trackerId)
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (digestError) {
    throw new DatabaseError(
      `Failed to fetch latest digest: ${digestError.message}`,
      digestError.code,
      digestError.details,
      digestError.hint
    );
  }

  return {
    ...tracker,
    latestDigest: digest ?? null,
  };
}

/**
 * Get all unique template categories
 *
 * @param supabase - Supabase client
 * @returns Array of category strings
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const categories = await getTemplateCategories(supabase);
 * // ["Technology", "Business", "Science", ...]
 * ```
 */
export async function getTemplateCategories(
  supabase: SupabaseClient<Database>
): Promise<string[]> {
  const { data, error } = await supabase
    .from("trackers")
    .select("template_category")
    .eq("is_curated", true)
    .not("template_category", "is", null);

  if (error) {
    throw new DatabaseError(
      `Failed to fetch template categories: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  // Extract unique categories
  const categories = new Set<string>();
  (data ?? []).forEach((row) => {
    if (row.template_category) {
      categories.add(row.template_category);
    }
  });

  return Array.from(categories).sort();
}

/**
 * Get follower counts for a list of tracker IDs
 *
 * @param supabase - Supabase client
 * @param trackerIds - Array of tracker UUIDs
 * @returns Map of tracker ID to follower count
 * @throws {DatabaseError} If query fails
 */
export async function getFollowerCounts(
  supabase: SupabaseClient<Database>,
  trackerIds: string[]
): Promise<Map<string, number>> {
  if (trackerIds.length === 0) {
    return new Map();
  }

  const { data, error } = await supabase
    .from("user_tracker_subscriptions")
    .select("tracker_id")
    .in("tracker_id", trackerIds);

  if (error) {
    throw new DatabaseError(
      `Failed to fetch follower counts: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  const counts = new Map<string, number>();
  (data ?? []).forEach((row) => {
    const current = counts.get(row.tracker_id) ?? 0;
    counts.set(row.tracker_id, current + 1);
  });

  return counts;
}

/**
 * Clone a curated tracker to user's account
 *
 * Enforces tier limits and optionally replaces an existing tracker
 * if user is at their limit.
 *
 * @param supabase - Supabase client
 * @param userId - User UUID
 * @param curatedTrackerId - Curated tracker UUID to clone
 * @param customizations - Optional customizations (title, topics)
 * @returns Cloned tracker and optional replaced tracker ID
 * @throws {DatabaseError} If operation fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 *
 * // Clone without customization
 * const result = await cloneCuratedTracker(supabase, "user-id", "tracker-id");
 *
 * // Clone with customization
 * const result = await cloneCuratedTracker(
 *   supabase,
 *   "user-id",
 *   "tracker-id",
 *   {
 *     title: "My Custom Tracker",
 *     topics: ["AI", "Machine Learning"],
 *   }
 * );
 *
 * // Clone and replace existing tracker (if at limit)
 * const result = await cloneCuratedTracker(
 *   supabase,
 *   "user-id",
 *   "tracker-id",
 *   {
 *     replaceTrackerId: "old-tracker-id",
 *   }
 * );
 * ```
 */
export async function cloneCuratedTracker(
  supabase: SupabaseClient<Database>,
  userId: string,
  curatedTrackerId: string,
  customizations?: {
    title?: string;
    topics?: string[];
    replaceTrackerId?: string;
  }
): Promise<{
  tracker: Tracker;
  replacedTrackerId?: string;
}> {
  // 1. Get the curated tracker
  const { data: curatedTracker, error: fetchError } = await supabase
    .from("trackers")
    .select("*")
    .eq("id", curatedTrackerId)
    .eq("is_curated", true)
    .single();

  if (fetchError?.code === "PGRST116") {
    throw new DatabaseError("Curated tracker not found");
  }

  if (fetchError || !curatedTracker) {
    throw new DatabaseError(
      `Failed to fetch curated tracker: ${fetchError?.message ?? "Unknown error"}`,
      fetchError?.code,
      fetchError?.details,
      fetchError?.hint
    );
  }

  // 2. Check tier limits
  const limitCheck = await trackerRepo.canCreateTrackerCheck(supabase, userId);

  // If at limit and no replacement specified, throw error
  if (!limitCheck.allowed && !customizations?.replaceTrackerId) {
    throw new DatabaseError(
      limitCheck.reason ?? "Tracker limit reached. Upgrade or specify a tracker to replace."
    );
  }

  // 3. If replacing, delete the old tracker first
  let replacedTrackerId: string | undefined;
  if (customizations?.replaceTrackerId) {
    const { error: deleteError } = await supabase
      .from("trackers")
      .delete()
      .eq("id", customizations.replaceTrackerId)
      .eq("owner_user_id", userId); // Ensure user owns the tracker

    if (deleteError) {
      throw new DatabaseError(
        `Failed to delete tracker to replace: ${deleteError.message}`,
        deleteError.code,
        deleteError.details,
        deleteError.hint
      );
    }

    replacedTrackerId = customizations.replaceTrackerId;
  }

  // 4. Clone the tracker
  const settings = curatedTracker.settings as Record<string, unknown>;

  // Apply customizations if provided
  const clonedTitle = customizations?.title ?? curatedTracker.title;
  const clonedTopics = customizations?.topics ?? (settings.topics as string[] | undefined);

  const newTrackerData: TrackerInsert = {
    title: clonedTitle,
    description: curatedTracker.description,
    template_type: curatedTracker.template_type,
    template_category: curatedTracker.template_category,
    template_outcome: curatedTracker.template_outcome,
    settings: {
      ...settings,
      topics: clonedTopics,
    },
    is_active: true,
    is_curated: false, // User's copy is not curated
    is_featured: false,
    owner_user_id: userId,
    generation_cadence: curatedTracker.generation_cadence,
  };

  const { data: newTracker, error: createError } = await supabase
    .from("trackers")
    .insert(newTrackerData)
    .select()
    .single();

  if (createError || !newTracker) {
    throw new DatabaseError(
      `Failed to clone tracker: ${createError?.message ?? "Unknown error"}`,
      createError?.code,
      createError?.details,
      createError?.hint
    );
  }

  // 5. Log the clone in audit table
  const cloneRecord: UserTrackerClone = {
    user_id: userId,
    user_tracker_id: newTracker.id,
    cloned_from_curated_tracker_id: curatedTrackerId,
  };

  const { error: auditError } = await supabase
    .from("user_tracker_clones")
    .insert(cloneRecord);

  if (auditError) {
    // Log error but don't fail the operation
    console.error("Failed to log clone in audit table:", auditError);
  }

  return {
    tracker: newTracker,
    replacedTrackerId,
  };
}
