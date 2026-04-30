# Weekly Brief Email — Engineering Implementation Plan

**Design doc:** [`docs/design/ux/weekly-brief-email-design.md`](../../design/ux/weekly-brief-email-design.md)
**Replaces:** `daily-brief-email-design.md` (retired); `send-daily-user-emails.ts` Inngest function; `DailyBriefEmail.tsx` template
**Driven by:** v3.1 design sprint — [`docs/design/ux/v3.1-design-plans-index.md`](../../design/ux/v3.1-design-plans-index.md) P0 #6
**Priority:** P0 (launch-blocking — retiring daily cadence is engineering-tied to v3.1 launch)
**Date:** 2026-04-22

---

## 1. Implementation Overview

**Summary:** Retire the daily email cron + template. Ship a weekly email cron that reads each user's `delivery_day_of_week` + `delivery_time_slot` (from Onboarding v2 T1 schema) and delivers ONE email per scheduled brief. New React Email template `WeeklyBriefEmail.tsx` renders: "Week of [Date] · Delivered [Day] [Time]" header, HIGH IMPACT full cards, UPDATES flat bullet list (no accordion — email clients break them), footer with "Next brief arrives [Day], [Date]" + Export PDF CTA (Pro+) + Manage briefs link.

**Inherited product decisions:**

- No JTBD-conditional opening line (JTBD picker dropped).
- No daily email.
- Free tier has NO email delivery (existing; preserved).

**Dependencies inherited:**

- **Onboarding v2 T1**: schema `briefs.delivery_day_of_week`, `delivery_time_slot`, `is_scheduled` consumed by cron.
- **Brief page v2 + addendum**: subject + body copy anchored to the same "Week of [Date] · Delivered [Day] [Time]" format. Reuse `formatBriefTimestamp()` utility.
- **Pricing page plan**: tier source of truth → gated Export CTA.
- **Existing weekly-cron.ts**: already scaffolded for weekly slots. Needs updating to include new delivery-day logic + trigger email sends per brief.

**Key technical challenges:**

- Coordinate with existing `weekly-cron.ts` which currently fans out `brief/generate.requested` events based on `automation_slots` table. v3.1 must also filter by `delivery_day_of_week` matching today.
- Existing `send-daily-user-emails.ts` is a separate bundled-email cron. v3.1 replaces bundled logic with per-brief emails; fire one email per delivered brief at generation time (or immediately after).
- Email template rewrite from `DailyBriefEmail.tsx` → `WeeklyBriefEmail.tsx` (React Email).
- Generation + email delivery coupling: option A — fire email inside `generate-brief.ts` after the brief generation Inngest step; option B — separate email-send step triggered by `brief.delivered` event. **Recommend option B** for separation of concerns and retry independence.

---

## 2. Architecture & Data Model

### Database Changes

**No new columns.** All schema delta from Onboarding v2 T1.

**Optional:** `briefs.last_email_sent_at` column for idempotency (existing `last_daily_email_sent_date` on `profiles` may suffice — verify). If existing bundled-email idempotency flag needs replacement, surface as Gap Task.

### API / Cron Changes

**Replace: `src/inngest/functions/send-daily-user-emails.ts`** — DELETE entirely. Logic lives in new per-brief email function.

**Modify: `src/inngest/functions/weekly-cron.ts`** —

- Current query: `SELECT slot WHERE slot_type='weekly' AND is_active=true` → fans out generation events.
- Add filter: only include briefs where `briefs.delivery_day_of_week = today_dow` (Sunday=0..Saturday=6).
- Also filter `briefs.is_scheduled = TRUE` and `briefs.is_active = TRUE` (pause support).
- Continue fanning out `brief/generate.requested` events as before — but only for today's scheduled briefs.

**New Inngest function: `src/inngest/functions/send-weekly-brief-email.ts`**

- Triggered by `brief/generated.success` event (fires after `generate-brief.ts` completes).
- Checks: user tier != 'free' AND user.email_delivery_enabled AND brief.is_active.
- Renders `WeeklyBriefEmail` template; sends via Resend.
- Updates `briefs.last_email_sent_at` on success.
- Idempotent: skip if `last_email_sent_at` is within last 6 days for this brief.

**Modify: `src/inngest/functions/generate-brief.ts`** — emit `brief/generated.success` event on completion (if not already).

**Modify: `src/inngest/functions/daily-cron.ts`** — DEPRECATE. Daily cadence retired. File deletion in cleanup PR after 48h monitoring.

### Component Hierarchy

**New template:**

| Component                    | File                                                              | Purpose                                      |
| ---------------------------- | ----------------------------------------------------------------- | -------------------------------------------- |
| `WeeklyBriefEmail`           | `src/lib/email/templates/weekly-brief-email/WeeklyBriefEmail.tsx` | React Email template — full body render      |
| `WeeklyBriefHeader`          | `src/lib/email/templates/weekly-brief-email/Header.tsx`           | Logo + timestamp line                        |
| `WeeklyBriefHighImpactBlock` | `src/lib/email/templates/weekly-brief-email/HighImpactBlock.tsx`  | HIGH IMPACT signal block                     |
| `WeeklyBriefUpdatesBlock`    | `src/lib/email/templates/weekly-brief-email/UpdatesBlock.tsx`     | UPDATES flat bullet list                     |
| `WeeklyBriefFooter`          | `src/lib/email/templates/weekly-brief-email/Footer.tsx`           | "Next brief arrives" + actions + unsubscribe |

**Deleted:**

- `src/lib/email/templates/daily-brief-email/` (directory + all files + tests) after T10 grep-verifies zero callers.
- `src/inngest/functions/send-daily-user-emails.ts` + tests.
- `src/inngest/functions/daily-cron.ts` + tests (after 48h monitoring).

**Reused utilities:**

- `generateUnsubscribeToken` (existing).
- `formatBriefTimestamp()` from Brief page v2 T2 — renders the "Week of / Delivered" header line.
- `formatNextDeliveryLabel()` from Briefs Page v4 T4 — renders the footer "Next brief arrives" line.
- `resend` client, `getFromEmail()` (existing).

### State Management

N/A — server-side only.

### Repository & Actor Pattern Compliance

- New Inngest function uses repo methods: `briefConfigRepo.findById()`, `profileRepo.getById()`, `briefRepo.findLatestByConfigId()`.
- Actor: system actor for cron-triggered work. Uses `getActor()` with `system` context.

---

## 3. Code Reuse Analysis

- Reuses React Email framework (existing).
- Reuses Resend client + from email + unsubscribe token infrastructure.
- Reuses timestamp + next-delivery formatters from other plans.
- Reuses tier gating from `src/lib/tiers.ts`.
- Net-new: 1 Inngest function, 5 template components, rewrite of weekly-cron filter, deletion of 2 old functions.

---

## 4. Database Performance Assessment

- New cron query: `SELECT briefs JOIN automation_slots WHERE slot_type='weekly' AND briefs.is_active=TRUE AND briefs.is_scheduled=TRUE AND briefs.delivery_day_of_week=$today AND briefs.owner_user_id IN (paid users)`.
- Requires index: `idx_trackers_scheduled_delivery` (from Onboarding v2 T1) — already in place.
- Email send: 1 INSERT-like operation per email (actually 1 UPDATE on `briefs.last_email_sent_at`).
- Cost estimate: **Low** — amortized across users; each user sends ~2-10 emails per week.

---

## 5. Workstream Breakdown

**T1**: Modify `weekly-cron.ts` — add `delivery_day_of_week = today` + `is_scheduled=TRUE` + `is_active=TRUE` filters. Add unit test. **Medium.**

**T2**: Emit `brief/generated.success` event from `generate-brief.ts` on completion (verify it doesn't already; add if missing). **Small.**

**T3**: Create `WeeklyBriefEmail` template + 4 sub-components (Header, HighImpactBlock, UpdatesBlock, Footer). React Email components; unit tests render all variants (scheduled/paused/Free/gated-export). **Large.**

**T4**: Create `send-weekly-brief-email.ts` Inngest function — triggered by `brief/generated.success` → tier check → render + send → update idempotency flag. **Medium.**

**T5**: Verify / add `briefs.last_email_sent_at` column if not present. **Small.**

**T6**: Tier-gated Export CTA in email — link to `/brief/{id}/export?format=pdf` (Pro+) or `/pricing?returnUrl=/brief/{id}` (Free/Starter). Reuses export endpoint from Brief page v2 T7. **Small.**

**T7**: Integration tests — real Resend sandbox, seed scheduled brief, trigger event, verify email arrives with correct subject/body/tier-appropriate CTAs. **Medium.**

**T8**: Email-client rendering QA — Gmail web/iOS/Android, Outlook web/desktop/iOS, Apple Mail, Yahoo, ProtonMail, dark mode. Use Litmus or Email on Acid. **Medium.**

**T9**: Delete `send-daily-user-emails.ts` + `DailyBriefEmail` template + tests (after T4 lands and passes). **Small.**

**T10**: Deprecate `daily-cron.ts` — add deprecation comment and logging; schedule for deletion 48h post-launch. **Small.**

> **Cross-plan dependency:** Edit Brief v2 plan T9 inspects `daily-cron.ts` for `is_active = TRUE` filtering as a verification step. T10 here owns deprecation/deletion. **Sequencing rule:** if Edit Brief v2 ships first, T10's deprecation comment lands after their verification passes; if Weekly Email ships first, Edit Brief v2 T9 treats the daily-cron inspect as a no-op (file may already be deleted). Either order is safe. Add a one-line note in the deprecation comment pointing back to Edit Brief v2 T9 so anyone reverting can re-run the verification.

**T11**: Analytics events — `weekly_email_sent`, `weekly_email_opened` (tracking pixel), `weekly_email_clicked`, `weekly_email_unsubscribed`, `weekly_email_export_clicked`. **Small.**

**T12**: Vocab sweep — email subject/body/preheader: no "daily"/"today's brief"/"morning brief" — assert zero in template strings. **Small.**

### Dependency Graph

```
T5 (schema if needed) ──→ T4 (cron function)
T2 (event emit) ────────→ T4
T3 (template) ──────────→ T4 → T7 (integration) → T8 (client QA) → T9 (delete old)
T1 (cron filter) ───────→ T7
T6 (export link) ───────→ T3
T11 (analytics) ────────→ T7
T12 (vocab) ─ after T3
T10 (deprecate daily-cron) — last
```

---

## 6. Testing Strategy

**Unit**: each template sub-component renders expected HTML; subject line generator; preheader from top signal; footer variants.

**Integration (T7)**: real Resend sandbox + Inngest dev server — end-to-end send flow.

**E2E**: NOT covered by Playwright (email delivery out-of-scope for browser tests). Use dev helper `/api/dev/send-test-email` (existing) to trigger a test send manually during launch verification.

**Client rendering QA (T8)**: Litmus/Email-on-Acid across 10+ clients + dark mode.

Coverage target: >85% on new code.

---

## 7. Migration & Rollout

- **Prerequisites land first**: Onboarding v2 T1 (schema); Brief page v2 T7 (export endpoint).
- **Feature flag**: `weekly_email_enabled` PostHog flag. Off: legacy daily path still runs. On: new weekly path. 48h staged rollout.
- **Deployment sequence:**
  1. Ship T1–T6 as a stack behind flag.
  2. Verify with dev-send helper + Litmus QA.
  3. Flip flag to 25% for 24h, 100% for 48h.
  4. T9/T10 cleanup PR.
- **Rollback**: flag flip to `false` → daily cron still runs; no user-visible impact.

---

## 8. Risk Assessment

| Risk                                                                       | Severity | Mitigation                                                                                                                                                           |
| -------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Users receive both daily + weekly email during rollout                     | High     | Flag-gate mutually exclusive — only one path fires per user per day based on flag evaluation.                                                                        |
| Email template breaks in Outlook (accordion-like constructs)               | Medium   | Flat UPDATES bullets (explicit design choice); Litmus QA in T8                                                                                                       |
| `delivery_day_of_week` filter off-by-one (timezone)                        | High     | UTC-anchored comparison in cron query; user's local-time preference handled in template (delivered-at time shown in user TZ). Explicit unit test for DOW boundaries. |
| Rendering fails silently for edge-case signals                             | Medium   | Zod validation of `DigestContentSchema` (existing); Sentry on failure; email sends minimal fallback                                                                  |
| Idempotency window wrong (duplicate emails)                                | High     | `last_email_sent_at` check within 6 days guards against; Inngest step idempotency keys provide second layer                                                          |
| Daily cron still references briefs and generates content after v3.1 launch | Medium   | T10 deprecates with logging + deletion in 48h cleanup PR                                                                                                             |
| Export CTA link broken for Free/Starter                                    | Low      | T6 E2E verifies upgrade-modal route                                                                                                                                  |

---

## 9. Verification Checklist

- [ ] `weekly-cron.ts` filters: `slot_type='weekly' AND is_active=TRUE AND is_scheduled=TRUE AND delivery_day_of_week=$today`
- [ ] `generate-brief.ts` emits `brief/generated.success` event on completion
- [ ] `send-weekly-brief-email.ts` triggered by event; sends one email per brief
- [ ] Free tier: NO email sent (guard at function entry)
- [ ] Starter+: email sent with subject "Your weekly brief: {title} — Week of {Date}"
- [ ] Preheader is substantive 1-line significance from top signal
- [ ] HIGH IMPACT signals rendered in full (title + significance + ACTION + Read-in-browser link)
- [ ] UPDATES rendered as flat bullet list (no accordion/collapse)
- [ ] Footer: "Your next brief arrives {DayName}, {Date}"
- [ ] Footer actions: Export PDF (Pro+) / gated for Free/Starter with upgrade link; Manage briefs link
- [ ] Footer unsubscribe token works
- [ ] No "daily"/"today's brief"/"morning brief"/"2 days ago" anywhere in template
- [ ] Idempotency guard: same brief can't send twice within 6 days
- [ ] Analytics: sent/opened/clicked/unsubscribed events fire
- [ ] Dark mode renders without contrast issues across clients (T8)
- [ ] All buttons ≥44px touch target on mobile
- [ ] `send-daily-user-emails.ts` + `DailyBriefEmail` template deleted post-rollout
- [ ] `daily-cron.ts` deprecated + scheduled for deletion 48h post-launch
- [ ] `pnpm tsc --noEmit`, `pnpm build`, `pnpm lint` clean

---

## Summary

**12 tasks** retiring daily email + introducing weekly per-brief email.

Renames: `DailyBriefEmail.tsx` → DELETED; `WeeklyBriefEmail.tsx` + 4 sub-components NEW; `send-daily-user-emails.ts` → DELETED; `send-weekly-brief-email.ts` NEW; `daily-cron.ts` DEPRECATED; `weekly-cron.ts` MODIFIED.

Prerequisites: Onboarding v2 T1 (schema); Brief page v2 T7 (export endpoint). Coordinated via `brief/generated.success` event fired from `generate-brief.ts`.

Feature flag `weekly_email_enabled` for 48h staged rollout.
