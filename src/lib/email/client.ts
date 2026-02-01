import { Resend } from "resend";
import { serverEnv } from "@/lib/env";

/**
 * Resend Email Client (Server-Only)
 *
 * SECURITY: This module MUST ONLY be imported in server-side code:
 * - Server Components (no "use client")
 * - Route Handlers (/app/api/*)
 * - Server Actions
 * - Background jobs
 *
 * ❌ NEVER import this in client components - it contains API keys!
 *
 * @example
 * ```ts
 * // ✅ Route Handler
 * import { resend } from "@/lib/email/client"
 * export async function POST() {
 *   const result = await resend.emails.send({...})
 * }
 *
 * // ❌ Client Component
 * "use client"
 * import { resend } from "@/lib/email/client" // NEVER do this!
 * ```
 */

/**
 * Cached Resend client instance (lazy-loaded)
 * Prevents instantiation during build time when API key may not be available
 */
let _resendClient: Resend | null = null;

/**
 * Get or create the Resend client instance
 * Lazy-loads the client on first access to avoid build-time failures
 *
 * @throws {Error} If RESEND_API_KEY is not set (only when actually used)
 * @returns Resend client instance
 */
function getResendClient(): Resend {
  if (_resendClient) {
    return _resendClient;
  }

  const apiKey = serverEnv.RESEND_API_KEY;

  if (!apiKey) {
    throw new Error(
      "Missing required environment variable: RESEND_API_KEY\n\n" +
        "To fix this:\n" +
        "1. Copy .env.local.example to .env.local\n" +
        "2. Add your Resend API key: RESEND_API_KEY=re_...\n" +
        "3. Get your key from: https://resend.com/api-keys\n\n" +
        "Note: Never commit .env.local to git - it contains secrets!"
    );
  }

  _resendClient = new Resend(apiKey);
  return _resendClient;
}

/**
 * Resend client instance (lazy-loaded)
 * Only instantiated when first accessed, not at import time
 *
 * IMPORTANT: This prevents build failures when RESEND_API_KEY is missing
 * The error only throws when you actually try to use the client
 *
 * @see https://resend.com/docs
 */
export const resend = new Proxy({} as Resend, {
  get(_target, prop) {
    const client = getResendClient();
    const value = client[prop as keyof Resend];
    return typeof value === "function" ? value.bind(client) : value;
  },
});

/**
 * Get the sender email address for outbound emails
 * Returns configured RESEND_FROM or defaults to Resend's test domain
 *
 * @returns Sender email address
 */
export function getFromEmail(): string {
  return serverEnv.RESEND_FROM ?? "onboarding@resend.dev";
}
