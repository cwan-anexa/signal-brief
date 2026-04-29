# Onboarding V2 — Engineering Implementation Plan

**Design doc:** [`docs/design/ux/onboarding-page-design-v2.md`](../../design/ux/onboarding-page-design-v2.md)
**Supersedes:** v1 onboarding (currently shipped, 2-step Profile → First Watch)
**Driven by:** v3.1 design sprint — [`docs/design/ux/v3.1-design-plans-index.md`](../../design/ux/v3.1-design-plans-index.md) P0 #2
**Date:** 2026-04-22
**Priority:** P0 (launch-blocking — first paid-user touchpoint)

---

## 1. Implementation Overview

**Summary:** Collapse onboarding from 2 steps (Profile + First Watch) to **1 step** (First Brief). Drop the demographic profile collection (industry / role / company size / primary market) entirely from onboarding. Drop the JTBD/intent picker entirely (decided 2026-04-22 — product has no JTBD-conditional output paths; user intent is expressed via page-level Share/Export/Copy-citation buttons on brief and signal pages, not via upfront pre-declaration). Replace the cadence + timeframe pickers with a workflow-framed `DeliveryDayPicker`. Update success state to weekly rhythm cue.

**Strategic context (per user direction 2026-04-22):** The brief generation pipeline derives all relevance from the brief recipe (What to track + Why it matters + Audience for actions + Geographic focus). User-level demographic fields don't measurably lift brief quality. Profile collection at signup is friction without value.

**Verified empirically:** `grep -rn "profile.industry|profile.role|profile.company_size|profile.primary_market" src/lib` returns **zero hits**. The pipeline never reads these fields. They're only used for UI prefill in onboarding / brief-create / brief-edit / settings.

**Key technical challenges:**

- Removing the Profile step cleanly without breaking existing-user re-entry into onboarding (users who completed v1 onboarding shouldn't see /onboarding again — `has_completed_onboarding` flag stays).
- `DeliveryDayPicker` is a shared component (also used by Create Brief v2 and Edit Brief v2). Coordinate naming and props with those plans.
- `profiles` columns retained in DB; only the **collection point** moves out of onboarding. Settings still exposes them as optional (per `settings-page-design.md`).
- **No `primary_jtbd` column anywhere** — JTBD picker dropped from product entirely; output intent comes from page-level Share/Export buttons on brief/signal pages.

**Dependencies:**

- **Coordinate with Create Brief v2 plan** for shared `DeliveryDayPicker` component (this plan introduces it; both Create + Edit reuse).
- **Soft-coordinate with Settings plan** for the de-emphasized profile fields treatment.
- **AI pipeline audit:** Confirm `src/lib/services/digest-generation-service.ts` (or its successor) does not read profile demographic fields. If it does, separate cleanup PR required (see Gap Tasks).

---

## 2. Architecture & Data Model

### Database Changes

**No new `primary_jtbd` column.** JTBD/intent picker dropped from product entirely (2026-04-22). User intent for outputs is expressed via page-level Share/Export buttons on brief and signal pages.

**New columns for delivery scheduling on `trackers`** (also needed by Create Brief v2):

```sql
ALTER TABLE trackers
  ADD COLUMN delivery_day_of_week SMALLINT NULL CHECK (delivery_day_of_week >= 0 AND delivery_day_of_week <= 6),
  ADD COLUMN delivery_time_slot TEXT NULL CHECK (delivery_time_slot IN ('morning', 'afternoon', 'evening')),
  ADD COLUMN is_scheduled BOOLEAN NOT NULL DEFAULT FALSE;
COMMENT ON COLUMN trackers.delivery_day_of_week IS '0=Sunday, 1=Monday, … 6=Saturday';
COMMENT ON COLUMN trackers.delivery_time_slot IS 'morning=06:00, afternoon=14:00, evening=18:00 (user local TZ)';
```

**Index for cron query:**

```sql
CREATE INDEX idx_trackers_scheduled_delivery
  ON trackers (delivery_day_of_week, delivery_time_slot)
  WHERE is_scheduled = TRUE;
```

**Migration order:**

1. Add nullable columns + check constraints (zero-downtime — existing rows are NULL)
2. Backfill `is_scheduled = FALSE` for existing rows (default already covers this)
3. Index for cron lookup
4. App reads/writes new columns

**Rollback:** Drop columns in reverse order; safe since they're nullable.

**Profile columns:** **NO CHANGES.** `profiles.industry`, `profiles.role`, `profiles.company_size`, `profiles.primary_market` columns are retained for back-compat. Future deprecation tracked separately.

### API Changes

**Modified endpoints:**

- `POST /api/onboarding/complete` (or equivalent — verify current path)
  - **Before:** Accepts `{ profile: { industry, role, company_size, primary_market }, brief: { ... } }`
  - **After:** Accepts `{ brief: { ..., delivery_day_of_week, delivery_time_slot, is_scheduled } }`
  - Sets `profiles.has_completed_onboarding = true` on success
  - Returns the created brief ID for redirect
- `POST /api/profile` (existing)
  - **Unchanged** — still accepts demographic fields for users who want to set them via Settings

### Component Hierarchy

**Net-new components:**

| Component           | File                                          | Purpose                                                                                                      |
| ------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `OnboardingForm`    | `src/app/(app)/onboarding/OnboardingForm.tsx` | Single-step combined form (recipe + delivery); replaces `OnboardingFlow.tsx` as the orchestrator             |
| `DeliveryDayPicker` | `src/components/shared/DeliveryDayPicker.tsx` | **SHARED** — also used by Create Brief v2 and Edit Brief v2. Renders 7-day picker with workflow-framed copy. |

**Modified components:**

| Component                                       | File                                       | Changes                                                                                                                                                   |
| ----------------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/(app)/onboarding/page.tsx`             | Onboarding root                            | Server component — checks `has_completed_onboarding`; redirects to `/trackers` if true; otherwise renders `OnboardingForm`                                |
| `src/app/(app)/onboarding/OnboardingHeader.tsx` | Header                                     | Simplify: heading "Welcome, {first_name}." + sub "Set up your first brief — it takes about 2 minutes." Remove step indicator.                             |
| `src/app/(app)/onboarding/SuccessState.tsx`     | Success state                              | Update copy: "Your first brief arrives next [DayName] at [Time]." Auto-redirect after 2s. Compute next delivery date from brief's `delivery_day_of_week`. |
| `src/app/(app)/onboarding/FirstWatchStep.tsx`   | Renamed → folded into `OnboardingForm.tsx` | Merge recipe form + delivery picker into single form                                                                                                      |

**Deleted components (per user direction — profile collection removed):**

| Component                                     | File   | Reason                                                          |
| --------------------------------------------- | ------ | --------------------------------------------------------------- |
| `src/app/(app)/onboarding/ProfileStep.tsx`    | DELETE | Profile collection removed from onboarding                      |
| `src/app/(app)/onboarding/OnboardingFlow.tsx` | DELETE | Replaced by single `OnboardingForm` (no flow needed for 1 step) |

**Renames (explicit — per user emphasis on capturing renames):**

| Current name                                   | v2 name                                         | Reason                                                     |
| ---------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------- |
| `src/app/(app)/onboarding/ProfileStep.tsx`     | DELETED                                         | No profile step in v2                                      |
| `src/app/(app)/onboarding/OnboardingFlow.tsx`  | DELETED                                         | No multi-step orchestration in v2                          |
| `src/app/(app)/onboarding/FirstWatchStep.tsx`  | `OnboardingForm.tsx` (folded into)              | Single-step naming clarity; "Watch" → "Brief" nomenclature |
| `src/app/(app)/onboarding/InspirationCard.tsx` | `BriefInspirationCard.tsx` (rename for clarity) | "Watch" nomenclature retired; clearer naming               |

**Cadence/timeframe components (verify existence in current `src/components/watch/`):**

| Current name                             | v2 name                     | Reason                                 |
| ---------------------------------------- | --------------------------- | -------------------------------------- |
| `src/components/watch/CadencePicker.tsx` | DELETED (or stub-deprecate) | Cadence picker fully retired post-v3.1 |

(Note: TimeframePicker may not exist as a separate component in current code; verify during T1.)

### State Management

- **Client state:** `OnboardingForm` uses React Hook Form (or existing form library) for the single-form orchestration. No multi-step state needed.
- **Server state:** Brief creation API call on submit; success state polls for completion.
- **Caching:** None — onboarding is one-shot per user.

### Repository & Actor Pattern Compliance

- **Existing `BriefConfigRepository` / `TrackerRepository`** must be extended with:
  - `createWithSchedule(actor, recipe, deliveryDayOfWeek, deliveryTimeSlot, isScheduled, primaryJtbd)` method — actor-validated insert
- **Existing `ProfileRepository`** must be extended with:
  - `markOnboardingCompleted(actor)` method — sets `has_completed_onboarding = true`
- **Service layer:** `OnboardingService` (new or extend existing) accepts `Actor` context, orchestrates brief creation + profile flag update in a transaction (or sequential with rollback on partial failure)

---

## 3. Code Reuse Analysis

- **Existing components to reuse:**
  - Recipe form fields (existing `WatchForm.tsx` from `src/components/watch/`) — extract reusable RecipeFields subcomponent
  - `Button`, `Card`, `Select`, `Textarea`, `Switch`, `RadioGroup` (shadcn/ui)
  - `BriefInspirationCard` (renamed) — kept as-is, vocabulary updated

- **Existing patterns to follow:**
  - Form submission via React Hook Form + Zod schema validation
  - Toast notifications for success/error states (shadcn `Toast`)
  - Auto-redirect pattern from existing `SuccessState.tsx`

- **Existing repositories to extend:**
  - `src/lib/db/repositories/brief-config-repository.ts` — add `createWithSchedule()` method
  - `src/lib/db/repositories/profile-repository.ts` — add `markOnboardingCompleted()` method

- **Existing services to follow:**
  - `src/lib/services/` — actor-based service patterns; create `onboarding-service.ts` if not present, otherwise extend

- **Shared infrastructure introduced here, used by other v3.1 plans:**
  - `DeliveryDayPicker` (shared component — Create Brief v2 + Edit Brief v2 also consume)
  - `briefs.delivery_day_of_week / delivery_time_slot / is_scheduled` columns (consumed by weekly cron + Briefs page Zone 2)

- **What's net-new:**
  - `OnboardingForm` (single-step orchestration)
  - `DeliveryDayPicker` (workflow-framed UI)
  <!-- JtbdPicker not built — JTBD picker dropped from product (2026-04-22) -->
  - DB schema additions (3 columns on briefs/trackers: delivery_day_of_week, delivery_time_slot, is_scheduled)
  - Cron query against `delivery_day_of_week` (Weekly Email plan picks this up)

---

## 4. Database Performance Assessment

- **New writes per onboarding completion:** 1 INSERT into `trackers` + 1 UPDATE on `profiles`. Wrapped in transaction. **Low** load.
- **New reads:** None during onboarding itself. New column reads happen later (weekly cron, Briefs page Zone 2 — covered by their plans).
- **New index:** `idx_trackers_scheduled_delivery (delivery_day_of_week, delivery_time_slot) WHERE is_scheduled = TRUE` — supports the weekly cron's `WHERE delivery_day_of_week = $today AND is_scheduled = TRUE` query. **Critical**: without this index, cron would do a full table scan on every tick.
- **N+1 risk:** None.
- **Cost estimate:** **Low** for onboarding writes; **Low** for cron reads with index.

---

## 5. Workstream Breakdown

### Delta Tasks (Implementing v2 Changes)

**Task ID**: T1
**Title**: Add database columns + index (Change #5, #7, #10 — schema prerequisite)
**Description**:

- Create migration: add `delivery_day_of_week`, `delivery_time_slot`, `is_scheduled` columns to `trackers` table
- Add check constraints + comments per §2 Database Changes
- Add `idx_trackers_scheduled_delivery` index
- Backfill: existing rows get `is_scheduled = FALSE`, others NULL
- Test migration up + down on local Supabase
  **Dependencies**: None (foundation task — unblocks T3, T6, T7)
  **Estimated Complexity**: Small
  **Files**:
  - `supabase/migrations/{timestamp}_add_brief_delivery_columns.sql` (new)
    **Verification**: `pnpm supabase db reset` succeeds; `\d trackers` shows new columns + index; rollback migration tested.

---

**Task ID**: T2
**Title**: Audit + clean up AI generation pipeline references to profile demographic fields
**Description**:

- `grep -rn "profile.industry|profile.role|profile.company_size|profile.primary_market" src/lib`
- Verified empty at plan time, but confirm at task execution
- If any hits: remove the read; add unit test asserting generation context excludes profile demographic fields
- Document in `docs/technical/ai-field-quality-spec.md` (existing) that user-level demographic fields are NOT input to generation
  **Dependencies**: None (parallel to all)
  **Estimated Complexity**: Small
  **Files**:
  - `src/lib/services/digest-generation-service.ts` (or successor) — audit only
  - `docs/technical/ai-field-quality-spec.md` — append note
    **Verification**: Grep confirms zero reads of profile demographic fields anywhere in `src/lib/`; existing AI generation tests pass unchanged.

---

**Task ID**: T3
**Title**: Create `DeliveryDayPicker` shared component (Change #5)
**Description**:

- Create `src/components/shared/DeliveryDayPicker.tsx`
- Props: `{ value: { dayOfWeek: number; timeSlot: 'morning' | 'afternoon' | 'evening' } | null; onChange: (v) => void; defaultDayOfWeek?: number }`
- Render workflow-framed question: "When do you typically produce your weekly output?"
- 7 radio options (Mon morning / Tue morning / Wed morning / Thu morning / Fri afternoon / Sat morning / Sun evening — with parenthetical workflow context for some days per design §4.2)
- Default selection: Monday morning
- Helper text below: "Your brief will arrive a few hours before this so you have it when you need it."
- Touch target: each row `h-11` minimum
- Accessibility: `role="radiogroup"`, `aria-labelledby` for question
  **Dependencies**: None (parallel to T1, T2)
  **Estimated Complexity**: Medium
  **Files**:
  - `src/components/shared/DeliveryDayPicker.tsx` (create)
  - `src/components/shared/__tests__/DeliveryDayPicker.test.tsx` (create unit test)
    **Verification**: Component renders 7 options; controlled value semantics work; default Monday morning; keyboard navigation + screen reader pass.

---

**Task ID**: T4 — REMOVED (JtbdPicker not needed)

JTBD picker dropped from product per 2026-04-22 decision. T4 is intentionally retired; subsequent task numbering preserved (T5, T6, …) for traceability with prior plan revisions, even though the task list is now non-contiguous.

---

**Task ID**: T5
**Title**: Extend repositories — `createWithSchedule()` + `markOnboardingCompleted()`
**Description**:

- `BriefConfigRepository` (or `tracker-repository.ts`): add `createWithSchedule(actor: Actor, params: { recipe, deliveryDayOfWeek, deliveryTimeSlot, isScheduled }): Promise<Tracker>`
  - Validates actor.type === 'user'
  - Single INSERT with all fields
- `ProfileRepository`: add `markOnboardingCompleted(actor: Actor): Promise<void>` — UPDATE setting `has_completed_onboarding = true`
- Add unit tests for both methods (mock Supabase client)
  **Dependencies**: Requires T1 (schema must exist)
  **Estimated Complexity**: Small
  **Files**:
  - `src/lib/db/repositories/brief-config-repository.ts` (or appropriate) — extend
  - `src/lib/db/repositories/profile-repository.ts` — extend
  - `src/lib/db/repositories/__tests__/...` — add tests
    **Verification**: Unit tests pass; type signatures correct; no `any` types.

---

**Task ID**: T6
**Title**: Create / extend `OnboardingService` (actor-based business logic)
**Description**:

- Service: `src/lib/services/onboarding-service.ts` (new, or extend existing)
- Method: `completeOnboarding(actor: Actor, params: { recipe, delivery }): Promise<{ briefId: string }>`
  - Validates `actor.type === 'user'`
  - Calls `BriefConfigRepository.createWithSchedule(...)`
  - Calls `ProfileRepository.markOnboardingCompleted(...)`
  - Wraps in transaction (or sequential with explicit rollback on partial failure)
  - Returns created brief ID
- Add unit tests (mock repositories)
  **Dependencies**: Requires T5
  **Estimated Complexity**: Medium
  **Files**:
  - `src/lib/services/onboarding-service.ts` (new or extend)
  - `src/lib/services/__tests__/onboarding-service.test.ts` (new)
    **Verification**: Unit tests pass for happy path + transaction rollback case; service rejects anonymous actor.

---

**Task ID**: T7
**Title**: Replace `POST /api/onboarding/complete` API route
**Description**:

- Update endpoint to accept new payload (no profile fields; no JTBD; brief + delivery only)
- Zod schema for request body validation
- Calls `OnboardingService.completeOnboarding(actor, params)`
- Returns `{ briefId: string }` for client-side redirect
- Removes profile field acceptance (and any profile-update side effect)
  **Dependencies**: Requires T5, T6
  **Estimated Complexity**: Small
  **Files**:
  - `src/app/api/onboarding/complete/route.ts` (or current path — verify)
  - `src/contracts/onboarding.ts` (new or extend) — Zod schemas
    **Verification**: Integration test: POST returns 200 with brief ID; profile demographic fields ignored if sent (extra fields stripped by Zod); unauthenticated request returns 401.

---

**Task ID**: T8
**Title**: Create `OnboardingForm` single-step component (Change #1, #2 — primary UI work)
**Description**:

- Create `src/app/(app)/onboarding/OnboardingForm.tsx` (client component)
- Compose: recipe form fields (extract from current `FirstWatchStep.tsx`) + `DeliveryDayPicker` (T3)
- React Hook Form + Zod validation
- Submit handler: POST to `/api/onboarding/complete`
- On success: render `SuccessState` with computed next delivery date
- Layout: `max-w-2xl mx-auto` container; sections separated by `space-y-8`
- Section structure per design §4 (no JTBD section)
  **Dependencies**: Requires T3, T7
  **Estimated Complexity**: Large
  **Files**:
  - `src/app/(app)/onboarding/OnboardingForm.tsx` (create)
  - `src/app/(app)/onboarding/__tests__/OnboardingForm.test.tsx` (create)
    **Verification**: Component renders all sections; submit fires API call with correct payload; validation prevents empty "What to track"; success state appears on success.

---

**Task ID**: T9
**Title**: Update `OnboardingHeader` + `SuccessState` (Change #8, #11 — copy)
**Description**:

- `OnboardingHeader.tsx`:
  - Heading: "Welcome, {first_name}." (fallback "Welcome.")
  - Sub: "Set up your first brief — it takes about 2 minutes."
  - **Remove step indicator entirely** (single-step flow)
  - Pull `first_name` from Clerk session
- `SuccessState.tsx`:
  - Heading: "✓ Your brief is set up."
  - Body: "Your first brief arrives next {DayName} at {Time}."
  - Compute next delivery date from `delivery_day_of_week` + current week
  - CTA: "Take me to my briefs →" → `/trackers`
  - Auto-redirect after 2 seconds
    **Dependencies**: Requires T8 (success state needs brief data from form)
    **Estimated Complexity**: Small
    **Files**:
  - `src/app/(app)/onboarding/OnboardingHeader.tsx` (modify)
  - `src/app/(app)/onboarding/SuccessState.tsx` (modify)
    **Verification**: Header copy + no step indicator; success copy includes correct day name; auto-redirect timer works.

---

**Task ID**: T10
**Title**: Rewrite `src/app/(app)/onboarding/page.tsx` to single-step composition
**Description**:

- Remove `OnboardingFlow` orchestrator (multi-step state machine)
- Server component: check `has_completed_onboarding`; redirect to `/trackers` if true
- Render: `OnboardingHeader` + `OnboardingForm` directly
- Layout container: existing `layout.tsx` retained
  **Dependencies**: Requires T8, T9
  **Estimated Complexity**: Small
  **Files**:
  - `src/app/(app)/onboarding/page.tsx` (rewrite)
    **Verification**: Page renders single-step form; logged-in user with completed onboarding redirects to `/trackers`; logged-out user redirects to `/sign-in`.

---

**Task ID**: T11
**Title**: Delete retired components (Change #1 — profile step removal)
**Description**:

- Delete `src/app/(app)/onboarding/ProfileStep.tsx`
- Delete `src/app/(app)/onboarding/OnboardingFlow.tsx`
- Delete `src/app/(app)/onboarding/FirstWatchStep.tsx` (logic folded into `OnboardingForm`)
- Rename `src/app/(app)/onboarding/InspirationCard.tsx` → `BriefInspirationCard.tsx`
- Update all imports
- Delete or stub-deprecate `src/components/watch/CadencePicker.tsx` (verify no other callers; if used elsewhere, leave for separate cleanup PR)
- Update `src/app/(app)/onboarding/__tests__/` — remove tests for deleted components, add tests for `OnboardingForm`
  **Dependencies**: Requires T8 (must have replacement) and T10 (must have new page composition)
  **Estimated Complexity**: Small
  **Files**:
  - 3 deletions in `src/app/(app)/onboarding/`
  - 1 rename
  - Test cleanup
    **Verification**: `pnpm tsc --noEmit` passes; no broken imports; deleted files don't appear in any `import` statement.

---

**Task ID**: T12
**Title**: Vocabulary sweep (Change #9)
**Description**:

- `grep -rn "tracker\|watch\|digest\|development" src/app/\(app\)/onboarding src/components/onboarding` (where it exists in user-facing strings)
- Replace per word-level audit table — UI text only, NOT internal component/file names beyond the renames in T11
- Special attention: any "Daily / Weekly / Manual" copy
  **Dependencies**: After T8–T11 settle
  **Estimated Complexity**: Small
  **Files**: All onboarding-touching files
  **Verification**: Grep confirms zero hits in user-facing strings; internal code can still reference `tracker_id` etc. per CLAUDE.md.

---

### Gap Tasks (from v1 implementation)

**Task ID**: G1 _(conditional — only if audit in T2 finds reads)_
**Title**: Remove profile demographic field reads from generation pipeline (if found)
**Description**: T2 verification — if any `src/lib/services/digest-generation-service.ts` (or successor) code reads profile demographic fields and feeds them into AI prompt context, remove the reads and the prompt segment. Add a regression unit test asserting the generation context schema excludes those fields.
**Dependencies**: Triggered by T2 verification finding
**Estimated Complexity**: Small (if needed)
**Files**: Depends on findings
**Verification**: Pipeline unit tests pass with profile fields stripped; AI prompts shorter; no quality regression in smoke tests.

---

### Dependency Graph

```
T1 (schema) ──────────────────┐
                               ├─→ T5 (repos) ─→ T6 (service) ─→ T7 (API) ─→ T8 (form) ─→ T9 (header/success) ─→ T10 (page) ─→ T11 (deletions) ─→ T12 (vocab sweep)
T2 (pipeline audit) ─→ G1 (if needed, parallel to T11)
T3 (DeliveryDayPicker) ──────────→ (consumed by T8)
```

**Critical path:** T1 → T5 → T6 → T7 → T8 → T9 → T10 → T11 → T12
**Parallel lanes:** T2/T3 in parallel with T1; G1 only if needed.
**T4 retired:** JtbdPicker is intentionally not built — JTBD picker dropped from product per 2026-04-22 decision.

---

## 6. Testing Strategy

### Unit Tests (Jest)

- `DeliveryDayPicker` — renders 7 options, controlled value, default selection, keyboard nav (T3)
<!-- JtbdPicker test removed — picker not built -->
- `BriefConfigRepository.createWithSchedule()` — mock Supabase, verify INSERT shape, actor validation (T5)
- `ProfileRepository.markOnboardingCompleted()` — mock Supabase, verify UPDATE (T5)
- `OnboardingService.completeOnboarding()` — mock repositories, verify transaction + rollback semantics (T6)
- `OnboardingForm` — render + submit happy path + validation errors (T8)
- API route (integration test) — POST with valid/invalid payloads (T7)

**Coverage target:** >85% on new code (per shared reference).

### E2E Tests (Playwright) — REQUIRED via `/write-e2e` skill

```
E2E Test Task — invoke /write-e2e skill
Description: Onboarding v2 single-step flow — anonymous → signup → onboarding → first brief → /trackers
Flows to cover (from docs/design/ux/user-flow-map.md):
  - F-onboarding-new-paid-user (sign-up → onboarding → /trackers with brief visible)
  - F-onboarding-new-free-user (same flow but tier=free; verify manual-only framing in subsequent Brief Create page)
User types: anonymous → authenticated (newly signed up); free + paid both required
Gold standard pattern: data-testid + waitForComponentLoad
```

**Required `data-testid` (loading / loaded / error states):**

- `onboarding-form-loading` / `onboarding-form-loaded` / `onboarding-form-error`
- `delivery-day-picker-loaded`
<!-- jtbd-picker-loaded removed — JTBD picker not built -->
- `success-state-loaded`
- `brief-recipe-input` (specific input)
- `submit-onboarding-button`

**Test data:** Use `authenticatedUser` fixture (auto-creates Clerk user); `db` fixture to verify the brief was created with correct `delivery_day_of_week`.

**Test must NOT:**

- Assert profile demographic fields are stored (they're not collected)
- Reference `Step1` / `Step2` patterns (single-step flow)
- Use `networkidle` or `waitForTimeout` (gold standard violation)

---

## 7. Migration & Rollout Plan

### Database Migrations

- **T1 migration:** Additive only (new nullable columns + index). Zero-downtime. Backward compatible.
- **No data migration needed:** existing trackers have NULL for new columns; weekly cron skips them (since `is_scheduled = FALSE` default).

### Feature Flags

**Optional flag: `onboarding_v2_enabled`** (PostHog feature flag) — gates the v2 flow rollout. Defaults to TRUE in dev, FALSE in prod until launch day. On launch, flip to TRUE for 100% of new signups.

If a regression appears: flip back to FALSE; v1 onboarding flow is the fallback (until T11 deletes the v1 code, which should happen post-launch-stability).

**Recommended sequence:**

1. Ship T1–T7 (infra) without flag dependency (additive only)
2. Ship T8–T10 behind `onboarding_v2_enabled` flag
3. Ship T11 (deletions) only after flag is 100% TRUE for ≥7 days with no regression

### Breaking Changes

- **API breaking change:** `POST /api/onboarding/complete` request schema changes (profile fields removed from accepted payload). Mitigation: Zod schema strips unknown fields silently — old client requests don't error, just have profile fields ignored.
- **Component path changes:** Internal only; no consumer outside onboarding.

### Deployment Steps

1. **DB migration** (T1) — runs first, zero-downtime
2. **Repo + service + API** (T5–T7) — additive; old endpoint behavior preserved as Zod tolerates extra fields
3. **UI rewrite** (T3, T4, T8, T9, T10) — behind feature flag
4. **Flag flip** to 100% on launch day
5. **Cleanup** (T11) — delete retired components after flag is stable

**Smoke test post-flag-flip:**

- New user signup → land on onboarding → see single-step form (no Step 1 Profile)
- Submit valid brief → success state with correct day name → redirect to `/trackers`
- Brief visible on /trackers Zone 2 with "Next delivery [Day]" cue

**Rollback plan:** Flip feature flag to FALSE → v1 multi-step onboarding renders again. T1 schema additions are non-breaking; safe to leave even on rollback.

---

## 8. Risk Assessment

| Risk                                                                                                               | Severity | Mitigation                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------ | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Profile-demographic field consumers in `src/lib` discovered during T2                                              | Medium   | T2 is upfront audit; G1 task drafted as conditional cleanup. Confirmed currently zero hits.                                                                                                    |
| `briefs.delivery_day_of_week / delivery_time_slot / is_scheduled` schema not coordinated with Create Brief v2 plan | High     | Both plans must reference the same column names. This plan defines them; Create Brief v2 plan consumes. Cross-link in PR descriptions.                                                         |
| Existing v1-completed users hit /onboarding again after deploy                                                     | Low      | `has_completed_onboarding` check in `page.tsx` redirects them to /trackers. Verified during T10.                                                                                               |
| Cron query without index = full table scan                                                                         | High     | T1 includes `idx_trackers_scheduled_delivery` index. Verify in T1 testing.                                                                                                                     |
| User loses access to "set my industry/role" — perceived as feature regression                                      | Low      | Settings page still exposes these fields (per `settings-page-design.md`). Not a regression, just relocation.                                                                                   |
| Activation rate drops after launching simpler onboarding (counterintuitive)                                        | Low      | A/B test post-launch via feature flag (50/50 split for first 1k signups); flip to 100% if v2 wins or matches v1.                                                                               |
| Form validation UX for required vs optional fields                                                                 | Low      | DeliveryDayPicker renders below recipe; submit disabled until both recipe `what_to_track` + delivery day valid. Recipe optional fields (industry context, audience, geography) marked clearly. |
| Existing tests in `src/app/(app)/onboarding/__tests__/` reference deleted components                               | Medium   | T11 includes test cleanup. CI catches missed cases.                                                                                                                                            |

---

## 9. Verification Checklist

**Code Quality**

- [ ] `pnpm tsc --noEmit` passes
- [ ] `pnpm build` succeeds
- [ ] `pnpm lint` clean
- [ ] No reads of `profile.industry` / `role` / `company_size` / `primary_market` in `src/lib/`
- [ ] `OnboardingService` accepts `Actor` context; rejects anonymous

**Schema**

- [ ] `trackers` has new columns: `delivery_day_of_week`, `delivery_time_slot`, `is_scheduled`
- [ ] `trackers` does NOT have a `primary_jtbd` column (intentional)
- [ ] Index `idx_trackers_scheduled_delivery` exists with WHERE clause `is_scheduled = TRUE`
- [ ] Existing rows have NULL for new fields; `is_scheduled = FALSE` default applied
- [ ] Migration up + down tested on local Supabase

**v2 Design Compliance**

- [ ] Onboarding renders **single-step form** (no Step 1/Step 2 indicator)
- [ ] No industry / role / company size / primary market collection in onboarding
- [ ] `OnboardingHeader` shows "Welcome, {first_name}." + 2-min sub
- [ ] `DeliveryDayPicker` renders 7 options with workflow-framed question
- [ ] Default selection: Monday morning
- [ ] No JTBD picker rendered anywhere in the form
- [ ] Submit disabled until "What to track" + delivery day populated
- [ ] Success state: "Your first brief arrives next [DayName] at [Time]" — correct day computed
- [ ] Auto-redirect to `/trackers` after 2 seconds
- [ ] User lands on `/trackers` with new brief in Zone 2 + "Next delivery [Day]" cue

**Rename verification (per user emphasis)**

- [ ] `ProfileStep.tsx` deleted
- [ ] `OnboardingFlow.tsx` deleted
- [ ] `FirstWatchStep.tsx` folded into `OnboardingForm.tsx` and deleted
- [ ] `InspirationCard.tsx` renamed to `BriefInspirationCard.tsx`
- [ ] `src/components/watch/CadencePicker.tsx` deleted (or stub-deprecated, no callers in onboarding)
- [ ] `OnboardingForm.tsx` exists at `src/app/(app)/onboarding/`
- [ ] `DeliveryDayPicker.tsx` exists at `src/components/shared/`
- [ ] `JtbdPicker.tsx` is NOT created (intentional)

**Vocabulary**

- [ ] No "tracker" / "watch" (count noun) / "digest" / "development" in user-facing strings
- [ ] No "Daily" / "Weekly" / "Manual" cadence labels anywhere
- [ ] No "first delivery tomorrow" — must be "next [DayName]"

**API**

- [ ] `POST /api/onboarding/complete` accepts new schema; ignores profile demographic fields
- [ ] Returns `{ briefId }` for redirect
- [ ] Returns 401 for unauthenticated
- [ ] Zod validation rejects empty `recipe.what_to_track`

**E2E**

- [ ] All tested components have data-testid loading/loaded/error states
- [ ] E2E test covers anonymous → signup → onboarding → first brief → /trackers happy path
- [ ] Tests use gold standard `waitForComponentLoad` pattern
- [ ] No `networkidle` or `waitForTimeout` used

**Pipeline audit (T2)**

- [ ] `grep -rn "profile\.(industry|role|company_size|primary_market)" src/lib/` returns zero hits
- [ ] Documentation `ai-field-quality-spec.md` notes generation pipeline does not consume user demographic profile fields

**Done-criteria from alignment-tasks §6**

- [ ] Doc references `core-design-philosophy.md` as source
- [ ] No "daily / real-time / live / alert / dashboard" framing
- [ ] Implemented page passes browser review for "supports periodic workflow"

---

## Summary

**12 Delta Tasks** + 1 conditional Gap Task implementing v2 onboarding (single-step, no profile collection):

- T1: DB schema (delivery columns + index; no JTBD column)
- T2: AI pipeline audit for profile demographic field reads (G1 if found)
- T3: `DeliveryDayPicker` shared component (also used by Create/Edit Brief v2)
- T4: REMOVED — JtbdPicker not built (JTBD picker dropped from product 2026-04-22)
- T5: Repository methods (createWithSchedule + markOnboardingCompleted)
- T6: `OnboardingService` (actor-based)
- T7: API route rewrite (`POST /api/onboarding/complete`)
- T8: `OnboardingForm` (single-step orchestrator)
- T9: `OnboardingHeader` + `SuccessState` updates
- T10: `page.tsx` rewrite (no multi-step orchestration)
- T11: Delete retired components (ProfileStep, OnboardingFlow, FirstWatchStep, CadencePicker)
- T12: Vocabulary sweep

**Key rename captures (per user emphasis):**

- `ProfileStep.tsx` → DELETED (profile collection removed)
- `OnboardingFlow.tsx` → DELETED (no multi-step orchestration)
- `FirstWatchStep.tsx` → folded into `OnboardingForm.tsx` then DELETED
- `InspirationCard.tsx` → `BriefInspirationCard.tsx` (vocabulary)
- `CadencePicker.tsx` → DELETED (cadence concept retired)

**Strategic shift captured:** No user-level demographic fields collected at signup. Brief relevance derives from brief recipe (per-brief) only. Pipeline reads zero profile demographic fields (verified via T2 audit).

**Critical path:** T1 (schema) → T5 (repos) → T6 (service) → T7 (API) → T8 (form) → T9 (UI polish) → T10 (page) → T11 (deletions) → T12 (vocab).

**External dependencies / coordination:**

- Create Brief v2 plan reuses `DeliveryDayPicker` (this plan introduces it). Create Brief v2 also has no JTBD picker.
- Settings page plan retains profile fields as optional / demoted (this plan removes them from onboarding only)
- Weekly Email plan consumes new `delivery_day_of_week` + `is_scheduled` columns
- Briefs page v4 plan reads `delivery_day_of_week` for "Next delivery [Day]" cue
