/**
 * Curated Brief Config Repository
 *
 * Repository for curated/template brief config operations.
 * Handles browsing curated brief configs and cloning them to user accounts.
 *
 * Key Concepts:
 * - Curated brief configs are pre-configured templates (is_curated = true)
 * - Featured brief configs appear on explore page (is_featured = true)
 * - Cloning creates a copy owned by user with tier limit enforcement
 * - Clone audit trail logged in user_brief_clones table
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/db/types";
import { DatabaseError } from "./brief-config-repository";
import * as briefConfigRepo from "./brief-config-repository";
import type { BriefConfig } from "./brief-config-repository";

type BriefRow = Database["public"]["Tables"]["briefs"]["Row"];
type BriefInsert = Database["public"]["Tables"]["briefs"]["Insert"];
type BriefDeliveryRow = Database["public"]["Tables"]["brief_deliveries"]["Row"];
type UserBriefClone =
  Database["public"]["Tables"]["user_brief_clones"]["Insert"];

/**
 * Extended brief config type with latest brief delivery
 */
export type BriefConfigWithDelivery = BriefRow & {
  latestDigest: BriefDeliveryRow | null;
};

/**
 * Get all featured curated brief configs with their latest brief delivery
 *
 * @param supabase - Supabase client
 * @returns Array of featured brief configs with latest delivery
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const featured = await getFeaturedBriefConfigs(supabase);
 * featured.forEach(briefConfig => {
 *   console.log(briefConfig.title);
 *   if (briefConfig.latestDigest) {
 *     console.log("Last updated:", briefConfig.latestDigest.created_at);
 *   }
 * });
 * ```
 */
export async function getFeaturedBriefConfigs(
  supabase: SupabaseClient<Database>,
): Promise<BriefConfigWithDelivery[]> {
  // Get featured brief configs
  const { data: briefConfigs, error } = await supabase
    .from("briefs")
    .select("*")
    .eq("is_curated", true)
    .eq("is_featured", true)
    .order("created_at", { ascending: false });

  if (error) {
    throw new DatabaseError(
      `Failed to fetch featured brief configs: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  if (!briefConfigs || briefConfigs.length === 0) {
    return [];
  }

  // Get latest brief delivery for each brief config
  const briefConfigIds = briefConfigs.map((t) => t.id);

  const { data: deliveries, error: deliveriesError } = await supabase
    .from("brief_deliveries")
    .select("*")
    .in("brief_id", briefConfigIds)
    .eq("status", "completed")
    .order("created_at", { ascending: false });

  if (deliveriesError) {
    throw new DatabaseError(
      `Failed to fetch brief deliveries: ${deliveriesError.message}`,
      deliveriesError.code,
      deliveriesError.details,
      deliveriesError.hint,
    );
  }

  // Create a map of brief_id -> latest delivery
  const deliveryMap = new Map<string, BriefDeliveryRow>();
  (deliveries ?? []).forEach((delivery) => {
    if (!deliveryMap.has(delivery.brief_id)) {
      deliveryMap.set(delivery.brief_id, delivery);
    }
  });

  // Combine brief configs with their latest delivery
  return briefConfigs.map((briefConfig) => ({
    ...briefConfig,
    latestDigest: deliveryMap.get(briefConfig.id) ?? null,
  }));
}

/**
 * Get all curated brief configs, optionally filtered by category or featured status
 *
 * @param supabase - Supabase client
 * @param filters - Optional filters
 * @returns Array of curated brief configs
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * // Get all curated brief configs
 * const all = await getCuratedBriefConfigs(supabase);
 *
 * // Filter by category
 * const tech = await getCuratedBriefConfigs(supabase, { category: "Technology" });
 *
 * // Filter by featured status
 * const featured = await getCuratedBriefConfigs(supabase, { featured: true });
 * ```
 */
export async function getCuratedBriefConfigs(
  supabase: SupabaseClient<Database>,
  filters?: { category?: string; featured?: boolean },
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
      `Failed to fetch curated brief configs: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  return data ?? [];
}

/**
 * Get single curated brief config with its latest brief delivery
 *
 * @param supabase - Supabase client
 * @param briefConfigId - BriefConfig UUID
 * @returns BriefConfig with latest delivery, or null if not found
 * @throws {DatabaseError} If query fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 * const briefConfig = await getCuratedBriefConfigWithDelivery(supabase, "brief-config-id");
 * if (briefConfig) {
 *   console.log(briefConfig.title);
 *   if (briefConfig.latestDigest) {
 *     console.log(briefConfig.latestDigest.content);
 *   }
 * }
 * ```
 */
export async function getCuratedBriefConfigWithDelivery(
  supabase: SupabaseClient<Database>,
  briefConfigId: string,
): Promise<BriefConfigWithDelivery | null> {
  // Get brief config
  const { data: briefConfig, error } = await supabase
    .from("briefs")
    .select("*")
    .eq("id", briefConfigId)
    .eq("is_curated", true)
    .single();

  // PGRST116 = no rows match .single()
  if (error?.code === "PGRST116") {
    return null;
  }

  if (error) {
    throw new DatabaseError(
      `Failed to fetch curated brief config: ${error.message}`,
      error.code,
      error.details,
      error.hint,
    );
  }

  // Get latest brief delivery
  const { data: delivery, error: deliveryError } = await supabase
    .from("brief_deliveries")
    .select("*")
    .eq("brief_id", briefConfigId)
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (deliveryError) {
    throw new DatabaseError(
      `Failed to fetch latest brief delivery: ${deliveryError.message}`,
      deliveryError.code,
      deliveryError.details,
      deliveryError.hint,
    );
  }

  return {
    ...briefConfig,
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
  supabase: SupabaseClient<Database>,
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
      error.hint,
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
 * Get follower counts for a list of brief config IDs
 *
 * @param supabase - Supabase client
 * @param briefConfigIds - Array of brief config UUIDs
 * @returns Map of brief config ID to follower count
 * @throws {DatabaseError} If query fails
 */
export async function getFollowerCounts(
  supabase: SupabaseClient<Database>,
  briefConfigIds: string[],
): Promise<Map<string, number>> {
  if (briefConfigIds.length === 0) {
    return new Map();
  }

  const { data, error } = await supabase
    .from("user_brief_subscriptions")
    .select("brief_id")
    .in("brief_id", briefConfigIds);

  if (error) {
    throw new DatabaseError(
      `Failed to fetch follower counts: ${error.message}`,
      error.code,
      error.details,
      error.hint,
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
 * Clone a curated brief config to user's account
 *
 * Enforces tier limits and optionally replaces an existing brief config
 * if user is at their limit.
 *
 * @param supabase - Supabase client
 * @param userId - User UUID
 * @param curatedBriefConfigId - Curated brief config UUID to clone
 * @param customizations - Optional customizations (title, topics)
 * @returns Cloned brief config and optional replaced brief config ID
 * @throws {DatabaseError} If operation fails
 *
 * @example
 * ```ts
 * const supabase = await createServerClient();
 *
 * // Clone without customization
 * const result = await cloneCuratedBriefConfig(supabase, "user-id", "brief-config-id");
 *
 * // Clone with customization
 * const result = await cloneCuratedBriefConfig(
 *   supabase,
 *   "user-id",
 *   "brief-config-id",
 *   {
 *     title: "My Custom Brief Config",
 *   }
 * );
 *
 * // Clone and replace existing brief config (if at limit)
 * const result = await cloneCuratedBriefConfig(
 *   supabase,
 *   "user-id",
 *   "brief-config-id",
 *   {
 *     replaceTrackerId: "old-brief-config-id",
 *   }
 * );
 * ```
 */
export async function cloneCuratedBriefConfig(
  supabase: SupabaseClient<Database>,
  userId: string,
  curatedBriefConfigId: string,
  customizations?: {
    title?: string;
    replaceTrackerId?: string;
  },
): Promise<{
  tracker: BriefRow;
  replacedTrackerId?: string;
}> {
  // 1. Get the curated brief config
  const { data: curatedBriefConfig, error: fetchError } = await supabase
    .from("briefs")
    .select("*")
    .eq("id", curatedBriefConfigId)
    .eq("is_curated", true)
    .single();

  if (fetchError?.code === "PGRST116") {
    throw new DatabaseError("Curated brief config not found");
  }

  if (fetchError || !curatedBriefConfig) {
    throw new DatabaseError(
      `Failed to fetch curated brief config: ${fetchError?.message ?? "Unknown error"}`,
      fetchError?.code,
      fetchError?.details,
      fetchError?.hint,
    );
  }

  // 2. Check tier limits
  const limitCheck = await briefConfigRepo.canCreateBriefConfigCheck(
    supabase,
    userId,
  );

  // If at limit and no replacement specified, throw error
  if (!limitCheck.allowed && !customizations?.replaceTrackerId) {
    throw new DatabaseError(
      limitCheck.reason ??
        "Brief config limit reached. Upgrade or specify a brief config to replace.",
    );
  }

  // 3. If replacing, delete the old brief config first
  let replacedTrackerId: string | undefined;
  if (customizations?.replaceTrackerId) {
    const { error: deleteError } = await supabase
      .from("briefs")
      .delete()
      .eq("id", customizations.replaceTrackerId)
      .eq("owner_user_id", userId); // Ensure user owns the brief config

    if (deleteError) {
      throw new DatabaseError(
        `Failed to delete brief config to replace: ${deleteError.message}`,
        deleteError.code,
        deleteError.details,
        deleteError.hint,
      );
    }

    replacedTrackerId = customizations.replaceTrackerId;
  }

  // 4. Clone the brief config
  const settings = curatedBriefConfig.settings as Record<string, unknown>;

  // Apply customizations if provided
  const clonedTitle = customizations?.title ?? curatedBriefConfig.title;

  const newBriefConfigData: BriefInsert = {
    title: clonedTitle,
    description: curatedBriefConfig.description,
    template_type: curatedBriefConfig.template_type,
    template_category: curatedBriefConfig.template_category,
    template_outcome: curatedBriefConfig.template_outcome,
    settings: settings as unknown as Json,
    is_active: true,
    is_curated: false, // User's copy is not curated
    is_featured: false,
    owner_user_id: userId,
    generation_cadence: curatedBriefConfig.generation_cadence,
  };

  const { data: newBriefConfig, error: createError } = await supabase
    .from("briefs")
    .insert(newBriefConfigData)
    .select()
    .single();

  if (createError || !newBriefConfig) {
    throw new DatabaseError(
      `Failed to clone brief config: ${createError?.message ?? "Unknown error"}`,
      createError?.code,
      createError?.details,
      createError?.hint,
    );
  }

  // 5. Log the clone in audit table
  const cloneRecord: UserBriefClone = {
    user_id: userId,
    user_brief_id: newBriefConfig.id,
    cloned_from_curated_brief_id: curatedBriefConfigId,
  };

  const { error: auditError } = await supabase
    .from("user_brief_clones")
    .insert(cloneRecord);

  if (auditError) {
    // Log error but don't fail the operation
    console.error("Failed to log clone in audit table:", auditError);
  }

  return {
    tracker: newBriefConfig,
    replacedTrackerId,
  };
}
