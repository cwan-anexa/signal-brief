/**
 * Supabase Server Client
 *
 * This module provides a Supabase client for server-side usage in Next.js App Router.
 *
 * SECURITY NOTE:
 * ✅ This client can use either:
 *    - NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (anon key) - Respects RLS policies
 *    - SUPABASE_SECRET_KEY (service role key) - Bypasses RLS, full admin access
 *
 * By default, this uses the publishable key for safety. Only use the service role
 * key when you explicitly need to bypass RLS (e.g., admin operations).
 *
 * Usage:
 * - Server Components: ✅ Safe to use
 * - Route Handlers: ✅ Safe to use
 * - API Routes: ✅ Safe to use
 * - Server Actions: ✅ Safe to use
 * - Client Components: ❌ Use browser client instead
 *
 * @see https://supabase.com/docs/guides/auth/server-side/creating-a-client
 */

import { createServerClient as createClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { clientEnv } from "@/lib/env";
import type { Database } from "@/lib/db/types";

/**
 * Create a Supabase client for server-side operations
 *
 * This client uses the publishable (anon) key by default and respects RLS policies.
 * Handles cookie operations for session management in Next.js App Router.
 *
 * @returns Typed Supabase client for server usage
 * @throws Error if required environment variables are not set
 *
 * @example
 * ```tsx
 * // ✅ Server Component
 * import { createServerClient } from "@/lib/supabase/server"
 *
 * export default async function TrackersList() {
 *   const supabase = await createServerClient()
 *   const { data: trackers } = await supabase.from("trackers").select("*")
 *
 *   return <div>{trackers?.length} trackers</div>
 * }
 * ```
 *
 * @example
 * ```ts
 * // ✅ Route Handler
 * import { createServerClient } from "@/lib/supabase/server"
 *
 * export async function GET() {
 *   const supabase = await createServerClient()
 *   const { data } = await supabase.auth.getUser()
 *   return Response.json(data)
 * }
 * ```
 */
export async function createServerClient() {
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

  const cookieStore = await cookies();

  return createClient<Database>(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // The `setAll` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing
          // user sessions.
        }
      },
    },
  });
}

/**
 * Create a Supabase client with service role access (bypasses RLS)
 *
 * ⚠️ SECURITY WARNING: This client has FULL admin access and bypasses all RLS policies.
 * Only use for:
 * - Webhooks (Stripe, etc.) that need to update user data without a session
 * - Admin operations that explicitly need to bypass RLS
 * - Background jobs/cron tasks
 *
 * ❌ NEVER use this for user-facing operations or expose it to client code!
 *
 * @returns Typed Supabase client with service role privileges
 * @throws Error if SUPABASE_SECRET_KEY is not set
 *
 * @example
 * ```ts
 * // ✅ Stripe Webhook
 * import { createServiceRoleClient } from "@/lib/supabase/server"
 *
 * export async function POST(req: Request) {
 *   const supabase = createServiceRoleClient()
 *   await supabase.from("profiles").update({ tier: "pro" }).eq("user_id", userId)
 * }
 * ```
 */
export function createServiceRoleClient() {
  const supabaseUrl = clientEnv.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL is not set. Please check your .env.local file."
    );
  }

  if (!supabaseServiceKey) {
    throw new Error(
      "SUPABASE_SECRET_KEY is not set. Please check your .env.local file."
    );
  }

  return createClient<Database>(supabaseUrl, supabaseServiceKey, {
    cookies: {
      getAll() {
        return [];
      },
      setAll() {
        // Service role client doesn't need cookies
      },
    },
  });
}
