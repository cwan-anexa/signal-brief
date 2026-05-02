/**
 * Fetch Featured Watches (Server-side, Static)
 *
 * Server-side utility to fetch featured trackers for the landing page.
 * Returns exactly 3 featured trackers with their latest digests.
 *
 * IMPORTANT: Uses anonymous client (no cookies) for static rendering.
 * Landing page must be statically generated for SEO/performance.
 */

import { createClient } from "@supabase/supabase-js";
import { clientEnv } from "@/lib/env";
import type { Database } from "@/lib/db/types";
import {
  getFeaturedBriefConfigs,
  type BriefConfigWithDelivery,
} from "@/lib/db/repositories/curated-brief-config-repository";
import {
  shouldSkipBuildTimeDbFetch,
  buildTimeSkipReason,
} from "@/lib/api/build-time-guards";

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
export async function fetchFeaturedWatches(): Promise<
  BriefConfigWithDelivery[]
> {
  // Build-time guard: skip when the env is misconfigured for the runtime
  // environment (e.g., Vercel build with a localhost Supabase URL leaked in).
  // Returns empty so the landing page still statically generates.
  if (shouldSkipBuildTimeDbFetch(clientEnv.NEXT_PUBLIC_SUPABASE_URL)) {
    console.warn(
      `[fetchFeaturedWatches] Skipping DB fetch: ${buildTimeSkipReason(clientEnv.NEXT_PUBLIC_SUPABASE_URL)}`,
    );
    return [];
  }

  try {
    // Use anonymous client (no cookies) for static rendering
    // This allows the landing page to be statically generated
    const supabase = createClient<Database>(
      clientEnv.NEXT_PUBLIC_SUPABASE_URL,
      clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    );

    const trackers = await getFeaturedBriefConfigs(supabase);

    // Return first 3 featured trackers
    return trackers.slice(0, 3);
  } catch (error) {
    // Log error for monitoring but don't throw to prevent page crash
    console.error("Failed to fetch featured watches:", error);
    return [];
  }
}
