/**
 * Supabase Client Configuration
 *
 * This module provides typed Supabase clients for server-side usage.
 *
 * IMPORTANT SECURITY NOTE:
 * ⚠️  The server client uses the SUPABASE_SECRET_KEY (service role key) which:
 *     - Bypasses ALL Row Level Security (RLS) policies
 *     - Has FULL admin access to read/write/delete any data
 *     - MUST remain server-only - NEVER expose to client code
 *
 * Usage:
 * - Server Components: ✅ Safe to use
 * - Route Handlers: ✅ Safe to use
 * - API Routes: ✅ Safe to use
 * - Client Components: ❌ NEVER import this file
 *
 * For client-side queries, create a separate client using NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 * which respects RLS policies.
 *
 * @see https://supabase.com/docs/guides/auth/service-role-key
 */

import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { clientEnv, serverEnv } from "@/lib/env";
import { Database } from "@/lib/db/types";

/**
 * Typed Supabase client for server-side operations
 * Uses service role key for full database access (bypasses RLS)
 */
export type TypedSupabaseClient = SupabaseClient<Database>;

/**
 * Create a Supabase client for server-side operations
 *
 * This client uses the service role key and has full admin access.
 * It bypasses Row Level Security policies.
 *
 * ⚠️  SECURITY WARNING: This client MUST only be used in server-side code:
 *     - Server Components (default in Next.js App Router)
 *     - Route Handlers (src/app/api/...)
 *     - Server Actions
 *
 * NEVER use this in client components or expose the service role key to the browser.
 *
 * @returns Typed Supabase client with full database access
 * @throws Error if required environment variables are not set
 *
 * @example
 * ```ts
 * // ✅ Server Component
 * import { getSupabaseServerClient } from "@/lib/db/client"
 *
 * export default async function ServerPage() {
 *   const supabase = getSupabaseServerClient()
 *   const { data } = await supabase.from("trackers").select("*")
 *   return <div>{data?.length} trackers</div>
 * }
 * ```
 *
 * @example
 * ```ts
 * // ✅ Route Handler
 * import { getSupabaseServerClient } from "@/lib/db/client"
 *
 * export async function GET() {
 *   const supabase = getSupabaseServerClient()
 *   const { data, error } = await supabase
 *     .from("digests")
 *     .select("*")
 *     .eq("status", "completed")
 *   return Response.json({ data, error })
 * }
 * ```
 */
export function getSupabaseServerClient(): TypedSupabaseClient {
  const supabaseUrl = clientEnv.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = serverEnv.SUPABASE_SECRET_KEY;

  if (!supabaseUrl) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL is not set. Please check your .env.local file."
    );
  }

  if (!supabaseKey) {
    throw new Error(
      "SUPABASE_SECRET_KEY is not set. Please check your .env.local file."
    );
  }

  return createClient<Database>(supabaseUrl, supabaseKey, {
    auth: {
      // Server client doesn't need auth helpers since it uses service role key
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Type helper to extract table row types from Database
 *
 * @example
 * ```ts
 * type Tracker = Tables<"trackers">
 * // Equivalent to: Database["public"]["Tables"]["trackers"]["Row"]
 * ```
 */
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

/**
 * Type helper to extract table insert types from Database
 *
 * @example
 * ```ts
 * type TrackerInsert = TablesInsert<"trackers">
 * // Equivalent to: Database["public"]["Tables"]["trackers"]["Insert"]
 * ```
 */
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

/**
 * Type helper to extract table update types from Database
 *
 * @example
 * ```ts
 * type TrackerUpdate = TablesUpdate<"trackers">
 * // Equivalent to: Database["public"]["Tables"]["trackers"]["Update"]
 * ```
 */
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
