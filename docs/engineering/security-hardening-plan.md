# Security Hardening Plan

**Date:** 2026-03-12
**Status:** Ready for implementation
**Scope:** Fix H2-H4, M2-M4 from security audit + document remaining items

---

## Audit Corrections

Two findings from the automated audit were **false positives** after manual code review:

- **H1 (`isValidReturnUrl` broken):** Actually works correctly. It validates that the URL is a relative path by checking if parsing it with a placeholder base preserves the placeholder origin. Absolute URLs (e.g., `https://evil.com`) override the base and fail. Standard open-redirect prevention pattern.
- **M1 (IDOR in `/api/explore/[id]/ask`):** Curated trackers are public by design (shown on the explore page). The `/ask` endpoint costs the *caller's* credits, not the tracker owner's. No information disclosure beyond publicly visible content. Acceptable risk.

---

## Tasks to Implement

### Task 1: Add Burst Rate Limiting (H2 + H4 + M2)

**Problem:** Daily rate limits exist but no per-minute protection. An attacker can fire all daily quota in seconds, causing cost spikes on OpenAI API.

**Files to modify:**
- `src/lib/rate-limit.ts` — Add sliding window burst limiter
- `src/app/api/briefs/[id]/regenerate-title/route.ts` — Add rate limit check
- `src/app/api/explore/[id]/clone/route.ts` — Add rate limit check

**Implementation:**

#### 1a. Add burst rate limit config + checker to `rate-limit.ts`

Add a new `BURST_LIMITS` config alongside daily limits:

```typescript
export const BURST_LIMITS: Record<string, { perMinute: number }> = {
  digest_generation: { perMinute: 5 },
  ai_assist: { perMinute: 10 },
  title_generation: { perMinute: 3 },
  clone: { perMinute: 3 },
};
```

Add a `checkBurstLimit` function that uses Upstash's sliding window with a 1-minute window:

```typescript
export async function checkBurstLimit(
  actor: Actor,
  resource: string
): Promise<{ exceeded: boolean }> {
  const burstConfig = BURST_LIMITS[resource];
  if (!burstConfig) return { exceeded: false };

  const redis = getRedisClient();
  if (!redis) return { exceeded: false }; // Burst protection only with Redis

  const identifier = buildKey(actor, `burst:${resource}`);
  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(burstConfig.perMinute, "1 m"),
    prefix: "rl:burst",
  });

  const { success } = await limiter.limit(identifier);
  return { exceeded: !success };
}
```

Update `checkRateLimit` to also check burst limits internally:

```typescript
export async function checkRateLimit(
  actor: Actor,
  resource = "default",
  limitsConfig: Record<string, RateLimitTier> = SHARE_RATE_LIMITS
): Promise<{ exceeded: boolean; used: number; limit: number; remaining: number; tier: RateLimitTier }> {
  // Check burst limit first (fast fail)
  const burst = await checkBurstLimit(actor, resource);
  if (burst.exceeded) {
    const tier = await getRateLimitTier(actor, limitsConfig);
    return { exceeded: true, used: -1, limit: tier.daily, remaining: 0, tier };
  }

  // ... existing daily limit logic unchanged
}
```

#### 1b. Add rate limiting to `regenerate-title` route

Add before the `generateWatchTitle` call:

```typescript
import { getActorFromRequest } from "@/lib/auth/get-user";
import { checkRateLimit, DIGEST_GENERATION_RATE_LIMITS } from "@/lib/rate-limit";

// After ownership check, before OpenAI call:
const actor = await getActorFromRequest();
const rateLimitStatus = await checkRateLimit(actor, "title_generation", DIGEST_GENERATION_RATE_LIMITS);
if (rateLimitStatus.exceeded) {
  return NextResponse.json(
    { success: false, error: "Rate limit exceeded. Try again later." },
    { status: 429 }
  );
}
```

Note: Reuse `DIGEST_GENERATION_RATE_LIMITS` for daily cap (title generation is a subset of AI operations). The burst limit config handles per-minute protection separately.

#### 1c. Add rate limiting to `clone` route

Add before the `cloneCuratedTracker` call:

```typescript
import { getActorFromRequest } from "@/lib/auth/get-user";
import { checkRateLimit, DIGEST_GENERATION_RATE_LIMITS } from "@/lib/rate-limit";

const actor = await getActorFromRequest();
const rateLimitStatus = await checkRateLimit(actor, "clone", DIGEST_GENERATION_RATE_LIMITS);
if (rateLimitStatus.exceeded) {
  return NextResponse.json(
    { success: false, error: "Rate limit exceeded. Try again later." },
    { status: 429 }
  );
}
```

#### 1d. Update existing digest + AI assist callers

In `src/app/actions/digest-actions.ts` and `src/app/actions/intelligence-assist-actions.ts`, the `checkRateLimit` calls already pass a resource string. Burst protection will activate automatically via the updated `checkRateLimit` internals — no code change needed in callers.

**Tests:**
- Unit test `checkBurstLimit` with mocked Redis
- Unit test that `checkRateLimit` returns `exceeded: true` when burst is exceeded even if daily is fine
- Integration test: rapid-fire calls return 429 on `regenerate-title` and `clone`

---

### Task 2: Harden Rate Limit Fallback Behavior (H3)

**Problem:** When Upstash Redis is unavailable, rate limiting degrades to in-memory per-process counters. In multi-instance deployments, this means rate limits are effectively N× weaker (where N = number of instances).

**File to modify:** `src/lib/rate-limit.ts`

**Implementation:**

Change the in-memory fallback to be **restrictive** for expensive operations. The fallback should:
1. Still allow cheap operations (shares, contact form) with in-memory limits
2. **Reject** expensive operations (digest generation, AI assist, title generation) when Redis is down

Add a `REQUIRES_REDIS` set:

```typescript
const REQUIRES_REDIS = new Set([
  "digest_generation",
  "ai_assist",
  "title_generation",
]);
```

In `checkRateLimit`, after the Redis try/catch fails:

```typescript
// If Redis is unavailable and this is an expensive operation, reject
if (REQUIRES_REDIS.has(resource)) {
  log.error({ resource }, "redis_unavailable_rejecting_expensive_operation");
  return {
    exceeded: true,
    used: -1,
    limit: tier.daily,
    remaining: 0,
    tier,
  };
}

// For cheap operations, fall through to in-memory (existing behavior)
```

**Tests:**
- Unit test: when Redis client returns null and resource is "digest_generation", `checkRateLimit` returns `exceeded: true`
- Unit test: when Redis client returns null and resource is "default" (shares), in-memory fallback still works

---

### Task 3: Validate Stripe Webhook Metadata (M3)

**Problem:** `handleCheckoutCompleted` extracts `tier` from Stripe metadata without validating it's a valid tier name. If metadata is corrupted, `getTierLimits()` receives an invalid key.

**File to modify:** `src/app/api/webhooks/stripe/route.ts`

**Implementation:**

Add validation after metadata extraction:

```typescript
import { TIER_CONFIG, type SubscriptionTier } from "@/lib/stripe/client";

const VALID_TIERS = new Set(Object.keys(TIER_CONFIG));

async function handleCheckoutCompleted(session: Stripe.Checkout.Session): Promise<void> {
  const { user_id, tier } = session.metadata || {};

  if (!user_id || !tier) {
    console.error("[stripe-webhook] Missing metadata in checkout session:", session.id);
    return;
  }

  // Validate tier is a known subscription tier
  if (!VALID_TIERS.has(tier)) {
    console.error("[stripe-webhook] Invalid tier in metadata:", tier, "session:", session.id);
    return;
  }

  const tierKey = tier as SubscriptionTier;
  // ... rest unchanged
}
```

Also sanitize the error response at line 85-88 to avoid leaking internal error messages:

```typescript
// Before (leaks internal details):
error: error instanceof Error ? error.message : "An unknown error occurred"

// After:
error: "Webhook processing failed"
```

**Tests:**
- Unit test: webhook with `tier: "invalid"` returns early without DB update
- Unit test: webhook with `tier: "pro"` provisions correctly (existing test, verify still passes)

---

### Task 4: Optimize N+1 Queries in Daily Email Job (M4)

**Problem:** `sendEmailToUser` makes N individual `findByTrackerAndDate` + N `findById` calls inside `Promise.all`. For a user with 20 trackers, that's 40 DB queries.

**File to modify:** `src/inngest/functions/send-daily-user-emails.ts`
**File to add:** Batch query method in `src/lib/db/repositories/digest-repository.ts`

**Implementation:**

#### 4a. Add batch query to digest repository

```typescript
/**
 * Find brief deliveries for multiple briefs on a given date.
 * Returns only completed deliveries.
 */
export async function findCompletedByBriefIdsAndDate(
  briefIds: string[],
  runDate: Date | string
): Promise<BriefDelivery[]> {
  if (briefIds.length === 0) return [];

  const supabase = getSupabaseServerClient();
  const normalizedDate = normalizeDateToYYYYMMDD(runDate);

  const { data, error } = await supabase
    .from("brief_deliveries")
    .select("*")
    .in("brief_id", briefIds)
    .eq("run_date", normalizedDate)
    .eq("status", "completed");

  if (error) {
    throw new DatabaseError(
      `Failed to batch find brief deliveries: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data ?? [];
}
```

#### 4b. Add batch query to tracker repository

Add to `src/lib/db/repositories/tracker-repository.ts`:

```typescript
/**
 * Find multiple trackers by IDs in a single query.
 */
export async function findByIds(
  supabase: SupabaseClient,
  ids: string[]
): Promise<Tracker[]> {
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("briefs")
    .select("*")
    .in("id", ids);

  if (error) {
    throw new DatabaseError(
      `Failed to batch find trackers: ${error.message}`,
      error.code,
      error.details,
      error.hint
    );
  }

  return data ?? [];
}
```

#### 4c. Refactor `sendEmailToUser` to use batch queries

Replace the N+1 pattern (lines 254-265) with:

```typescript
// Before: N individual queries
const digests = await Promise.all(
  allTrackerIds.map(async (trackerId) => {
    const digest = await digestRepo.findByTrackerAndDate(trackerId, todayDate);
    if (digest?.status === "completed") {
      const tracker = await trackerRepo.findById(supabase, trackerId);
      // ...
    }
  })
);

// After: 2 batch queries
const completedDigests = await digestRepo.findCompletedByBriefIdsAndDate(allTrackerIds, todayDate);
const trackerIdsWithDigests = completedDigests.map(d => d.brief_id);
const trackers = await trackerRepo.findByIds(supabase, trackerIdsWithDigests);
const trackerMap = new Map(trackers.map(t => [t.id, t]));

const validDigests = completedDigests
  .map(digest => {
    const tracker = trackerMap.get(digest.brief_id);
    return tracker ? { tracker, digest } : null;
  })
  .filter((d): d is { tracker: any; digest: any } => d !== null);
```

This reduces 2N queries to exactly 2, regardless of tracker count.

**Tests:**
- Unit test `findCompletedByBriefIdsAndDate` with empty array, single ID, multiple IDs
- Unit test `findByIds` with empty array, multiple IDs
- Verify existing daily email tests still pass with refactored query pattern

---

### Task 5: Document Remaining Issues (L1-L6)

**File to create:** `docs/technical/SECURITY_BACKLOG.md`

Document all Low-priority findings as a backlog for future sprints:

| ID | Issue | Location | Priority | Notes |
|----|-------|----------|----------|-------|
| L1 | CSP uses `'unsafe-inline'` and `'unsafe-eval'` | `next.config.ts` | Low | Standard for Next.js; migrate to nonce-based CSP when feasible |
| L2 | User enumeration via `/api/profile` error responses | `src/app/api/profile/route.ts` | Low | Return 200 with empty profile instead of 500 |
| L3 | Share tokens are UUIDs (not crypto-random) | `src/app/api/share/route.ts` | Low | 2^128 space makes enumeration impractical |
| L4 | No rate limiting on DELETE `/api/briefs/[id]` | `src/app/api/briefs/[id]/route.ts` | Low | Add rate limit to prevent mass deletion |
| L5 | Stripe error messages returned verbatim | `src/app/api/webhooks/stripe/route.ts` | Low | Sanitize to generic message (fixed in Task 3) |
| L6 | Hardcoded fallback support email | `src/app/api/contact/route.ts` | Low | Error if `SUPPORT_EMAIL` not configured |

---

## Implementation Order

1. **Task 1** (burst rate limiting) — highest impact, prevents cost abuse
2. **Task 2** (fallback hardening) — complements Task 1, same file
3. **Task 3** (Stripe metadata validation) — quick fix, important for data integrity
4. **Task 4** (N+1 optimization) — performance, lower urgency
5. **Task 5** (documentation) — do alongside any of the above

Tasks 1+2 share the same file (`rate-limit.ts`) and should be done together.
Task 3 is independent.
Task 4 is independent.
Task 5 is independent.

**Parallelization:** Tasks 1+2 | Task 3 | Task 4 | Task 5 can all run in parallel.

---

## Verification Checklist

### Rate Limiting (Tasks 1+2)
- [ ] `regenerate-title` returns 429 after 3 rapid calls
- [ ] `clone` returns 429 after 3 rapid calls
- [ ] Digest generation returns 429 after 5 rapid calls within 1 minute
- [ ] AI assist returns 429 after 10 rapid calls within 1 minute
- [ ] When Redis is unavailable, expensive operations are rejected (return 429)
- [ ] When Redis is unavailable, cheap operations (shares) still work with in-memory fallback
- [ ] Existing daily limits still enforced (no regression)
- [ ] All existing rate limit tests pass

### Stripe Validation (Task 3)
- [ ] Webhook with invalid `tier` value logs error and returns without DB update
- [ ] Webhook with valid `tier` provisions correctly (no regression)
- [ ] Error response does not leak internal error details

### Query Optimization (Task 4)
- [ ] Daily email job uses 2 batch queries instead of N+1
- [ ] Email content identical before and after refactor
- [ ] Handles empty tracker lists gracefully
- [ ] Handles missing trackers gracefully (digest exists but tracker deleted)

### Documentation (Task 5)
- [ ] `SECURITY_BACKLOG.md` created with all L1-L6 items
- [ ] Each item includes location, priority, and remediation notes

---

## Testing Strategy

- **Unit tests** for all new functions (`checkBurstLimit`, batch queries, metadata validation)
- **Existing test suites** must pass without modification (regression check)
- **`pnpm tsc --noEmit`** passes
- **`pnpm build`** succeeds
