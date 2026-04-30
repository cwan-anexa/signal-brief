# Create Brief V2 — Engineering Implementation Plan

**Design doc:** [`docs/design/ux/watch-create-page-design-v2.md`](../../design/ux/watch-create-page-design-v2.md)
**Supersedes:** v1 Create Watch flow (currently shipped at `/brief/create`)
**Driven by:** v3.1 design sprint — [`docs/design/ux/v3.1-design-plans-index.md`](../../design/ux/v3.1-design-plans-index.md) P0 #3
**Companion:** Edit Brief v2 plan (shares `DeliveryDayPicker` + `ScheduleToggle`)
**Date:** 2026-04-22
**Priority:** P0 (launch-blocking — current cadence picker exposes Daily, which is a v3.1 bug)

---

## 1. Implementation Overview

**Summary:** Retire the cadence picker (Daily / Weekly / Manual) on the Create Brief page entirely. Replace with a single `ScheduleToggle` ("Schedule weekly delivery") that, when on, reveals the shared `DeliveryDayPicker` component. Free users and paid-out-of-slots users see a `ManualModeNotice` instead. Strip profile demographic field plumbing from the form (no industry/role/primary_market prefill — relevance derives from brief recipe per the 2026-04-22 product decision). No JTBD picker is added or referenced.

**Strategic context (per 2026-04-22 product decisions):**

- **No profile demographic field reads** in form prefill: industry, role, primary_market columns remain in `profiles` for back-compat but are no longer consumed at brief-config time. The pipeline derives all relevance from the brief recipe.
- **No JTBD picker:** dropped from product entirely. Output intent is expressed via page-level Share / Export / Copy-citation buttons on brief and signal pages.
- **No daily cadence:** v3.1 is weekly-only for scheduled briefs. Manual generation handles ad-hoc needs (8 credits per regeneration).

**Key technical challenges:**

- Cadence concept threads through 4 surfaces: form state, API contract, repository write, automation_slots assignment. The toggle/picker must collapse all four into a single `is_scheduled` boolean + day/time slot.
- `WatchForm.tsx` is **shared** with onboarding-v2 + edit-brief-v2 flows. Removing the `CadencePicker` integration must coordinate with those plans (onboarding-v2 already designed without cadence; edit-brief-v2 inherits the same delivery section).
- The current `POST /api/briefs` route validates `cadence: 'daily' | 'weekly' | 'manual'` and assigns daily/weekly slots. v2 must reject `'daily'` requests (Zod-strip), continue assigning **weekly** slots when scheduled, and additionally write `is_scheduled / delivery_day_of_week / delivery_time_slot` columns.
- The current page server component (`page.tsx`) reads `profile.industry / role / primary_market` directly via Supabase and forwards them as `profileDefaults` — those reads must be removed.
- Filename rename in design (`CreateWatchForm.tsx → CreateBriefForm.tsx`) maps to actual file `CreateWatchContent.tsx → CreateBriefContent.tsx`. The shared `WatchForm.tsx` is referenced by 3 flows; deep rename deferred to a coordinated post-launch cleanup.

**Dependencies (do not duplicate):**

- **Onboarding v2 T1** already adds `trackers.delivery_day_of_week`, `delivery_time_slot`, `is_scheduled` columns + `idx_trackers_scheduled_delivery` index. Create Brief v2 **consumes** these — no new schema work.
- **Onboarding v2 T3** introduces `src/components/shared/DeliveryDayPicker.tsx`. Create Brief v2 **imports** this — no new component.
- **Onboarding v2 T5** introduces `BriefConfigRepository.createWithSchedule(actor, params)`. Create Brief v2 **calls** this from its API route.

---

## 2. Architecture & Data Model

### Database Changes

**No new schema in this plan.** All schema deltas (`delivery_day_of_week`, `delivery_time_slot`, `is_scheduled`, `idx_trackers_scheduled_delivery`) are introduced by onboarding-v2 T1 and consumed here.

**No JTBD column.** No `primary_jtbd` field anywhere — JTBD picker dropped from product per 2026-04-22 decision.

**No profile column changes.** `profiles.industry / role / company_size / primary_market` retained for back-compat (Settings page still exposes them as optional). Form just stops reading them.

### API Changes

**Modified endpoint: `POST /api/briefs`**

Current request body shape (`src/contracts/watch.ts` → `CreateWatchRequestSchema`):

```ts
{
  settings: { watchFor, whyItMatters, industry?, actionsFor?, geographicFocus? },
  cadence: 'daily' | 'weekly' | 'manual',
  template_type?: string
}
```

v2 request body shape:

```ts
{
  settings: { watchFor, whyItMatters, industry?, actionsFor?, geographicFocus? },
  schedule: {
    isScheduled: boolean,
    deliveryDayOfWeek?: number,   // 0-6, required when isScheduled=true
    deliveryTimeSlot?: 'morning' | 'afternoon' | 'evening'  // required when isScheduled=true
  },
  template_type?: string
}
```

**Behavior:**

- `cadence` field **removed** from accepted request body. If sent (legacy clients), Zod strips silently.
- Validate: when `schedule.isScheduled === true`, `deliveryDayOfWeek` and `deliveryTimeSlot` are required (Zod refinement).
- Free users and paid-out-of-slots users send `schedule.isScheduled: false`. Server enforces the same — if a Free user sends `isScheduled: true`, return 403 with `code: SCHEDULE_NOT_ALLOWED`.
- Server always asserts: a request with `isScheduled: true` must come from a tier with weekly slots available. Reuses the existing `canAssignSlot()` check, but only the weekly path.
- Persist:
  - `briefs.generation_cadence = 'weekly'` if `isScheduled`, else `null`
  - `briefs.is_scheduled = isScheduled`
  - `briefs.delivery_day_of_week = isScheduled ? deliveryDayOfWeek : null`
  - `briefs.delivery_time_slot = isScheduled ? deliveryTimeSlot : null`
- Slot assignment: if `isScheduled`, assign a `weekly` slot via existing `assignSlot()`. **Daily slot path is removed.** If slot assignment fails, fall back to `is_scheduled = false`, return 201 with warning (existing pattern).

**No new endpoints. No other modified endpoints.**

### Component Hierarchy

**Renames (per user emphasis — capture explicitly):**

| Current path                                                                                                                                    | v2 path                                             | Reason                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | --------------------------------- |
| `src/app/(app)/brief/create/CreateWatchContent.tsx`                                                                                             | `src/app/(app)/brief/create/CreateBriefContent.tsx` | Vocabulary; "Watch" → "Brief"     |
| (design referenced `CreateWatchForm.tsx`; that filename does not exist in code — actual is the page wrapper above + the shared `WatchForm.tsx`) | —                                                   | Design plan path correction noted |

**Net-new components:**

| Component          | File                                        | Purpose                                                                                                                                          |
| ------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ScheduleToggle`   | `src/components/watch/ScheduleToggle.tsx`   | shadcn `Switch` + slot indicator above + helper text below; controls visibility of `DeliveryDayPicker`. Used by Create Brief v2 + Edit Brief v2. |
| `ManualModeNotice` | `src/components/watch/ManualModeNotice.tsx` | Free / paid-out-of-slots framing block. Two sub-variants (`free` / `out-of-slots`) controlled by props.                                          |

**Modified components:**

| Component                                               | File                                                | Changes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `WatchForm.tsx`                                         | `src/components/watch/WatchForm.tsx`                | Drop `showCadencePicker` prop + the `CadencePicker` import + the `cadence` state. Drop `profileDefaults.industry / primaryMarket` prefill plumbing (remove from `WatchFormProps`; remove from form-state initializers; remove the "Pre-filled from your profile" helper text). Add a single `delivery` slot prop: `delivery: { isScheduled, deliveryDayOfWeek, deliveryTimeSlot } \| null` + `onDeliveryChange`. Render `ScheduleToggle` + `DeliveryDayPicker` (or `ManualModeNotice`) based on `tierContext` + toggle state. |
| `CreateBriefContent.tsx` (was `CreateWatchContent.tsx`) | `src/app/(app)/brief/create/CreateBriefContent.tsx` | Drop `profileDefaults` prop (no longer needed). Drop daily slot UI plumbing. Wire form's `delivery` state into `POST /api/briefs` body. Update `successData` shape — replace `cadence: CadenceType` with `isScheduled: boolean` + optional `deliveryDayOfWeek` so the success state can render "First delivery [Day] at [Time]."                                                                                                                                                                                              |
| `CreateSuccessState.tsx`                                | `src/app/(app)/brief/create/CreateSuccessState.tsx` | Update copy: when `isScheduled`, render "Your first brief arrives next [DayName] at [Time]." When `!isScheduled`, render "Generate from your briefs list anytime." Drop any cadence-specific branching.                                                                                                                                                                                                                                                                                                                       |
| `page.tsx`                                              | `src/app/(app)/brief/create/page.tsx`               | Remove direct `supabase.from('profiles').select('industry, role, primary_market, ...')` reads. Remove `dailyCount` query (use weekly only). Drop `profileDefaults` plumbing into `CreateBriefContent`. Compute `slotsAvailable: boolean` from `weeklyCount < weeklyMax`.                                                                                                                                                                                                                                                      |
| `POST /api/briefs` route                                | `src/app/api/briefs/route.ts`                       | Update Zod schema reference; replace `cadence` validation with `schedule` block; remove daily slot branch in `canAssignSlot()` flow.                                                                                                                                                                                                                                                                                                                                                                                          |
| `CreateWatchRequestSchema`                              | `src/contracts/watch.ts`                            | Replace `cadence: 'daily' \| 'weekly' \| 'manual'` with `schedule: { isScheduled: boolean, deliveryDayOfWeek?: 0..6, deliveryTimeSlot?: enum }` (with Zod refinement enforcing required fields when `isScheduled=true`).                                                                                                                                                                                                                                                                                                      |

**Deleted components:**

| Component             | File                                                    | Reason                                                                      |
| --------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------- |
| `CadencePicker`       | `src/components/watch/CadencePicker.tsx`                | Cadence concept retired; replaced by `ScheduleToggle` + `DeliveryDayPicker` |
| `CadencePicker` tests | `src/components/watch/__tests__/CadencePicker.test.tsx` | Component deleted                                                           |

**Shared / unchanged components:**

| Component            | File                                                | Notes                                                                                                                                                                                |
| -------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DeliveryDayPicker`  | `src/components/shared/DeliveryDayPicker.tsx`       | Introduced by onboarding-v2 T3; imported and used here unchanged                                                                                                                     |
| `WatchForm`          | `src/components/watch/WatchForm.tsx`                | Shared with onboarding + edit; modified per above (the "watch" name in the file is preserved for now to avoid coordinated rename across 3 flows; deferred to post-launch cleanup PR) |
| `InspirationSection` | `src/app/(app)/brief/create/InspirationSection.tsx` | Vocabulary already updated in v1; verified during T8 sweep                                                                                                                           |
| `StickyBottomBar`    | `src/components/watch/StickyBottomBar.tsx`          | Reused as-is                                                                                                                                                                         |

### State Management

- **Client state** (in `CreateBriefContent`):
  - `delivery: { isScheduled: boolean; deliveryDayOfWeek?: number; deliveryTimeSlot?: string }` — derived from tier capability (default `isScheduled: true` for paid-with-slots; `false` for Free / paid-out-of-slots — non-overridable for those tiers).
  - Existing form state preserved (watchFor, whyItMatters, industry, actionsFor, geographicFocus).
  - `successData` shape updated as above.
- **Server state**: brief creation API call on submit; success state holds returned brief id + computed delivery date.
- **Caching**: none — Create Brief is one-shot per submission.

### Repository & Actor Pattern Compliance

- **Reuses `BriefConfigRepository.createWithSchedule(actor, params)`** introduced by onboarding-v2 T5.
- **Reuses `automationSlotRepository.assignSlot()`** for weekly slot assignment (existing).
- **Architectural drift in current `page.tsx`** (G1 below): direct `supabase.from('profiles').select(...)` and `supabase.from('briefs').select('id', { count: 'exact' })` — should go through `profile-repository` and `brief-config-repository.count()` respectively. Captured as Gap Task G1.

---

## 3. Code Reuse Analysis

- **Existing components reused:**
  - `Switch`, `Button`, `Select`, `Textarea`, `Input` (shadcn/ui)
  - `WatchForm` shared with onboarding-v2 + edit-brief-v2 (modified, not duplicated)
  - `InspirationSection`, `CreateSuccessState`, `StickyBottomBar` (reused)
  - `DeliveryDayPicker` from `src/components/shared/` (introduced by onboarding-v2)
- **Existing patterns followed:**
  - React Hook Form / controlled-state form pattern (existing `WatchForm`)
  - Toast / inline error pattern (existing `CreateWatchContent`)
  - Field-error map pattern for content-policy violations (existing — preserved)
  - Server-component data fetching in `page.tsx` (existing)
- **Existing repositories extended:**
  - None new in this plan. `BriefConfigRepository.createWithSchedule()` already added by onboarding-v2 T5.
- **Existing services followed:**
  - `validateContent()` (content-policy service) — unchanged
  - `createAIGateway().generateTitle()` — unchanged
  - `getActor()` for actor context — unchanged
- **Shared infrastructure introduced here, used by Edit Brief v2:**
  - `ScheduleToggle` component
  - `ManualModeNotice` component
- **What's net-new:**
  - `ScheduleToggle.tsx` — small (~80 LOC including slot indicator + helper)
  - `ManualModeNotice.tsx` — small (~60 LOC, two visual variants)
  - `WatchForm` delivery-section integration (modify, not new)
  - API contract refactor (cadence → schedule block)

---

## 4. Database Performance Assessment

- **No new queries.** All scheduled-brief column reads/writes route through existing repository + the new fields added by onboarding-v2 T1.
- **Index reuse:** `idx_trackers_scheduled_delivery` (added by onboarding-v2 T1) supports the weekly cron — not used by Create Brief itself.
- **Removed query:** `countSlotsByType(supabase, userId, 'daily')` in `page.tsx` is removed (daily slots retired). Net query reduction.
- **Cost estimate:** **Low** for Create Brief writes (1 INSERT into `briefs`, optionally 1 INSERT into `automation_slots`). Net **lower** than v1 (one fewer count query in page load).

---

## 5. Workstream Breakdown

### Delta Tasks (Implementing v2 Changes)

**Task ID**: T1
**Title**: Update Zod contract — replace `cadence` with `schedule` block (Change #1, #2)
**Description**:

- In `src/contracts/watch.ts`, deprecate `cadence` field on `CreateWatchRequestSchema`.
- Add `schedule: z.object({ isScheduled: z.boolean(), deliveryDayOfWeek: z.number().int().min(0).max(6).optional(), deliveryTimeSlot: z.enum(['morning', 'afternoon', 'evening']).optional() })` with `.refine((s) => !s.isScheduled || (s.deliveryDayOfWeek !== undefined && s.deliveryTimeSlot !== undefined), { message: 'deliveryDayOfWeek and deliveryTimeSlot required when isScheduled=true' })`.
- Export type `Schedule` for downstream use.
- Strip unknown fields strictly (Zod default).
- Add unit tests for schema parsing: valid scheduled payload, valid unscheduled payload, invalid (scheduled without day), invalid (out-of-range day).
  **Dependencies**: None (parallel-safe)
  **Estimated Complexity**: Small
  **Files**:
  - `src/contracts/watch.ts` (modify)
  - `src/contracts/__tests__/watch.test.ts` (extend)
    **Verification**: Unit tests pass; legacy clients sending `cadence` do not error (silently ignored).

---

**Task ID**: T2
**Title**: Create `ScheduleToggle` component (Change #3, #7)
**Description**:

- Create `src/components/watch/ScheduleToggle.tsx`.
- Props: `{ isScheduled: boolean; onChange: (next: boolean) => void; slotsUsed: number; slotsMax: number; disabled?: boolean }`.
- Layout per design §4.3:
  - Slot indicator row above the toggle: `"{n} of {cap} weekly slots used"` in `text-sm text-muted-foreground`. Escalates to `text-amber-600` at `>= 0.8 * slotsMax`.
  - Toggle row: shadcn `Switch` (sized `lg`) + label `"Schedule weekly delivery"` (`text-base font-medium`).
  - Helper below: `"Turn off to save this brief without scheduling. Generate manually anytime (8 credits)."` (`text-xs text-muted-foreground`).
- Accessibility: label `for` + `id` linkage; `aria-describedby` for helper.
- `data-testid="schedule-toggle-loaded"` (loaded state); no loading/error states needed (purely controlled).
- Unit test: renders, toggles call `onChange`, slot indicator escalates color at the right threshold, disabled prop disables `Switch`.
  **Dependencies**: None (parallel-safe)
  **Estimated Complexity**: Small
  **Files**:
  - `src/components/watch/ScheduleToggle.tsx` (create)
  - `src/components/watch/__tests__/ScheduleToggle.test.tsx` (create)
    **Verification**: Unit tests pass; controlled value semantics work; color escalation at 80% verified.

---

**Task ID**: T3
**Title**: Create `ManualModeNotice` component (Change #4)
**Description**:

- Create `src/components/watch/ManualModeNotice.tsx`.
- Props: `{ variant: 'free' | 'out-of-slots'; slotsMax?: number }`.
- `variant: 'free'` body per design §4.4:
  - Heading "Delivery" (`text-lg font-semibold`)
  - Body: "This brief will be saved. Generate it anytime using 8 credits."
  - Sub-line: "Want to schedule weekly delivery?"
  - CTA: link `<Link href="/pricing?returnUrl=/brief/create">` rendering `Button variant="link"`: "Upgrade to Starter ($7.99/mo) →"
- `variant: 'out-of-slots'` body:
  - Heading "Delivery"
  - Body: `"You've used all {slotsMax} weekly slots. Pause an existing brief or upgrade to add more."`
  - Two CTAs side-by-side: `<Link href="/briefs">Manage briefs</Link>` and `<Link href="/pricing?returnUrl=/brief/create">Upgrade to Business →</Link>` (both `Button variant="link"`)
- `data-testid="manual-mode-notice-loaded"`.
- Unit test: each variant renders correct copy + CTAs; `slotsMax` interpolation correct.
  **Dependencies**: None (parallel-safe)
  **Estimated Complexity**: Small
  **Files**:
  - `src/components/watch/ManualModeNotice.tsx` (create)
  - `src/components/watch/__tests__/ManualModeNotice.test.tsx` (create)
    **Verification**: Both variants render correct copy + CTAs.

---

**Task ID**: T4
**Title**: Refactor `WatchForm` — remove cadence, remove profile demographic prefill, add delivery slot integration (Change #1, #6, and product-decision compliance)
**Description**:

- Open `src/components/watch/WatchForm.tsx`:
  - **Remove** `showCadencePicker` prop from `WatchFormProps`.
  - **Remove** `cadence` field from `WatchFormData` and form state.
  - **Remove** the `import { CadencePicker }` line and the `<CadencePicker ... />` render block.
  - **Remove** `profileDefaults` prop's `industry / primaryMarket` prefill behavior:
    - Initialize `industry` state to `initialValues.industry ?? ""` (drop `?? profileDefaults.industry`).
    - Initialize `geographicFocus` state to `initialValues.geographicFocus ?? ""` (drop `?? profileDefaults.primaryMarket`).
    - Remove the "Pre-filled from your profile, can edit" helper text under the Industry field.
    - Remove `profileDefaults` from `WatchFormProps` entirely (no longer used after the above changes).
    - Update `actionsForOptions` derivation: replace `getActionsForOptions(profileDefaults.role ?? null)` with `getActionsForOptions(null)` (or restructure so role-based filtering only happens if the caller explicitly passes a `role` prop — TBD during implementation; safest minimum is `null` which yields the default option set).
  - **Add** a `deliverySlot` prop to `WatchFormProps` for the schedule UI:
    ```ts
    deliverySlot?: React.ReactNode;
    ```
    The form simply renders `{deliverySlot}` in place of where the cadence picker used to be. This keeps `WatchForm` agnostic about scheduling logic; the page wrapper composes the `ScheduleToggle` / `DeliveryDayPicker` / `ManualModeNotice` and injects them as a single slot.
- Update `WatchForm.test.tsx`: remove cadence-related assertions; remove profile-defaults assertions; add a snapshot/test that `deliverySlot` content renders in the expected position.
- Update WatchForm consumers in this PR: `CreateWatchContent` is updated in T6. **Onboarding form** + **Edit Brief content** are touched by their own plans — verify they still compile (their plans should drop the same props).
  **Dependencies**: None for the core refactor; coordinate with onboarding-v2 + edit-brief-v2 plan owners (callers must drop `profileDefaults` and `showCadencePicker` props in same wave).
  **Estimated Complexity**: Medium
  **Files**:
  - `src/components/watch/WatchForm.tsx` (modify)
  - `src/components/watch/__tests__/WatchForm.test.tsx` (update)
    **Verification**: `pnpm tsc --noEmit` passes (all 3 callers updated); unit tests pass; rendered form shows no cadence options and no profile-prefill behavior.

---

**Task ID**: T5
**Title**: Update `POST /api/briefs` route handler (Change #1, #2)
**Description**:

- In `src/app/api/briefs/route.ts`:
  - Switch validation to the updated `CreateWatchRequestSchema` (T1).
  - Replace the `const { settings, cadence, template_type } = validation.data;` destructure with `const { settings, schedule, template_type } = validation.data;`.
  - **Remove** the `if (cadence === 'daily' || cadence === 'weekly')` slot-validation branch; replace with `if (schedule.isScheduled)` checking only the weekly slot via existing `countSlotsByType(supabase, userId, 'weekly')` + `canAssignSlot(tier, 'weekly', count)`.
  - **Server-side guard**: if `schedule.isScheduled` and tier is `'free'`, return 403 with `code: SCHEDULE_NOT_ALLOWED`.
  - Map to `briefData` insert:
    ```ts
    const briefData: BriefConfigInsert = {
      owner_user_id: userId,
      title,
      description,
      settings,
      template_type,
      is_active: true,
      is_curated: false,
      generation_cadence: schedule.isScheduled ? "weekly" : null,
      title_source,
      // New fields (added by onboarding-v2 T1):
      is_scheduled: schedule.isScheduled,
      delivery_day_of_week: schedule.isScheduled
        ? schedule.deliveryDayOfWeek
        : null,
      delivery_time_slot: schedule.isScheduled
        ? schedule.deliveryTimeSlot
        : null,
    };
    ```
  - **Slot assignment branch**: if `schedule.isScheduled`, attempt `assignSlot(supabase, userId, brief.id, 'weekly')`. On failure, fall back to non-scheduled (existing pattern — update brief to set `is_scheduled = false`, `generation_cadence = null`, `delivery_* = null`; return 201 with warning).
  - **Daily slot branch removed.** `SLOT_LIMIT_EXCEEDED` error meta drops `dailyCount` references; only weekly path remains.
- Update API integration tests:
  - Valid scheduled request → 201 + brief with `is_scheduled=true`, `delivery_day_of_week` set, weekly slot assigned.
  - Valid unscheduled request → 201 + brief with `is_scheduled=false`, no slot assigned.
  - Free user with `isScheduled=true` → 403 `SCHEDULE_NOT_ALLOWED`.
  - Paid user out of weekly slots with `isScheduled=true` → 403 `SLOT_LIMIT_EXCEEDED`.
  - Legacy client sending `cadence='daily'` → 400 (unknown field would be stripped silently, but `schedule` block missing is invalid).
    **Dependencies**: Requires T1 (Zod schema). Coordinates with `BriefConfigRepository.createWithSchedule` from onboarding-v2 T5 (use it instead of raw `create()` if signature aligns; otherwise call `create()` with the new fields directly — the existing `create()` accepts `BriefConfigInsert` which includes all new columns once onboarding-v2 T1 ships).
    **Estimated Complexity**: Medium
    **Files**:
  - `src/app/api/briefs/route.ts` (modify)
  - `src/app/api/briefs/__tests__/route.test.ts` (update)
    **Verification**: All integration tests pass; Postman/curl smoke check on dev for each scenario.

---

**Task ID**: T6
**Title**: Update + rename `CreateWatchContent` → `CreateBriefContent` (Changes #2, #3, #4, #6, #7)
**Description**:

- Rename file: `src/app/(app)/brief/create/CreateWatchContent.tsx` → `CreateBriefContent.tsx`.
- Rename exported function: `CreateWatchContent` → `CreateBriefContent`.
- Update `page.tsx` import + usage to point at new name (sequenced with T7).
- **Drop `profileDefaults` prop** from `CreateBriefContentProps` (no longer plumbed).
- **Drop `dailySlotsUsed / dailySlotsMax` from `tierContext`** (only `weeklySlotsUsed / weeklySlotsMax / tier / creditsRemaining` remain).
- **Add `slotsAvailable: boolean`** prop derived in `page.tsx`, computed as `tier !== 'free' && weeklySlotsUsed < weeklySlotsMax`.
- **State changes:**
  - Add `delivery` state: `{ isScheduled: boolean; deliveryDayOfWeek?: number; deliveryTimeSlot?: 'morning' | 'afternoon' | 'evening' }`.
  - Default `isScheduled: slotsAvailable` (true for paid-with-slots; false for Free / out-of-slots).
  - Default `deliveryDayOfWeek: 1` (Monday), `deliveryTimeSlot: 'morning'` (matches design §4.3 default).
- **Compose `deliverySlot` for `WatchForm`:**
  - **If `tier === 'free'`**: render `<ManualModeNotice variant="free" />`.
  - **Else if `weeklySlotsUsed >= weeklySlotsMax`**: render `<ManualModeNotice variant="out-of-slots" slotsMax={weeklySlotsMax} />`.
  - **Else (paid with slots)**: render
    ```tsx
    <div className="space-y-4">
      <ScheduleToggle
        isScheduled={delivery.isScheduled}
        onChange={(next) =>
          setDelivery((prev) => ({ ...prev, isScheduled: next }))
        }
        slotsUsed={tierContext.weeklySlotsUsed}
        slotsMax={tierContext.weeklySlotsMax}
      />
      {delivery.isScheduled ? (
        <DeliveryDayPicker
          value={{
            dayOfWeek: delivery.deliveryDayOfWeek!,
            timeSlot: delivery.deliveryTimeSlot!,
          }}
          onChange={(v) =>
            setDelivery((prev) => ({
              ...prev,
              deliveryDayOfWeek: v.dayOfWeek,
              deliveryTimeSlot: v.timeSlot,
            }))
          }
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          This brief will be saved but not scheduled. Generate it anytime from
          your briefs list (8 credits).
        </p>
      )}
    </div>
    ```
- Pass `<deliverySlot>` into `<WatchForm deliverySlot={...} />`.
- **Update `handleSubmit`** body:
  - Replace `cadence: data.cadence ?? "manual"` with `schedule: { isScheduled: delivery.isScheduled, deliveryDayOfWeek: delivery.isScheduled ? delivery.deliveryDayOfWeek : undefined, deliveryTimeSlot: delivery.isScheduled ? delivery.deliveryTimeSlot : undefined }`.
- **Update `successData` shape:**
  - Replace `cadence: CadenceType` with `isScheduled: boolean; deliveryDayOfWeek?: number; deliveryTimeSlot?: string`.
  - Pass these into `<CreateSuccessState>` (handled in T7).
- **Update `data-testid`s on the page wrapper:**
  - Top container: `createbrief-loaded` (was `createwatch-loaded`).
  - Success state: `createbrief-success` (was `createwatch-success`).
  - At-limit block: `createbrief-limit-reached` (was `createwatch-limit-reached`).
  - All other testids on shared form remain as is.
- **Vocabulary sweep within file**: "watch" / "Watch" → "brief" / "Brief" in all user-facing strings; URLs / `formId="watch-create-form"` left as-is per nomenclature note (internal identifiers retained).
  **Dependencies**: Requires T2 (ScheduleToggle), T3 (ManualModeNotice), T4 (WatchForm deliverySlot prop), T5 (API contract).
  **Estimated Complexity**: Large
  **Files**:
  - `src/app/(app)/brief/create/CreateBriefContent.tsx` (rename + modify)
  - (test file follows)
    **Verification**: `pnpm tsc --noEmit` passes; manual smoke on Free / paid-with-slots / paid-out-of-slots flows; submit posts the new `schedule` body shape.

---

**Task ID**: T7
**Title**: Update `CreateSuccessState.tsx` for delivery-aware copy (Change #2)
**Description**:

- Replace `cadence: CadenceType` prop with `isScheduled: boolean; deliveryDayOfWeek?: number; deliveryTimeSlot?: 'morning' | 'afternoon' | 'evening'`.
- Body copy:
  - When `isScheduled`: "Your first brief arrives next [DayName] at [Time]." Compute next-occurrence of `deliveryDayOfWeek` (today or later this week, else next week) — utility: `src/lib/utils/next-delivery.ts` (create if not present from onboarding-v2; else import).
  - When `!isScheduled`: "Saved. Generate it from your briefs list anytime (8 credits)."
- Strip any `cadence === 'daily'` branches.
- Update existing tests + add cases for both states.
  **Dependencies**: Requires T6 (caller updated)
  **Estimated Complexity**: Small
  **Files**:
  - `src/app/(app)/brief/create/CreateSuccessState.tsx` (modify)
  - `src/lib/utils/next-delivery.ts` (create or import from onboarding-v2)
  - test file update
    **Verification**: Snapshot tests for both states; date-math unit tested across week boundaries.

---

**Task ID**: T8
**Title**: Update `page.tsx` server component (Changes #1, #6, and architectural cleanup)
**Description**:

- In `src/app/(app)/brief/create/page.tsx`:
  - **Drop** the `industry, role, primary_market` selects from the profile query — only fetch `subscription_tier`.
  - **Drop** the `daily` count fetch from `Promise.all`.
  - **Drop** `profileDefaults` plumbing from the `CreateBriefContent` call site.
  - Compute `slotsAvailable` per T6.
  - Update import: `CreateWatchContent` → `CreateBriefContent`.
  - Pass new prop set: `tierContext = { tier, weeklySlotsUsed, weeklySlotsMax, creditsRemaining: 0 }`, `slotsAvailable`, `watchCount`, `watchMax`, `atLimit`.
  - Page metadata title remains "Create Brief".
- (Optional refactor — can stay in this task or split as G1 if reviewer prefers): switch the direct `supabase.from('profiles').select(...)` call to `getProfile(userId)` from `profile-repository`; switch the brief count to `briefConfigRepo.count(supabase, userId)`. **Recommend doing it here** since we're already touching the file — keeps repository pattern compliance.
  **Dependencies**: Requires T6 (renamed component exists)
  **Estimated Complexity**: Small
  **Files**:
  - `src/app/(app)/brief/create/page.tsx` (modify)
    **Verification**: `pnpm tsc --noEmit`; page loads for free / paid / out-of-slots users with correct UI; no daily-related queries fire (verify in dev with Supabase logs).

---

**Task ID**: T9
**Title**: Delete `CadencePicker` and its tests (Change #1, #5)
**Description**:

- Verify no remaining importers via `grep -rn 'CadencePicker' src/` — should be zero after T4.
- Delete `src/components/watch/CadencePicker.tsx`.
- Delete `src/components/watch/__tests__/CadencePicker.test.tsx`.
- Note: `CadenceBadge.tsx` (separate component used on brief cards) is **not** touched in this plan — its render path is removed by Briefs Page v4 (separate plan); the file stays until that plan's cleanup.
  **Dependencies**: Requires T4 (no callers in WatchForm) and T6 (no callers in CreateBriefContent)
  **Estimated Complexity**: Small
  **Files**:
  - 2 deletions
    **Verification**: `pnpm tsc --noEmit` passes; `pnpm build` succeeds; grep returns zero hits.

---

**Task ID**: T10
**Title**: E2E test — Create Brief v2 happy paths (per `/write-e2e` skill)
**Description**:

```
E2E Test Task — invoke /write-e2e skill
Description: Create Brief v2 — three tier paths (paid+slots, paid-out-of-slots, free)
Flows to cover (from docs/design/ux/user-flow-map.md):
  - F-create-brief-paid-scheduled (paid user, slots available, schedule ON, picks Wed afternoon, success state shows "next Wednesday")
  - F-create-brief-paid-unscheduled (paid user, slots available, schedule OFF, success state shows "Generate anytime")
  - F-create-brief-free (free user, ManualModeNotice variant=free, no schedule UI, success state shows manual hint)
  - F-create-brief-out-of-slots (paid user at cap, ManualModeNotice variant=out-of-slots, no schedule UI)
User types: paid (Pro tier with slots), paid (Pro tier maxed out), free
Gold standard pattern: data-testid + waitForComponentLoad
```

Required `data-testid`:

- `createbrief-loading` / `createbrief-loaded` / `createbrief-error`
- `schedule-toggle-loaded`
- `delivery-day-picker-loaded` (from onboarding-v2 T3)
- `manual-mode-notice-loaded`
- `createbrief-success` / `createbrief-limit-reached`
- `submit-button` (existing on WatchForm)

Test must NOT:

- Reference cadence field at all
- Reference `profileDefaults` plumbing
- Use `networkidle` or `waitForTimeout`

DB verification (via `db` fixture):

- Created brief row has `is_scheduled`, `delivery_day_of_week`, `delivery_time_slot` set when scheduled
- Created brief row has these as NULL when unscheduled
- Free-tier brief always unscheduled regardless of client request
  **Dependencies**: After T6 (UI complete) and T8 (page wired) — runs before merging
  **Estimated Complexity**: Medium
  **Files**:
  - `e2e/create-brief-v2.spec.ts` (create)
    **Verification**: `pnpm test:e2e` passes locally and in CI; covers all 4 flows.

---

**Task ID**: T11
**Title**: Vocabulary sweep across Create Brief surface (Change #6)
**Description**:

- `grep -rn '\bwatch\b\|\btracker\b\|\bdigest\b\|\bdevelopment\b' src/app/\(app\)/brief/create src/components/watch` (case-insensitive on user-facing strings only)
- Replace per nomenclature: "Watch" → "Brief", "tracker" → "brief", "digest" → "brief", "development" → "signal" (for any signal copy).
- **Internal identifiers retained per CLAUDE.md** (file/function names within `src/components/watch/` left unchanged; URL `/brief/create` already correct; form id `watch-create-form` stays).
- Touch points likely: `CreateBriefContent.tsx`, `CreateSuccessState.tsx`, `InspirationSection.tsx`, `WatchForm.tsx` placeholders/labels, success toasts, error messages.
- Banned strings (per design §5):
  - "Daily" / "Weekly" / "Manual" (cadence terms)
  - "Cadence", "Frequency", "How often"
  - "tracker", "watch" (count noun in user copy)
    **Dependencies**: After T4–T8 (ensures no stale strings re-introduced)
    **Estimated Complexity**: Small
    **Files**: All Create-Brief-touching files
    **Verification**: Grep returns zero hits in user-facing strings; Verification Checklist §5 vocabulary block passes.

---

### Gap Tasks (Architectural Drift Cleanup)

**Task ID**: G1
**Title**: Route `page.tsx` queries through repositories (architectural compliance)
**Description**:

- The current `src/app/(app)/brief/create/page.tsx` reads `profiles` and `briefs` directly via `supabase.from(...)`. This violates the modular SaaS factory repository pattern (per `engineering-planning-reference.md` §1.6).
- Route reads through `profileRepository.getProfile(userId)` (or extend repo if method missing) and `briefConfigRepository.count(supabase, userId)`.
- Already partially captured in T8 — if T8 implementer keeps it inline, G1 is a no-op; if T8 splits the refactor, G1 captures the rest.
- **Status:** Likely absorbed into T8. List as a placeholder so the architectural drift is acknowledged in the plan; mark as completed when T8 lands.
  **Dependencies**: Coordinates with T8 (same file)
  **Estimated Complexity**: Small
  **Files**:
  - `src/app/(app)/brief/create/page.tsx`
  - `src/lib/db/repositories/profile-repository.ts` (verify `getProfile` method or extend)
    **Verification**: No direct `supabase.from('profiles')` or `supabase.from('briefs').select('id', { count })` in `page.tsx`; repository methods used instead.

---

### Dependency Graph

```
T1 (Zod) ────────┐
                  ├→ T5 (API)
T4 (WatchForm) ──┘
T2 (ScheduleToggle) ──┐
T3 (ManualModeNotice) ┴→ T6 (CreateBriefContent) → T7 (SuccessState) → T8 (page.tsx) → T9 (delete CadencePicker) → T10 (E2E) → T11 (vocab sweep)
G1 absorbed into T8
```

**Critical path:** T1/T4 → T5; T2/T3/T4 → T6; T6 → T7 → T8 → T9 → T10 → T11.
**Parallel lanes:** T1, T2, T3, T4 in parallel; T5 in parallel with T6 once their inputs land.
**Inheritance:** Onboarding v2 T1 (schema), T3 (DeliveryDayPicker), T5 (createWithSchedule repo method) must land before this plan's T5 + T6 can ship.

---

## 6. Testing Strategy

### Unit Tests (Jest)

- `CreateWatchRequestSchema` (T1) — valid scheduled, valid unscheduled, invalid (refinement violation), invalid (out-of-range day), legacy `cadence` field stripped silently.
- `ScheduleToggle` (T2) — controlled value, slot-indicator color escalation at 80%, `onChange` fires, disabled prop honored, accessibility (label linkage).
- `ManualModeNotice` (T3) — both variants render correct copy + CTAs; `slotsMax` interpolation correct.
- `WatchForm` (T4) — no cadence picker present; no profile-prefill behavior; `deliverySlot` content rendered in expected position; submit fires without `cadence` in payload.
- `POST /api/briefs` (T5) — integration tests covering: valid scheduled, valid unscheduled, free-user-tries-scheduled (403), out-of-slots (403), legacy cadence-only payload (400).
- `CreateBriefContent` (T6) — renders correct delivery section per tier; submit posts new shape; success state receives correct data.
- `CreateSuccessState` (T7) — both branches render correct copy; date math correct across week boundaries.
- `next-delivery` utility (T7) — date math unit-tested.

**Coverage target:** >85% on new/modified code per shared reference.

### E2E Tests (Playwright) — REQUIRED via `/write-e2e` skill

See T10 above.

**Test data:**

- Use `authenticatedUser` fixture — extend to support tier setup (Pro with available slots; Pro with all weekly slots filled; Free).
- Use `db` fixture to verify `briefs` row state after submit.

**Cleanup:**

- Test users + their created briefs cleaned up via existing fixture teardown.

---

## 7. Migration & Rollout Plan

### Database Migrations

- **None in this plan.** All schema additions handled by onboarding-v2 T1.

### API Backward Compatibility

- **Breaking change risk:** existing v1 clients (mobile app, browser extension if any, automated tests) sending `cadence: 'daily' \| 'weekly' \| 'manual'` will get 400 because the new schema requires the `schedule` block.
- **Mitigation options:**
  1. **Recommended:** Add a Zod transform that maps legacy `cadence` to `schedule` for one release cycle:
     - `cadence: 'daily'` → reject 400 (daily retired)
     - `cadence: 'weekly'` → `{ isScheduled: true, deliveryDayOfWeek: 1, deliveryTimeSlot: 'morning' }` (default to Monday morning if user hasn't migrated)
     - `cadence: 'manual'` → `{ isScheduled: false }`
     - Log a deprecation warning on each legacy hit (tracked in Sentry).
     - Remove the transform in v3.2.
  2. **Alternative:** hard-cut over — accept brief disruption to non-web clients. Acceptable only if non-web clients are confirmed nonexistent.
- **Decision:** Implement option 1 as part of T1. Adds ~15 LOC to the schema; meaningful safety net.

### Feature Flags

- **None required.** UI change is launch-day for all users; the API change is backward-compatible (per option 1 above).
- **Optional:** `create_brief_v2_enabled` PostHog flag could gate the UI change for staged rollout. Recommend **skip** unless monitoring shows unexpected issues — the backward-compat layer absorbs API risk.

### Deployment Steps

1. **Onboarding v2 T1** ships first (schema additions). This is a hard prerequisite.
2. **Onboarding v2 T3** ships (DeliveryDayPicker shared component).
3. **Create Brief v2 T1–T9** ship together (single PR or coordinated stack).
4. **T10** E2E tests run in CI; block merge on failure.
5. **Post-deploy smoke:** create a brief via web for each tier scenario; verify DB rows + email-cron picks them up correctly (cron is in Weekly Email plan — coordinate timing).

### Rollback Plan

- **API:** revert PR — `cadence` accepted again (it never left the DB); `is_scheduled / delivery_*` columns are nullable so old rows remain valid.
- **UI:** revert PR — `CadencePicker` re-rendered (file restored from git history).
- **DB:** no migrations to roll back in this plan.

---

## 8. Risk Assessment

| Risk                                                                                              | Severity | Mitigation                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Onboarding v2 T1 (schema) hasn't landed when this plan's T5 ships                                 | High     | Hard dependency — block merge of T5 until T1 is in `main`. Stack PRs in correct order.                                                                                                                                                                                     |
| Onboarding v2 T3 (DeliveryDayPicker) shared component drifts in props between consumers           | Medium   | Coordinate prop signature in onboarding-v2 plan upfront (already documented). All 3 consumers (onboarding, create, edit) reviewed in same sprint.                                                                                                                          |
| Legacy clients send `cadence`-shaped requests after deploy                                        | Medium   | Backward-compat Zod transform in T1 accepts legacy shape for one release cycle. Sentry tracks usage; remove transform in v3.2 only after legacy traffic = 0.                                                                                                               |
| Free user bypasses client UI and sends `isScheduled: true` to API                                 | Medium   | Server-side guard in T5 returns 403 `SCHEDULE_NOT_ALLOWED`. Tested in T5 integration test.                                                                                                                                                                                 |
| Slot assignment fails silently → user thinks brief is scheduled but cron never fires              | High     | Existing fallback in API handler (set `is_scheduled = false` + warning) preserved in T5. Toast surfaces the warning to user.                                                                                                                                               |
| `WatchForm` is shared with onboarding + edit — refactor breaks one of them                        | High     | T4 explicitly notes coordination; CI tsc-noEmit catches type drift; E2E suites for all 3 flows must pass before merge.                                                                                                                                                     |
| Profile demographic prefill removal hides a previously-useful workflow for users who relied on it | Low      | Settings page still exposes profile fields (per `settings-page-design.md`); per-brief recipe form still has Industry / Audience / Geography selects — just no prefill from profile. Net behavior: users pick relevance per-brief, which is the intended product direction. |
| Daily slot system code in `automation-slot-repository` becomes dead                               | Low      | Out of scope for this plan; flagged for separate cleanup PR after Pricing + Briefs page v4 land (the daily slot path is no longer assignable from any UI surface after this plan + Edit Brief v2).                                                                         |
| `CadenceBadge.tsx` left in repo unused                                                            | Low      | File deletion deferred to Briefs Page v4 cleanup (its render path is removed there). Flagged in Verification Checklist.                                                                                                                                                    |
| Vocabulary sweep misses a string in `InspirationSection` (curated content)                        | Low      | T11 grep covers all files; manual sweep in code review.                                                                                                                                                                                                                    |

---

## 9. Verification Checklist

**Code Quality**

- [ ] `pnpm tsc --noEmit` passes
- [ ] `pnpm build` succeeds
- [ ] `pnpm lint` clean
- [ ] No `any` types in new/modified code
- [ ] `page.tsx` uses repository pattern (no direct `supabase.from(...)` for tables with repos)
- [ ] API route uses `getActor()` for actor context (existing — preserved)

**Schema & Data**

- [ ] No new columns introduced by this plan (consumes onboarding-v2 T1)
- [ ] Created briefs persist `is_scheduled`, `delivery_day_of_week`, `delivery_time_slot` correctly
- [ ] Unscheduled briefs persist NULL for `delivery_*` and FALSE for `is_scheduled`
- [ ] Weekly slot assigned only when `is_scheduled=true`
- [ ] Daily slot **never** assigned (verified by `countSlotsByType(_, _, 'daily')` returns 0 after creating any number of briefs via this flow)

**v2 Design Compliance**

- [ ] No `CadencePicker` rendered anywhere on `/brief/create`
- [ ] No "Daily / Weekly / Manual" picker UI; no "Cadence" / "Frequency" copy
- [ ] No JTBD picker rendered (intentional — never built)
- [ ] No profile demographic prefill in form (Industry / Geography start empty unless user picks)
- [ ] Paid-with-slots tier sees: slot indicator + ScheduleToggle (default ON) + DeliveryDayPicker
- [ ] Free tier sees: `ManualModeNotice variant="free"` with Upgrade CTA — no schedule UI
- [ ] Paid-out-of-slots tier sees: `ManualModeNotice variant="out-of-slots"` with Manage Briefs + Upgrade CTAs
- [ ] Slot indicator escalates to amber at >= 80% of cap
- [ ] Toggle OFF → DeliveryDayPicker hidden + manual-mode hint text shown
- [ ] Submit disabled until "What to track" populated
- [ ] Toast/Success state shows correct copy per scenario (per design §4.5 table)
- [ ] After save, redirect to `/briefs` (current behavior preserved)

**Rename verification (per user emphasis)**

- [ ] `CreateWatchContent.tsx` renamed to `CreateBriefContent.tsx`
- [ ] `CadencePicker.tsx` deleted
- [ ] `CadencePicker.test.tsx` deleted
- [ ] `ScheduleToggle.tsx` exists at `src/components/watch/`
- [ ] `ManualModeNotice.tsx` exists at `src/components/watch/`
- [ ] `DeliveryDayPicker.tsx` imported from `src/components/shared/` (not duplicated)
- [ ] `CadenceBadge.tsx` left in repo (cleaned up by Briefs Page v4 plan, intentional)
- [ ] `WatchForm.tsx` retained at current path (rename deferred to coordinated post-launch cleanup; design notes this)

**API**

- [ ] `POST /api/briefs` accepts new `schedule` block; rejects `isScheduled: true` from Free tier with 403
- [ ] Legacy `cadence` field accepted for one release cycle via backward-compat transform; logs deprecation warning
- [ ] `cadence: 'daily'` rejected (translated to 400 / SCHEDULE_INVALID)
- [ ] Slot assignment failure → fallback to non-scheduled + 201 with warning (existing pattern preserved)

**E2E**

- [ ] All 4 tier-path E2E tests pass (paid scheduled / paid unscheduled / free / out-of-slots)
- [ ] Tests use `data-testid` + `waitForComponentLoad`
- [ ] No `networkidle` or `waitForTimeout`
- [ ] DB verification of new columns post-create

**Vocabulary**

- [ ] No "tracker" / "watch" / "digest" / "development" in user-facing strings on `/brief/create`
- [ ] No "Daily / Weekly / Manual" in any copy
- [ ] No "Cadence / Frequency / How often" in any copy
- [ ] Internal identifiers retained per CLAUDE.md (URL, form id, file paths in `src/components/watch/`)

**Cross-plan consistency**

- [ ] `DeliveryDayPicker` props match the signature defined in onboarding-v2 plan T3
- [ ] Schema column names (`delivery_day_of_week`, `delivery_time_slot`, `is_scheduled`) match onboarding-v2 plan T1
- [ ] `BriefConfigRepository` writes use the new fields directly (or the `createWithSchedule()` method from onboarding-v2 T5)
- [ ] No plan re-adds the same schema columns

**Done-criteria from alignment-tasks §6**

- [ ] Doc references `core-design-philosophy.md` as source
- [ ] No "daily / real-time / live / alert / dashboard" framing
- [ ] Implemented page passes browser review on Free / paid-with-slots / paid-out-of-slots states

---

## Summary

**11 Delta Tasks + 1 Gap Task (likely absorbed)** implementing v2 Create Brief (cadence retired, delivery section, no profile prefill, no JTBD):

- T1: Zod schema refactor (`cadence` → `schedule` block; backward-compat transform for legacy cadence)
- T2: `ScheduleToggle` component (new — shared with Edit Brief v2)
- T3: `ManualModeNotice` component (new — shared with Edit Brief v2)
- T4: `WatchForm` refactor (drop CadencePicker, drop profile prefill, add `deliverySlot` slot)
- T5: `POST /api/briefs` route handler update
- T6: Rename + update `CreateWatchContent` → `CreateBriefContent`; compose delivery section per tier
- T7: `CreateSuccessState` delivery-aware copy
- T8: `page.tsx` cleanup (drop daily count, drop profile prefill reads, repo pattern)
- T9: Delete `CadencePicker.tsx` + tests
- T10: E2E tests (4 tier-path flows) via `/write-e2e` skill
- T11: Vocabulary sweep
- G1: Repo pattern compliance in `page.tsx` (likely absorbed into T8)

**Key rename captures (per user emphasis):**

- `CreateWatchContent.tsx` → `CreateBriefContent.tsx` (rename)
- `CadencePicker.tsx` → DELETED
- `CadencePicker.test.tsx` → DELETED
- `ScheduleToggle.tsx` → NEW
- `ManualModeNotice.tsx` → NEW
- `DeliveryDayPicker.tsx` → REUSED (from onboarding-v2 T3)
- `CadenceBadge.tsx` → DEPRECATED (render path removed in Briefs Page v4; file deletion deferred)
- `WatchForm.tsx` → MODIFIED (rename to `BriefForm.tsx` deferred to post-launch coordinated cleanup with onboarding + edit flows)

**Inherited product decisions (per memory):**

- No profile demographic prefill in form (Industry, Geography start empty unless user picks per-brief)
- No JTBD picker — output intent expressed via page-level Share/Export buttons on brief and signal pages
- No daily cadence — manual generation handles ad-hoc needs (8 credits)

**Critical path:** [T1, T2, T3, T4] → T5 → T6 → T7 → T8 → T9 → T10 → T11
**Hard prerequisites (from onboarding-v2 plan):** T1 (schema), T3 (DeliveryDayPicker), T5 (createWithSchedule repo method)

**Coordination:**

- Edit Brief v2 plan reuses `ScheduleToggle` + `ManualModeNotice` + `DeliveryDayPicker` introduced here / by onboarding-v2.
- Briefs Page v4 plan cleans up `CadenceBadge.tsx` once render path is removed from cards.
- Pricing page plan defines tier slot caps; this plan reads them via the new `TIERS` constant in `src/lib/tiers.ts` (Pricing T1). Prefer `import { TIERS } from "@/lib/tiers"` directly. The `TIER_LIMITS` back-compat alias re-exported from `tiers.ts` remains valid until Pricing T2 sweeps callers; do not rely on the legacy `src/lib/tier/limits.ts` path.
- Weekly Email plan consumes `is_scheduled / delivery_day_of_week / delivery_time_slot` columns for cron query.
