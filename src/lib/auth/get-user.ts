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
import { getAnonSessionId, ANON_COOKIE_NAME } from "@/lib/auth/anonymous";
import { cookies } from "next/headers";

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
 * Actor with session metadata
 * Includes information about how the session was created
 */
export interface ActorWithMetadata {
  actor: Actor;
  /** Whether a fallback session was created this request (indicates cookies likely disabled) */
  fallbackSessionCreated: boolean;
}

/**
 * Create a fallback anonymous session when middleware didn't create one
 *
 * This is a defensive measure. Under normal operation, middleware should
 * create anonymous sessions. If we reach this function, it indicates:
 * - Middleware didn't run (edge case)
 * - Cookies were deleted between middleware and handler
 * - Non-browser client without cookie support
 *
 * @returns The newly created session ID
 *
 * @internal This function has side effects (sets cookies) and should only
 * be called from getActor() as a last resort.
 */
async function createFallbackSession(): Promise<string> {
  // Generate new session ID
  const sessionId = crypto.randomUUID();

  // Set cookie for future requests
  // Note: This won't help if cookies are disabled, but we try anyway
  const cookieStore = await cookies();

  try {
    cookieStore.set(ANON_COOKIE_NAME, sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    // Log warning - this should be rare
    // In production, monitor this metric to detect middleware issues
    if (process.env.NODE_ENV === "production") {
      console.warn("[Auth] Created fallback anonymous session. This indicates middleware may not be running correctly.", {
        sessionId: sessionId.slice(0, 8) + "...", // Log prefix only for privacy
      });
    }
  } catch (error) {
    // Cookie setting failed (likely cookies disabled or Server Component context)
    // Continue anyway - we'll return the session ID for this request
    // but it won't persist to future requests
    console.warn("[Auth] Failed to set fallback session cookie:", error);
  }

  return sessionId;
}

/**
 * Get the actor (user or anonymous) making the current request
 *
 * Flow:
 * 1. Try to get authenticated user from Supabase
 * 2. If authenticated → return UserActor
 * 3. If not authenticated → try to get anonymous session ID
 * 4. If anonymous session exists → return AnonActor
 * 5. If neither → create new anonymous session and return AnonActor
 *
 * NOTE: Step 5 is a defensive fallback. Under normal operation, middleware
 * should create anonymous sessions. If we reach step 5, it indicates:
 * - Middleware didn't run (shouldn't happen)
 * - Cookies are disabled (can't persist session)
 * - Non-browser client without cookie support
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
  const { actor } = await getActorWithMetadata();
  return actor;
}

/**
 * Get actor with metadata about session creation
 *
 * Use this version when you need to know if cookies are working
 * (e.g., for rate limiting fallback or showing user warnings)
 *
 * @returns Actor and metadata about session creation
 *
 * @example
 * ```typescript
 * const { actor, fallbackSessionCreated } = await getActorWithMetadata();
 *
 * if (fallbackSessionCreated) {
 *   // Cookies likely disabled - use IP-based rate limiting
 *   const rateLimitKey = `ip:${getClientIp(request)}`;
 * }
 * ```
 */
export async function getActorWithMetadata(): Promise<ActorWithMetadata> {
  // Step 1: Try to get authenticated user from Supabase
  const supabase = await createServerClient();
  const { data, error } = await supabase.auth.getUser();

  // If authenticated user exists (and no error), return UserActor
  if (!error && data.user) {
    return {
      actor: {
        actorType: "user",
        userId: data.user.id,
      },
      fallbackSessionCreated: false,
    };
  }

  // Step 2: Not authenticated, try to get anonymous session ID
  const anonId = await getAnonSessionId();

  if (anonId) {
    return {
      actor: {
        actorType: "anon",
        anonId,
      },
      fallbackSessionCreated: false,
    };
  }

  // Step 3: No anonymous session exists - create one as defensive fallback
  // This ensures we always have a session for tracking, even if middleware failed
  const newSessionId = await createFallbackSession();

  return {
    actor: {
      actorType: "anon",
      anonId: newSessionId,
    },
    fallbackSessionCreated: true, // Indicates cookies likely disabled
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
