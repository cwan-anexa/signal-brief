/**
 * Curated Tracker Repository
 *
 * Repository for curated/template brief operations.
 * Handles browsing curated briefs and cloning them to user accounts.
 *
 * Key Concepts:
 * - Curated briefs are pre-configured templates (is_curated = true)
 * - Featured briefs appear on explore page (is_featured = true)
 * - Cloning creates a copy owned by user with tier limit enforcement
 * - Clone audit trail logged in user_brief_clones table
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/db/types";
import { DatabaseError } from "./tracker-repository";
import * as trackerRepo from "./tracker-repository";
import type { Brief } from "./tracker-repository";

type BriefRow = Database["public"]["Tables"]["briefs"]["Row"];
type BriefInsert = Database["public"]["Tables"]["briefs"]["Insert"];
type BriefDeliveryRow = Database["public"]["Tables"]["brief_deliveries"]["Row"];
type UserBriefClone = Database["public"]["Tables"]["user_brief_clones"]["Insert"];

/**
 * Extended brief type with latest brief delivery
 */
export type TrackerWithDigest = BriefRow & {
  latestDigest: BriefDeliveryRow | null;
};

/**
 * Get all featured curated briefs with their latest brief delivery
 *
 * @param supabase - Supabase client
 * @returns Array of featured briefs with latest delivery
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const featured = await getFeaturedTrackers(supabase);
 * featured.forEach(brief => {
 *   console.log(brief.title);
 *   if (brief.latestDigest) {
 *     console.log("Last updated:", brief.latestDigest.created_at);
 *   }
 * });
 * ```
 */
export async function getFeaturedTrackers(
  supabase: SupabaseClient<Database>
): Promise<TrackerWithDigest[]> {
  // Get featured briefs
  const { data: briefs, error } = await supabase
    .from("briefs")
    .select("*")
    .eq("is_curated", true)
    .eq("is_featured", true)
    .order("created_at", { ascending: false });

  if (error) {
    throw new DatabaseError(
      `Failed to fetch featured briefs: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  if (!briefs || briefs.length === 0) {
    return [];
  }

  // Get latest brief delivery for each brief
  const briefIds = briefs.map((t) => t.id);

  const { data: deliveries, error: deliveriesError } = await supabase
    .from("brief_deliveries")
    .select("*")
    .in("brief_id", briefIds)
    .eq("status", "completed")
    .order("created_at", { ascending: false });

  if (deliveriesError) {
    throw new DatabaseError(
      `Failed to fetch brief deliveries: ${deliveriesError.message}`,
      deliveriesError.code,
      deliveriesError.details,
      deliveriesError.hint
    );
  }

  // Create a map of brief_id -> latest delivery
  const deliveryMap = new Map<string, BriefDeliveryRow>();
  (deliveries ?? []).forEach((delivery) => {
    if (!deliveryMap.has(delivery.brief_id)) {
      deliveryMap.set(delivery.brief_id, delivery);
    }
  });

  // Combine briefs with their latest delivery
  return briefs.map((brief) => ({
    ...brief,
    latestDigest: deliveryMap.get(brief.id) ?? null,
  }));
}

/**
 * Get all curated briefs, optionally filtered by category or featured status
 *
 * @param supabase - Supabase client
 * @param filters - Optional filters
 * @returns Array of curated briefs
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * // Get all curated briefs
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
): Promise<BriefRow[]> {
  let query = supabase
    .from("briefs")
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
      `Failed to fetch curated briefs: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data ?? [];
}

/**
 * Get single curated brief with its latest brief delivery
 *
 * @param supabase - Supabase client
 * @param trackerId - Brief UUID
 * @returns Brief with latest delivery, or null if not found
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const brief = await getCuratedTrackerWithDigest(supabase, "brief-id");
 * if (brief) {
 *   console.log(brief.title);
 *   if (brief.latestDigest) {
 *     console.log(brief.latestDigest.content);
 *   }
 * }
 * ```
 */
export async function getCuratedTrackerWithDigest(
  supabase: SupabaseClient<Database>,
  trackerId: string
): Promise<TrackerWithDigest | null> {
  // Get brief
  const { data: brief, error } = await supabase
    .from("briefs")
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
      `Failed to fetch curated brief: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  // Get latest brief delivery
  const { data: delivery, error: deliveryError } = await supabase
    .from("brief_deliveries")
    .select("*")
    .eq("brief_id", trackerId)
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (deliveryError) {
    throw new DatabaseError(
      `Failed to fetch latest brief delivery: ${deliveryError.message}`,
      deliveryError.code,
      deliveryError.details,
      deliveryError.hint
    );
  }

  return {
    ...brief,
    latestDigest: delivery ?? null,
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
    .from("briefs")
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
 * Get follower counts for a list of brief IDs
 *
 * @param supabase - Supabase client
 * @param trackerIds - Array of brief UUIDs
 * @returns Map of brief ID to follower count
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
    .from("user_brief_subscriptions")
    .select("brief_id")
    .in("brief_id", trackerIds);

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
    const current = counts.get(row.brief_id) ?? 0;
    counts.set(row.brief_id, current + 1);
  });

  return counts;
}

/**
 * Clone a curated brief to user's account
 *
 * Enforces tier limits and optionally replaces an existing brief
 * if user is at their limit.
 *
 * @param supabase - Supabase client
 * @param userId - User UUID
 * @param curatedTrackerId - Curated brief UUID to clone
 * @param customizations - Optional customizations (title, topics)
 * @returns Cloned brief and optional replaced brief ID
 * @throws {DatabaseError} If operation fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 *
 * // Clone without customization
 * const result = await cloneCuratedTracker(supabase, "user-id", "brief-id");
 *
 * // Clone with customization
 * const result = await cloneCuratedTracker(
 *   supabase,
 *   "user-id",
 *   "brief-id",
 *   {
 *     title: "My Custom Brief",
 *   }
 * );
 *
 * // Clone and replace existing brief (if at limit)
 * const result = await cloneCuratedTracker(
 *   supabase,
 *   "user-id",
 *   "brief-id",
 *   {
 *     replaceTrackerId: "old-brief-id",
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
    replaceTrackerId?: string;
  }
): Promise<{
  tracker: BriefRow;
  replacedTrackerId?: string;
}> {
  // 1. Get the curated brief
  const { data: curatedBrief, error: fetchError } = await supabase
    .from("briefs")
    .select("*")
    .eq("id", curatedTrackerId)
    .eq("is_curated", true)
    .single();

  if (fetchError?.code === "PGRST116") {
    throw new DatabaseError("Curated brief not found");
  }

  if (fetchError || !curatedBrief) {
    throw new DatabaseError(
      `Failed to fetch curated brief: ${fetchError?.message ?? "Unknown error"}`,
      fetchError?.code,
      fetchError?.details,
      fetchError?.hint
    );
  }

  // 2. Check tier limits
  const limitCheck = await trackerRepo.canCreateBriefCheck(supabase, userId);

  // If at limit and no replacement specified, throw error
  if (!limitCheck.allowed && !customizations?.replaceTrackerId) {
    throw new DatabaseError(
      limitCheck.reason ?? "Brief limit reached. Upgrade or specify a brief to replace."
    );
  }

  // 3. If replacing, delete the old brief first
  let replacedTrackerId: string | undefined;
  if (customizations?.replaceTrackerId) {
    const { error: deleteError } = await supabase
      .from("briefs")
      .delete()
      .eq("id", customizations.replaceTrackerId)
      .eq("owner_user_id", userId); // Ensure user owns the brief

    if (deleteError) {
      throw new DatabaseError(
        `Failed to delete brief to replace: ${deleteError.message}`,
        deleteError.code,
        deleteError.details,
        deleteError.hint
      );
    }

    replacedTrackerId = customizations.replaceTrackerId;
  }

  // 4. Clone the brief
  const settings = curatedBrief.settings as Record<string, unknown>;

  // Apply customizations if provided
  const clonedTitle = customizations?.title ?? curatedBrief.title;

  const newBriefData: BriefInsert = {
    title: clonedTitle,
    description: curatedBrief.description,
    template_type: curatedBrief.template_type,
    template_category: curatedBrief.template_category,
    template_outcome: curatedBrief.template_outcome,
    settings: settings as unknown as Json,
    is_active: true,
    is_curated: false, // User's copy is not curated
    is_featured: false,
    owner_user_id: userId,
    generation_cadence: curatedBrief.generation_cadence,
  };

  const { data: newBrief, error: createError } = await supabase
    .from("briefs")
    .insert(newBriefData)
    .select()
    .single();

  if (createError || !newBrief) {
    throw new DatabaseError(
      `Failed to clone brief: ${createError?.message ?? "Unknown error"}`,
      createError?.code,
      createError?.details,
      createError?.hint
    );
  }

  // 5. Log the clone in audit table
  const cloneRecord: UserBriefClone = {
    user_id: userId,
    user_brief_id: newBrief.id,
    cloned_from_curated_brief_id: curatedTrackerId,
  };

  const { error: auditError } = await supabase
    .from("user_brief_clones")
    .insert(cloneRecord);

  if (auditError) {
    // Log error but don't fail the operation
    console.error("Failed to log clone in audit table:", auditError);
  }

  return {
    tracker: newBrief,
    replacedTrackerId,
  };
}
