# Sentry Error Tracking Setup

This document describes the Sentry error tracking setup for the News Aggregator application.

## Overview

Sentry is configured to capture errors from both client and server-side code, with automatic context enrichment including request IDs, user IDs, and feature tags.

## Environment Variables

Add the following to your `.env.local`:

```bash
# Sentry Configuration (Get from: https://sentry.io)
# DSN is public and safe to expose (it's a write-only key)
NEXT_PUBLIC_SENTRY_DSN=https://your-dsn@sentry.io/project-id

# Optional: Only needed for source map upload in CI/production builds
# Keep these server-side only (no NEXT_PUBLIC_ prefix)
SENTRY_AUTH_TOKEN=your-auth-token
SENTRY_ORG=your-org
SENTRY_PROJECT=your-project

# Optional: Enable Sentry in development (disabled by default to reduce noise)
# SENTRY_ENABLED_IN_DEV=true
```

## Configuration Files

### Client Configuration
**File:** `sentry.client.config.ts`

Configures browser-side error tracking with:
- Session replay for debugging
- Filtered error reporting (development disabled by default)
- 10% trace sampling rate

### Server Configuration
**File:** `sentry.server.config.ts`

Configures server-side error tracking with:
- API route error capture
- 10% trace sampling rate
- Filtered error reporting (development disabled by default)

### Instrumentation
**File:** `instrumentation.ts`

Initializes Sentry when the Next.js server starts.

## Usage in API Routes

### Basic Setup

Add Sentry context at the start of each API route:

```typescript
import { setSentryRequestContext, captureException } from "@/lib/monitoring/sentry";

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();

  // Set context for all errors in this request
  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: request.method,
  });

  try {
    // Your handler logic
  } catch (error) {
    // Capture with additional context
    captureException(error, {
      feature: "your_feature",
      additionalContext: "value",
    });

    // Handle error response
  }
}
```

### With User Context

```typescript
// After authentication
const actor = await getActor();

if (actor.actorType === "user") {
  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: request.method,
    userId: actor.userId, // Adds user context
  });
}
```

## Utilities

### `setSentryRequestContext(options)`

Sets request context for error tracking. Call at the start of each API route.

**Parameters:**
- `requestId` (string): Unique request identifier
- `path` (string): Request path
- `method` (string): HTTP method
- `userId` (string, optional): Authenticated user ID

### `captureException(error, context?)`

Captures an exception with optional additional context.

**Parameters:**
- `error` (unknown): The error to capture
- `context` (object, optional): Additional metadata

### `clearSentryContext()`

Clears all Sentry context. Generally not needed in Next.js App Router as each request runs in isolation.

## Source Maps

Source maps are automatically uploaded in production builds when `SENTRY_AUTH_TOKEN` is configured.

**Benefits:**
- Stack traces map to original TypeScript files
- Easier debugging of production errors
- Line numbers and file names preserved

## Testing

### Manual Test Endpoint

**Endpoint:** `GET /api/dev/test-sentry`

Triggers a test error to verify Sentry is capturing correctly.

**⚠️ Important:** This is a development endpoint. Remove or gate behind authentication in production.

### Verification Checklist

1. ✅ Hit test endpoint: `curl http://localhost:3000/api/dev/test-sentry`
2. ✅ Check Sentry dashboard for captured error
3. ✅ Verify error includes:
   - Request ID tag
   - Request context (path, method)
   - Additional context (feature, testType)

## Best Practices

### 1. Always Set Request Context

```typescript
// ✅ Good
setSentryRequestContext({ requestId, path, method });

// ❌ Bad - errors won't have context
// (forgetting to call setSentryRequestContext)
```

### 2. Add Feature Tags

```typescript
// ✅ Good - easy to filter in Sentry
captureException(error, { feature: "digest_generation" });

// ❌ Less useful - no context
captureException(error);
```

### 3. Capture Before Logging

```typescript
// ✅ Good - capture with context, then log
captureException(error, { feature: "auth" });
log.error(error, {}, "authentication_failed");

// ❌ Order doesn't matter much, but consistency helps
```

### 4. Don't Over-Capture

```typescript
// ✅ Good - only capture unexpected errors
if (error instanceof AiError) {
  // Known error type, handle gracefully
  log.warn(error, {}, "ai_error");
  return errorResponse;
}

// Unknown error - capture in Sentry
captureException(error);

// ❌ Bad - capturing expected errors creates noise
captureException(validationError); // Don't capture validation errors
```

## Sampling Rates

### Traces
- **Development:** 0% (disabled via `beforeSend`)
- **Production:** 10% (`tracesSampleRate: 0.1`)

### Session Replay
- **Errors:** 100% (all sessions with errors)
- **Normal Sessions:** 1% (for baseline performance data)

**Adjusting Rates:**

Edit `sentry.client.config.ts` or `sentry.server.config.ts`:

```typescript
tracesSampleRate: 0.1, // 10% of transactions
replaysSessionSampleRate: 0.01, // 1% of normal sessions
```

## Environments

Sentry automatically sets the environment based on `NODE_ENV`:
- `development`
- `production`

Filter by environment in Sentry dashboard to focus on production issues.

## Common Issues

### No events in Sentry

**Cause:** DSN not loaded or development mode active

**Solution:**
1. Verify `NEXT_PUBLIC_SENTRY_DSN` is set in `.env.local`
2. Restart dev server
3. Enable in dev: `SENTRY_ENABLED_IN_DEV=true`

### Source maps missing

**Cause:** Auth token not configured or build not uploaded

**Solution:**
1. Set `SENTRY_AUTH_TOKEN` in CI/production environment
2. Ensure `withSentryConfig` is wrapping Next.js config
3. Check Sentry build logs for upload errors

### Too many events

**Cause:** Sampling rate too high or capturing expected errors

**Solution:**
1. Lower `tracesSampleRate` (e.g., 0.05 = 5%)
2. Add filters to `beforeSend` hook
3. Don't capture validation errors or known error types

## Further Reading

- [Sentry Next.js Docs](https://docs.sentry.io/platforms/javascript/guides/nextjs/)
- [Error Tracking Best Practices](https://docs.sentry.io/product/sentry-basics/guides/error-tracking/)
- [Session Replay](https://docs.sentry.io/product/session-replay/)
