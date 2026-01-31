/**
 * Supabase Browser Client
 *
 * This module provides a Supabase client for client-side usage.
 *
 * SECURITY NOTE:
 * ✅ This client uses NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (anon key) which:
 *    - Respects Row Level Security (RLS) policies
 *    - Only has permissions granted by RLS
 *    - Safe to use in client components and browser code
 *
 * Usage:
 * - Client Components: ✅ Safe to use
 * - Browser APIs: ✅ Safe to use
 * - Event handlers: ✅ Safe to use
 *
 * DO NOT use the server client (SUPABASE_SECRET_KEY) in browser code.
 *
 * @see https://supabase.com/docs/guides/auth/server-side/creating-a-client
 */

import { createBrowserClient as createClient } from "@supabase/ssr";
import { clientEnv } from "@/lib/env";
import type { Database } from "@/lib/db/types";

/**
 * Create a Supabase client for browser/client-side operations
 *
 * This client uses the publishable (anon) key and respects RLS policies.
 * Safe to use in client components, event handlers, and browser APIs.
 *
 * @returns Typed Supabase client for browser usage
 * @throws Error if required environment variables are not set
 *
 * @example
 * ```tsx
 * // ✅ Client Component
 * "use client"
 * import { createBrowserClient } from "@/lib/supabase/browser"
 * import { useEffect, useState } from "react"
 *
 * export default function TrackersList() {
 *   const [trackers, setTrackers] = useState([])
 *   const supabase = createBrowserClient()
 *
 *   useEffect(() => {
 *     supabase.from("trackers").select("*").then(({ data }) => {
 *       setTrackers(data ?? [])
 *     })
 *   }, [])
 *
 *   return <div>{trackers.length} trackers</div>
 * }
 * ```
 */
export function createBrowserClient() {
  const supabaseUrl = clientEnv.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL is not set. Please check your .env.local file."
    );
  }

  if (!supabaseKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set. Please check your .env.local file."
    );
  }

  return createClient<Database>(supabaseUrl, supabaseKey);
}
