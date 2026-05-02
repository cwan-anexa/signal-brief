/**
 * Build-time guards for static-rendered Supabase fetches.
 *
 * Vercel/CI build environments cannot reach a localhost Supabase URL. If the
 * env vars are misconfigured (e.g., `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`
 * leaks into a Vercel build), `next build` will hammer the loopback address
 * during static generation and crash with ECONNREFUSED.
 *
 * Rather than fail the build, we detect this situation and short-circuit the
 * fetch helpers to return empty/stub data so the landing page still renders.
 *
 * Set `SKIP_BUILD_DB_FETCH=true` in any environment to force-skip these
 * fetches (e.g., for CI test builds that should never touch a database).
 */

const isLocalSupabaseUrl = (url: string | undefined): boolean => {
  if (!url) return true; // Treat missing URL the same as unreachable
  return url.includes("127.0.0.1") || url.includes("localhost");
};

const isCiOrVercel = (): boolean => {
  return Boolean(process.env.VERCEL) || Boolean(process.env.CI);
};

/**
 * Returns true if static-render Supabase fetches should be skipped.
 *
 * - Explicit opt-out: `SKIP_BUILD_DB_FETCH=true`
 * - Implicit safety: running on Vercel/CI with a localhost Supabase URL
 *   (the env is misconfigured; do not block the build)
 */
export function shouldSkipBuildTimeDbFetch(supabaseUrl?: string): boolean {
  if (process.env.SKIP_BUILD_DB_FETCH === "true") return true;
  if (isCiOrVercel() && isLocalSupabaseUrl(supabaseUrl)) return true;
  return false;
}

/**
 * One-line warning describing why the fetch was skipped. Used in console output
 * so the misconfiguration is visible in Vercel build logs.
 */
export function buildTimeSkipReason(supabaseUrl?: string): string {
  if (process.env.SKIP_BUILD_DB_FETCH === "true") {
    return "SKIP_BUILD_DB_FETCH=true";
  }
  if (isCiOrVercel() && isLocalSupabaseUrl(supabaseUrl)) {
    return `running on ${process.env.VERCEL ? "Vercel" : "CI"} with localhost Supabase URL ("${supabaseUrl ?? "<unset>"}") — set NEXT_PUBLIC_SUPABASE_URL to a reachable host in this environment`;
  }
  return "unknown";
}
