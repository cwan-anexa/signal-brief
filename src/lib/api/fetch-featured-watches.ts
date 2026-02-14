/**
 * Fetch Featured Watches (Server-side)
 *
 * Server-side utility to fetch featured trackers for the landing page.
 * Returns exactly 3 featured trackers with their latest digests.
 */

import { createServerClient } from "@/lib/supabase/server";
import {
  getFeaturedTrackers,
  type TrackerWithDigest,
} from "@/lib/db/repositories/curated-tracker-repository";

/**
 * Fetch the top 3 featured trackers for display on landing page
 *
 * @returns Array of up to 3 featured trackers with latest digest
 *
 * @example
 * ```tsx
 * // Server Component
 * import { fetchFeaturedWatches } from "@/lib/api/fetch-featured-watches"
 *
 * export default async function RecipeShowcase() {
 *   const trackers = await fetchFeaturedWatches()
 *   return <div>{trackers.length} featured watches</div>
 * }
 * ```
 */
export async function fetchFeaturedWatches(): Promise<TrackerWithDigest[]> {
  try {
    const supabase = await createServerClient();
    const trackers = await getFeaturedTrackers(supabase);

    // Return first 3 featured trackers
    return trackers.slice(0, 3);
  } catch (error) {
    // Log error for monitoring but don't throw to prevent page crash
    console.error("Failed to fetch featured watches:", error);
    return [];
  }
}
