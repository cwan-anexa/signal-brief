# Security Backlog

Low-priority findings from the security audit (2026-03-12). Address in future sprints.

## Open Items

| ID | Issue | Location | Priority | Remediation |
|----|-------|----------|----------|-------------|
| L1 | CSP uses `'unsafe-inline'` and `'unsafe-eval'` | `next.config.ts` | Low | Migrate to nonce-based CSP. Standard for Next.js — not urgent but weakens XSS protection. |
| L2 | User enumeration via `/api/profile` error responses | `src/app/api/profile/route.ts` | Low | Return 200 with empty/default profile instead of 500 when profile not found. |
| L3 | Share tokens are UUIDs (not crypto-random) | `src/app/api/share/route.ts` | Low | Replace with 16-byte crypto-random base64 tokens. Current 2^128 UUID space makes enumeration impractical. |
| L4 | No rate limiting on DELETE `/api/briefs/[id]` | `src/app/api/briefs/[id]/route.ts` | Low | Add rate limit to prevent mass deletion attacks. |
| L5 | Hardcoded fallback support email in contact form | `src/app/api/contact/route.ts` | Low | Error if `SUPPORT_EMAIL` env var not configured instead of falling back to hardcoded address. |

## Resolved Items

| ID | Issue | Resolution | Date |
|----|-------|------------|------|
| H2 | No burst rate limiting on expensive APIs | Added sliding-window per-minute limits via Upstash | 2026-03-12 |
| H3 | In-memory rate limit fallback unsafe in production | Expensive operations rejected when Redis unavailable | 2026-03-12 |
| H4 | `regenerate-title` route has no rate limiting | Added rate limit check before OpenAI call | 2026-03-12 |
| M2 | `clone` route has no rate limiting | Added rate limit check before clone operation | 2026-03-12 |
| M3 | Stripe webhook metadata not validated | Added tier validation against TIER_CONFIG keys | 2026-03-12 |
| M4 | N+1 queries in daily email job | Replaced with batch queries (2 queries instead of 2N) | 2026-03-12 |
| L5 (partial) | Stripe error messages returned verbatim | Sanitized to generic "Webhook processing failed" | 2026-03-12 |

## False Positives (Audit Corrections)

| ID | Finding | Why It's Not an Issue |
|----|---------|----------------------|
| H1 | `isValidReturnUrl()` always returns false | Works correctly — validates URL is a relative path by checking placeholder origin. Standard open-redirect prevention. |
| M1 | IDOR in `/api/explore/[id]/ask` | Curated trackers are public by design. Caller pays their own credits. No information disclosure beyond publicly visible content. |
