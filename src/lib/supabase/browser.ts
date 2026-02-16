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
 * AUTH INTEGRATION:
 * - Uses Clerk as third-party auth provider
 * - Injects Clerk session token via Authorization header
 * - Supabase validates token via JWT claims (auth.jwt()->>'sub')
 * - No cookie-based auth needed
 *
 * Usage:
 * - Client Components: ✅ Safe to use
 * - Browser APIs: ✅ Safe to use
 * - Event handlers: ✅ Safe to use
 *
 * DO NOT use the server client (SUPABASE_SECRET_KEY) in browser code.
 *
 * @see https://supabase.com/docs/guides/auth/third-party/clerk
 */

"use client";

import { createClient } from "@supabase/supabase-js";
import { useAuth } from "@clerk/nextjs";
import { useMemo } from "react";
import { clientEnv } from "@/lib/env";
import type { Database } from "@/lib/db/types";

/**
 * React hook to create a Supabase client authenticated with Clerk session token.
 *
 * Use this in client components for authenticated database queries.
 * The Clerk token is automatically injected and refreshed.
 *
 * @returns Typed Supabase client for browser usage
 * @throws Error if required environment variables are not set
 *
 * @example
 * ```tsx
 * // ✅ Client Component
 * "use client"
 * import { useSupabaseClient } from "@/lib/supabase/browser"
 * import { useEffect, useState } from "react"
 *
 * export default function TrackersList() {
 *   const [trackers, setTrackers] = useState([])
 *   const supabase = useSupabaseClient()
 *
 *   useEffect(() => {
 *     supabase.from("trackers").select("*").then(({ data }) => {
 *       setTrackers(data ?? [])
 *     })
 *   }, [supabase])
 *
 *   return <div>{trackers.length} trackers</div>
 * }
 * ```
 */
export function useSupabaseClient() {
  const { getToken } = useAuth();

  return useMemo(() => {
    const supabaseUrl = clientEnv.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error(
        "Supabase environment variables are not set. Please check your .env.local file."
      );
    }

    return createClient<Database>(supabaseUrl, supabaseKey, {
      global: {
        fetch: async (url, options = {}) => {
          const token = await getToken({ template: "supabase" });
          const headers = new Headers(options.headers);
          if (token) {
            headers.set("Authorization", `Bearer ${token}`);
          }
          return fetch(url, { ...options, headers });
        },
      },
    });
  }, [getToken]);
}

/**
 * @deprecated Use `useSupabaseClient()` hook instead.
 * Kept for backwards compatibility during migration.
 * This creates an UNAUTHENTICATED client (no Clerk token).
 *
 * @example
 * ```tsx
 * // ❌ OLD - Unauthenticated
 * const supabase = createBrowserClient()
 *
 * // ✅ NEW - Authenticated with Clerk
 * const supabase = useSupabaseClient()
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
