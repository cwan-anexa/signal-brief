import OpenAI from "openai";
import { serverEnv } from "@/lib/env";

/**
 * OpenAI Client (Server-Only)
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
 * import { openai } from "@/lib/ai/client"
 * export async function POST() {
 *   const completion = await openai.chat.completions.create({...})
 * }
 *
 * // ❌ Client Component
 * "use client"
 * import { openai } from "@/lib/ai/client" // NEVER do this!
 * ```
 */

/**
 * Validates that OPENAI_API_KEY is present and throws a clear error if missing.
 * Fails fast at import time to catch configuration issues early.
 */
function getApiKey(): string {
  const apiKey = serverEnv.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "Missing required environment variable: OPENAI_API_KEY\n\n" +
        "To fix this:\n" +
        "1. Copy .env.local.example to .env.local\n" +
        "2. Add your OpenAI API key: OPENAI_API_KEY=sk-...\n" +
        "3. Get your key from: https://platform.openai.com/api-keys\n\n" +
        "Note: Never commit .env.local to git - it contains secrets!"
    );
  }

  return apiKey;
}

/**
 * Singleton OpenAI client instance
 * Configured with API key from environment variables
 *
 * @see https://platform.openai.com/docs/quickstart
 */
export const openai = new OpenAI({
  apiKey: getApiKey(),
});
