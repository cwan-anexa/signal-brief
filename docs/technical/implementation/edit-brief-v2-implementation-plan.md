# Edit Brief V2 — Engineering Implementation Plan

**Design doc:** [`docs/design/ux/watch-editing-design-v2.md`](../../design/ux/watch-editing-design-v2.md)
**Supersedes:** v1 Edit Watch flow (currently shipped at `/brief/[id]/edit`)
**Companion:** [`create-brief-v2-implementation-plan.md`](./create-brief-v2-implementation-plan.md) (shares Delivery section pattern + `ScheduleToggle` / `ManualModeNotice`)
**Driven by:** v3.1 design sprint — [`docs/design/ux/v3.1-design-plans-index.md`](../../design/ux/v3.1-design-plans-index.md) P0 #4
**Date:** 2026-04-22
**Priority:** P0 (launch-blocking — same cadence picker bug as Create flow + adds Pause/Delete/Generate-now affordances)

---

## 1. Implementation Overview

**Summary:** Mirror Create Brief v2's Delivery section on the Edit page. Add three new top-level affordances: **Pause/Resume** (toggles `briefs.is_active`), **Generate Now** (charges 8 credits, fires `generateBriefAction`), **Delete** (with archive-aware confirmation modal). The existing PATCH `/api/briefs/[id]` route is refactored from `cadence` semantics to the new `schedule` block, with proper slot-transition handling. No new database columns. No separate Pause endpoint — `is_active` toggling reuses the existing PATCH route.

**Strategic context (per 2026-04-22 product decisions, inherited):**

- **No profile demographic prefill** in form (industry/role/primary_market not read into `WatchForm`).
- **No JTBD picker** — never present on Edit; verification asserts it stays absent.
- **No daily cadence** — daily slot branch removed from PATCH (same removal as Create v2 T5 in POST).

**Key technical challenges:**

- **Slot transition matrix** on PATCH: 4 cases (unscheduled→unscheduled, unscheduled→scheduled, scheduled→unscheduled, scheduled→scheduled-day/time-only) — must each be handled correctly without slot leak or double-assignment.
- **Pause via `is_active=false` is already supported** by the schema and partially by PATCH (it accepts `is_active`). Cron behavior must be verified to actually skip inactive briefs (`weekly-cron.ts` + legacy `daily-cron.ts`). If gap found, surface as Gap Task.
- **Generate Now** wires existing `generateBriefAction` server action + existing `GenerateNowButton` component (already at `src/components/brief-config/GenerateNowButton.tsx`) into the Edit page. Design called this "NEW" but it's a **reuse** — explicitly captured.
- **`CadenceBadge.tsx`** lives at `src/components/brief-config/` (not `src/components/`). Prior plans referenced the wrong path; corrected here.
- **Standalone `POST /api/briefs/[id]/schedule` endpoint** exists with redundant slot-assignment logic. PATCH already covers it; standalone endpoint can be deprecated. **Decision:** leave it in place for this plan (no UI callers after T6); flag for cleanup in a separate PR.

**Dependencies (inherited; do not duplicate):**

- **Onboarding v2 T1**: schema columns `briefs.delivery_day_of_week`, `briefs.delivery_time_slot`, `briefs.is_scheduled` + `idx_trackers_scheduled_delivery` index. Edit Brief v2 reads + updates these.
- **Onboarding v2 T3**: `DeliveryDayPicker` shared component at `src/components/shared/DeliveryDayPicker.tsx`.
- **Create Brief v2 T1**: Zod `schedule` block on the request schema; backward-compat transform for legacy `cadence`. Edit's PATCH schema mirrors this.
- **Create Brief v2 T2**: `ScheduleToggle` at `src/components/watch/ScheduleToggle.tsx`.
- **Create Brief v2 T3**: `ManualModeNotice` at `src/components/watch/ManualModeNotice.tsx`.
- **Create Brief v2 T4**: `WatchForm` refactor — accepts `deliverySlot` prop; drops `profileDefaults` plumbing; drops `cadence` field. Edit Brief v2 just consumes the new prop shape.
- **Existing `generateBriefAction(briefConfigId)`** server action at `src/app/actions/brief-actions.ts` — used by Generate Now button.
- **Existing `GenerateNowButton.tsx`** at `src/components/brief-config/` — REUSED, not new.

---

## 2. Architecture & Data Model

### Database Changes

**No new schema in this plan.** `briefs.is_active` (existing boolean) is reused as the pause/resume flag. Schema additions for delivery scheduling come from onboarding-v2 T1.

**Pause semantics decision:** reuse existing `is_active`:

- `is_active = TRUE` → Active (cron picks up, normal lifecycle)
- `is_active = FALSE` → Paused (cron skips; brief retains its delivery_day/time + slot)
- Verified existing usage in `weekly-cron.ts` and `daily-cron.ts` — must be confirmed during T8.

### API Changes

**Modified endpoint: `PATCH /api/briefs/[id]`**

Current `UpdateBriefSchema`:

```ts
z.object({
  title?, description?, settings?, is_active?,
  cadence?: 'daily' | 'weekly' | 'manual',
  title_source?
}).strict()
```

v2 schema:

```ts
z.object({
  title?, description?, settings?, is_active?, title_source?,
  schedule?: z.object({
    isScheduled: z.boolean(),
    deliveryDayOfWeek?: z.number().int().min(0).max(6),
    deliveryTimeSlot?: z.enum(['morning', 'afternoon', 'evening']),
  }).refine((s) => !s.isScheduled || (s.deliveryDayOfWeek !== undefined && s.deliveryTimeSlot !== undefined),
    { message: 'deliveryDayOfWeek and deliveryTimeSlot required when isScheduled=true' }),
}).strict()

// Backward-compat: pre-transform `cadence` legacy field
//   - 'daily'   → 400 SCHEDULE_INVALID (daily retired)
//   - 'weekly'  → maps to schedule: { isScheduled: true, deliveryDayOfWeek: brief.delivery_day_of_week ?? 1, deliveryTimeSlot: brief.delivery_time_slot ?? 'morning' }
//   - 'manual'  → maps to schedule: { isScheduled: false }
//   - Logs Sentry deprecation warning per legacy hit; remove transform in v3.2
```

**Slot-transition logic** (replaces current cadence-based branch):

| Prior `is_scheduled` | New `schedule.isScheduled` | Day/Time changed | Action                                                                                                            |
| -------------------- | -------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| FALSE                | FALSE                      | n/a              | No slot ops; just update fields if any                                                                            |
| FALSE                | TRUE                       | n/a              | Validate weekly slot capacity (`canAssignSlot('weekly')`); 403 if exceeded; assign weekly slot via `assignSlot()` |
| TRUE                 | FALSE                      | n/a              | Release existing slot via `removeSlot(existingSlot.id)`; clear `delivery_*` columns                               |
| TRUE                 | TRUE                       | day/time differ  | **No slot ops** — slot persists; just update `delivery_day_of_week / delivery_time_slot` columns                  |
| TRUE                 | TRUE                       | day/time same    | No-op for delivery                                                                                                |

**Server-side guards:**

- Free tier sending `schedule.isScheduled = TRUE` → 403 `SCHEDULE_NOT_ALLOWED`.
- Owner-only check (existing) preserved.
- Slot assignment failure → fall back to `is_scheduled = FALSE` + warning (mirrors Create v2 + existing PATCH pattern).
- `is_active` toggle alone (Pause/Resume) — slot retained even when paused; cron skips by `is_active = FALSE`.

**Resume guard (Pause→Resume):** when `is_active` flips `false → true` AND `is_scheduled = TRUE`, server checks weekly slot capacity. If brief lost its slot during a downstream action and the user is now at cap, return 403 with message: `"All weekly slots are in use. Pause another brief or upgrade to resume this one."` (matches design §3 microcopy). In normal case (slot was retained while paused), this is a no-op pass-through.

**Endpoints unchanged (reused as-is):**

- `POST /api/briefs/[id]/regenerate-title` — existing; used by `EditBriefContent` for title regeneration. No changes.
- `DELETE /api/briefs/[id]` — existing. **Verify cascade behavior**: design requires that deleting a brief preserves the `digests` (now `briefs` deliveries) for archive integrity. Current behavior: `deleteBriefConfig()` cascades to `automation_slots` via FK. Need to verify the FK from `digests`/brief deliveries to `briefs.id` is `ON DELETE` configured to either keep them (via SET NULL or no-cascade) or that we use a soft-delete field. **Surface as G1 if hard-cascade exists.**
- `generateBriefAction(briefConfigId)` server action — existing; used by Generate Now button. Charges credits via `deductCredits(CREDIT_COSTS.MANUAL_GENERATION)` (existing constant).

**Endpoints to deprecate (separate cleanup PR — out of scope here):**

- `POST /api/briefs/[id]/schedule` — redundant with PATCH `schedule` block. After Edit v2 lands, no UI callers. Flagged in Risk Assessment.

### Component Hierarchy

**Renames (per user emphasis):**

| Current path                                         | v2 path                                              | Reason     |
| ---------------------------------------------------- | ---------------------------------------------------- | ---------- |
| `src/app/(app)/brief/[id]/edit/EditWatchContent.tsx` | `src/app/(app)/brief/[id]/edit/EditBriefContent.tsx` | Vocabulary |

**Net-new components:**

| Component            | File                                          | Purpose                                                                                                                                                 |
| -------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PauseResumeButton`  | `src/components/watch/PauseResumeButton.tsx`  | Top-right toggle that PATCHes `is_active`. Renders "Pause" when active, "Resume" when paused. Shows loading state during PATCH. Emits toast via parent. |
| `DeleteBriefSection` | `src/components/watch/DeleteBriefSection.tsx` | "DANGER ZONE" block with Delete button + confirmation modal mentioning archive impact. Calls `DELETE /api/briefs/[id]`.                                 |
| `StatusPill`         | `src/components/watch/StatusPill.tsx`         | Tiny presentational component for "Active" / "Paused" badge per design §2.1. Reusable on Briefs page Zone 2.                                            |

**Reused components (NOT recreated):**

| Component           | Path                                                | Source                                                                                                                                                             |
| ------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `WatchForm`         | `src/components/watch/WatchForm.tsx`                | Modified by Create Brief v2 T4; Edit just consumes the new `deliverySlot` prop                                                                                     |
| `ScheduleToggle`    | `src/components/watch/ScheduleToggle.tsx`           | Created by Create Brief v2 T2                                                                                                                                      |
| `ManualModeNotice`  | `src/components/watch/ManualModeNotice.tsx`         | Created by Create Brief v2 T3                                                                                                                                      |
| `DeliveryDayPicker` | `src/components/shared/DeliveryDayPicker.tsx`       | Created by Onboarding v2 T3                                                                                                                                        |
| `GenerateNowButton` | `src/components/brief-config/GenerateNowButton.tsx` | **Already exists** — reused on Edit page. (Design plan listed this as "NEW" — corrected here to "REUSED".) Verify props are sufficient; otherwise minor extension. |

**Modified components:**

| Component                                   | File                                                 | Changes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EditBriefContent` (was `EditWatchContent`) | `src/app/(app)/brief/[id]/edit/EditBriefContent.tsx` | Drop `profileDefaults` prop; drop `dailySlotsUsed/Max` from `tierContext`; drop `currentCadence` prop in favor of `currentSchedule: { isScheduled, deliveryDayOfWeek, deliveryTimeSlot }` derived from brief row. Compose top-right cluster: `<GenerateNowButton briefId={...} disabled={creditsRemaining < 8} />` + `<PauseResumeButton brief={...} onChange={...} />`. Compose `<StatusPill isActive={brief.is_active} />`. Compose Delivery section identical to Create v2 (reuse `ScheduleToggle` / `DeliveryDayPicker` / `ManualModeNotice`). Compose `<DeleteBriefSection briefId={...} briefTitle={...} />`. Update `handleSave` to PATCH with the new `schedule` block instead of `cadence`. |
| `page.tsx`                                  | `src/app/(app)/brief/[id]/edit/page.tsx`             | Drop `industry, role, company_size, primary_market` from profile select (keep only `subscription_tier`). Drop `dailyCount` query. Add `creditsRemaining` query (via `getCreditBalance(userId)` from `credit-repository`). Pass `currentSchedule` derived from brief. Drop `profileDefaults` plumbing. Switch direct `supabase.from('profiles')` to `profileRepository.getProfile(userId)` (architectural compliance).                                                                                                                                                                                                                                                                                |
| `PATCH /api/briefs/[id]` route              | `src/app/api/briefs/[id]/route.ts`                   | Replace `cadence` block in `UpdateBriefSchema` with `schedule` block + legacy compat transform; replace cadence-based slot-management branch with the schedule-transition matrix above; add Free-tier guard + Resume slot-capacity guard. Drop daily slot path entirely.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `UpdateBriefSchema`                         | `src/app/api/briefs/[id]/route.ts` (inline)          | Move to `src/contracts/watch.ts` for reuse + add legacy `cadence` pre-transform                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

**Components NOT touched in this plan:**

- `src/components/brief-config/CadenceBadge.tsx` — render path removed by Briefs Page v4 (separate plan); file deletion deferred.
- `src/components/brief-config/SlotAssignmentDialog.tsx` — verify it's not referenced from Edit flow; if it is, surface as Gap Task to remove the call site.
- `src/components/brief-config/ConfirmDialog.tsx` — likely reused by `DeleteBriefSection`; verify.

**Component map summary table:**

| Component (path)                                     | Status         | Notes                                                               |
| ---------------------------------------------------- | -------------- | ------------------------------------------------------------------- |
| `src/app/(app)/brief/[id]/edit/EditBriefContent.tsx` | **RENAMED**    | from `EditWatchContent.tsx`; major modifications                    |
| `src/app/(app)/brief/[id]/edit/page.tsx`             | **MODIFIED**   | Drop profile reads, drop daily, add credits query                   |
| `src/app/api/briefs/[id]/route.ts` (PATCH handler)   | **MODIFIED**   | cadence → schedule block + transition matrix + Free guard           |
| `src/contracts/watch.ts` — `UpdateBriefSchema`       | **MODIFIED**   | Move from inline; add schedule block + legacy compat transform      |
| `src/components/watch/WatchForm.tsx`                 | **REUSED**     | Modified by Create Brief v2 T4; consumed here                       |
| `src/components/watch/ScheduleToggle.tsx`            | **REUSED**     | Created by Create Brief v2 T2                                       |
| `src/components/watch/ManualModeNotice.tsx`          | **REUSED**     | Created by Create Brief v2 T3                                       |
| `src/components/shared/DeliveryDayPicker.tsx`        | **REUSED**     | Created by Onboarding v2 T3                                         |
| `src/components/brief-config/GenerateNowButton.tsx`  | **REUSED**     | Already exists — design's "NEW" status is incorrect; verified reuse |
| `src/components/watch/PauseResumeButton.tsx`         | **NEW**        | Top-right toggle; PATCHes `is_active`                               |
| `src/components/watch/DeleteBriefSection.tsx`        | **NEW**        | Danger zone block + confirmation modal                              |
| `src/components/watch/StatusPill.tsx`                | **NEW**        | "Active" / "Paused" badge                                           |
| `src/app/api/briefs/[id]/schedule/route.ts`          | **DEPRECATED** | No UI callers after Edit v2; deletion in cleanup PR                 |
| `src/components/brief-config/CadenceBadge.tsx`       | **UNCHANGED**  | Render path removed by Briefs Page v4 plan; file deletion deferred  |

### State Management

- **Client state** (in `EditBriefContent`):
  - `formData` (existing — recipe fields)
  - `delivery: { isScheduled, deliveryDayOfWeek, deliveryTimeSlot }` — initialized from brief row; tracks user's edits before save
  - `isPaused: boolean` (mirror of `brief.is_active`) — updated optimistically on Pause/Resume click
  - `title`, `titleSource` (existing)
  - `error`, `successBanner` state (existing)
- **Server state**: brief row + slot row + tier limits + credits balance loaded server-side in `page.tsx`.
- **Caching**: none — Edit Brief is one-shot per submit.

### Repository & Actor Pattern Compliance

- **Reuses `BriefConfigRepository.update()`** (existing — no extension needed since the new fields `is_scheduled / delivery_day_of_week / delivery_time_slot` are part of the table type once onboarding-v2 T1 lands).
- **Reuses `automationSlotRepository.{assignSlot, removeSlot, getTrackerSlot, countSlotsByType}`** (existing).
- **Reuses `creditRepository.{deductCredits, getCreditBalance}`** (existing) via `generateBriefAction`.
- **Architectural drift in current `page.tsx`** (G1): direct `supabase.from('profiles').select(...)` — switch to repo method (same as Create Brief v2 G1 pattern).

---

## 3. Code Reuse Analysis

- **Existing components reused (no duplication):**
  - `WatchForm`, `ScheduleToggle`, `ManualModeNotice`, `DeliveryDayPicker`, `GenerateNowButton`, `ConfirmDialog`, `PageHeader`, `StickyBottomBar`, shadcn primitives
- **Existing patterns followed:**
  - Server-component data load + client-component interactivity (existing edit page pattern)
  - `handleSave` PATCH pattern (existing — just changes payload shape)
  - Title regeneration via `/regenerate-title` (existing — preserved)
  - Toast / inline error banner (existing)
  - Sticky mobile bar via `useStickyBar` (existing)
- **Existing services reused:**
  - `generateBriefAction` for "Generate now"
  - `deductCredits` (called inside `generateBriefAction`)
  - `getCreditBalance` for the disabled-state guard on Generate Now
- **Existing repositories reused:**
  - `brief-config-repository` (`findById`, `update`, `deleteBriefConfig`)
  - `automation-slot-repository` (4 functions used)
  - `profile-repository` (only `getProfile`/`getOrCreate` for tier; demographic columns no longer read)
  - `credit-repository` (`getCreditBalance`)
- **Shared infrastructure created here, available to others:**
  - `PauseResumeButton` — usable from Briefs page Zone 2 inline pause action (Briefs v4 plan can adopt)
  - `DeleteBriefSection` confirmation modal — pattern reusable
  - `StatusPill` — reusable on Briefs Zone 2 cards
- **What's net-new (this plan only):**
  - 3 small components (`PauseResumeButton`, `DeleteBriefSection`, `StatusPill`)
  - PATCH route refactor (modify, not new file)
  - Schema extraction to `src/contracts/watch.ts`

---

## 4. Database Performance Assessment

- **No new queries.** PATCH still does: 1 SELECT (brief), 1 SELECT (existing slot), 0–1 SELECT (slot count for transition validation), 0–1 INSERT/DELETE on `automation_slots`, 1 UPDATE on `briefs`. Same shape as today.
- **Removed query:** `countSlotsByType('daily')` on the page load — net 1 fewer query per Edit Brief page render.
- **New query (page load):** `getCreditBalance(userId)` — `O(1)` lookup on `credit_ledger` (or wherever balance is stored). Already used elsewhere; no new index needed.
- **Cost estimate:** **Low** for all paths. Net **lower** than v1 page load.

---

## 5. Workstream Breakdown

### Delta Tasks (Implementing v2 Changes)

**Task ID**: T1
**Title**: Move `UpdateBriefSchema` to `src/contracts/watch.ts` + add `schedule` block + legacy `cadence` compat transform (Change #1)
**Description**:

- Extract `UpdateBriefSchema` from inline definition in `src/app/api/briefs/[id]/route.ts` into `src/contracts/watch.ts` so it sits next to `CreateWatchRequestSchema` (refactored by Create Brief v2 T1).
- Replace `cadence: z.enum(["daily", "weekly", "manual"]).optional()` with `schedule: z.object({...}).optional()` block (same shape as Create Brief v2 T1).
- Add a Zod `preprocess` (or top-level `transform`) that detects legacy `cadence` field and translates it to `schedule`:
  - `'daily'` → throw a Zod issue with message "Daily cadence retired. Use schedule block." (yields 400)
  - `'weekly'` → `schedule: { isScheduled: true, deliveryDayOfWeek: undefined, deliveryTimeSlot: undefined }` — the route handler later fills in defaults from the existing brief row (`brief.delivery_day_of_week ?? 1`, `brief.delivery_time_slot ?? 'morning'`)
  - `'manual'` → `schedule: { isScheduled: false }`
- Log Sentry deprecation warning when legacy `cadence` is used; remove transform in v3.2.
- Add unit tests: valid scheduled, valid unscheduled, day-only update (Edit-specific case where `is_active` toggles without touching `schedule`), legacy `cadence: 'weekly'` translation, legacy `cadence: 'daily'` rejection.
  **Dependencies**: Coordinates with Create Brief v2 T1 (same file). Order: ship Create Brief v2 T1 first, then this task extends.
  **Estimated Complexity**: Small
  **Files**:
  - `src/contracts/watch.ts` (extend)
  - `src/contracts/__tests__/watch.test.ts` (extend)
    **Verification**: Unit tests pass; legacy `cadence: 'weekly'` translates correctly; `cadence: 'daily'` returns 400.

---

**Task ID**: T2
**Title**: Refactor PATCH `/api/briefs/[id]` slot-transition logic (Change #1)
**Description**:

- Switch validation to imported `UpdateBriefSchema` from `src/contracts/watch.ts` (T1).
- Replace the `if (cadence !== undefined)` slot-management block with a transition matrix:

  ```ts
  if (schedule !== undefined) {
    const wasScheduled = brief.is_scheduled;
    const willBeScheduled = schedule.isScheduled;
    const existingSlot = await getTrackerSlot(supabase, id);

    if (!wasScheduled && willBeScheduled) {
      // Free-tier guard
      if (tier === 'free') return 403 SCHEDULE_NOT_ALLOWED;
      // Slot capacity guard
      const count = await countSlotsByType(supabase, userId, 'weekly');
      if (!canAssignSlot(tier, 'weekly', count)) return 403 SLOT_LIMIT_EXCEEDED;
      try {
        await assignSlot(supabase, userId, id, 'weekly');
      } catch (err) {
        // Fall back to unscheduled + warning (existing pattern)
        slotAssignmentFailed = true;
      }
    } else if (wasScheduled && !willBeScheduled) {
      if (existingSlot) await removeSlot(supabase, existingSlot.id);
    }
    // wasScheduled && willBeScheduled with day/time change: no slot ops
    // !wasScheduled && !willBeScheduled: no slot ops

    // Build update object with the new fields
    if (!slotAssignmentFailed) {
      updates.is_scheduled = willBeScheduled;
      updates.delivery_day_of_week = willBeScheduled ? schedule.deliveryDayOfWeek : null;
      updates.delivery_time_slot = willBeScheduled ? schedule.deliveryTimeSlot : null;
      updates.generation_cadence = willBeScheduled ? 'weekly' : null;
    } else {
      // Force unscheduled state on slot failure
      updates.is_scheduled = false;
      updates.delivery_day_of_week = null;
      updates.delivery_time_slot = null;
      updates.generation_cadence = null;
    }
  }
  ```

- **Resume guard:** when `is_active` flips `false → true` AND brief is `is_scheduled = TRUE`:
  - Verify brief still has its weekly slot (`getTrackerSlot`); if missing AND user is at cap, return 403 `RESUME_BLOCKED_NO_SLOTS` with message per design §3.
  - If slot present, allow.
  - If slot missing AND capacity available: `assignSlot()` to re-attach (defensive).
- Drop daily slot path entirely from this route.
- Keep existing slot-assignment-failed fallback pattern.
- Update integration tests for all 5 transition cases + Free-tier guard + Resume guard.
  **Dependencies**: Requires T1 (schema in contracts file); coordinates with Onboarding v2 T1 (schema columns must exist).
  **Estimated Complexity**: Large
  **Files**:
  - `src/app/api/briefs/[id]/route.ts` (modify)
  - `src/app/api/briefs/[id]/__tests__/route.test.ts` (extend)
    **Verification**: All 5 transition integration tests pass; Free guard test passes; Resume guard test passes; no daily slot logic remains.

---

**Task ID**: T3
**Title**: Create `PauseResumeButton` component (Change #2)
**Description**:

- Create `src/components/watch/PauseResumeButton.tsx`.
- Props: `{ briefId: string; isActive: boolean; onChange: (newIsActive: boolean) => void; disabled?: boolean }`.
- Render: `Button variant="outline" size="sm"` with label "Pause" (when active) / "Resume" (when paused).
- On click: PATCH `/api/briefs/{briefId}` with `{ is_active: !isActive }`.
- During request: button shows loading state + disabled.
- On success: call `onChange(newIsActive)` so parent updates local state + emits toast.
- On 403 RESUME_BLOCKED_NO_SLOTS: surface error to caller via callback or thrown error.
- `data-testid="pause-resume-button-loaded"` plus `data-state="paused" | "active"` for E2E.
- Unit test: renders correct label per state; click fires PATCH; 403 handled; loading disables button.
  **Dependencies**: Requires T2 (PATCH route accepts `is_active` toggle independently — already does)
  **Estimated Complexity**: Small
  **Files**:
  - `src/components/watch/PauseResumeButton.tsx` (create)
  - `src/components/watch/__tests__/PauseResumeButton.test.tsx` (create)
    **Verification**: Unit tests pass; manual smoke confirms toggle behavior + correct label.

---

**Task ID**: T4
**Title**: Create `StatusPill` component (Change #2 supporting)
**Description**:

- Create `src/components/watch/StatusPill.tsx`.
- Props: `{ isActive: boolean; size?: 'sm' | 'md' }`.
- Render: pill with "Active" (green: `bg-green-500/10 text-green-700`) or "Paused" (amber: `bg-amber-500/10 text-amber-700`) per design §2.1.
- Pure presentational, no data fetching.
- `data-testid="status-pill"` with `data-state="active" | "paused"`.
- Unit test: snapshot for both states.
  **Dependencies**: None (parallel-safe)
  **Estimated Complexity**: Small
  **Files**:
  - `src/components/watch/StatusPill.tsx` (create)
  - `src/components/watch/__tests__/StatusPill.test.tsx` (create)
    **Verification**: Unit tests pass; visual review against design.

---

**Task ID**: T5
**Title**: Create `DeleteBriefSection` component with archive-aware confirmation modal (Change #3)
**Description**:

- Create `src/components/watch/DeleteBriefSection.tsx`.
- Props: `{ briefId: string; briefTitle: string; onDeleted: () => void }`.
- Render:
  - "DANGER ZONE" section header (`text-sm font-semibold text-destructive uppercase tracking-wider`)
  - Delete button (`Button variant="destructive" size="sm"` — "Delete this brief")
  - Confirmation modal triggered on click — uses shadcn `AlertDialog` (or existing `ConfirmDialog`):
    ```
    Heading: Delete "{briefTitle}"?
    Body:    This brief will stop generating new deliveries.
             Past briefs from this brief stay in your archive.
    Buttons: [Cancel] [Delete brief]
    ```
- On confirm: `DELETE /api/briefs/{briefId}`. On success: emit toast via parent + call `onDeleted` (parent navigates back to `/briefs`).
- `data-testid="delete-brief-section-loaded"` + `delete-brief-modal-loaded`.
- Unit test: render; click opens modal; confirm fires DELETE; modal closes on Cancel.
  **Dependencies**: None (parallel-safe — just consumes existing DELETE endpoint)
  **Estimated Complexity**: Small
  **Files**:
  - `src/components/watch/DeleteBriefSection.tsx` (create)
  - `src/components/watch/__tests__/DeleteBriefSection.test.tsx` (create)
    **Verification**: Unit tests pass; archive-impact copy renders verbatim per design.

---

**Task ID**: T6
**Title**: Wire `GenerateNowButton` into Edit page with credit gating (Change #4)
**Description**:

- Inspect existing `src/components/brief-config/GenerateNowButton.tsx` props. If it accepts `briefId` + `disabled` + emits success/failure callbacks, just import and use. If not, extend its props to support these inputs.
- Edit page composes:
  ```tsx
  <GenerateNowButton
    briefId={brief.id}
    disabled={creditsRemaining < CREDIT_COSTS.MANUAL_GENERATION}
    onGenerated={(newDigestId) => router.push(`/brief/${newDigestId}`)}
  />
  ```
- Confirmation modal copy (verify exists; if not, add):
  ```
  Generate this brief now? Costs 8 credits. Your scheduled delivery is unaffected.
  [Cancel] [Generate]
  ```
- Disabled tooltip when `creditsRemaining < 8`: "Not enough credits. Add a credit pack or upgrade." (per design §2.5)
- Polling state already handled by existing component — verify; otherwise extend.
- If component requires non-trivial extension, add a small wrapper `EditPageGenerateNow.tsx` rather than modifying the shared component (to avoid breaking other consumers).
  **Dependencies**: None (parallel-safe — existing component)
  **Estimated Complexity**: Small (assuming reuse) / Medium (if extension needed)
  **Files**:
  - `src/components/brief-config/GenerateNowButton.tsx` (verify; possibly extend)
  - `src/components/brief-config/__tests__/GenerateNowButton.test.tsx` (extend if extended)
    **Verification**: Click on Edit page fires `generateBriefAction`; success navigates to new `/brief/[id]`; insufficient credits disables button + tooltip shown.

---

**Task ID**: T7
**Title**: Rename + refactor `EditWatchContent` → `EditBriefContent` and compose new structure (Changes #1, #2, #3, #4, #5)
**Description**:

- Rename file: `src/app/(app)/brief/[id]/edit/EditWatchContent.tsx` → `EditBriefContent.tsx`.
- Rename exported function: `EditWatchContent` → `EditBriefContent`.
- Update import in `page.tsx` (T9 sequencing).
- **Drop `profileDefaults` prop** (no longer plumbed; `extractInitialValues` simplified to read from brief settings only).
- **Drop `dailySlotsUsed / dailySlotsMax` from `tierContext`**.
- **Drop `currentCadence` prop** in favor of `currentSchedule: { isScheduled, deliveryDayOfWeek, deliveryTimeSlot }` derived from the brief row at the page level.
- **Add `creditsRemaining: number` prop** (passed from `page.tsx`).
- **State changes:**
  - `delivery` state initialized from `currentSchedule`.
  - `isActive` state initialized from `brief.is_active` (mirror of server).
- **Header restructure** (per design §2.1):
  - PageHeader retained for top-level back nav, but title row gets a right cluster:
    - `<GenerateNowButton briefId={...} disabled={creditsRemaining < 8} onGenerated={...} />`
    - `<PauseResumeButton briefId={...} isActive={isActive} onChange={(next) => { setIsActive(next); toast(next ? "Brief resumed." : "Brief paused."); }} />`
  - Subtitle row: `<StatusPill isActive={isActive} />` + brief title + "Last delivered {AbsoluteDate}" (compute from latest delivery; pass as prop from `page.tsx`).
- **Recipe section**: unchanged WatchForm composition — but now passes `deliverySlot` prop (no longer `showCadencePicker`).
- **Compose `deliverySlot` for `WatchForm`** (mirror Create Brief v2 T6 logic):
  - Free → `<ManualModeNotice variant="free" />`
  - Paid + at cap AND not currently scheduled → `<ManualModeNotice variant="out-of-slots" slotsMax={...} />`
  - Otherwise → `ScheduleToggle` + `DeliveryDayPicker` (when toggle ON) + manual-hint (when toggle OFF)
- **Toggle-OFF confirmation** (Edit-specific, per design §2.3):
  - When user clicks ScheduleToggle from ON→OFF AND brief is currently `is_scheduled = TRUE`: show inline confirmation (alert dialog): "Turn off scheduling? This brief becomes manual-only. Past delivered briefs stay in your archive." [Confirm] [Cancel]. Only if Confirm, update local `delivery.isScheduled = false`. (Save isn't sent until user clicks "Save changes".)
- **Compose Danger Zone**: `<DeleteBriefSection briefId={brief.id} briefTitle={brief.title} onDeleted={() => router.push('/briefs')} />`.
- **Update `handleSave`**:
  - Replace `cadence: formData.cadence ?? currentCadence` with `schedule: { isScheduled: delivery.isScheduled, deliveryDayOfWeek: delivery.isScheduled ? delivery.deliveryDayOfWeek : undefined, deliveryTimeSlot: delivery.isScheduled ? delivery.deliveryTimeSlot : undefined }`.
  - On 200 with `warning`: show warning toast.
  - On 403 SLOT_LIMIT_EXCEEDED: show "All weekly slots are in use." inline + Manage briefs link.
- **Update `data-testid`s:**
  - Container: `editbrief-loaded` (was `edit-watch-loaded`).
  - Save success banner: `editbrief-save-success`.
- **Vocabulary sweep within file** as part of T11.
  **Dependencies**: Requires T1, T2, T3, T4, T5, T6.
  **Estimated Complexity**: Large
  **Files**:
  - `src/app/(app)/brief/[id]/edit/EditBriefContent.tsx` (rename + heavy modify)
  - `src/app/(app)/brief/[id]/edit/__tests__/EditBriefContent.test.tsx` (rename + update)
    **Verification**: `pnpm tsc --noEmit` passes; renders correctly across Free / paid-with-slots / paid-out-of-slots / paused states.

---

**Task ID**: T8
**Title**: Update `page.tsx` server component (Changes #1, #4)
**Description**:

- In `src/app/(app)/brief/[id]/edit/page.tsx`:
  - Drop demographic columns from profile select — keep only `subscription_tier`.
  - Drop `dailyCount` query.
  - Add `creditsRemaining` query: `getCreditBalance(supabase, userId)` from `credit-repository`.
  - Add `lastDeliveredAt` query: `briefOutputRepo.findLatestByConfigId(supabase, brief.id)?.created_at` (or equivalent; verify repo method exists).
  - Compute `currentSchedule = { isScheduled: brief.is_scheduled ?? false, deliveryDayOfWeek: brief.delivery_day_of_week ?? undefined, deliveryTimeSlot: brief.delivery_time_slot ?? undefined }`.
  - Drop `profileDefaults` from `EditBriefContent` call site.
  - Drop `currentCadence` derivation (from slot.slot_type) — replaced by `currentSchedule`.
  - Switch direct `supabase.from('profiles').select(...)` to `profileRepository.getProfile(userId)` for repo pattern compliance.
  - Add page metadata title: "Edit brief".
  - Keep owner-check (existing — preserved).
    **Dependencies**: Requires T7 (renamed component exists)
    **Estimated Complexity**: Medium
    **Files**:
  - `src/app/(app)/brief/[id]/edit/page.tsx` (modify)
  - `src/lib/db/repositories/brief-output-repository.ts` (verify or extend with `findLatestByConfigId`)
    **Verification**: Page loads with all needed data; no `industry/role/...` reads in network panel; `creditsRemaining` populated.

---

**Task ID**: T9
**Title**: Verify cron pause behavior — `is_active=false` skips brief (Change #2 supporting)
**Description**:

- Inspect `src/inngest/functions/weekly-cron.ts`:
  - Confirm SELECT query filters by `is_active = TRUE`.
  - If not, surface as Gap Task G1 (add the filter).
- **Conditional inspect of `daily-cron.ts`** — only if the file still exists at the time this task runs. Daily cron is being deprecated by the Weekly Email plan (T10) and deleted 48h post-launch. If `daily-cron.ts` is already gone, skip its inspection and move on; do not block on it. If still present, apply the same `is_active = TRUE` check.
- Add an integration test (or extend existing) for the cron query asserting:
  - Active brief at the right delivery day/time → included
  - Paused brief at the right delivery day/time → excluded
- This is a **verification task**, not necessarily a code change. If verified clean, mark complete; if not, G1 captures the fix.
  **Dependencies**: None (parallel-safe). **Cross-plan note:** the daily-cron portion is gated on whether Weekly Email plan T10 has already executed deletion — see Weekly Email plan §T10 for ownership.
  **Estimated Complexity**: Small
  **Files**:
  - `src/inngest/functions/weekly-cron.ts` (inspect)
  - `src/inngest/functions/__tests__/weekly-cron.test.ts` (extend)
    **Verification**: Test asserts paused brief skipped; if grep shows `WHERE is_active = TRUE` already present, no code change needed. Daily-cron file presence is **not** required for this task to pass.

---

**Task ID**: T10
**Title**: Verify DELETE archive preservation — past `digests` rows survive brief deletion (Change #3)
**Description**:

- Inspect FK constraint from `digests` (or current brief-deliveries table) → `briefs.id`.
- Run `\d+ digests` in supabase or check migration files for the FK definition.
- Required behavior: `ON DELETE SET NULL` on `digests.brief_config_id` (or equivalent) so that deleting a brief preserves the delivery record but de-associates it.
- If currently `ON DELETE CASCADE`: surface as Gap Task G2 — needs migration to change to `SET NULL` (or introduce a soft-delete `briefs.deleted_at` column).
- Add an integration test creating a brief + delivery, deleting the brief, and asserting the delivery row still exists.
  **Dependencies**: None (parallel-safe)
  **Estimated Complexity**: Small (verification) / Medium (if Gap)
  **Files**:
  - Migration files (read)
  - `src/app/api/briefs/[id]/__tests__/route.test.ts` (extend)
    **Verification**: Test asserts delivery row survives brief deletion. If FK is CASCADE, G2 is created.

---

**Task ID**: T11
**Title**: Vocabulary sweep across Edit Brief surface (Change #5)
**Description**:

- `grep -rn '\bwatch\b\|\btracker\b\|\bdigest\b\|\bdevelopment\b' src/app/\(app\)/brief/\[id\]/edit src/components/watch` (case-insensitive on user-facing strings only)
- Replace per nomenclature table.
- **Internal identifiers retained** per CLAUDE.md (URL `/brief/[id]/edit`, form id `watch-edit-form`, file paths in `src/components/watch/`).
- Banned strings:
  - "Daily" / "Weekly" / "Manual" cadence picker terms
  - "Cadence" / "Frequency" / "How often"
  - "tracker" / "watch" (count noun)
    **Dependencies**: After T7
    **Estimated Complexity**: Small
    **Files**: All Edit-Brief-touching files
    **Verification**: Grep returns zero hits in user-facing strings.

---

**Task ID**: T12
**Title**: E2E tests — Edit Brief v2 happy paths via `/write-e2e` skill
**Description**:

```
E2E Test Task — invoke /write-e2e skill
Description: Edit Brief v2 — schedule transitions, pause/resume, generate-now, delete
Flows to cover (from docs/design/ux/user-flow-map.md):
  - F-edit-brief-schedule-day-change (paid, scheduled brief, change Tue→Thu, save → toast says "Next delivery: Thursday")
  - F-edit-brief-toggle-off-schedule (paid, scheduled → unscheduled, confirm modal appears, save → slot released)
  - F-edit-brief-toggle-on-schedule (paid, unscheduled → scheduled, slot capacity available, save → slot assigned)
  - F-edit-brief-toggle-on-blocked (paid, at slot cap, try to schedule → 403 surfaces inline error)
  - F-edit-brief-pause (active brief, click Pause → toast "Brief paused.", status pill flips to Paused)
  - F-edit-brief-resume (paused brief, click Resume → toast "Brief resumed.", status pill flips to Active)
  - F-edit-brief-generate-now-success (sufficient credits, click Generate now, confirm → polls, navigates to new /brief/[id])
  - F-edit-brief-generate-now-disabled (insufficient credits → button disabled with tooltip)
  - F-edit-brief-delete (click Delete → modal with archive copy → confirm → /briefs page; archive entries persist verified via db fixture)
User types: paid (Pro tier with slots), paid (Pro tier maxed out), free
Gold standard pattern: data-testid + waitForComponentLoad
```

Required `data-testid`:

- `editbrief-loading` / `editbrief-loaded` / `editbrief-error`
- `pause-resume-button-loaded` (with `data-state`)
- `status-pill` (with `data-state`)
- `delete-brief-section-loaded` / `delete-brief-modal-loaded`
- `generate-now-button-loaded` (existing — verify) / `generate-now-confirm-modal-loaded`
- `schedule-toggle-loaded` / `delivery-day-picker-loaded` / `manual-mode-notice-loaded` (from create-brief-v2)

Test must NOT:

- Reference `cadence` field
- Reference `profileDefaults`
- Use `networkidle` or `waitForTimeout`

DB verification (via `db` fixture):

- After schedule transitions, brief row has correct `is_scheduled / delivery_day_of_week / delivery_time_slot`
- After Pause, `is_active = FALSE`
- After Delete, `briefs` row gone but past `digests` rows survive
  **Dependencies**: After T7 + T8 (UI complete) + T9 + T10 (verifications) — runs before merging
  **Estimated Complexity**: Large
  **Files**:
  - `e2e/edit-brief-v2.spec.ts` (create)
    **Verification**: `pnpm test:e2e` passes locally and in CI; covers all 9 flows.

---

### Gap Tasks (conditional, surfaced from T9/T10/T8 verifications)

**Task ID**: G1 _(conditional — only if T9 finds cron doesn't filter by `is_active`)_
**Title**: Add `is_active = TRUE` filter to weekly cron query
**Description**: Add `.eq('is_active', true)` to the weekly-cron brief selection. Add unit test asserting paused briefs are excluded from generation.
**Dependencies**: Triggered by T9 finding
**Estimated Complexity**: Small
**Files**: `src/inngest/functions/weekly-cron.ts` (+ tests)
**Verification**: Paused brief at scheduled delivery time is not included in cron run.

---

**Task ID**: G2 _(conditional — only if T10 finds delete cascades destroy archive)_
**Title**: Migration — change `digests.brief_config_id` FK to `ON DELETE SET NULL` (or introduce `briefs.deleted_at` soft-delete)
**Description**:

- **Option A** (recommended): Migration to alter the FK constraint:
  ```sql
  ALTER TABLE digests
    DROP CONSTRAINT digests_brief_config_id_fkey,
    ADD CONSTRAINT digests_brief_config_id_fkey
      FOREIGN KEY (brief_config_id) REFERENCES briefs(id) ON DELETE SET NULL;
  ```
- **Option B**: add `briefs.deleted_at TIMESTAMPTZ NULL` column; modify DELETE handler to soft-delete; modify `findById` / list queries to filter `WHERE deleted_at IS NULL`.
- Choice depends on UX: Option A is simpler but loses the brief title on archive entries. Option B preserves everything but is invasive. **Recommend Option A** — Briefs Page v4's archive section already needs to handle "config deleted" state.
  **Dependencies**: Triggered by T10 finding
  **Estimated Complexity**: Medium
  **Files**:
  - `supabase/migrations/{timestamp}_brief_delete_archive_preservation.sql` (new)
  - DELETE handler test (extend)
    **Verification**: Past delivery rows persist after brief deletion; archive page renders them with placeholder for missing config.

---

**Task ID**: G3 _(conditional — only if `page.tsx` direct `supabase.from('profiles')` not absorbed into T8)_
**Title**: Route `page.tsx` through `profile-repository`
**Description**: Same as Create Brief v2 G1 — replace direct Supabase reads with repo method. Likely absorbed into T8.
**Dependencies**: Coordinates with T8
**Estimated Complexity**: Small
**Files**: `src/app/(app)/brief/[id]/edit/page.tsx`
**Verification**: No direct `supabase.from('profiles')` in page; repo method used.

---

### Dependency Graph

```
T1 (schema move) ──→ T2 (PATCH refactor)
T3 (PauseResume) ──┐
T4 (StatusPill) ───┤
T5 (DeleteSection) ┼→ T7 (EditBriefContent rename + compose) → T8 (page.tsx) → T11 (vocab sweep) → T12 (E2E)
T6 (GenerateNow wiring) ──┘
T9 (cron pause verify) ──→ G1 (if needed)
T10 (DELETE archive verify) ──→ G2 (if needed)
G3 absorbed into T8
```

**Critical path:** T1 → T2 → T7 → T8 → T11 → T12.
**Parallel lanes:** T3, T4, T5, T6 alongside T1/T2; T9, T10 in parallel with everything.
**Inheritance:** Onboarding v2 T1, T3 + Create Brief v2 T1, T2, T3, T4 must land before this plan can ship.

---

## 6. Testing Strategy

### Unit Tests (Jest)

- `UpdateBriefSchema` (T1) — valid scheduled/unscheduled/legacy-cadence cases.
- PATCH route (T2) — 5 transition cases + Free guard + Resume guard + slot-failure fallback.
- `PauseResumeButton` (T3) — label per state, click behavior, loading/disabled, 403 handling.
- `StatusPill` (T4) — both states render correctly.
- `DeleteBriefSection` (T5) — modal flow, confirm/cancel, copy verbatim.
- `GenerateNowButton` (T6) — verify or extend existing tests for credit gating + tooltip.
- `EditBriefContent` (T7) — composition per tier; state transitions; toggle-OFF confirmation modal; handleSave payload shape.
- `next-delivery` utility (already in Create Brief v2 T7) — reused.

**Coverage target:** >85% on new/modified code.

### E2E Tests (Playwright) — REQUIRED via `/write-e2e` skill

See T12 — 9 flows covering all delta surfaces.

**Test data:**

- `authenticatedUser` fixture extended for: Pro with available slots, Pro at cap, Pro paused brief, Free user.
- `db` fixture verifies brief row state, slot row state, archive preservation post-delete.

**Cleanup:**

- Test users + briefs + deliveries cleaned up via existing fixture teardown.

---

## 7. Migration & Rollout Plan

### Database Migrations

- **None in this plan** unless T10 finds the cascade gap → G2 migration.
- All schema delta inherited from onboarding-v2 T1.

### API Backward Compatibility

- **PATCH `/api/briefs/[id]`** legacy `cadence` field accepted via T1 transform for one release cycle.
- **Soft deprecation of `POST /api/briefs/[id]/schedule`**: leave endpoint live (no UI callers after this plan); flag for removal in cleanup PR (separate). Add Sentry deprecation log.

### Feature Flags

- **None required.** UI swap is launch-day; backward-compat layer absorbs API risk.
- Optional `edit_brief_v2_enabled` PostHog flag for staged rollout — recommend skip unless monitoring shows unexpected issues.

### Deployment Steps

1. **Hard prerequisites land first** (in order): Onboarding v2 T1 (schema) → Onboarding v2 T3 (DeliveryDayPicker) → Create Brief v2 T1 (Zod) → Create Brief v2 T2/T3 (shared components) → Create Brief v2 T4 (WatchForm refactor).
2. **This plan ships** as a single PR (or coordinated stack of T1→T11) — the components T3/T4/T5/T6 can land first as small isolated PRs to reduce review surface.
3. **T12 E2E** in CI; block merge on failure.
4. **Post-deploy smoke**: open an existing scheduled brief, change delivery day, save → verify cron picks it up next week (or via the dev `send-test-email` route).
5. **Cleanup PR (separate)**: delete `POST /api/briefs/[id]/schedule` endpoint + `CadenceBadge.tsx` (after Briefs Page v4 lands).

### Rollback Plan

- **API:** revert PR — `cadence` field accepted again; new fields stay nullable so old rows are valid.
- **UI:** revert PR — `EditWatchContent` restored.
- **DB:** no migrations to roll back (unless G2 shipped — its migration is reversible via opposite ALTER).

---

## 8. Risk Assessment

| Risk                                                                                          | Severity | Mitigation                                                                                                                                                       |
| --------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hard prerequisites (onboarding v2 + create brief v2) not yet landed when this plan's PR opens | High     | Stack PRs explicitly; block merge until prerequisites are in `main`.                                                                                             |
| `is_active=false` doesn't actually skip brief in cron (T9 finds gap)                          | High     | T9 is upfront verification; G1 is the conditional fix. Until verified, treat pause as broken in user-facing copy if necessary.                                   |
| DELETE cascade destroys archive (T10 finds gap)                                               | High     | T10 is upfront verification; G2 migration available. Until verified, suppress the design's "Past briefs from this brief stay in your archive" microcopy.         |
| Slot-transition matrix has bugs (e.g., dropped slot during day-only update)                   | High     | T2 has 5 explicit test cases for the matrix. Manual smoke covers all transitions.                                                                                |
| Pause/Resume can lose slot during long pause if user adds other briefs                        | Medium   | Resume guard in T2 returns 403 RESUME_BLOCKED_NO_SLOTS with clear copy + Manage Briefs CTA. Slot is normally retained on pause (no removal); guard is defensive. |
| `GenerateNowButton` props may not match Edit page needs → component coupling                  | Low      | T6 verifies first; only extend if necessary. Otherwise wrap in `EditPageGenerateNow.tsx`.                                                                        |
| Toggle-OFF confirmation modal interrupts scrolling on mobile                                  | Low      | shadcn `AlertDialog` handles mobile correctly; visual review during T7.                                                                                          |
| `creditsRemaining` query adds page-load latency                                               | Low      | `getCreditBalance` is `O(1)` — already optimized; included in `Promise.all` parallel fetch.                                                                      |
| Standalone `POST /schedule` endpoint left in repo unused                                      | Low      | Flagged for cleanup PR. Sentry deprecation log added in T2 if any caller surfaces.                                                                               |
| Vocabulary sweep misses strings in `EditBriefContent` (large file with many labels)           | Low      | T11 grep + manual review.                                                                                                                                        |

---

## 9. Verification Checklist

**Code Quality**

- [ ] `pnpm tsc --noEmit` passes
- [ ] `pnpm build` succeeds
- [ ] `pnpm lint` clean
- [ ] No `any` types in new/modified code
- [ ] `page.tsx` uses repository pattern (no direct `supabase.from(...)` for tables with repos)
- [ ] PATCH handler uses `getActor()` for actor context (existing — preserved)

**Schema & Data**

- [ ] No new columns introduced by this plan (consumes onboarding-v2 T1 + reuses `is_active`)
- [ ] Edited briefs persist `is_scheduled`, `delivery_day_of_week`, `delivery_time_slot` correctly across all 5 transition cases
- [ ] Pause persists `is_active=false`; brief retains slot + delivery_day/time during pause
- [ ] Resume flips `is_active=true`; cron re-includes brief
- [ ] Delete preserves past delivery rows (verified by T10)

**v2 Design Compliance**

- [ ] No `CadencePicker` rendered anywhere on `/brief/[id]/edit`
- [ ] No "Daily / Weekly / Manual" picker UI; no "Cadence" / "Frequency" copy
- [ ] No JTBD picker rendered (intentional — never built)
- [ ] No profile demographic prefill in form (Industry / Geography start empty unless user picks)
- [ ] Header right cluster shows: GenerateNowButton + PauseResumeButton (correct labels per state)
- [ ] StatusPill renders Active / Paused per `is_active`
- [ ] Subtitle row shows brief title + last delivery absolute date
- [ ] Delivery section identical to Create Brief v2 across tier states
- [ ] Toggle-OFF (when currently scheduled) shows confirmation modal with archive-aware copy
- [ ] Toggle-ON when at slot cap blocks with inline error + Manage / Upgrade CTAs
- [ ] DANGER ZONE block + Delete confirmation modal mention "Past briefs from this brief stay in your archive."
- [ ] Generate Now button disabled with tooltip when `credits < 8`
- [ ] Generate Now confirmation modal shows "Costs 8 credits. Your scheduled delivery is unaffected."
- [ ] Save toast shows "Changes saved. Next delivery: [Day] at [Time]." (scheduled) or "Changes saved." (manual)
- [ ] Pause toast: "Brief paused. No more deliveries until you resume."
- [ ] Resume toast: "Brief resumed. Next delivery: [Day] at [Time]."

**Rename verification (per user emphasis)**

- [ ] `EditWatchContent.tsx` renamed to `EditBriefContent.tsx` (and exported function renamed)
- [ ] `EditWatchContent.test.tsx` renamed
- [ ] `PauseResumeButton.tsx` exists at `src/components/watch/`
- [ ] `DeleteBriefSection.tsx` exists at `src/components/watch/`
- [ ] `StatusPill.tsx` exists at `src/components/watch/`
- [ ] `GenerateNowButton.tsx` reused from `src/components/brief-config/` (NOT duplicated in `src/components/watch/`)
- [ ] `ScheduleToggle.tsx`, `ManualModeNotice.tsx`, `DeliveryDayPicker.tsx` reused from prior plans
- [ ] `WatchForm.tsx` retained at current path (consistent with Create Brief v2)
- [ ] No new copies of `CadencePicker`-style logic anywhere

**API**

- [ ] `PATCH /api/briefs/[id]` accepts new `schedule` block
- [ ] Legacy `cadence: 'weekly'` translated correctly (preserves existing day/time)
- [ ] Legacy `cadence: 'daily'` rejected with 400
- [ ] Free tier sending `isScheduled: true` → 403 SCHEDULE_NOT_ALLOWED
- [ ] At-cap user sending `isScheduled: true` → 403 SLOT_LIMIT_EXCEEDED
- [ ] Resume of slot-less paused brief at cap → 403 RESUME_BLOCKED_NO_SLOTS
- [ ] Slot assignment failure → 200 with warning + `is_scheduled=false` (existing fallback)
- [ ] DELETE preserves past delivery rows (verified)

**Cron**

- [ ] Weekly cron filters `WHERE is_active = TRUE` (verified by T9 or fixed by G1)
- [ ] Test asserts paused brief excluded from generation

**E2E**

- [ ] All 9 flow tests pass
- [ ] Tests use `data-testid` + `waitForComponentLoad`
- [ ] No `networkidle` or `waitForTimeout`
- [ ] DB verification of brief state + archive preservation

**Vocabulary**

- [ ] No "tracker" / "watch" / "digest" / "development" in user-facing strings
- [ ] No "Daily / Weekly / Manual" cadence terms
- [ ] No "Cadence / Frequency / How often" in any copy
- [ ] Internal identifiers retained per CLAUDE.md (URL `/brief/[id]/edit`, form id `watch-edit-form`)

**Cross-plan consistency**

- [ ] `schedule` block shape matches Create Brief v2 T1 exactly (same Zod schema)
- [ ] `DeliveryDayPicker` props match Onboarding v2 T3 signature
- [ ] `ScheduleToggle` and `ManualModeNotice` imported from Create Brief v2 paths (no duplicates)
- [ ] `GenerateNowButton` reused from `src/components/brief-config/`

**Done-criteria from alignment-tasks §6**

- [ ] Doc references `core-design-philosophy.md` as source
- [ ] No "daily / real-time / live / alert / dashboard" framing
- [ ] Implemented page passes browser review on Free / paid-with-slots / paid-out-of-slots / paused / unscheduled brief states

---

## Summary

**12 Delta Tasks + 3 conditional Gap Tasks** implementing v2 Edit Brief (delivery section + Pause/Resume + Generate Now + Delete with archive preservation):

- T1: Move `UpdateBriefSchema` to contracts file + add schedule block + legacy cadence transform
- T2: PATCH route refactor — schedule transition matrix + Free guard + Resume guard + drop daily branch
- T3: `PauseResumeButton` component (NEW)
- T4: `StatusPill` component (NEW)
- T5: `DeleteBriefSection` component with archive-aware modal (NEW)
- T6: Wire existing `GenerateNowButton` into Edit page with credit gating
- T7: Rename + heavy refactor of `EditWatchContent` → `EditBriefContent`
- T8: `page.tsx` cleanup (drop daily, drop profile demographic reads, add credits balance, repo pattern)
- T9: Verify cron skips paused briefs (G1 if gap)
- T10: Verify DELETE preserves archive rows (G2 if cascade gap)
- T11: Vocabulary sweep
- T12: E2E tests (9 flows) via `/write-e2e` skill
- G1: (conditional) Add `is_active=TRUE` filter to weekly cron
- G2: (conditional) Migration — `digests.brief_config_id` FK to `ON DELETE SET NULL`
- G3: (conditional) Repo pattern compliance in `page.tsx` (likely absorbed into T8)

**Key rename / new captures:**

- `EditWatchContent.tsx` → `EditBriefContent.tsx` (rename)
- `PauseResumeButton.tsx` → NEW
- `DeleteBriefSection.tsx` → NEW
- `StatusPill.tsx` → NEW
- `GenerateNowButton.tsx` → REUSED (design's "NEW" label was incorrect — exists at `src/components/brief-config/`)
- `ScheduleToggle.tsx`, `ManualModeNotice.tsx`, `DeliveryDayPicker.tsx`, `WatchForm.tsx` → REUSED from prior plans
- `POST /api/briefs/[id]/schedule` → DEPRECATED (cleanup PR)
- `CadenceBadge.tsx` → unchanged here (Briefs Page v4 removes render path)

**Inherited product decisions (per memory):**

- No profile demographic prefill (Industry/Geography start empty per-brief)
- No JTBD picker (never present on Edit; verified absent)
- No daily cadence — manual generation handles ad-hoc needs (8 credits)

**Pause semantics decision:** reuse existing `is_active` boolean. No new column. Pause = `is_active=false`; cron skips (verified by T9). Slot retained while paused; resume re-checks capacity defensively.

**Critical path:** T1 → T2 → T7 → T8 → T11 → T12
**Hard prerequisites (from prior plans):** Onboarding v2 T1, T3; Create Brief v2 T1, T2, T3, T4

**Coordination:**

- All Delivery section components shared with Create Brief v2 (no duplicates)
- `PauseResumeButton` + `StatusPill` available for Briefs Page v4 Zone 2 inline use
- `DeleteBriefSection` modal pattern reusable for other destructive flows
- Weekly Email plan reads the same `is_active` + `is_scheduled` + `delivery_day_of_week` fields for cron query
- Pricing page plan defines tier slot caps; this plan reads them via the new `TIERS` constant in `src/lib/tiers.ts` (Pricing T1). Prefer `import { TIERS } from "@/lib/tiers"` directly. The `TIER_LIMITS` back-compat alias re-exported from `tiers.ts` remains valid until Pricing T2 sweeps callers; do not rely on the legacy `src/lib/tier/limits.ts` path.
