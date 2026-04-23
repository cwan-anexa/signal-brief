# Edit Brief Design v2: Workflow-First Reconfiguration

**Supersedes:** [`watch-editing-design.md`](./watch-editing-design.md) (v1)
**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.6
**Date:** 2026-04-22
**Priority:** P0 (launch-blocking — cadence picker bug)
**Companion:** [`watch-create-page-design-v2.md`](./watch-create-page-design-v2.md) (shares the same Delivery section pattern)

---

## Context

v1 Edit-Brief mirrors v1 Create-Brief: same cadence picker, same problems. Plus, edit has a unique surface that create doesn't: **Pause / Resume** affordance.

This v2 applies the same Delivery section pattern as Create-Brief-v2. Adds explicit Pause/Resume controls. Adds a Delete affordance with confirmation. Reframes "active / paused" status as workflow states, not pipeline states.

---

## Changes from v1

| #   | Change                                                                                                  | Section | Why                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Apply Delivery section pattern from Create-Brief-v2** (DeliveryDayPicker + ScheduleToggle)            | §4      | Shared pattern; identical mental model whether creating or editing.                                                                    |
| 2   | **Pause / Resume control** as a top-level toggle, separate from delete                                  | §4      | "Pause" is reversible; "Delete" is destructive. Treating them as separate affordances with different visual weight prevents accidents. |
| 3   | **Delete confirmation now mentions archive impact**: "Past briefs from this brief stay in your archive" | §4      | Honest framing; users hesitate to delete without this clarity.                                                                         |
| 4   | **"Generate now" inline action** moved to the same edit page, gated by credits                          | §4      | Edit page is where users land to manage a brief; "generate now" is the most-likely next action, not a navigation away.                 |
| 5   | **Vocabulary sweep**: "Watch" → "Brief"                                                                 | All     | Per nomenclature §2.                                                                                                                   |

---

## 1. Page Structure

```
┌──────────────────────────────────────────────────────────┐
│ Header: "Edit brief"                                    │
│ Subtitle: {Brief title} · Last delivered Apr 22, 2026   │
│ Right cluster: [Generate now] [Pause]                   │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│ Recipe section (existing fields, vocabulary-updated)    │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│ Delivery section                                         │
│ (same component pattern as watch-create-page-design-v2) │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│ Danger zone                                              │
│ [Delete this brief]                                      │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│ [Save changes]   [Cancel]                                │
└──────────────────────────────────────────────────────────┘
```

---

## 2. Section Specifications

### 2.1 Header

- Title: `text-2xl font-bold tracking-tight` — "Edit brief"
- Subtitle row: brief title + last delivery absolute timestamp + status pill
  - Status pill: "Active" (`bg-green-500/10 text-green-700`) or "Paused" (`bg-amber-500/10 text-amber-700`)
- Right cluster:
  - **[Generate now]**: `Button variant="default" size="sm"` — gated on credit availability (see §2.5)
  - **[Pause / Resume]**: `Button variant="outline" size="sm"` — toggles brief active state without saving form changes
  - Both actions confirm before firing if form has unsaved changes

### 2.2 Recipe section

Same fields as Create-Brief-v2:

- What to track
- Why it matters
- Industry / audience / geography

All editable; pre-filled from current brief.

### 2.3 Delivery section

**Identical pattern to Create-Brief-v2 §4.3:**

- Slot indicator (paid only)
- ScheduleToggle (ON if brief is currently scheduled)
- DeliveryDayPicker (rendered when toggle is ON)

**Edit-specific behavior:**

- Toggling OFF an active brief shows confirmation: "Turn off scheduling? This brief becomes manual-only. Past delivered briefs stay in your archive." [Confirm] / [Cancel]
- Toggling ON a brief without slots shows: "All weekly slots are in use. Pause another brief or upgrade." with action buttons

### 2.4 Danger zone

- Section header: `text-sm font-semibold text-destructive uppercase tracking-wider` — "DANGER ZONE"
- Delete button: `Button variant="destructive" size="sm"` — "Delete this brief"
- Confirmation modal:

```
Delete "EU Fintech Regulation"?
This brief will stop generating new deliveries.
Past briefs from this brief stay in your archive.

[Cancel]  [Delete brief]
```

- Modal CTAs: Cancel `variant="ghost"`, Delete `variant="destructive"`
- Delete invalidates all live polling, removes from `/trackers` Zone 2, archive entries persist

### 2.5 "Generate now" action

- Top-right, also accessible via header dropdown
- Gated on `credits >= 8`
- Flow:
  1. Click → confirmation: "Generate this brief now? Costs 8 credits. Your scheduled delivery is unaffected."
  2. Confirm → polling state → navigate to `/brief/[new-id]` when ready
- If `credits < 8`: button disabled with tooltip "Not enough credits. Add a credit pack or upgrade."

### 2.6 Save / Cancel

- Save changes: `Button variant="default" size="lg"` — disabled until any form field is dirty
- Cancel: `Button variant="ghost" size="lg"` — back to `/trackers`

**On save:**

- Persist recipe + delivery changes
- If delivery day changed, recompute next delivery date
- Toast: "Changes saved. Next delivery: {DayName} at {Time}." (if scheduled) or "Changes saved." (if manual)
- Redirect to `/trackers`

---

## 3. Pause / Resume State Behavior

### When paused

- Brief skipped by `weekly-cron.ts` (engineering-tied)
- Status pill on header: "Paused"
- StatusBriefCard on `/trackers` Zone 2 shows status dot in muted-amber
- Brief's `delivery_day_of_week` retained — resuming snaps back to original schedule

### When resumed

- Brief re-enters cron
- Confirmation toast: "Resumed. Next delivery: {DayName}."
- If no slots available (user added briefs while this was paused), resume blocked: "All weekly slots are in use. Pause another brief or upgrade."

---

## 4. Microcopy

| Surface                     | Copy                                                                                                |
| --------------------------- | --------------------------------------------------------------------------------------------------- |
| Page title                  | "Edit brief"                                                                                        |
| Subtitle                    | "{Brief title} · Last delivered {AbsoluteDate}"                                                     |
| Status pill (active)        | "Active"                                                                                            |
| Status pill (paused)        | "Paused"                                                                                            |
| Generate now button         | "Generate now"                                                                                      |
| Generate now confirm        | "Generate this brief now? Costs 8 credits. Your scheduled delivery is unaffected."                  |
| Pause button                | "Pause"                                                                                             |
| Resume button               | "Resume"                                                                                            |
| Pause confirmation toast    | "Brief paused. No more deliveries until you resume."                                                |
| Resume confirmation toast   | "Brief resumed. Next delivery: {DayName} at {Time}."                                                |
| Toggle-OFF confirmation     | "Turn off scheduling? This brief becomes manual-only. Past delivered briefs stay in your archive."  |
| Delete section header       | "DANGER ZONE"                                                                                       |
| Delete button               | "Delete this brief"                                                                                 |
| Delete confirmation heading | "Delete \"{Brief title}\"?"                                                                         |
| Delete confirmation body    | "This brief will stop generating new deliveries. Past briefs from this brief stay in your archive." |
| Save button                 | "Save changes"                                                                                      |
| Save toast (scheduled)      | "Changes saved. Next delivery: {DayName} at {Time}."                                                |
| Save toast (manual)         | "Changes saved."                                                                                    |
| Generate-disabled tooltip   | "Not enough credits. Add a credit pack or upgrade."                                                 |
| Resume-blocked toast        | "All weekly slots are in use. Pause another brief or upgrade to resume this one."                   |

---

## 5. Component Map

| Component (path)                                             | Status       | Notes                                              |
| ------------------------------------------------------------ | ------------ | -------------------------------------------------- |
| `src/app/(app)/watch/edit/[id]/page.tsx`                     | **MODIFIED** | Composes new structure                             |
| `src/components/watch/EditBriefForm.tsx` (was EditWatchForm) | **MODIFIED** | Vocabulary; integrate Delivery section pattern     |
| `src/components/watch/DeliveryDayPicker.tsx`                 | **SHARED**   | Reused from Create-Brief-v2                        |
| `src/components/watch/ScheduleToggle.tsx`                    | **SHARED**   | Reused from Create-Brief-v2                        |
| `src/components/watch/PauseResumeButton.tsx`                 | **NEW**      | Top-right toggle for pause state                   |
| `src/components/watch/GenerateNowButton.tsx`                 | **NEW**      | Top-right action with credit gating + confirmation |
| `src/components/watch/DeleteBriefSection.tsx`                | **NEW**      | Danger zone block + confirmation modal             |
| `src/components/watch/CadencePicker.tsx`                     | **DELETED**  | Or stub-deprecate                                  |

---

## 6. Anonymous vs Authenticated

`/watch/edit/[id]` is **authenticated-only**. Anonymous redirect to `/sign-in`. Owner-check: only the owner can edit (server-side).

---

## 7. Mobile Responsive Behavior

- Header subtitle wraps below title
- Right cluster (Generate now + Pause) stacks below title on `<sm`
- Delivery section identical to Create-Brief-v2
- Save / Cancel buttons stack at `h-12`
- Delete confirmation modal full-screen on mobile

---

## 8. Verification Checklist

### Cadence cleanup

- [ ] No "Daily / Weekly / Manual" picker anywhere
- [ ] No "cadence" word in any copy
- [ ] CadenceBadge not rendered

### Delivery section

- [ ] Same pattern as Create-Brief-v2
- [ ] Toggle reflects current `is_scheduled` value
- [ ] Toggle-OFF confirmation appears when turning off active scheduling
- [ ] Toggle-ON checks slot availability and blocks if exhausted

### Pause / Resume

- [ ] Pause button toggles to "Resume" when active
- [ ] Status pill updates accordingly
- [ ] Cron skips paused briefs (engineering-verified)
- [ ] Resume blocked if no slots available

### Generate now

- [ ] Disabled when `credits < 8`
- [ ] Confirmation modal appears before charging
- [ ] After confirm: polling → navigate to new `/brief/[id]`

### Delete

- [ ] Confirmation modal mentions archive impact
- [ ] After delete: brief gone from /trackers, archive entries persist
- [ ] Toast confirms deletion

### Vocabulary

- [ ] No "watch / tracker / digest / development" anywhere
- [ ] All labels use "brief" / "signal"

### Build

- [ ] `pnpm tsc --noEmit` — no type errors
- [ ] `pnpm build` — successful

### Done-criteria from alignment-tasks §6

- [ ] Doc references core-design-philosophy.md as source
- [ ] No "daily / real-time / live / alert / dashboard" framing

---

## Implementation Notes

### Data needs

- Brief edit API accepts same fields as create + `is_paused` toggle
- Delete API soft-deletes brief but preserves `digests` rows for archive integrity
- Generate-now API: charges 8 credits, fires generation pipeline, returns new digest ID

### Analytics

- `brief_edit_started` (brief_id, tier)
- `brief_edit_saved` (brief_id, fields_changed)
- `brief_paused` (brief_id)
- `brief_resumed` (brief_id)
- `brief_deleted` (brief_id, was_active)
- `brief_generated_manually` (brief_id, source: 'edit_page')

---

## Out of scope

- Bulk-edit briefs
- Brief duplication
- Brief sharing for collaborative editing (Business tier feature)
