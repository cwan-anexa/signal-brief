# Tech Debt: CORS and Origin Verification

**Created:** 2026-02-13
**Priority:** Medium
**Status:** Deferred
**Estimated Effort:** 2-4 hours

## Problem Statement

The digest generation API (`/api/digest/generate`) currently lacks CORS restrictions and origin verification. While we have strong authentication, rate limiting, and input validation in place, the API can be called from any domain or non-browser client (curl, Postman, etc.) as long as the attacker has valid auth cookies.

### Current Security Measures (Already Implemented)

✅ **Authentication**: Only authenticated users (free tier+) can generate digests
✅ **Authorization**: Ownership verification for user-owned trackers
✅ **Rate Limiting**: Tier-based daily quotas (50-1000/day)
✅ **Input Validation**: UUID format checking for tracker_id
✅ **Credit Enforcement**: Users must have credits to generate
✅ **Atomic Transactions**: Database-level credit deduction

### What's Missing

❌ **CORS Policy**: No restrictions on which domains can call the API from browser JavaScript
❌ **Origin Validation**: No verification that requests come from your own app
❌ **CSRF Protection**: Relies solely on SameSite cookies (provides basic protection)

## Attack Vectors

### 1. Cross-Site Request Forgery (CSRF)
**Scenario:** Attacker tricks authenticated user into visiting malicious site that makes API requests.

**Current Mitigation:**
- Supabase auth cookies use `SameSite=Lax` which prevents cross-site POST requests
- Provides basic protection but not complete

**Remaining Risk:**
- Low risk due to SameSite cookies
- Could be bypassed with GET-based CSRF (if endpoint accepts GET, which it doesn't)

### 2. Unauthorized API Access from Other Domains
**Scenario:** Third-party website embeds JavaScript that calls your API using user's credentials.

**Current Mitigation:**
- None - any domain can call the API if user is logged in

**Remaining Risk:**
- Medium risk: Competitors or scrapers could build features using your API
- Could lead to unexpected rate limit consumption

### 3. Direct API Calls (Non-Browser Clients)
**Scenario:** Attacker extracts auth cookies and makes direct API calls via curl/scripts.

**Current Mitigation:**
- Rate limiting (prevents large-scale abuse)
- Credit costs (makes abuse expensive)
- Auth required (attacker needs valid account)

**Remaining Risk:**
- Low risk: Attacker still bound by rate limits and credit costs
- Could automate scraping within limits

## Proposed Solution

### Phase 1: CORS Restrictions (Recommended for MVP)

**Goal:** Limit which domains can call the API from browser JavaScript.

**Implementation:**

```typescript
// src/middleware.ts or in API route
const ALLOWED_ORIGINS = [
  process.env.NEXT_PUBLIC_APP_URL,
  'https://yourdomain.com',
  'https://www.yourdomain.com',
  process.env.NODE_ENV === 'development' && 'http://localhost:3000',
].filter(Boolean);

// In digest generation route
const origin = request.headers.get('origin');
if (origin && !ALLOWED_ORIGINS.includes(origin)) {
  return NextResponse.json(
    { error: 'Forbidden - Invalid origin' },
    { status: 403 }
  );
}
```

**Benefits:**
- Prevents other websites from calling your API via browser
- Protects against cross-domain JavaScript attacks
- Simple to implement

**Limitations:**
- Does NOT prevent direct API calls (curl, Postman)
- Browser-only protection

### Phase 2: Origin/Referer Header Validation (Optional)

**Goal:** Detect and flag requests that don't come from browser.

**Implementation:**

```typescript
// Detect non-browser clients (no Origin or Referer)
const origin = request.headers.get('origin');
const referer = request.headers.get('referer');

if (!origin && !referer) {
  log.warn({ user_id: actor.userId }, 'api_call_without_browser_headers');

  // Option A: Reject (strict)
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  // Option B: Allow but monitor (recommended)
  // Continue but flag for monitoring/alerting
}
```

**Benefits:**
- Detects automation/scripting attempts
- Provides data for monitoring suspicious activity

**Limitations:**
- Headers can be spoofed (not cryptographically secure)
- May break legitimate use cases (mobile apps, API integrations)

### Phase 3: CSRF Tokens (High Security Applications)

**Goal:** Ensure requests originate from your own application pages.

**Implementation:**

```typescript
// 1. Generate CSRF token on page load (server-side)
const csrfToken = crypto.randomUUID();
cookies.set('csrf-token', csrfToken, { httpOnly: true, sameSite: 'strict' });

// 2. Include token in API requests (client-side)
fetch('/api/digest/generate', {
  method: 'POST',
  headers: { 'X-CSRF-Token': csrfToken },
  body: JSON.stringify({ tracker_id })
});

// 3. Validate token on server
const tokenFromHeader = request.headers.get('x-csrf-token');
const tokenFromCookie = cookies.get('csrf-token');

if (tokenFromHeader !== tokenFromCookie) {
  return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
}
```

**Benefits:**
- Strongest protection against CSRF
- Cryptographically secure (token must match)
- Industry standard for sensitive operations

**Limitations:**
- Adds complexity (token generation, rotation, validation)
- Breaks stateless API design
- May complicate mobile/API integrations

## Decision Framework

### When to Implement CORS (Phase 1)

Implement **NOW** if:
- ✅ You're about to launch to production
- ✅ You want to prevent competitors from embedding your functionality
- ✅ You have custom domain and want to restrict to it

Skip for **NOW** if:
- ✅ Still in MVP/development phase
- ✅ Rate limiting + credits provide sufficient protection
- ✅ No evidence of abuse in logs

### When to Implement Origin Validation (Phase 2)

Implement when:
- You detect suspicious activity in logs (non-browser requests)
- Rate limit abuse becomes a problem
- You want better visibility into API usage patterns

### When to Implement CSRF Tokens (Phase 3)

Implement for:
- Payment/billing operations (already protected by Stripe)
- Account deletion/sensitive changes
- Admin operations

**NOT needed for:**
- Digest generation (protected by rate limits + credits + SameSite cookies)
- Read-only operations
- Operations that cost resources (self-limiting due to cost)

## Recommended Timeline

**Before Production Launch:**
- ✅ Implement CORS restrictions (Phase 1)
- ✅ Add monitoring for requests without Origin/Referer headers
- ✅ Set up alerts for unusual API usage patterns

**Post-Launch (If Needed):**
- Monitor logs for 1-2 weeks
- If abuse detected → Implement Origin validation (Phase 2)
- If CSRF attacks detected → Add CSRF tokens (Phase 3)

## Current Risk Assessment

**Overall Risk:** **Low-Medium**

**Why Low:**
- Authentication required (no anonymous access)
- Rate limiting prevents mass abuse
- Credit costs make abuse expensive
- SameSite cookies provide basic CSRF protection
- No sensitive operations (account changes, payments) in this endpoint

**Why Not Zero:**
- Other domains can call API if user is logged in
- Automation scripts could operate within rate limits
- Competitors could leverage your API

## References

- **Current Implementation:** `src/app/api/digest/generate/route.ts`
- **Related Security:** `src/lib/rate-limit.ts` (rate limiting), `src/lib/auth/get-user.ts` (authentication)
- **Supabase Auth:** Uses `SameSite=Lax` cookies by default
- **Next.js CORS:** [Security Headers Docs](https://nextjs.org/docs/advanced-features/security-headers)

## Implementation Checklist (When Ready)

**Phase 1: CORS Restrictions**
- [ ] Define `ALLOWED_ORIGINS` in environment variables
- [ ] Add Origin header validation in digest generate route
- [ ] Test CORS with different origins (local, staging, production)
- [ ] Monitor logs for blocked origins
- [ ] Update API documentation

**Phase 2: Origin Validation (Optional)**
- [ ] Add Origin/Referer header checks
- [ ] Log requests without browser headers
- [ ] Set up Sentry alerts for suspicious patterns
- [ ] Review logs weekly for patterns
- [ ] Decide whether to reject or monitor

**Phase 3: CSRF Tokens (If Needed)**
- [ ] Implement token generation on page load
- [ ] Add token validation middleware
- [ ] Update all API requests to include token
- [ ] Test token rotation and expiration
- [ ] Document token lifecycle

## Notes

- This is **technical debt**, not a critical security issue
- Current protections (auth + rate limiting + credits) are sufficient for MVP
- Implement incrementally based on observed abuse patterns
- Don't over-engineer before you have real data
