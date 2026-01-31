/**
 * Actor Identification for API Routes
 *
 * Provides a normalized way to identify who is making API requests:
 * - Authenticated users (via Supabase Auth)
 * - Anonymous users (via anonymous session cookie)
 *
 * Key Concepts:
 * - **Actor**: The entity making the request (user or anonymous)
 * - **Authentication**: Who you are (user ID from Supabase)
 * - **Authorization**: What you're allowed to do (implemented separately)
 *
 * Usage Pattern:
 * 1. Call getActor() at the top of route handlers
 * 2. For auth-only endpoints: check actorType === "user"
 * 3. For mixed endpoints: use anonId for rate limiting
 * 4. When writing to DB: associate data with userId or anonId
 *
 * @see src/lib/auth/anonymous.ts for anonymous session management
 * @see src/lib/supabase/server.ts for Supabase server client
 */

import { createServerClient } from "@/lib/supabase/server";
import { getAnonSessionId } from "@/lib/auth/anonymous";

/**
 * Actor types that can make requests
 */
export type ActorType = "user" | "anon";

/**
 * Authenticated user actor
 */
export interface UserActor {
  actorType: "user";
  userId: string;
}

/**
 * Anonymous user actor
 */
export interface AnonActor {
  actorType: "anon";
  anonId: string;
}

/**
 * Normalized actor identity
 * Discriminated union for type-safe actor handling
 */
export type Actor = UserActor | AnonActor;

/**
 * Get the actor (user or anonymous) making the current request
 *
 * Flow:
 * 1. Try to get authenticated user from Supabase
 * 2. If authenticated → return UserActor
 * 3. If not authenticated → try to get anonymous session ID
 * 4. If anonymous session exists → return AnonActor
 * 5. If neither → return AnonActor with special "no-session" ID
 *
 * @returns Actor identity (user or anonymous)
 *
 * @example
 * ```ts
 * // In a route handler
 * export async function POST(request: NextRequest) {
 *   const actor = await getActor();
 *
 *   // Auth-only endpoint
 *   if (actor.actorType !== "user") {
 *     return NextResponse.json(
 *       { success: false, code: "UNAUTHORIZED", message: "Login required" },
 *       { status: 401 }
 *     );
 *   }
 *
 *   // Use userId for ownership
 *   await createTracker({ owner_user_id: actor.userId });
 * }
 * ```
 *
 * @example
 * ```ts
 * // Mixed endpoint (auth + anonymous)
 * export async function POST(request: NextRequest) {
 *   const actor = await getActor();
 *
 *   // Rate limit by actor
 *   const rateLimitKey = actor.actorType === "user"
 *     ? `user:${actor.userId}`
 *     : `anon:${actor.anonId}`;
 *
 *   await checkRateLimit(rateLimitKey);
 * }
 * ```
 */
export async function getActor(): Promise<Actor> {
  // Step 1: Try to get authenticated user from Supabase
  const supabase = await createServerClient();
  const { data, error } = await supabase.auth.getUser();

  // If authenticated user exists (and no error), return UserActor
  if (!error && data.user) {
    return {
      actorType: "user",
      userId: data.user.id,
    };
  }

  // Step 2: Not authenticated, try to get anonymous session ID
  const anonId = await getAnonSessionId();

  if (anonId) {
    return {
      actorType: "anon",
      anonId,
    };
  }

  // Step 3: No anonymous session either (shouldn't happen if middleware is set up)
  // Return a fallback anonymous actor
  // This indicates the request bypassed middleware or cookies are disabled
  return {
    actorType: "anon",
    anonId: "no-session",
  };
}

/**
 * Type guard to check if actor is an authenticated user
 *
 * @param actor - The actor to check
 * @returns true if actor is a UserActor
 *
 * @example
 * ```ts
 * const actor = await getActor();
 * if (isUserActor(actor)) {
 *   console.log(actor.userId); // TypeScript knows this exists
 * }
 * ```
 */
export function isUserActor(actor: Actor): actor is UserActor {
  return actor.actorType === "user";
}

/**
 * Type guard to check if actor is anonymous
 *
 * @param actor - The actor to check
 * @returns true if actor is an AnonActor
 *
 * @example
 * ```ts
 * const actor = await getActor();
 * if (isAnonActor(actor)) {
 *   console.log(actor.anonId); // TypeScript knows this exists
 * }
 * ```
 */
export function isAnonActor(actor: Actor): actor is AnonActor {
  return actor.actorType === "anon";
}
