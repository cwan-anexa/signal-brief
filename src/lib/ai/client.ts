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
 * Cached OpenAI client instance (lazy-loaded)
 * Prevents instantiation during build time when API key may not be available
 */
let _openaiClient: OpenAI | null = null;

/**
 * Get or create the OpenAI client instance
 * Lazy-loads the client on first access to avoid build-time failures
 *
 * @throws {Error} If OPENAI_API_KEY is not set (only when actually used)
 * @returns OpenAI client instance
 */
function getOpenAIClient(): OpenAI {
  if (_openaiClient) {
    return _openaiClient;
  }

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

  _openaiClient = new OpenAI({ apiKey });
  return _openaiClient;
}

/**
 * OpenAI client instance (lazy-loaded)
 * Only instantiated when first accessed, not at import time
 *
 * IMPORTANT: This prevents build failures when OPENAI_API_KEY is missing
 * The error only throws when you actually try to use the client
 *
 * @see https://platform.openai.com/docs/quickstart
 */
export const openai = new Proxy({} as OpenAI, {
  get(_target, prop) {
    const client = getOpenAIClient();
    const value = client[prop as keyof OpenAI];
    return typeof value === "function" ? value.bind(client) : value;
  },
});
