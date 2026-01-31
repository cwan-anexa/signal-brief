# Authentication & Authorization Patterns

## Overview

This directory contains authentication and authorization utilities for API routes.

## Core Concepts

- **Authentication**: Who you are (user ID from Supabase)
- **Authorization**: What you're allowed to do (endpoint-specific logic)
- **Actor**: The entity making a request (authenticated user OR anonymous user)

## Getting the Actor

Use `getActor()` at the top of route handlers to identify who is making the request:

```typescript
import { getActor } from "@/lib/auth/get-user";

export async function POST(request: NextRequest) {
  const actor = await getActor();

  // actor is either:
  // { actorType: "user", userId: "..." }
  // { actorType: "anon", anonId: "..." }
}
```

## Pattern 1: Auth-Only Endpoints

For endpoints that require authentication, return 401 for anonymous users:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/auth/get-user";
import { createErrorResponse, generateRequestId } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  const actor = await getActor();

  // Require authentication
  if (actor.actorType !== "user") {
    return NextResponse.json(
      createErrorResponse(
        "UNAUTHORIZED",
        "You must be logged in to access this endpoint",
        requestId
      ),
      { status: 401 }
    );
  }

  // Now we know actor.userId is available
  const userId = actor.userId;

  // ... rest of endpoint logic
}
```

## Pattern 2: Mixed Endpoints (Auth + Anonymous)

For endpoints that allow both authenticated and anonymous users:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/auth/get-user";

export async function POST(request: NextRequest) {
  const actor = await getActor();

  // Different behavior based on actor type
  if (actor.actorType === "user") {
    // Authenticated user logic
    const userId = actor.userId;
    await createTracker({ owner_user_id: userId });
  } else {
    // Anonymous user logic
    const anonId = actor.anonId;
    await createTracker({ owner_user_id: null });
  }

  // ... rest of endpoint logic
}
```

## Pattern 3: Rate Limiting by Actor

Use actor identity for rate limiting:

```typescript
import { getActor } from "@/lib/auth/get-user";

export async function POST(request: NextRequest) {
  const actor = await getActor();

  // Create rate limit key based on actor
  const rateLimitKey = actor.actorType === "user"
    ? `user:${actor.userId}`
    : `anon:${actor.anonId}`;

  // Check rate limit
  const allowed = await checkRateLimit(rateLimitKey, {
    limit: actor.actorType === "user" ? 100 : 10, // Higher limit for authenticated users
    window: "1h",
  });

  if (!allowed) {
    return NextResponse.json(
      createErrorResponse("RATE_LIMITED", "Too many requests", requestId),
      { status: 429 }
    );
  }

  // ... rest of endpoint logic
}
```

## Pattern 4: Logging Actor Identity

Always log actor identity for monitoring and debugging:

```typescript
import { createLogger } from "@/lib/logging/logger";
import { getActor } from "@/lib/auth/get-user";

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });

  const actor = await getActor();

  // Log actor identity (never log sensitive data)
  log.info(
    {
      actorType: actor.actorType,
      actorId: actor.actorType === "user" ? actor.userId : actor.anonId,
    },
    "actor_identified"
  );

  // ... rest of endpoint logic
}
```

## Type Guards

Use type guards for type-safe actor handling:

```typescript
import { getActor, isUserActor, isAnonActor } from "@/lib/auth/get-user";

const actor = await getActor();

if (isUserActor(actor)) {
  // TypeScript knows actor.userId exists
  console.log(actor.userId);
}

if (isAnonActor(actor)) {
  // TypeScript knows actor.anonId exists
  console.log(actor.anonId);
}
```

## Database Ownership Patterns

### Trackers and User-Owned Resources

When creating resources that should be owned by the user:

```typescript
const actor = await getActor();

const tracker = await createTracker({
  title: "My Tracker",
  owner_user_id: actor.actorType === "user" ? actor.userId : null,
  // ... other fields
});
```

### Anonymous Usage Tracking

For tracking anonymous activity (e.g., rate limiting, usage analytics):

```typescript
const actor = await getActor();

if (actor.actorType === "anon") {
  await logUsageEvent({
    anon_session_id: actor.anonId,
    event_type: "digest_generated",
    timestamp: new Date(),
  });
}
```

## Security Best Practices

1. **Always get actor at the start of the handler** - Don't rely on middleware-set headers
2. **Never log sensitive data** - Log actor type and ID, never tokens or cookies
3. **Validate permissions** - Actor identity alone doesn't guarantee authorization
4. **Use RLS policies** - Database-level security as a second layer
5. **Rate limit by actor** - Prevent abuse from both authenticated and anonymous users

## Anonymous Session Management

Anonymous sessions are managed via httpOnly cookies with a **multi-layer creation strategy**:

- **Cookie name**: `anon_session`
- **Lifetime**: 7 days
- **Created by**:
  - **Primary**: Middleware (for all unauthenticated requests)
  - **Fallback**: Route handlers (defensive programming)
- **Deleted on**: Successful OAuth login
- **Purpose**: Stable identity for rate limiting and usage tracking

### Session Creation Flow

1. **Middleware** (primary, runs on all requests):
   - Checks if user is authenticated
   - If not, ensures anonymous session cookie exists
   - Sets cookie on response

2. **Route Handler** (defensive fallback):
   - Calls `getActor()` at start of handler
   - If no session found, creates one immediately
   - Logs warning (indicates middleware issue)

This multi-layer approach ensures:
- ✅ **Always have a session** for tracking
- ✅ **Middleware failure doesn't break tracking**
- ✅ **Monitoring alerts** when fallback activates
- ✅ **Graceful degradation** if cookies are disabled

See `src/lib/auth/anonymous.ts` for middleware implementation.
See `src/lib/auth/get-user.ts` for fallback implementation.

## Migration from Unauthenticated to Authenticated

When a user logs in, you may want to migrate their anonymous data:

```typescript
// In OAuth callback route
const anonId = await getAnonSessionId();

if (anonId && userId) {
  // Migrate anonymous trackers to user
  await migrateAnonTrackers(anonId, userId);

  // Delete anonymous session cookie
  deleteAnonSessionCookie(response);
}
```

## Testing

See `src/lib/auth/__tests__/get-user.test.ts` for comprehensive test examples.
