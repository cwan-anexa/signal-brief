# Engineering Plan: Email Capability Audit, Gap Remediation & Test Coverage

## Context

The user requested a thorough audit of the app's email capabilities (daily digest emails, contact/support emails) to identify technical gaps, plus a plan to test email-related features. This is a **technical audit + remediation + test plan**, not a new feature build.

---

## 1. Implementation Overview

**What:** Audit of email subsystem → 7 gaps identified → remediation plan + comprehensive test coverage.

**Key technical challenges:**
- Missing unsubscribe endpoint (CAN-SPAM compliance violation)
- Auth provider mismatch: daily email function uses `supabase.auth.admin.getUserById()` but app uses Clerk
- Incomplete audit trail (`digests.email_sent_at` never populated)
- Minimal test coverage on core email function (3 trivial tests)

**Dependencies:** Clerk Backend API, Resend, Inngest, existing rate limit infrastructure

---

## 2. Audit Findings — 7 Gaps

### Gap 1: Missing Unsubscribe Endpoint (CRITICAL — Compliance)
- All emails include `unsubscribeUrl: ${appUrl}/api/unsubscribe?userId=${userId}`
- **No route handler exists** → users get 404
- CAN-SPAM Act violation risk
- File: [send-daily-user-emails.ts:263](src/inngest/functions/send-daily-user-emails.ts#L263)

### Gap 2: No Email Preference UI in Settings
- `email_delivery_enabled` field exists in DB and is fetched by settings page
- **Never displayed in UI** — users cannot toggle email delivery
- File: [settings/page.tsx](src/app/(app)/settings/page.tsx)

### Gap 3: SUPPORT_EMAIL Not in Env Schema
- Used in contact route but not defined in [env.ts](src/lib/env.ts)
- Hardcoded as `support@anexalabs.ai` in ContactForm and API route
- File: [contact/route.ts](src/app/api/contact/route.ts)

### Gap 4: No Rate Limiting on Contact Form
- `/api/contact` has no rate limiting (other endpoints use in-memory rate limiter)
- Could be abused for spam
- Note: Rate limiting uses in-memory `Map` (not Redis) — adequate for current scale. Counters reset on deploy/cold start but critical operations have separate DB-level idempotency guards.

### Gap 5: Auth Mismatch in Daily Email Function
- Line 172: `supabase.auth.admin.getUserById(userId)` — uses Supabase Auth admin API
- App uses **Clerk** for auth — this call likely fails in production
- Should use Clerk Backend API: `clerkClient.users.getUser(userId)`
- File: [send-daily-user-emails.ts:172](src/inngest/functions/send-daily-user-emails.ts#L172)

### Gap 6: `digests.email_sent_at` Never Updated
- Column exists in schema but daily email function only updates `profiles.last_daily_email_sent_date`
- Audit trail incomplete — can't tell which specific digests were emailed

### Gap 7: Minimal Test Coverage on Core Email Function
- [send-daily-user-emails.test.ts](src/inngest/functions/__tests__/send-daily-user-emails.test.ts) has only 3 tests
- All 3 test the "no eligible users" empty path
- Missing: happy path, error handling, Resend failures, bundling, idempotency
- Zero template rendering tests, zero profile repo email query tests

---

## 3. Architecture & Data Model

### Database Changes
**No migrations needed.** All required columns already exist:
- `profiles.email_delivery_enabled` (boolean)
- `profiles.last_daily_email_sent_date` (date, nullable)
- `digests.email_sent_at` (timestamptz, nullable)

### API Changes

**New endpoints:**
1. `GET /api/unsubscribe?userId={uuid}` — Toggle `email_delivery_enabled = false`, return HTML confirmation
2. `PATCH /api/settings/email-preferences` — Authenticated toggle for email delivery

**Modified endpoints:**
3. `POST /api/contact` — Add rate limiting

### Repository Changes
- `profile-repository.ts` — Add `updateEmailDeliveryEnabled(userId, enabled)` method
- `digest-repository.ts` — Use existing update for `email_sent_at`

### New Components
- `src/components/settings/EmailPreferencesSection.tsx` — Toggle switch for email delivery

---

## 4. Code Reuse Analysis

| Need | Existing Pattern to Reuse | Location |
|------|---------------------------|----------|
| Rate limiting | `checkRateLimit()`, `buildKey()` | `src/lib/rate-limit.ts` |
| API responses | `createSuccessResponse()`, `createErrorResponse()` | `src/lib/api-response.ts` |
| Clerk email lookup | `clerkUser.emailAddresses[0].emailAddress` | `src/app/api/stripe/create-checkout-session/route.ts:114` |
| Resend test mocking | `jest.mock("@/lib/email/client")` | `src/app/api/contact/__tests__/route.test.ts` |
| Settings section UI | Existing section card pattern | `src/app/(app)/settings/page.tsx` |
| shadcn/ui Switch | `Switch`, `Label` components | `src/components/ui/` |

---

## 5. Workstream Breakdown

### Phase 1: Critical Fixes (all independent, run in parallel)

**T1: Add `SUPPORT_EMAIL` to env schema**
- Add to `serverEnvSchema` in `src/lib/env.ts` as `z.string().email().optional()`
- Update `src/app/api/contact/route.ts` to use `serverEnv.SUPPORT_EMAIL`
- Complexity: Small
- Files: `src/lib/env.ts`, `src/app/api/contact/route.ts`

**T2: Fix auth mismatch — Clerk Backend API**
- Replace `supabase.auth.admin.getUserById(userId)` with Clerk Backend API
- Import `createClerkClient` from `@clerk/backend`
- Complexity: Medium
- Files: `src/inngest/functions/send-daily-user-emails.ts`

**T3: Add `updateEmailDeliveryEnabled` + update `email_sent_at`**
- Add method to `profile-repository.ts`
- Update daily email function to set `digests.email_sent_at` in mark-emails-sent step
- Complexity: Small
- Files: `src/lib/db/repositories/profile-repository.ts`, `src/inngest/functions/send-daily-user-emails.ts`

**T4: Add rate limiting to contact form**
- Add `CONTACT_RATE_LIMITS` config to `src/lib/rate-limit.ts`
- Add rate limit check in `/api/contact` before Zod validation
- Complexity: Small
- Files: `src/lib/rate-limit.ts`, `src/app/api/contact/route.ts`

**T5: Email template rendering tests**
- Create tests for `DailyDigestEmail`, `DigestEmail`, `ContactSubmissionEmail`
- Use structural assertions (key text/links presence), not brittle snapshots
- Complexity: Medium
- Files: `src/lib/email/templates/__tests__/daily-digest.test.tsx` (new), `digest.test.tsx` (new), `contact-submission.test.tsx` (new)

### Phase 2: Depends on Phase 1

**T6: Implement `/api/unsubscribe` endpoint** (depends on T3)
- `GET` handler with `userId` query param, UUID format validation
- Calls `updateEmailDeliveryEnabled(userId, false)`
- Returns simple HTML confirmation page
- No auth required (works from email links)
- Complexity: Small
- Files: `src/app/api/unsubscribe/route.ts` (new), `__tests__/route.test.ts` (new)

**T7: Email preferences UI in settings** (depends on T3)
- `EmailPreferencesSection` client component with Switch toggle
- Pro users: functional toggle. Free users: disabled with upgrade message
- API route: `PATCH /api/settings/email-preferences`
- Complexity: Medium
- Files: `src/components/settings/EmailPreferencesSection.tsx` (new), `src/app/api/settings/email-preferences/route.ts` (new), `src/app/(app)/settings/page.tsx`

**T8: Profile repository email query tests** (depends on T3)
- Tests for `findProUsersEligibleForEmail()`, `updateLastEmailSentDate()`, `updateEmailDeliveryEnabled()`
- Mock Supabase client
- Complexity: Small
- Files: `src/lib/db/repositories/__tests__/profile-repository.test.ts` (new)

### Phase 3: Comprehensive Tests

**T9: Expand `send-daily-user-emails.test.ts`** (depends on T2, T3)
- Rewrite with 10+ test cases: happy path, tracker bundling, Resend failures, Clerk failures, no trackers, no digests, idempotency, partial failures, `email_sent_at` update
- Complexity: Large
- Files: `src/inngest/functions/__tests__/send-daily-user-emails.test.ts`

**T10: E2E test — contact form** (standalone)
- Navigate to `/contact`, fill form, submit, verify success
- Add `data-testid` attributes to ContactForm (loading/loaded/success states)
- Complexity: Medium
- Files: `e2e/contact.spec.ts` (new)

**T11: E2E test — email preferences in settings** (depends on T7)
- Authenticate as pro user, navigate to `/settings`, toggle email, verify persistence
- Add `data-testid` to EmailPreferencesSection
- Complexity: Medium
- Files: `e2e/settings-email.spec.ts` (new)

### Phase 4: Nice-to-Have

**T12: Leverage Inngest retry for transient Resend failures** (depends on T2, T3)
- Distinguish transient (5xx, timeout) vs permanent (4xx) Resend errors
- Throw retriable errors for transient, `NonRetriableError` for permanent
- Complexity: Medium
- Files: `src/inngest/functions/send-daily-user-emails.ts`

### Dependency Graph

```
Phase 1: [T1, T2, T3, T4, T5] → all parallel
Phase 2: [T6, T7, T8] → depend on T3
Phase 3: [T9, T10] → T9 depends on T2+T3, T10 standalone
Phase 4: [T11, T12] → T11 depends on T7, T12 depends on T2+T3
```

---

## 6. Testing Strategy

### Unit Tests

| File | Current | Target | Key Tests to Add |
|------|---------|--------|------------------|
| `send-daily-user-emails.ts` | ~10% (3 trivial) | >80% | Happy path, errors, bundling, idempotency, partial failures |
| `profile-repository.ts` | 0% | >60% | Email queries, new methods |
| Email templates (3 files) | 0% | >60% | Rendering, content presence, links |
| `/api/unsubscribe` | N/A (new) | >80% | UUID validation, toggle, HTML response |
| `/api/settings/email-preferences` | N/A (new) | >80% | Auth, validation, toggle persistence |
| `/api/contact` | ~80% | Maintain + rate limit | Add rate limit rejection test |

### E2E Tests (Gold Standard)

| Test File | Coverage | Required testids |
|-----------|----------|-----------------|
| `e2e/contact.spec.ts` | Contact form flow | `contact-form-loaded`, `contact-form-success` |
| `e2e/settings-email.spec.ts` | Email prefs toggle | `email-preferences-loaded`, `email-toggle` |

---

## 7. Risk Assessment

| Risk | Severity | Mitigation |
|------|----------|------------|
| Clerk Backend API unavailable in Inngest context | High | Test in Inngest dev server. Uses `CLERK_SECRET_KEY` (server-side). Fallback: store email in profiles table. |
| Unsubscribe endpoint abuse (guessing UUIDs) | Medium | UUID format validation. Future: HMAC-signed tokens. |
| Rate limit false positives on contact form | Low | Conservative limits (3/day anonymous). |
| `email_sent_at` update failure after send | Low | Catch silently, log to Sentry. Email already sent. |

---

## 8. Verification Checklist

**Compliance**
- [ ] Clicking unsubscribe link in daily digest email opts out user (not 404)
- [ ] Unsubscribe confirmation page renders correctly
- [ ] User can re-enable emails via settings page

**Code Quality**
- [ ] `pnpm tsc --noEmit` passes
- [ ] `pnpm lint` passes
- [ ] Clerk Backend API replaces Supabase Auth in daily emails
- [ ] `digests.email_sent_at` updated after successful sends
- [ ] `SUPPORT_EMAIL` in env schema
- [ ] Contact form rate limited

**Testing**
- [ ] `send-daily-user-emails.test.ts` has 10+ test cases
- [ ] Template rendering tests for all 3 email templates
- [ ] Profile repository email query tests
- [ ] Unsubscribe + email preferences API tests
- [ ] E2E contact form test passes
- [ ] E2E email preferences test passes
- [ ] All existing tests still pass

---

## Critical Files

| File | Role | Changes |
|------|------|---------|
| [send-daily-user-emails.ts](src/inngest/functions/send-daily-user-emails.ts) | Core email function | Fix auth (L172), add email_sent_at update |
| [profile-repository.ts](src/lib/db/repositories/profile-repository.ts) | Data layer | Add `updateEmailDeliveryEnabled` |
| [contact/route.ts](src/app/api/contact/route.ts) | Contact API | Add rate limiting, use env var |
| [env.ts](src/lib/env.ts) | Env schema | Add SUPPORT_EMAIL |
| [rate-limit.ts](src/lib/rate-limit.ts) | Rate limiting | Add CONTACT_RATE_LIMITS |
| [settings/page.tsx](src/app/(app)/settings/page.tsx) | Settings UI | Add EmailPreferencesSection |
