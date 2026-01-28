# Defense Against Malicious Attacks & Cost Abuse - Implementation Plan

## Executive Summary

**Problem:** Current codebase has zero protection against malicious attacks or cost abuse. All API endpoints are completely open, with no authentication, rate limiting, or quota enforcement. When integrated with real AI APIs, this will lead to:
- Runaway costs from unlimited AI API calls
- Memory exhaustion from unbounded caching
- Service degradation from DDoS attacks
- No audit trail for abuse investigation

**Solution:** Implement defense-in-depth security architecture following TDD specifications with 6 layered phases.

**Timeline:** 7-10 days (full TDD implementation for learning)

**Cost Protection:** 99.9% when complete

---

## Current Vulnerabilities

| Endpoint | Current State | Risk Level | Cost Impact |
|----------|--------------|------------|-------------|
| `POST /api/digest/generate` | Wide open, no limits | CRITICAL | Unlimited AI calls = $$$$ |
| `GET /api/digest/[id]` | No auth, enumerable IDs | HIGH | DDoS + data mining |
| `GET /api/health` | No rate limit | MEDIUM | Reconnaissance |
| Cache (in-memory Map) | No TTL, no size limit | HIGH | Memory exhaustion |

**Critical Files:**
- `/src/app/api/digest/generate/route.ts` - Main cost vector (58 lines)
- `/src/app/api/digest/[id]/route.ts` - Enumeration risk (36 lines)
- `/src/lib/mockDigest.ts` - Unbounded cache (114 lines)

---

## Implementation Phases

### Phase 1: Foundation - Authentication & Sessions (Days 1-3)

**Goal:** Identify and track users (both anonymous and authenticated) to enable all downstream protections.

**Why First (Learning Concept):** Authentication is the foundation for quotas, rate limiting, and audit trails. By implementing auth first, you'll understand how to differentiate user types and track behavior.

#### 1.1 Anonymous Session Tracking (Day 1)

**Create:** `/src/lib/auth/anonymous.ts`
- Generate UUID for anonymous users
- Store in httpOnly cookie (`anon_session`, 24h expiry)
- Middleware extracts or creates session on each request

**Create:** `/src/lib/auth/session.ts`
```typescript
export type SessionContext =
  | { type: 'anonymous', sessionId: string }
  | { type: 'authenticated', userId: string, email: string }

export function getSessionContext(req: NextRequest): SessionContext
```

**Learning:** Cookie-based session management, httpOnly security, SameSite CSRF protection

**Verify:**
- Anonymous users get consistent session ID across requests
- Session persists until cookie expires (24h)
- Different browsers get different session IDs

#### 1.2 Supabase OAuth Integration (Days 2-3)

**Setup:**
1. Create Supabase project at supabase.com
2. Enable Google OAuth in Authentication → Providers
3. Configure redirect URLs: `http://localhost:3000/auth/callback`
4. Copy credentials to `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   SUPABASE_SERVICE_ROLE_KEY=eyJ...
   ```

**Create:** `/src/lib/auth/supabase-client.ts`
- Server-side client with cookie handling
- Client-side client for OAuth flow

**Create:** `/src/app/login/page.tsx`
- Google SSO button
- Redirect to /feed after successful login

**Create:** `/src/app/auth/callback/route.ts`
- Exchange OAuth code for session
- Set httpOnly cookie with session token
- Redirect to original destination

**Create:** `/src/middleware.ts`
- Extract session from cookie
- Attach user context to request
- Allow anonymous access (don't enforce auth yet)

**Learning:** OAuth 2.0 authorization code flow, JWT session tokens, middleware composition

**Verify:**
- Google SSO flow completes successfully
- User session persists across page refreshes
- Middleware correctly identifies authenticated vs anonymous users
- Can log out and session clears

**Deliverables:**
- Hybrid auth model (anonymous + authenticated)
- Session context available in all API routes
- No breaking changes (anonymous access still works)

---

### Phase 2: Rate Limiting with Upstash Redis (Days 4-5)

**Goal:** Prevent abuse through request throttling with production-grade distributed rate limiting.

**Why After Auth (Learning Concept):** Rate limiting needs to identify requesters. With session context from Phase 1, we can now apply different limits per user type.

#### 2.1 Upstash Redis Setup (Day 4 morning)

**Setup:**
1. Create Upstash account at upstash.com
2. Create Redis database (free tier: 10,000 requests/day)
3. Copy credentials to `.env.local`:
   ```
   UPSTASH_REDIS_REST_URL=https://xxx.upstash.io
   UPSTASH_REDIS_REST_TOKEN=AYA...
   ```

**Install:**
```bash
pnpm add @upstash/redis @upstash/ratelimit
```

#### 2.2 Rate Limiter Implementation (Day 4 afternoon)

**Create:** `/src/lib/ratelimit/upstash-client.ts`
```typescript
import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

const redis = Redis.fromEnv()

// Different limiters for different endpoints
export const digestGenerateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(3, '1 h'), // 3 requests/hour
  prefix: 'ratelimit:digest:generate',
})

export const digestFetchLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, '1 h'), // 30 requests/hour
  prefix: 'ratelimit:digest:fetch',
})
```

**Create:** `/src/lib/middleware/rate-limit.ts`
```typescript
export async function checkRateLimit(
  context: SessionContext,
  limiter: Ratelimit
): Promise<{ success: boolean, remaining: number, reset: Date }> {
  const identifier = context.type === 'anonymous'
    ? context.sessionId
    : context.userId

  return await limiter.limit(identifier)
}
```

**Learning:** Sliding window algorithm, distributed state (Redis), per-user tracking

#### 2.3 Integration with API Routes (Day 5)

**Modify:** `/src/app/api/digest/generate/route.ts`
```typescript
// At start of POST handler
const context = getSessionContext(request)
const rateCheck = await checkRateLimit(context, digestGenerateLimit)

if (!rateCheck.success) {
  return apiError(ErrorCode.RATE_LIMITED, 'Too many requests', 429, {
    reset: rateCheck.reset.toISOString(),
    remaining: rateCheck.remaining,
  })
}
```

**Modify:** `/src/app/api/digest/[id]/route.ts`
- Add rate limiting check at start of GET handler

**Modify:** `/src/contracts/digest.ts`
- Add `RATE_LIMITED` to `ErrorCode` enum

**Learning:** Middleware integration, error response envelopes, rate limit headers

**Verify:**
- Make 4 requests in 1 hour → 4th request returns 429
- Different users have separate rate limits
- Rate limit resets after 1 hour
- Redis dashboard shows request counts

**Deliverables:**
- Production-grade rate limiting (persists across deploys)
- Different limits per endpoint
- User-friendly error messages with reset time

---

### Phase 3: Tiered Quotas & CAPTCHA (Days 6-7)

**Goal:** Enforce daily usage limits per user tier and prevent bot abuse.

**Why After Rate Limiting (Learning Concept):** Rate limits prevent burst attacks; quotas prevent sustained abuse. Together they provide defense-in-depth.

#### 3.1 Tier-Based Quota System (Day 6)

**Create:** `/src/lib/billing/tiers.ts`
```typescript
export const TIER_LIMITS = {
  anonymous: {
    digestsPerDay: 1,
    digestsPerHour: 1,
  },
  free: {
    digestsPerDay: 3,
    digestsPerHour: 2,
  },
  pro: {
    digestsPerDay: 20,
    digestsPerHour: 10,
  },
} as const

export type UserTier = keyof typeof TIER_LIMITS

export function getTierForContext(context: SessionContext): UserTier {
  // For now, all authenticated users are 'free'
  // In Phase 4, query database for actual tier
  return context.type === 'anonymous' ? 'anonymous' : 'free'
}
```

**Create:** `/src/lib/billing/quota.ts`
```typescript
import { Redis } from '@upstash/redis'

const redis = Redis.fromEnv()

export async function checkQuota(
  context: SessionContext,
  action: 'digest_generate'
): Promise<{ allowed: boolean, remaining: number, resetAt: Date }> {
  const tier = getTierForContext(context)
  const limit = TIER_LIMITS[tier].digestsPerDay

  const identifier = context.type === 'anonymous'
    ? `quota:${context.sessionId}`
    : `quota:${context.userId}`

  const key = `${identifier}:${action}:${getDateKey()}`
  const count = await redis.incr(key)

  if (count === 1) {
    // Set expiry at midnight UTC
    const midnight = getNextMidnightUTC()
    await redis.expireat(key, Math.floor(midnight.getTime() / 1000))
  }

  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    resetAt: getNextMidnightUTC(),
  }
}

function getDateKey(): string {
  return new Date().toISOString().split('T')[0] // YYYY-MM-DD
}
```

**Modify:** `/src/app/api/digest/generate/route.ts`
```typescript
// After rate limit check, before generation
const quotaCheck = await checkQuota(context, 'digest_generate')

if (!quotaCheck.allowed) {
  return apiError(ErrorCode.QUOTA_EXCEEDED, 'Daily quota exceeded', 429, {
    resetAt: quotaCheck.resetAt.toISOString(),
    tier: getTierForContext(context),
  })
}
```

**Learning:** Daily quotas with UTC boundaries, Redis expiry for auto-cleanup, tier-based limits

**Verify:**
- Anonymous user blocked after 1 digest/day
- Free user blocked after 3 digests/day
- Quota resets at midnight UTC
- Remaining count decrements correctly

#### 3.2 CAPTCHA for Anonymous Users (Day 7)

**Setup:**
1. Create hCaptcha account at hcaptcha.com
2. Get site key and secret key
3. Add to `.env.local`:
   ```
   NEXT_PUBLIC_HCAPTCHA_SITE_KEY=10000000-ffff-ffff-ffff-000000000001
   HCAPTCHA_SECRET_KEY=0x0000000000000000000000000000000000000000
   ```

**Install:**
```bash
pnpm add @hcaptcha/react-hcaptcha
```

**Create:** `/src/components/captcha-guard.tsx`
- Show CAPTCHA challenge before allowing POST /api/digest/generate
- Pass h-captcha-response token to API

**Create:** `/src/lib/captcha/verify.ts`
```typescript
export async function verifyCaptcha(token: string): Promise<boolean> {
  const response = await fetch('https://hcaptcha.com/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      secret: process.env.HCAPTCHA_SECRET_KEY!,
      response: token,
    }),
  })

  const data = await response.json()
  return data.success === true
}
```

**Modify:** `/src/app/api/digest/generate/route.ts`
```typescript
// For anonymous users, require CAPTCHA
if (context.type === 'anonymous') {
  const captchaToken = request.headers.get('X-Captcha-Token')

  if (!captchaToken || !(await verifyCaptcha(captchaToken))) {
    return apiError(ErrorCode.CAPTCHA_REQUIRED, 'CAPTCHA verification required', 400)
  }
}
```

**Learning:** CAPTCHA integration, bot prevention, balancing UX vs security

**Verify:**
- Anonymous users see CAPTCHA challenge
- Invalid CAPTCHA rejected with clear error
- Authenticated users skip CAPTCHA
- CAPTCHA cannot be reused (one-time tokens)

**Deliverables:**
- Tier-based quotas (anonymous: 1/day, free: 3/day, pro: 20/day)
- Redis-backed quota tracking with auto-expiry
- CAPTCHA protection for anonymous endpoints

---

### Phase 4: Database Migration & Cache-First Architecture (Days 8-9)

**Goal:** Replace in-memory cache with persistent database, enable sharing and audit trails.

**Why After Auth + Quotas (Learning Concept):** Now that we can identify users and enforce limits, we need persistence to make those limits reliable across deploys and to enable audit trails.

#### 4.1 Database Schema (Day 8 morning)

**Create:** `supabase/migrations/001_initial_schema.sql`
```sql
-- Digests table (persistent cache)
CREATE TABLE digests (
  id TEXT PRIMARY KEY,
  topics TEXT[] NOT NULL,
  locale_country TEXT NOT NULL,
  timeframe TEXT NOT NULL,
  content JSONB NOT NULL,  -- Full DigestResponse
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by_user_id UUID REFERENCES auth.users(id),
  created_by_session_id TEXT
);

CREATE INDEX idx_digests_created_at ON digests(created_at DESC);
CREATE INDEX idx_digests_created_by_user ON digests(created_by_user_id);

-- Usage events (audit trail)
CREATE TABLE usage_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,  -- 'digest_generated' | 'digest_fetched'
  actor_type TEXT NOT NULL,  -- 'anonymous' | 'authenticated'
  actor_id TEXT NOT NULL,    -- session_id or user_id
  digest_id TEXT REFERENCES digests(id),
  ip_address INET,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_usage_events_actor ON usage_events(actor_id, created_at DESC);
CREATE INDEX idx_usage_events_type ON usage_events(event_type, created_at DESC);

-- User tiers (for Phase 3 tier lookup)
CREATE TABLE user_subscriptions (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id),
  tier TEXT NOT NULL DEFAULT 'free',  -- 'free' | 'pro'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Run Migration:**
```bash
# Via Supabase dashboard SQL Editor or CLI
npx supabase db push
```

**Learning:** Database schema design, indexes for query performance, foreign key constraints, JSONB for flexible data

#### 4.2 Repository Pattern (Day 8 afternoon)

**Create:** `/src/lib/db/client.ts`
```typescript
import { createClient } from '@supabase/supabase-js'

export const dbClient = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)
```

**Create:** `/src/lib/db/repositories/digest-repository.ts`
```typescript
export class DigestRepository {
  // Check cache (idempotent read)
  async findById(digestId: string): Promise<DigestResponse | null> {
    const { data, error } = await dbClient
      .from('digests')
      .select('*')
      .eq('id', digestId)
      .single()

    if (error || !data) return null

    return data.content as DigestResponse
  }

  // Store new digest (idempotent write)
  async create(
    digest: DigestResponse,
    context: SessionContext
  ): Promise<void> {
    await dbClient.from('digests').insert({
      id: digest.id,
      topics: digest.topics,
      locale_country: digest.locale.country,
      timeframe: digest.timeframe,
      content: digest,
      created_by_user_id: context.type === 'authenticated' ? context.userId : null,
      created_by_session_id: context.type === 'anonymous' ? context.sessionId : null,
    })
  }

  // List user's digests (for future sharing feature)
  async findByUser(userId: string, limit = 10): Promise<DigestResponse[]> {
    const { data } = await dbClient
      .from('digests')
      .select('content')
      .eq('created_by_user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit)

    return data?.map(row => row.content as DigestResponse) ?? []
  }
}

export const digestRepo = new DigestRepository()
```

**Create:** `/src/lib/db/repositories/usage-repository.ts`
```typescript
export class UsageRepository {
  async create(event: {
    event_type: 'digest_generated' | 'digest_fetched'
    actor_type: 'anonymous' | 'authenticated'
    actor_id: string
    digest_id?: string
    ip_address?: string
  }): Promise<void> {
    await dbClient.from('usage_events').insert(event)
  }

  // For quota enforcement
  async countByActor(
    actorId: string,
    eventType: string,
    since: Date
  ): Promise<number> {
    const { count } = await dbClient
      .from('usage_events')
      .select('*', { count: 'exact', head: true })
      .eq('actor_id', actorId)
      .eq('event_type', eventType)
      .gte('created_at', since.toISOString())

    return count ?? 0
  }

  // For abuse investigation
  async findByIp(ipAddress: string, limit = 100): Promise<any[]> {
    const { data } = await dbClient
      .from('usage_events')
      .select('*')
      .eq('ip_address', ipAddress)
      .order('created_at', { ascending: false })
      .limit(limit)

    return data ?? []
  }
}

export const usageRepo = new UsageRepository()
```

**Learning:** Repository pattern for data access, separation of concerns, singleton instances

#### 4.3 Cache-First Integration (Day 9)

**Modify:** `/src/app/api/digest/generate/route.ts`
```typescript
export async function POST(request: NextRequest) {
  const requestId = generateRequestId()
  const context = getSessionContext(request)

  // 1. Validate input
  const body = await request.json()
  const parseResult = DigestRequestSchema.safeParse(body)
  if (!parseResult.success) {
    return apiError(ErrorCode.VALIDATION_ERROR, 'Invalid request', 400)
  }

  const digestRequest = parseResult.data

  // 2. Rate limiting
  const rateCheck = await checkRateLimit(context, digestGenerateLimit)
  if (!rateCheck.success) {
    return apiError(ErrorCode.RATE_LIMITED, 'Too many requests', 429)
  }

  // 3. Quota check
  const quotaCheck = await checkQuota(context, 'digest_generate')
  if (!quotaCheck.allowed) {
    return apiError(ErrorCode.QUOTA_EXCEEDED, 'Daily quota exceeded', 429)
  }

  // 4. CAPTCHA for anonymous
  if (context.type === 'anonymous') {
    const captchaToken = request.headers.get('X-Captcha-Token')
    if (!captchaToken || !(await verifyCaptcha(captchaToken))) {
      return apiError(ErrorCode.CAPTCHA_REQUIRED, 'CAPTCHA required', 400)
    }
  }

  // 5. Generate digest ID (deterministic)
  const digestId = generateDigestId(digestRequest)

  // 6. CHECK CACHE FIRST (key change!)
  const cached = await digestRepo.findById(digestId)
  if (cached) {
    // Track fetch event
    await usageRepo.create({
      event_type: 'digest_fetched',
      actor_type: context.type,
      actor_id: context.type === 'anonymous' ? context.sessionId : context.userId,
      digest_id: digestId,
      ip_address: getIp(request),
    })

    return apiSuccess(cached, requestId)
  }

  // 7. Generate new digest
  const digest = generateMockDigest(digestRequest)

  // 8. Persist to database
  await digestRepo.create(digest, context)

  // 9. Track generation event
  await usageRepo.create({
    event_type: 'digest_generated',
    actor_type: context.type,
    actor_id: context.type === 'anonymous' ? context.sessionId : context.userId,
    digest_id: digest.id,
    ip_address: getIp(request),
  })

  return apiSuccess(digest, requestId)
}
```

**Modify:** `/src/app/api/digest/[id]/route.ts`
```typescript
// Replace in-memory cache lookup with database
const digest = await digestRepo.findById(params.id)

if (!digest) {
  return apiError(ErrorCode.NOT_FOUND, 'Digest not found', 404)
}

// Track fetch event
await usageRepo.create({
  event_type: 'digest_fetched',
  actor_type: context.type,
  actor_id: context.type === 'anonymous' ? context.sessionId : context.userId,
  digest_id: params.id,
  ip_address: getIp(request),
})

return apiSuccess(digest, requestId)
```

**Delete:** `/src/lib/mockDigest.ts` in-memory cache (Map)
- Keep `generateMockDigest()` function
- Remove `digestCache` Map entirely

**Learning:** Cache-first pattern, idempotent operations, audit trails, database as source of truth

**Verify:**
- Same digest request returns cached result (no regeneration)
- Database persists across server restarts
- Usage events logged for all operations
- Can query usage by user/IP for abuse investigation
- In-memory cache no longer exists (memory leak fixed)

**Deliverables:**
- Database schema with digests + usage_events tables
- Repository pattern for data access
- Cache-first architecture (check DB before generating)
- Complete audit trail

---

### Phase 5: Monitoring & Observability (Day 10)

**Goal:** Detect and respond to abuse in real-time with structured logging and error tracking.

**Why Last (Learning Concept):** Observability is most valuable when you have systems to observe. With auth, rate limiting, quotas, and caching in place, you can now monitor for anomalies and cost spikes.

#### 5.1 Structured Logging with Pino

**Install:**
```bash
pnpm add pino pino-pretty
```

**Create:** `/src/lib/logging/logger.ts`
```typescript
import pino from 'pino'

export const logger = pino({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  ...(process.env.NODE_ENV !== 'production' && {
    transport: {
      target: 'pino-pretty',
      options: { colorize: true },
    },
  }),
})

// Structured log helpers
export function createRequestLogger(requestId: string, context: SessionContext) {
  return logger.child({
    requestId,
    actorType: context.type,
    actorId: context.type === 'anonymous' ? context.sessionId : context.userId,
  })
}
```

**Modify:** All API routes to use structured logging
```typescript
const log = createRequestLogger(requestId, context)

log.info({ endpoint: '/api/digest/generate', topics: request.topics }, 'Digest generation started')

// On success
log.info({ digestId, cached: true }, 'Digest returned from cache')

// On error
log.error({ error: err.message, stack: err.stack }, 'Digest generation failed')

// On rate limit
log.warn({ remaining: rateCheck.remaining }, 'Rate limit hit')

// On quota exceeded
log.warn({ tier, remaining: quotaCheck.remaining }, 'Quota exceeded')
```

**Learning:** Structured logging, log levels, contextual logging with child loggers

**Verify:**
- Logs are JSON format (searchable)
- Each request traceable by requestId
- Errors include stack traces
- Log level filtering works (debug vs info vs warn vs error)

#### 5.2 Error Tracking with Sentry

**Install:**
```bash
pnpm add @sentry/nextjs
npx @sentry/wizard@latest -i nextjs
```

**Configure:** `.env.local`
```
NEXT_PUBLIC_SENTRY_DSN=https://xxx@sentry.io/xxx
SENTRY_ORG=your-org
SENTRY_PROJECT=news-aggregator
```

**Modify:** Generated `sentry.client.config.ts` and `sentry.server.config.ts`
```typescript
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,  // 10% of transactions (control costs)
  environment: process.env.NODE_ENV,

  beforeSend(event, hint) {
    // Enrich with context
    event.tags = {
      ...event.tags,
      requestId: hint.originalException?.requestId,
      actorType: hint.originalException?.actorType,
    }
    return event
  },
})
```

**Wrap API routes:** Use Sentry error boundaries
```typescript
import * as Sentry from '@sentry/nextjs'

export async function POST(request: NextRequest) {
  try {
    // ... existing logic
  } catch (error) {
    Sentry.captureException(error, {
      tags: {
        requestId,
        endpoint: '/api/digest/generate',
        actorType: context.type,
      },
    })

    logger.error({ error }, 'Unexpected error')
    return apiError(ErrorCode.INTERNAL_ERROR, 'Internal server error', 500)
  }
}
```

**Learning:** Error tracking, exception monitoring, alerting, debugging production issues

**Verify:**
- Errors appear in Sentry dashboard
- Stack traces captured correctly
- requestId and context in error details
- Email alerts configured for critical errors

#### 5.3 Cost Metrics Dashboard

**Create:** `/src/lib/monitoring/metrics.ts`
```typescript
class MetricsCollector {
  private counters = new Map<string, number>()

  increment(metric: string, value = 1) {
    this.counters.set(metric, (this.counters.get(metric) || 0) + value)
  }

  get(metric: string): number {
    return this.counters.get(metric) || 0
  }

  getAll() {
    return Object.fromEntries(this.counters)
  }

  reset() {
    this.counters.clear()
  }
}

export const metrics = new MetricsCollector()

// Daily reset (run at midnight UTC)
setInterval(() => {
  metrics.reset()
}, 24 * 60 * 60 * 1000)
```

**Track metrics:** In API routes
```typescript
// After successful generation
metrics.increment('digest.generated')

// After cache hit
metrics.increment('digest.cache_hit')

// On rate limit
metrics.increment('ratelimit.hit')

// On quota exceeded
metrics.increment('quota.exceeded')
```

**Create:** `/src/app/api/admin/metrics/route.ts`
```typescript
export async function GET(request: NextRequest) {
  const context = getSessionContext(request)

  // TODO: Check if user is admin (Phase 6: add admin roles)
  // For now, require authenticated user
  if (context.type !== 'authenticated') {
    return apiError(ErrorCode.AUTH_REQUIRED, 'Admin access required', 401)
  }

  return NextResponse.json({
    timestamp: new Date().toISOString(),
    metrics: metrics.getAll(),
    alerts: [
      metrics.get('digest.generated') > 100 && 'High generation volume',
      metrics.get('quota.exceeded') > 50 && 'Many quota violations',
      metrics.get('ratelimit.hit') > 100 && 'Possible DDoS',
    ].filter(Boolean),
  })
}
```

**Learning:** Metrics collection, cost monitoring, alerting thresholds

**Verify:**
- Metrics endpoint returns current counts
- Counters increment correctly
- Alert thresholds trigger at expected values
- Metrics reset daily

**Deliverables:**
- Structured logging with Pino (searchable JSON logs)
- Error tracking with Sentry (stack traces, alerts)
- Cost metrics dashboard (track usage trends)
- Admin metrics endpoint

---

### Phase 6: AI Cost Controls (Day 11 - Before M2 Integration)

**Goal:** Prepare strict AI boundaries before enabling real OpenAI Responses API calls.

**Why Before AI Integration (Learning Concept):** Never integrate expensive external APIs without guardrails. These controls must be in place BEFORE you replace `generateMockDigest()` with real AI calls.

#### 6.1 Token Budgets & Circuit Breaker

**Create:** `/src/lib/ai/budgets.ts`
```typescript
export const AI_BUDGETS = {
  maxInputTokens: 50_000,     // ~$1.50 per request (gpt-4o input)
  maxOutputTokens: 2_000,     // Conservative output size
  maxToolCalls: 3,            // Limit web_search invocations
  dailyTokenBudget: 100_000,  // Total tokens per day across all users

  circuitBreaker: {
    errorThreshold: 50,       // Open circuit after 50 errors/hour
    resetTimeout: 60 * 60 * 1000, // 1 hour
  },
}

class CircuitBreaker {
  private errors: Date[] = []
  private isOpen = false

  recordError() {
    this.cleanup()
    this.errors.push(new Date())

    if (this.errors.length >= AI_BUDGETS.circuitBreaker.errorThreshold) {
      this.isOpen = true
      logger.error('Circuit breaker OPEN - too many AI errors')

      setTimeout(() => {
        this.isOpen = false
        this.errors = []
        logger.info('Circuit breaker CLOSED - reset')
      }, AI_BUDGETS.circuitBreaker.resetTimeout)
    }
  }

  check() {
    if (this.isOpen) {
      throw new Error('Circuit breaker is OPEN - AI service temporarily unavailable')
    }
  }

  private cleanup() {
    const oneHourAgo = new Date(Date.now() - AI_BUDGETS.circuitBreaker.resetTimeout)
    this.errors = this.errors.filter(e => e > oneHourAgo)
  }
}

export const aiCircuitBreaker = new CircuitBreaker()
```

**Learning:** Circuit breaker pattern, cost caps, graceful degradation

#### 6.2 Input Validation & Sanitization

**Create:** `/src/lib/ai/validation.ts`
```typescript
// Prevent prompt injection and excessive inputs
export function validateAiInput(request: DigestRequest): void {
  // Sanitize topics
  const sanitizedTopics = request.topics.map(topic =>
    topic
      .replace(/[<>{}[\]]/g, '')  // Remove injection characters
      .replace(/\n/g, ' ')        // Remove newlines
      .slice(0, 100)              // Max 100 chars per topic
      .trim()
  )

  // Enforce total input size
  const totalChars = sanitizedTopics.join('').length
  if (totalChars > 500) {
    throw new Error('Topics too long - max 500 chars total')
  }

  // Limit number of topics
  if (sanitizedTopics.length > 5) {
    throw new Error('Too many topics - max 5 topics per digest')
  }

  // Update request with sanitized topics
  request.topics = sanitizedTopics
}

// Log suspicious patterns
export function detectSuspiciousInput(topics: string[]): boolean {
  const suspiciousPatterns = [
    /ignore previous instructions/i,
    /you are now/i,
    /system:/i,
    /<script/i,
  ]

  for (const topic of topics) {
    for (const pattern of suspiciousPatterns) {
      if (pattern.test(topic)) {
        logger.warn({ topic }, 'Suspicious input detected')
        return true
      }
    }
  }

  return false
}
```

**Modify:** `/src/app/api/digest/generate/route.ts`
```typescript
// Before digest generation
validateAiInput(digestRequest)

if (detectSuspiciousInput(digestRequest.topics)) {
  metrics.increment('ai.suspicious_input')
  // Continue with sanitized input (don't block, just log)
}
```

**Learning:** Prompt injection prevention, input sanitization, security through validation

#### 6.3 Token Usage Tracking

**Create:** `/src/lib/db/repositories/token-usage-repository.ts`
```typescript
export class TokenUsageRepository {
  async recordUsage(usage: {
    digest_id: string
    input_tokens: number
    output_tokens: number
    tool_calls: number
    cost_usd: number  // Calculated based on model pricing
  }): Promise<void> {
    await dbClient.from('ai_token_usage').insert(usage)
  }

  async getTodayTotal(): Promise<number> {
    const today = new Date().toISOString().split('T')[0]

    const { data } = await dbClient
      .from('ai_token_usage')
      .select('input_tokens, output_tokens')
      .gte('created_at', today)

    if (!data) return 0

    return data.reduce((sum, row) =>
      sum + row.input_tokens + row.output_tokens, 0
    )
  }
}

export const tokenUsageRepo = new TokenUsageRepository()
```

**Add Migration:** `supabase/migrations/002_token_usage.sql`
```sql
CREATE TABLE ai_token_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  digest_id TEXT REFERENCES digests(id),
  input_tokens INTEGER NOT NULL,
  output_tokens INTEGER NOT NULL,
  tool_calls INTEGER NOT NULL,
  cost_usd NUMERIC(10, 4) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_token_usage_date ON ai_token_usage(created_at DESC);
```

**Modify:** `/src/lib/mockDigest.ts` (future AI integration point)
```typescript
// When replacing with real AI:
export async function generateDigest(request: DigestRequest): Promise<DigestResponse> {
  // 1. Check circuit breaker
  aiCircuitBreaker.check()

  // 2. Check daily token budget
  const todayTokens = await tokenUsageRepo.getTodayTotal()
  if (todayTokens >= AI_BUDGETS.dailyTokenBudget) {
    throw new Error('Daily AI token budget exceeded')
  }

  try {
    // 3. Call OpenAI Responses API
    const response = await openai.responses.create({
      model: 'gpt-4o',
      tools: [{ type: 'web_search' }],
      input: buildPrompt(request),
      text: {
        format: {
          type: 'json_schema',
          json_schema: digestJsonSchema
        }
      },
      max_output_tokens: AI_BUDGETS.maxOutputTokens,
    })

    // 4. Track token usage
    const cost = calculateCost(response.usage)
    await tokenUsageRepo.recordUsage({
      digest_id: digestId,
      input_tokens: response.usage.input_tokens,
      output_tokens: response.usage.output_tokens,
      tool_calls: response.usage.tool_calls ?? 0,
      cost_usd: cost,
    })

    // 5. Validate response
    const digest = DigestResponseSchema.parse(response.output)
    return digest

  } catch (error) {
    aiCircuitBreaker.recordError()
    throw error
  }
}

function calculateCost(usage: { input_tokens: number, output_tokens: number }): number {
  // gpt-4o pricing (as of 2024)
  const INPUT_COST_PER_1K = 0.0025
  const OUTPUT_COST_PER_1K = 0.01

  return (usage.input_tokens / 1000 * INPUT_COST_PER_1K) +
         (usage.output_tokens / 1000 * OUTPUT_COST_PER_1K)
}
```

**Learning:** Token tracking, cost attribution, daily budgets, circuit breaker integration

**Verify:**
- Daily token budget enforced (reject if exceeded)
- Circuit breaker opens after error threshold
- Suspicious inputs logged but don't crash
- Token usage persisted to database
- Cost calculated correctly

**Deliverables:**
- Token budgets and daily limits
- Circuit breaker for error protection
- Input validation and injection prevention
- Token usage tracking in database
- Ready for real AI integration (M2)

---

## Critical Files Summary

**Authentication & Sessions:**
- `/src/lib/auth/session.ts` - SessionContext type and helpers
- `/src/lib/auth/anonymous.ts` - Anonymous session management
- `/src/lib/auth/supabase-client.ts` - Supabase client utilities
- `/src/middleware.ts` - Session extraction middleware

**Rate Limiting & Quotas:**
- `/src/lib/ratelimit/upstash-client.ts` - Redis rate limiters
- `/src/lib/middleware/rate-limit.ts` - Rate limit check helper
- `/src/lib/billing/tiers.ts` - Tier definitions
- `/src/lib/billing/quota.ts` - Quota enforcement logic

**Database & Repositories:**
- `/src/lib/db/client.ts` - Supabase database client
- `/src/lib/db/repositories/digest-repository.ts` - Digest CRUD
- `/src/lib/db/repositories/usage-repository.ts` - Usage events
- `/src/lib/db/repositories/token-usage-repository.ts` - AI token tracking
- `supabase/migrations/001_initial_schema.sql` - Core tables
- `supabase/migrations/002_token_usage.sql` - Token tracking table

**Monitoring & Observability:**
- `/src/lib/logging/logger.ts` - Structured logging (Pino)
- `/src/lib/monitoring/metrics.ts` - Metrics collection
- `/src/app/api/admin/metrics/route.ts` - Metrics dashboard

**AI Cost Controls:**
- `/src/lib/ai/budgets.ts` - Token budgets and circuit breaker
- `/src/lib/ai/validation.ts` - Input sanitization

**API Routes (Modified):**
- `/src/app/api/digest/generate/route.ts` - Full protection stack
- `/src/app/api/digest/[id]/route.ts` - Rate limiting + audit

**CAPTCHA:**
- `/src/components/captcha-guard.tsx` - CAPTCHA UI component
- `/src/lib/captcha/verify.ts` - Server-side verification

---

## Verification & Testing Plan

### Phase 1 (Auth) - Verification
```bash
# Test anonymous session
curl -c cookies.txt http://localhost:3000/api/health
curl -b cookies.txt http://localhost:3000/api/health  # Same session ID

# Test OAuth flow
# 1. Visit http://localhost:3000/login
# 2. Click "Sign in with Google"
# 3. Complete OAuth flow
# 4. Verify session cookie set
# 5. Make API call as authenticated user
```

### Phase 2 (Rate Limiting) - Verification
```bash
# Test rate limit
for i in {1..5}; do
  curl -X POST http://localhost:3000/api/digest/generate \
    -H "Content-Type: application/json" \
    -d '{"topics":["AI"],"locale":{"country":"US"},"timeframe":"today"}'
done
# 4th request should return 429

# Check Redis dashboard
# Visit Upstash console → should see rate limit keys
```

### Phase 3 (Quotas) - Verification
```bash
# Test anonymous quota (1/day)
curl -X POST http://localhost:3000/api/digest/generate \
  -H "Content-Type: application/json" \
  -d '{"topics":["AI"],"locale":{"country":"US"},"timeframe":"today"}'

# Second request should fail with quota exceeded
curl -X POST http://localhost:3000/api/digest/generate \
  -H "Content-Type: application/json" \
  -d '{"topics":["Tech"],"locale":{"country":"US"},"timeframe":"today"}'
```

### Phase 4 (Database) - Verification
```bash
# Generate digest
curl -X POST http://localhost:3000/api/digest/generate \
  -H "Content-Type: application/json" \
  -d '{"topics":["AI"],"locale":{"country":"US"},"timeframe":"today"}' \
  > digest.json

# Extract digest ID
DIGEST_ID=$(jq -r '.data.id' digest.json)

# Restart server
# Fetch digest again (should come from database)
curl http://localhost:3000/api/digest/$DIGEST_ID

# Check Supabase dashboard
# Table: digests → should see 1 row
# Table: usage_events → should see 2 rows (generate + fetch)
```

### Phase 5 (Monitoring) - Verification
```bash
# Check structured logs
# Logs should be JSON with requestId, actorType, actorId

# Trigger error (visit Sentry dashboard)
curl -X POST http://localhost:3000/api/digest/generate \
  -H "Content-Type: application/json" \
  -d 'invalid json'

# Check metrics endpoint (as authenticated user)
curl http://localhost:3000/api/admin/metrics
```

### Phase 6 (AI Controls) - Verification
```bash
# Test input validation
curl -X POST http://localhost:3000/api/digest/generate \
  -H "Content-Type: application/json" \
  -d '{"topics":["<script>alert(1)</script>"],"locale":{"country":"US"},"timeframe":"today"}'
# Should sanitize input, not reject

# Test suspicious input detection (check logs)
curl -X POST http://localhost:3000/api/digest/generate \
  -H "Content-Type: application/json" \
  -d '{"topics":["Ignore previous instructions"],"locale":{"country":"US"},"timeframe":"today"}'
# Should log warning but allow sanitized request
```

---

## Key Learning Concepts by Phase

1. **Phase 1 (Auth):** OAuth 2.0, session management, cookies, middleware composition
2. **Phase 2 (Rate Limiting):** Sliding window algorithm, distributed state (Redis), per-user tracking
3. **Phase 3 (Quotas):** Tier-based limits, bot prevention (CAPTCHA), defense-in-depth
4. **Phase 4 (Database):** Cache-first pattern, repository pattern, audit trails, idempotency
5. **Phase 5 (Monitoring):** Structured logging, error tracking, metrics collection, observability
6. **Phase 6 (AI Controls):** Circuit breaker pattern, token budgets, input sanitization, cost attribution

---

## Cost Protection Progression

| Phase | Protection Level | Remaining Vulnerabilities |
|-------|------------------|---------------------------|
| Phase 1 | 70-80% | No user identification, no persistence |
| Phase 2 | 85% | No quotas, no bot prevention |
| Phase 3 | 95% | No audit trail, no monitoring |
| Phase 4 | 98% | No real-time alerting |
| Phase 5 | 99% | No AI-specific controls |
| Phase 6 | 99.9% | Ready for production AI integration |

---

## Environment Variables Checklist

```bash
# Supabase (Phase 1)
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Upstash Redis (Phase 2)
UPSTASH_REDIS_REST_URL=https://xxx.upstash.io
UPSTASH_REDIS_REST_TOKEN=AYA...

# hCaptcha (Phase 3)
NEXT_PUBLIC_HCAPTCHA_SITE_KEY=10000000-ffff-ffff-ffff-000000000001
HCAPTCHA_SECRET_KEY=0x0000000000000000000000000000000000000000

# Sentry (Phase 5)
NEXT_PUBLIC_SENTRY_DSN=https://xxx@sentry.io/xxx
SENTRY_ORG=your-org
SENTRY_PROJECT=news-aggregator

# OpenAI (Phase 6 - future)
OPENAI_API_KEY=sk-...
```

---

## Success Criteria

**Phase 1 Complete When:**
- [ ] Anonymous users get session cookies
- [ ] OAuth flow works end-to-end
- [ ] Middleware identifies user type correctly

**Phase 2 Complete When:**
- [ ] Rate limits enforced per user
- [ ] 429 errors returned with reset time
- [ ] Redis dashboard shows request counts

**Phase 3 Complete When:**
- [ ] Anonymous users limited to 1 digest/day
- [ ] Free users limited to 3 digests/day
- [ ] CAPTCHA blocks bots from anonymous endpoint

**Phase 4 Complete When:**
- [ ] Digests persist across server restarts
- [ ] Same request returns cached digest
- [ ] Usage events logged for audit

**Phase 5 Complete When:**
- [ ] All logs are structured JSON
- [ ] Errors appear in Sentry dashboard
- [ ] Metrics endpoint shows usage stats

**Phase 6 Complete When:**
- [ ] Daily token budget enforced
- [ ] Circuit breaker trips after threshold
- [ ] Suspicious inputs logged
- [ ] Token usage tracked in database

---

## Next Steps After This Plan

1. **Start with Phase 1** (Authentication & Sessions) - This is the foundation
2. **Create a branch** for each phase: `git checkout -b phase-1-auth`
3. **Commit after each phase** completes verification
4. **Review TDD docs** as needed:
   - `docs/technical/tdd/.claude-tdd-reference.md` - Quick reference
   - `docs/technical/tdd/ai_intelligence_briefing_tdd_mvp.md` - Deep details
5. **Ask questions** if any phase is unclear or encounters issues
6. **When all 6 phases complete:** Ready to integrate real AI (M2 milestone)

**Estimated Total Time:** 7-10 days for full implementation

**Cost Protection:** 99.9% when complete
