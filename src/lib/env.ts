import { z } from "zod";

/**
 * Environment Variable Schema
 *
 * IMPORTANT SECURITY NOTE:
 * - Next.js only exposes variables prefixed with `NEXT_PUBLIC_` to the client bundle
 * - Variables without `NEXT_PUBLIC_` are ONLY available on the server
 * - This file separates client and server env vars to prevent accidental secret exposure
 *
 * Usage:
 * - Use `serverEnv` in: Server Components, Route Handlers, API Routes, Server Actions
 * - Use `clientEnv` in: Client Components (only safe public variables)
 */

/**
 * Client-side environment variables
 * These are exposed to the browser bundle - ONLY include safe, public values
 * All variables MUST be prefixed with NEXT_PUBLIC_
 */
const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
  // Add other NEXT_PUBLIC_* variables here as needed
});

/**
 * Server-side environment variables
 * These are NEVER exposed to the client - safe for secrets
 * Use ONLY in server components, route handlers, and API routes
 */
const serverEnvSchema = z.object({
  // Node environment
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  // Database (when added)
  DATABASE_URL: z.string().url().optional(),

  // AI/LLM (when added)
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),

  // Auth (when added)
  NEXTAUTH_SECRET: z.string().min(32).optional(),
  NEXTAUTH_URL: z.string().url().optional(),

  // External services (when added)
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_ANON_KEY: z.string().optional(),

  // Redis/Cache (when added)
  REDIS_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),

  // Monitoring (when added)
  SENTRY_DSN: z.string().url().optional(),
  POSTHOG_KEY: z.string().optional(),
  POSTHOG_HOST: z.string().url().optional(),
});

/**
 * Validated client-side environment variables
 * SAFE to use in client components - only contains NEXT_PUBLIC_* variables
 *
 * @example
 * ```tsx
 * "use client"
 * import { clientEnv } from "@/lib/env"
 * export function MyComponent() {
 *   return <div>{clientEnv.NEXT_PUBLIC_APP_URL}</div>
 * }
 * ```
 */
export const clientEnv = clientEnvSchema.parse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
});

/**
 * Validated server-side environment variables
 * ONLY use in server components, route handlers, API routes, or server actions
 * Contains secrets - NEVER import in client components!
 *
 * @example
 * ```ts
 * // ✅ Server Component
 * import { serverEnv } from "@/lib/env"
 * export default function ServerPage() {
 *   return <div>API Key exists: {serverEnv.OPENAI_API_KEY ? "Yes" : "No"}</div>
 * }
 *
 * // ✅ Route Handler
 * import { serverEnv } from "@/lib/env"
 * export async function GET() {
 *   const apiKey = serverEnv.OPENAI_API_KEY
 *   // ...
 * }
 *
 * // ❌ NEVER do this in a client component!
 * "use client"
 * import { serverEnv } from "@/lib/env" // This will cause build errors
 * ```
 */
export const serverEnv = serverEnvSchema.parse({
  NODE_ENV: process.env.NODE_ENV,
  DATABASE_URL: process.env.DATABASE_URL,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
  NEXTAUTH_URL: process.env.NEXTAUTH_URL,
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
  REDIS_URL: process.env.REDIS_URL,
  UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
  UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
  SENTRY_DSN: process.env.SENTRY_DSN,
  POSTHOG_KEY: process.env.POSTHOG_KEY,
  POSTHOG_HOST: process.env.POSTHOG_HOST,
});

/**
 * Type exports for environment variables
 */
export type ClientEnv = z.infer<typeof clientEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;
