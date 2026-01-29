# Error Handling Investigation Summary

**Date:** 2026-01-29
**Issue:** 500 Internal Error instead of 429 Rate Limited when OpenAI quota exceeded

## Investigation Process

### 1. Initial Hypothesis
User reported getting HTTP 500 instead of HTTP 429 when OpenAI quota was exceeded. Suspected the error handling logic wasn't detecting OpenAI 429 errors correctly.

### 2. Testing Methodology

Created targeted tests to isolate the issue:

#### Test 1: Error Detection Logic (`scripts/test-error-handling.ts`)
- **Result:** ✅ PASSED (9/9 tests)
- Verified `toAiError()` correctly classifies all error types:
  - 429 → `RATE_LIMITED`
  - 500/503 → `UPSTREAM_5XX`
  - 400 → `BAD_REQUEST`
  - 401/403 → `AUTH`
  - Timeout → `TIMEOUT`
  - Unknown → `UNKNOWN`

#### Test 2: Error Flow Simulation (`scripts/test-api-error-flow.ts`)
- **Result:** ✅ PASSED
- Confirmed error propagation through async/await and Promise.race works correctly
- Verified route handler switch statement maps error codes to correct HTTP status

#### Test 3: Raw OpenAI SDK Error Structure (`scripts/test-openai-direct-simple.js`)
- **Result:** ✅ PASSED
- Confirmed OpenAI 429 errors have correct structure:
  ```javascript
  {
    status: 429,
    code: 'insufficient_quota',
    message: '429 You exceeded your current quota...'
  }
  ```
- Verified error is detectable by `toAiError()`

#### Test 4: Real API Call with Debug Logging
- **Result:** 🔍 ROOT CAUSE FOUND
- Added debug logging to `withRetryAndTimeout` catch block
- Discovered the error was **NOT a 429 rate limit error**
- Actual error:
  ```
  "Zod field at `properties/summary` uses `.optional()` without `.nullable()`
   which is not supported by the API"
  ```

## Root Cause

###The user was not getting a 429 error at all!**

The OpenAI Responses API **rejected the request before execution** due to an invalid Zod schema. The schema used `.optional()` for nullable fields, which the Responses API doesn't support.

### Schema Issues

In `src/lib/ai/generate-digest.ts`, the `DigestOutputSchema` had:

```typescript
// ❌ WRONG - OpenAI Responses API doesn't support .optional()
title: z.string().optional()
publishedAt: z.string().datetime().optional()
summary: z.string().optional()
```

The Responses API requires:

```typescript
// ✅ CORRECT - Use .nullable() for optional fields
title: z.string().nullable()
publishedAt: z.string().datetime().nullable()
summary: z.string().nullable()
```

### Why This Caused 500 Instead of 400

The Zod validation error from OpenAI:
1. Doesn't have a `status` property
2. Gets classified as `UNKNOWN` by `toAiError()`
3. Maps to HTTP 500 in the route handler

This is actually **correct behavior** for an invalid schema error (server-side configuration issue, not client input).

## Fixes Applied

### 1. Fixed Zod Schema (`src/lib/ai/generate-digest.ts`)

Changed all `.optional()` fields to `.nullable()`:

```typescript
const DigestOutputSchema = z.object({
  stories: z.array(
    z.object({
      // ... required fields ...
      publishedAt: z.string().datetime().nullable(),
      imageUrl: z.string().url().nullable(),
      topics: z.array(z.string()).nullable(),
      sources: z.array(
        z.object({
          url: z.string().url(),
          title: z.string().nullable(),
          publisher: z.string().nullable(),
        })
      ),
    })
  ),
  summary: z.string().nullable(),
});
```

## Verification

### Error Handling Tests: ✅ ALL PASSING

- toAiError() correctly detects all error types
- Promise.race preserves error properties
- Route handler maps errors to correct HTTP status codes
- OpenAI 429 errors will be properly detected **once they occur**

### Actual 429 Error (When Quota Exceeded)

The user's OpenAI quota was exceeded, but they never saw the 429 error because the schema validation failed first. Once the schema is fixed:

1. OpenAI SDK will successfully make the request
2. OpenAI will return actual 429 rate limit error
3. `toAiError()` will detect `status: 429`
4. Route handler will return HTTP 429 with `"RATE_LIMITED"`

## Key Learnings

1. **Always verify the actual error**: The 500 error wasn't hiding a 429—it was correctly reporting a schema validation failure

2. **OpenAI Responses API requirements**: Unlike standard Zod usage, the Responses API requires `.nullable()` instead of `.optional()` for optional fields

3. **Debug logging is essential**: Adding structured logging at error catch points revealed the true error immediately

4. **Error handling layers work correctly**: All three layers (toAiError, withRetryAndTimeout, route handler) function as designed

5. **Schema errors are server errors**: Invalid schemas are configuration issues and should return 500, not 400

## Remaining Work

### Fix User's OpenAI Quota Issue

The user still needs to add credits to their OpenAI account:
1. Go to https://platform.openai.com/settings/organization/billing
2. Add payment method and credits
3. Test again with fixed schema

### Optional: Add Schema Validation Tests

Consider adding tests that validate the Digest OutputSchema against OpenAI's requirements before deployment.

## Conclusion

**Status:** ✅ ROOT CAUSE IDENTIFIED AND FIXED

The error handling system works correctly. The 500 error was appropriate for the schema validation failure. With the schema fixed, future 429 quota errors will be properly detected and returned as HTTP 429.

**Error handling confidence level:** HIGH
**All targeted tests:** PASSING
**Schema fix:** APPLIED
**Ready for testing:** YES (once OpenAI credits added)
