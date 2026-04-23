# Create Brief Page Design v2: Workflow-First Configuration

**Supersedes:** [`watch-create-page-design.md`](./watch-create-page-design.md) (v1)
**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.6
**Date:** 2026-04-22
**Priority:** P0 (launch-blocking — cadence picker bug)
**Companion:** [`watch-editing-design-v2.md`](./watch-editing-design-v2.md) (edit-flow design; shares this doc's pickers)

---

## Context

v1 Create-Brief flow exposes a Daily / Weekly / Manual cadence picker, tier-aware. Three problems:

1. **"Daily" option shouldn't exist post v3.1.** The product is weekly-only for scheduled briefs. Showing the option is a bug, not a copy issue.
2. **"Manual" as a separate cadence is conceptually wrong.** Manual is an action the user takes against any brief, not a cadence. Listing it as a sibling of Weekly creates false symmetry.
3. **Cadence framing is feature-presentation, not workflow-fit.** The user thinks in terms of "I write my LinkedIn post Thursday morning"; "Weekly cadence" doesn't map to that mental model.

This v2 retires the cadence picker entirely. Replaces with a **delivery-day + time picker** (same component used in onboarding-v2). Adds an explicit toggle for "Schedule weekly delivery" (on by default for paid users with slots; off for Free or out-of-slot users). For Free users, presents a clear "manual generation" framing without using the word "cadence."

---

## Changes from v1

| #   | Change                                                                                                          | Section | Why                                                                                                                                    |
| --- | --------------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Remove cadence picker entirely** (Daily / Weekly / Manual UI)                                                 | §4      | Daily is retired; Manual is an action, not a cadence. Picker creates a bug surface.                                                    |
| 2   | **Replace with delivery-day + time picker** (same DeliveryDayPicker as onboarding-v2)                           | §4      | Workflow framing matches user's existing rhythm.                                                                                       |
| 3   | **Add "Schedule weekly delivery" toggle** — on by default for paid users with slots; off for Free / out-of-slot | §4      | Schedules are opt-out for users who can autopilot. Manual-only flow is the explicit alternative path.                                  |
| 4   | **Free / out-of-slots manual-only UI**: "This brief is saved. Generate it anytime using 8 credits."             | §4      | Names the action and cost without using "cadence" language. Preserves the artifact promise without scheduled delivery.                 |
| 5   | **Drop CadenceBadge component from cards** (alignment-tasks §1)                                                 | §6      | Component-level cleanup; render call removed in watches-design-v4 §5.7. File deletion is a separate engineering ticket.                |
| 6   | **Vocabulary sweep**: "Watch" → "Brief"; "Tracker" → "Brief"; route stays `/watch/create` internally            | All     | Per nomenclature §2; URL retained internally per CLAUDE.md.                                                                            |
| 7   | **Slot-availability surface in form**: real-time slot count above the schedule toggle                           | §4      | Honest framing — user sees if their tier has slots open before deciding to schedule. Soft framing per Briefs-page-v4 escalation logic. |

---

## 1. Context & Problem

### Surface

`/watch/create` (URL retained internally; UI labels say "Brief" everywhere)

### Users

- Returning paid user creating brief #2, #3, #4… (most common)
- Returning Free user creating a brief (manual-only path)
- New user redirected here from elsewhere (e.g., from sample-brief teaser → "Create your own")

### Job-to-be-done

1. Define what to track (recipe)
2. Choose delivery day + time (paid + has slots)
3. Save the brief and either:
   - See it appear in `/trackers` Zone 2 with "Next delivery [Day]" cue, OR
   - Manually generate it now (Free or out-of-slot)

### Why v1 fails

- Cadence picker exposes Daily (a bug post-v3.1)
- Manual as a "cadence" is conceptually wrong
- No workflow-day framing
- Doesn't differentiate between "scheduled" and "saved-but-manual" states clearly

---

## 2. Research Foundation

| Pattern                      | Evidence                                                                                                  | Application                                                                    |
| ---------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Toggle for opt-in scheduling | Calendar app convention (Google Calendar event → "Send invite" toggle) — opt-in framing reduces accidents | "Schedule weekly delivery" toggle separates scheduling intent from save intent |
| Workflow-day framing         | Onboarding pattern from `onboarding-page-design-v2.md` §4.2                                               | Same `DeliveryDayPicker` component reused                                      |
| Honest slot disclosure       | SaaS quota patterns (Slack channel limits, Notion block limits) — show count when user is about to act    | Slot count visible above schedule toggle, escalates to amber at ≥80%           |

---

## 3. Page Structure

```
┌──────────────────────────────────────────────────────────┐
│ Header: "Create a brief"                                │
│ Subtitle: "Describe what to track. Receive it weekly."   │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│ Recipe section (existing, vocabulary-updated)            │
│ - What to track                                          │
│ - Why it matters                                         │
│ - Industry / audience / geography                        │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│ Delivery section                                         │
│                                                           │
│ Slot availability indicator: "2 of 10 weekly slots used"│
│                                                           │
│ ☑ Schedule weekly delivery                              │
│                                                           │
│ When do you typically produce your weekly output?       │
│ [Mon] [Tue] [Wed] [Thu] [Fri] [Sat] [Sun]              │
│ Default: Monday morning                                 │
│                                                           │
│ Helper: "Your brief will arrive a few hours before this." │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│ [Save brief]   [Cancel]                                 │
└──────────────────────────────────────────────────────────┘
```

For Free / out-of-slot users, the Delivery section presents a different state (see §4.3).

---

## 4. Section Specifications

### 4.1 Header

- Title: `text-2xl font-bold tracking-tight` — "Create a brief"
- Sub: `text-sm text-muted-foreground` — "Describe what to track. Receive it weekly."

For Free users: sub becomes "Describe what to track. Generate it on demand."

### 4.2 Recipe section (vocabulary-updated, structurally unchanged from v1)

5-field structured form (same as onboarding):

- What to track (textarea)
- Why it matters (textarea)
- Industry context (select)
- Audience for actions (select)
- Geographic focus (select)

All v1 functionality preserved. Vocabulary swept: "watch" → "brief" in all labels and helper text.

### 4.3 Delivery section — paid user with slots available

**Slot indicator above toggle:**

```
2 of 10 weekly slots used
```

- Class: `text-sm text-muted-foreground`
- Escalates to amber `text-amber-600` at ≥80% cap

**Toggle:**

```
☑ Schedule weekly delivery
```

- shadcn `Switch` component, default `checked`
- Label: `text-base font-medium`
- Helper below: `text-xs text-muted-foreground` — "Turn off to save this brief without scheduling. You can generate manually anytime (8 credits)."

**When toggle is ON:** Show DeliveryDayPicker (same as onboarding-v2 §4.2)

**When toggle is OFF:** Hide picker; show manual-mode hint: "This brief will be saved but not scheduled. Generate it anytime from your briefs list (8 credits)."

### 4.4 Delivery section — Free user OR paid out-of-slots

**No toggle. Direct manual-mode framing:**

```
┌──────────────────────────────────────────────────────────┐
│ Delivery                                                  │
│                                                           │
│ This brief will be saved. Generate it anytime using 8   │
│ credits.                                                  │
│                                                           │
│ {Free user only:} Want to schedule weekly delivery?     │
│ [Upgrade to Starter ($7.99/mo) →]                        │
│                                                           │
│ {Paid out-of-slots only:} You've used all 10 weekly     │
│ slots. Pause an existing brief or upgrade to add more.  │
│ [Manage briefs] [Upgrade to Business →]                  │
└──────────────────────────────────────────────────────────┘
```

- No DeliveryDayPicker rendered
- Section header: "Delivery" (`text-lg font-semibold`)
- Body text: `text-sm text-foreground`
- Upgrade CTA: `Button variant="link" size="sm"` with arrow

### 4.5 Submit

```
[Save brief]   [Cancel]
```

- Save: `Button variant="default" size="lg"` — disabled until "What to track" is filled
- Cancel: `Button variant="ghost" size="lg"` — back to `/trackers`

**On submit:**

| User state                         | Behavior                                                                                                                                         |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Paid + slot available + toggle ON  | Save brief with `delivery_day_of_week`, `delivery_time`, `is_scheduled=true`. Redirect to /trackers. Toast: "Brief saved. First delivery {Day}." |
| Paid + slot available + toggle OFF | Save brief with `is_scheduled=false`. Redirect to /trackers. Toast: "Brief saved. Generate from /trackers anytime."                              |
| Free                               | Save brief with `is_scheduled=false`. Redirect to /trackers. Toast: "Brief saved. Generate from /trackers (8 credits)."                          |
| Paid out-of-slots                  | Save brief with `is_scheduled=false`. Redirect to /trackers. Toast: "Brief saved. Schedule it after pausing or upgrading."                       |

---

## 5. Content Strategy

### Microcopy

| Surface                         | Copy                                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------------------- |
| Page title                      | "Create a brief"                                                                         |
| Page sub (paid)                 | "Describe what to track. Receive it weekly."                                             |
| Page sub (Free)                 | "Describe what to track. Generate it on demand."                                         |
| Slot indicator (under cap)      | "{n} of {cap} weekly slots used"                                                         |
| Slot indicator (≥80%)           | "{n} of {cap} weekly slots used" in amber + "Add more with [Upgrade]"                    |
| Schedule toggle                 | "Schedule weekly delivery"                                                               |
| Schedule toggle helper          | "Turn off to save this brief without scheduling. Generate manually anytime (8 credits)." |
| DeliveryDayPicker question      | "When do you typically produce your weekly output?"                                      |
| Manual-mode body (Free)         | "This brief will be saved. Generate it anytime using 8 credits."                         |
| Manual-mode body (out-of-slots) | "You've used all {cap} weekly slots. Pause an existing brief or upgrade to add more."    |
| Free upgrade CTA                | "Upgrade to Starter ($7.99/mo) →"                                                        |
| Out-of-slot upgrade CTA         | "Upgrade to Business →"                                                                  |
| Save button                     | "Save brief"                                                                             |
| Toast (scheduled)               | "Brief saved. First delivery {DayName} at {Time}."                                       |
| Toast (manual, paid)            | "Brief saved. Generate from your briefs list anytime."                                   |
| Toast (manual, Free)            | "Brief saved. Generate from your briefs list (8 credits)."                               |

### Banned copy

- "Daily / Weekly / Manual" — cadence concept retired
- "Cadence" itself — not exposed as a concept
- "Tracker" / "Watch" — per nomenclature
- "Frequency" — feature framing
- "How often" — daily-implicit

---

## 6. Component Map

| Component (path)                                                 | Status         | Notes                                                                         |
| ---------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------- |
| `src/app/(app)/watch/create/page.tsx`                            | **MODIFIED**   | Composes new sections; conditionally renders manual-mode for Free/out-of-slot |
| `src/components/watch/CreateBriefForm.tsx` (was CreateWatchForm) | **MODIFIED**   | Vocabulary; remove cadence picker; integrate Delivery section                 |
| `src/components/watch/DeliveryDayPicker.tsx`                     | **SHARED**     | Same component as onboarding-v2; lives in `src/components/shared/`            |
| `src/components/watch/ScheduleToggle.tsx`                        | **NEW**        | Switch + helper text + slot indicator                                         |
| `src/components/watch/ManualModeNotice.tsx`                      | **NEW**        | Free / out-of-slot framing                                                    |
| `src/components/watch/CadencePicker.tsx`                         | **DELETED**    | Or stub-deprecate                                                             |
| `src/components/CadenceBadge.tsx`                                | **DEPRECATED** | Render path removed from cards in watches-design-v4; file may stay if reused  |

---

## 7. Anonymous vs Authenticated

`/watch/create` is **authenticated-only**. Anonymous redirect to `/sign-in` with `redirect_url=/watch/create`.

---

## 8. Mobile Responsive Behavior

- Recipe fields: 1-col stack
- DeliveryDayPicker: same vertical layout on all viewports (already mobile-friendly)
- Toggle row: full-width with helper text below
- Save / Cancel buttons: stack on mobile, `h-12`

---

## 9. Verification Checklist

### Cadence cleanup

- [ ] No "Daily / Weekly / Manual" picker UI
- [ ] No "cadence" word in any copy or label
- [ ] CadenceBadge component not rendered anywhere on this page
- [ ] No frequency / how-often language

### Delivery section (paid + slots)

- [ ] Slot indicator above toggle, escalates to amber at ≥80%
- [ ] Schedule toggle is ON by default
- [ ] When OFF, picker hidden + manual-mode hint shown
- [ ] DeliveryDayPicker reuses the shared component from onboarding-v2

### Delivery section (Free)

- [ ] No toggle, no picker
- [ ] Manual-mode body copy matches §4.4
- [ ] Upgrade-to-Starter CTA visible

### Delivery section (out-of-slots)

- [ ] No toggle, no picker
- [ ] Out-of-slot body copy matches §4.4
- [ ] [Manage briefs] + [Upgrade to Business] CTAs visible

### Submit

- [ ] Save disabled until "What to track" populated
- [ ] On submit: brief persists with correct `is_scheduled`, `delivery_day_of_week`, `delivery_time`
- [ ] Toast matches §4.5 table for each user state
- [ ] Redirect to `/trackers` after save

### Vocabulary

- [ ] No "watch" / "tracker" / "digest" / "development" anywhere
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

- Brief / tracker creation API accepts: `delivery_day_of_week` (0-6), `delivery_time` (HH:MM), `is_scheduled` (bool)
- Default `is_scheduled = true` for paid users with slots; false otherwise
- Engineering must enforce slot cap on backend (UI gating is ergonomic, not security)

### Analytics

- `brief_create_started` (with tier, slot_state)
- `brief_create_submitted` (with delivery_day, is_scheduled, source: 'create_page')
- `brief_create_cancelled` (with field-completion stats)
- `brief_create_upgrade_clicked` (when Free/out-of-slot upgrade CTA tapped)

---

## Out of scope

- Multi-brief bulk create
- Importing brief recipes from external (RSS / OPML)
- Recipe AI suggestions ("rewrite for clarity") — exists in v1 if implemented; preserved unchanged
