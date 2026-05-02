/**
 * Fetch Brief Count (Server-side, Static)
 *
 * Server-side utility to fetch the total count of completed digests for the
 * landing page metrics display.
 *
 * IMPORTANT: Uses anonymous client (no cookies) for static rendering.
 * Landing page must be statically generated for SEO/performance.
 */

import { createClient } from "@supabase/supabase-js";
import { clientEnv } from "@/lib/env";
import type { Database } from "@/lib/db/types";
import {
  shouldSkipBuildTimeDbFetch,
  buildTimeSkipReason,
} from "@/lib/api/build-time-guards";

/**
 * Fetch the total count of completed digests for landing page metrics
 *
 * @returns Total number of completed digests, or 0 on error
 *
 * @example
 * ```tsx
 * // Server Component
 * import { fetchBriefCount } from "@/lib/api/fetch-brief-count"
 *
 * export default async function LandingMetrics() {
 *   const count = await fetchBriefCount()
 *   return <div>{count.toLocaleString()} briefs generated</div>
 * }
 * ```
 */
export async function fetchBriefCount(): Promise<number> {
  // Build-time guard: skip when the env is misconfigured for the runtime
  // environment (e.g., Vercel build with a localhost Supabase URL leaked in).
  if (shouldSkipBuildTimeDbFetch(clientEnv.NEXT_PUBLIC_SUPABASE_URL)) {
    console.warn(
      `[fetchBriefCount] Skipping DB fetch: ${buildTimeSkipReason(clientEnv.NEXT_PUBLIC_SUPABASE_URL)}`,
    );
    return 0;
  }

  try {
    // Use anonymous client (no cookies) for static rendering
    // This allows the landing page to be statically generated
    const supabase = createClient<Database>(
      clientEnv.NEXT_PUBLIC_SUPABASE_URL,
      clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    );

    const { count, error } = await supabase
      .from("brief_deliveries")
      .select("id", { count: "exact", head: true })
      .eq("status", "completed");

    if (error) {
      console.error("Failed to fetch brief count:", error);
      return 0;
    }

    return count ?? 0;
  } catch (error) {
    console.error("Failed to fetch brief count:", error);
    return 0;
  }
}
