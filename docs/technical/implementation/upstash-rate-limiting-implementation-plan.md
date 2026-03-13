# Upstash Redis Rate Limiting — Engineering Implementation Plan

**Date:** 2026-03-12
**Status:** Approved
**Scope:** Replace in-memory rate limiter with Upstash Redis for Vercel serverless compatibility

---

## 1. Implementation Overview

**Summary:** Replace the in-memory `Map`-based rate limiter (`src/lib/rate-limit.ts`) with Upstash Redis so rate limiting works correctly on Vercel serverless, where each function invocation is isolated.

**Key technical decisions:**
- Use `@upstash/ratelimit` with **fixed window** algorithm for atomic check+increment (eliminates race conditions)
- Use `@upstash/redis` as the Redis client (REST-based, no persistent connection needed)
- **Graceful fallback** to in-memory for local development when Upstash env vars are not configured
- Consumers (`checkRateLimit`) will atomically check AND consume in one call — `recordAttempt` is removed
- Tier lookup (from Supabase profile) remains unchanged

**Dependencies on existing systems:**
- `profileRepository.getSubscriptionTier()` — still used for tier resolution
- `Actor` type from `src/lib/auth/get-user.ts` — unchanged
- Env vars already defined (optional) in `src/lib/env.ts`

**4 consumers to update** (remove `recordAttempt` calls):
1. `src/app/api/share/route.ts` — share creation
2. `src/app/actions/digest-actions.ts` — digest generation (protects OpenAI costs)
3. `src/app/actions/intelligence-assist-actions.ts` — AI assist (protects OpenAI costs)
4. `src/app/api/contact/route.ts` — contact form (protects Resend costs)

---

## 2. Architecture & Data Model

### Database Changes
**None.** Rate limit counters move from in-memory Map → Upstash Redis. No Supabase schema changes.

### New Infrastructure: Redis Client

```typescript
// src/lib/redis.ts
import { Redis } from "@upstash/redis";

let redis: Redis | null = null;

export function getRedisClient(): Redis | null {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return null; // Fallback signal — use in-memory
  }
  if (!redis) {
    redis = Redis.fromEnv();
  }
  return redis;
}
```

### Modified: Rate Limit Module

**Key API change:** `checkRateLimit` becomes atomic (check + increment in one call via `ratelimit.limit()`). `recordAttempt` is removed.

```typescript
// Before (two-step, race-condition-prone):
const status = await checkRateLimit(actor, "digest", DIGEST_GENERATION_RATE_LIMITS);
if (status.exceeded) return error;
await doExpensiveWork();
recordAttempt(actor, "digest", status.tier); // separate step

// After (atomic):
const status = await checkRateLimit(actor, "digest", DIGEST_GENERATION_RATE_LIMITS);
if (status.exceeded) return error;
await doExpensiveWork(); // already counted
```

**Why atomic is better for security:** Two concurrent requests can no longer both pass the check before either records. This is critical on Vercel where parallel invocations are common.

### Rate Limit Key Strategy in Redis

`@upstash/ratelimit` manages keys internally. We provide a unique identifier per actor+resource:

```
Identifier format: "{actorType}:{actorId}:{resource}"
Example: "user:clerk_abc123:digest"
Example: "anon:session_xyz:share"
```

### Limiter Instance Strategy

Create limiter instances dynamically per tier+resource combination. Cache instances since `Ratelimit` constructor is lightweight:

```typescript
// Factory: returns a Ratelimit instance configured for the tier's daily limit
function getLimiter(redis: Redis, dailyLimit: number): Ratelimit {
  return new Ratelimit({
    redis,
    limiter: Ratelimit.fixedWindow(dailyLimit, "1 d"),
    prefix: "rl", // Redis key prefix
  });
}
```

### Fallback Strategy (Local Dev)

When `UPSTASH_REDIS_REST_URL` is not set:
- Fall back to in-memory Map (current behavior)
- Log a warning on first use: `"Upstash Redis not configured — using in-memory rate limiter (not suitable for production)"`
- Same API, same return types

### Repository & Actor Pattern Compliance

- **Actor pattern**: ✅ Already used — `checkRateLimit` accepts `Actor`, tier resolved from profile via repository
- **Repository pattern**: ✅ Tier lookup goes through `profileRepository.getSubscriptionTier()`
- **Provider abstraction**: ✅ Redis client isolated in `src/lib/redis.ts`, rate limit logic doesn't leak Redis specifics to consumers

---

## 3. Code Reuse Analysis

| What | Reuse Status |
|------|-------------|
| Rate limit tier configs (`SHARE_RATE_LIMITS`, etc.) | ✅ Reuse as-is — same tier definitions |
| `getRateLimitTier()` | ✅ Reuse — tier lookup from profile unchanged |
| `buildKey()` | ✅ Reuse — same key format works as Upstash identifier |
| `Actor` type | ✅ Reuse — unchanged |
| `get-identifier.ts` | ✅ Reuse — IP extraction for contact form unchanged |
| `recordAttempt()` | ❌ Remove — replaced by atomic check+increment |
| `cleanupExpiredEntries()` | ❌ Remove — Redis handles TTL automatically |
| `resetRateLimit()` | 🔄 Rewrite — use Redis DEL instead of Map.delete |
| `getRateLimitStats()` | ❌ Remove — monitoring moves to Upstash dashboard |
| In-memory `rateLimitStore` Map | ❌ Remove from prod path — kept only for fallback |
| Tier cache (`tierCache`) | ✅ Keep — prevents redundant DB lookups |
| Test mock factories | 🔄 Update — remove `recordAttempt` mock, keep `checkRateLimit` mock |

**Net-new code:**
- `src/lib/redis.ts` — Redis client singleton (~15 LOC)
- Upstash Ratelimit integration in `rate-limit.ts` (~40 LOC replacing ~80 LOC of Map logic)

---

## 4. Database Performance Assessment

**No database impact.** Rate limit counters move from process memory → Upstash Redis (external service).

| Metric | Before (in-memory) | After (Upstash) |
|--------|-------------------|-----------------|
| Latency per check | ~0ms | ~1-2ms (REST API) |
| Atomicity | No (race conditions) | Yes (Lua script) |
| Cross-instance | No | Yes |
| Survives restart | No | Yes (Redis TTL) |
| DB load | None | None (Redis, not Postgres) |
| Upstash free tier | N/A | 10K commands/day |

**Upstash cost estimate:** Each rate limit check = 1 Redis command. With ~500 DAU × ~3 rate-limited actions = ~1,500 commands/day. Well within free tier (10K/day).

---

## 5. Workstream Breakdown

### Dependency Graph

```
T1 (Redis client + env) → T2 (rewrite rate-limit.ts) → [T3 (update consumers), T4 (update tests)]
```

T1 and T2 are sequential. T3 and T4 can run in parallel after T2.

---

**Task ID**: T1
**Title**: Install Upstash dependencies and create Redis client
**Description**: Install `@upstash/redis` and `@upstash/ratelimit`. Create Redis client singleton in `src/lib/redis.ts` with null return when env vars missing. Make `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` required in production (update env validation).
**Dependencies**: None
**Estimated Complexity**: Small
**Files**:
  - `package.json` (modify — add dependencies)
  - `src/lib/redis.ts` (create — Redis client singleton)
  - `src/lib/env.ts` (modify — make Upstash vars required when `NODE_ENV=production`)
  - `.env.local.example` (modify — uncomment Upstash vars, add setup instructions)
**Verification**: `pnpm tsc --noEmit` passes, Redis client returns null in dev without env vars

---

**Task ID**: T2
**Title**: Rewrite rate-limit.ts with Upstash backend and in-memory fallback
**Description**: Replace the in-memory Map storage with `@upstash/ratelimit` for production. Keep in-memory fallback for local dev. Key changes:
- `checkRateLimit` becomes atomic (check + increment in one call via `ratelimit.limit()`)
- Remove `recordAttempt` (no longer needed)
- Remove `cleanupExpiredEntries` (Redis TTL handles this)
- Remove `getRateLimitStats` (use Upstash dashboard)
- Rewrite `resetRateLimit` to use Redis DEL
- Keep all tier configs unchanged
- Keep `getRateLimitTier` unchanged
- Keep `buildKey` unchanged
- Log warning when falling back to in-memory
- Cache Ratelimit instances by `{resource}:{dailyLimit}` to avoid recreating
**Dependencies**: Requires T1 completion
**Estimated Complexity**: Medium
**Files**:
  - `src/lib/rate-limit.ts` (major rewrite)
**Verification**: Type check passes, existing behavior preserved for in-memory fallback

---

**Task ID**: T3
**Title**: Update consumers to remove recordAttempt calls
**Description**: Remove all `recordAttempt` calls from the 4 consumers since `checkRateLimit` now atomically increments. Also remove unused imports.
**Dependencies**: Requires T2 completion
**Estimated Complexity**: Small
**Files**:
  - `src/app/api/share/route.ts` — remove `recordAttempt` call and import
  - `src/app/actions/digest-actions.ts` — remove `recordAttempt` call(s) and import
  - `src/app/actions/intelligence-assist-actions.ts` — remove `recordAttempt` call and import
  - `src/app/api/contact/route.ts` — remove `recordAttempt` call and import
**Verification**: `pnpm tsc --noEmit` passes, `pnpm lint` passes

---

**Task ID**: T4
**Title**: Update unit tests and test mocks
**Description**: Update rate limit tests and mock factories:
- Rewrite `src/lib/__tests__/rate-limit.test.ts` for new atomic API (mock `@upstash/ratelimit`)
- Update `src/test-utils/mocks/rate-limit.ts` — remove `createMockRateLimiter` recordAttempt mock
- Update consumer test files that mock `recordAttempt`
- Test fallback behavior (no Redis → in-memory)
**Dependencies**: Requires T2 completion
**Estimated Complexity**: Medium
**Files**:
  - `src/lib/__tests__/rate-limit.test.ts` (major rewrite)
  - `src/test-utils/mocks/rate-limit.ts` (modify)
  - `src/test-utils/index.ts` (modify — update exports if needed)
  - `src/app/api/share/__tests__/route.test.ts` (modify — remove recordAttempt mocks)
  - `src/app/api/contact/__tests__/route.test.ts` (modify — remove recordAttempt mocks)
  - `src/app/actions/__tests__/digest-actions.test.ts` (modify — remove recordAttempt mocks)
  - Any other test files that mock recordAttempt
**Verification**: `pnpm test` passes, no test regressions

---

## 6. Testing Strategy

### Unit Tests (Jest)

**Rate limit module tests** (`src/lib/__tests__/rate-limit.test.ts`):
- Mock `@upstash/ratelimit` — verify `limit()` called with correct identifier
- Mock `@upstash/redis` — verify client creation
- Test tier resolution (unchanged — mock profileRepository)
- Test fallback to in-memory when Redis not configured
- Test unlimited tier bypass (daily = -1 skips Redis call)
- Test key building (unchanged)

**Consumer tests** (existing files):
- Remove `recordAttempt` assertions
- Keep rate limit exceeded/allowed assertions (mock `checkRateLimit` return value)
- No structural changes to test logic

**Mock factory updates:**
```typescript
// src/test-utils/mocks/rate-limit.ts
export function createMockRateLimitResult(overrides?) {
  return { exceeded: false, used: 0, limit: 50, remaining: 50, tier: { daily: 50 }, ...overrides };
}
// Remove: createMockRateLimiter (no longer needed)
```

### E2E Tests
**No E2E changes needed.** Rate limiting is transparent to UI behavior. E2E tests don't hit rate limits (test users have generous limits). No new 3rd-party service foundation task needed since Upstash is mocked in unit tests and not directly testable in E2E.

---

## 7. Migration & Rollout Plan

### Environment-Based Migration (Zero Downtime)

```
Local dev (no env vars)  →  In-memory fallback (current behavior)
Staging (env vars set)   →  Upstash Redis (verify before prod)
Production (env vars set) →  Upstash Redis (atomic, cross-instance)
```

### Deployment Steps

1. **Merge PR** — code deployed with fallback (no env vars = in-memory, safe)
2. **Create Upstash Redis database** — via upstash.com console
3. **Add env vars to Vercel** — `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`
4. **Redeploy** — rate limiting now uses Redis
5. **Verify** — check Upstash dashboard for commands, test rate limit behavior

### Rollback Plan

- **Remove env vars from Vercel** → instant fallback to in-memory
- No code changes needed for rollback
- Re-add env vars to restore Redis

### Breaking Changes

- `recordAttempt` is removed from exports — any external consumers will break
- `cleanupExpiredEntries` and `getRateLimitStats` removed
- Internal only — no API endpoint changes, no client-facing changes

---

## 8. Risk Assessment

| Risk | Severity | Mitigation |
|------|----------|------------|
| **Upstash outage** | Medium | Fail-open: if Redis call throws, log error and allow request (don't block users). Add try/catch around `ratelimit.limit()` |
| **Upstash free tier exceeded** | Low | 10K commands/day is ~6x our estimated usage. Monitor via Upstash dashboard. Upgrade plan is $0.20/100K commands |
| **Latency increase** | Low | ~1-2ms per check (REST API). Negligible vs OpenAI calls (~2-10s) |
| **Atomic increment counts failed requests** | Low | Actually more secure — prevents attackers from making unlimited failing requests. Trade-off: legitimate user who gets a server error loses 1 daily quota unit |
| **Window alignment change** | Low | Current: midnight UTC reset. Upstash fixed window: 24h from first request. Slightly different but equally effective for abuse prevention |
| **Test fragility** | Low | Mock `@upstash/ratelimit` at module level — tests don't depend on Redis availability |

---

## 9. Verification Checklist

### Code Quality
- [ ] `pnpm tsc --noEmit` passes
- [ ] `pnpm lint` passes
- [ ] Redis client isolated in `src/lib/redis.ts` (not leaked to consumers)
- [ ] Rate limit consumers don't import Redis directly
- [ ] No `recordAttempt` calls remain in codebase
- [ ] Fallback to in-memory works when env vars missing

### Testing
- [ ] `pnpm test` — all tests pass
- [ ] Rate limit tests cover: atomic check, tier resolution, unlimited bypass, fallback mode
- [ ] Consumer tests updated (no recordAttempt assertions)

### Security
- [ ] Atomic check+increment prevents race conditions
- [ ] Fail-open behavior logged (not silent)
- [ ] Rate limit configs unchanged (same daily quotas)
- [ ] Contact form still uses IP-based identification

### Production Readiness
- [ ] `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` added to Vercel env vars
- [ ] `.env.local.example` updated with Upstash setup instructions
- [ ] Upstash dashboard accessible for monitoring
- [ ] Rollback tested (remove env vars → in-memory fallback)

### Operational
- [ ] Warning logged when falling back to in-memory
- [ ] Error logged (not thrown) on Redis failures
- [ ] Upstash free tier usage monitored post-deploy
