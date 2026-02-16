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
 * AUTH INTEGRATION (Native Clerk-Supabase):
 * - Uses Clerk's native Supabase integration (recommended, not JWT templates)
 * - Injects Clerk session token via custom fetch() override
 * - Token is automatically included in all Supabase requests
 * - Supabase RLS policies can access user_id via auth.uid()
 * - No JWT template configuration needed in Clerk Dashboard
 *
 * Usage:
 * - Server Components: ✅ Safe to use
 * - Route Handlers: ✅ Safe to use
 * - API Routes: ✅ Safe to use
 * - Server Actions: ✅ Safe to use
 * - Client Components: ❌ Use browser client instead
 *
 * @see https://clerk.com/docs/guides/development/integrations/databases/supabase
 */

import { createClient } from "@supabase/supabase-js";
import { auth } from "@clerk/nextjs/server";
import { clientEnv } from "@/lib/env";
import type { Database } from "@/lib/db/types";

/**
 * Create a Supabase client authenticated with Clerk session token
 *
 * Uses Clerk's native Supabase integration (modern approach):
 * - No JWT templates needed
 * - Token automatically injected via custom fetch() override
 * - Works with Supabase RLS policies using auth.uid()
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
 *   const { data } = await supabase.from("profiles").select("*").single()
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

  // Native Clerk-Supabase integration (recommended approach, not JWT templates)
  // Uses accessToken callback to inject Clerk session token into Supabase requests
  // @see https://clerk.com/docs/guides/development/integrations/databases/supabase
  return createClient<Database>(supabaseUrl, supabaseKey, {
    global: {
      async fetch(url, options = {}) {
        const clerkToken = await auth().then((a) => a.getToken());

        const headers = new Headers(options.headers);
        if (clerkToken) {
          headers.set("Authorization", `Bearer ${clerkToken}`);
        }

        return fetch(url, { ...options, headers });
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

  return createClient<Database>(supabaseUrl, supabaseServiceKey);
}
