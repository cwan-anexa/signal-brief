# Onboarding Page Design v2: Workflow-Aligned First Run

**Supersedes:** [`onboarding-page-design.md`](./onboarding-page-design.md) (v1)
**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.5
**Date:** 2026-04-22
**Priority:** P0 (launch-blocking — first paid-user touchpoint)

---

## Context

v1 onboarding correctly chose 2 steps, profile-first, custom-watch-first. That structural framework holds.

What v1 doesn't reflect is the v3.1 cadence model. Specifically:

1. **Cadence picker still offers daily.** v3.1 is weekly-only for scheduled briefs. The picker is a bug, not a copy issue.
2. **Timeframe selection (24h / 7d / 30d) is leftover from v1's daily-monitoring product.** Scheduled briefs are weekly by definition; the timeframe is "the past week."
3. **Day-of-week selection is missing.** A weekly product needs to know which day to deliver. Asking the user as a workflow question ("when do you typically produce your weekly output?") aligns delivery to the user's existing cadence.
4. **Optional job-to-be-done framing is missing.** Knowing what the user produces (LinkedIn post / client email / board update) lets us tune downstream copy, sample data, and example briefs.

This v2 keeps the 2-step structure, removes cadence + timeframe pickers, adds a delivery-day workflow question, adds an optional JTBD picker, and updates first-run copy to match the v3.1 weekly artifact promise.

---

## Changes from v1

| #   | Change                                                                                                                 | Section | Why                                                                                                                                                                    |
| --- | ---------------------------------------------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Remove cadence picker entirely** (was: Daily / Weekly / Manual)                                                      | §4      | Weekly is the single scheduled cadence post-v3.1. Removing the picker eliminates a bug surface and reduces choice burden.                                              |
| 2   | **Replace cadence picker with delivery-day picker** framed as workflow question                                        | §4      | "When do you typically produce your weekly output?" matches the user's existing rhythm and frames the product as workflow-fit, not new commitment.                     |
| 3   | **Drop timeframe picker** (was: 24h / 7d / 30d)                                                                        | §4      | Weekly briefs cover the past week by definition. The picker exposes implementation detail with no user value.                                                          |
| 4   | **Add optional job-to-be-done picker** (1-step, can skip): "What do you produce with this?"                            | §4      | Identifies the artifact destination (LinkedIn post / client email / board update / etc.). Conditions downstream copy and example briefs.                               |
| 5   | **First-run copy update**: "Your first brief arrives next [DayName] at 6 AM"                                           | §4      | Replaces "first delivery tomorrow at 6 AM" (v1's daily implication). Sets weekly rhythm expectation explicitly.                                                        |
| 6   | **Vocabulary sweep**: tracker → brief; watch → brief; Daily / Weekly / Manual labels removed                           | All     | Per philosophy nomenclature §2 + alignment-tasks §1 word-level audit.                                                                                                  |
| 7   | **Default day-picker selection: Sunday or Monday (whichever is a v3.1 default)**, defended by "Sunday Scaries" insight | §4      | The "Sunday night research" pain point in landing-page-v2 informs the default — proactively delivering Sunday evening or Monday morning solves the recurring scramble. |
| 8   | **Step indicator stays text-based**, but step labels updated: "Profile → First brief"                                  | §3      | "First brief" replaces "First watch"; structural unchanged.                                                                                                            |

---

## 1. Context & Problem

### Surface

`/onboarding` — entered after signup if `has_completed_onboarding === false`.

### Users

- New paid user (just signed up via landing page Get Started Free)
- New free user (also signed up; tier defaults to Free unless they upgrade later)

In both cases, the onboarding flow is the **first hands-on product moment**. A successful onboarding sets up the cadence + first brief; user lands on `/trackers` already configured, with the next delivery date visible.

### Job-to-be-done

1. Get the user's profile context (industry, role, primary market) for downstream personalization
2. Get the user's first brief topic and recipe
3. Get the user's delivery cadence (day of week)
4. (Optional) Get the user's artifact destination (JTBD) for downstream copy tuning
5. Confirm with rhythm cue: "Your first brief arrives next [Day]"

### Why v1 fails JTBD #3

v1 asks for a cadence (daily/weekly/manual) and a timeframe (24h/7d/30d). v3.1 has neither concept exposed. The product is weekly. The picker creates choice friction with no value, and the daily option creates a bug.

---

## 2. Research Foundation (additive)

| Pattern                                          | Evidence                                                                                                    | Application                                                                 |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Workflow framing > feature framing in onboarding | Pendo State of PLG 2024: framing setup as "fit my workflow" vs "configure features" lifts completion 22%    | Day picker framed as "when do you typically produce…" not "delivery day"    |
| Default selection beats forced choice            | Hick's law / Choice overload (Iyengar 2000): defaults reduce cognitive load                                 | Pre-select Sunday or Monday based on JTBD answer                            |
| Optional JTBD picker drives D7 retention         | Heap 2023 onboarding study: optional job-to-be-done step lifts D7 retention 12% when it conditions later UX | JTBD picker is optional; defaults to "general"                              |
| Concrete first-run promise > abstract welcome    | NN/g "First-Run Experience" (2019)                                                                          | "Your first brief arrives next Monday at 6 AM" — concrete, dated            |
| Pre-population from landing page query           | Amplitude 2023: prefilling first-run forms from landing-page query lifts activation 18%                     | Carry `?prefill=` from landing recipe-showcase input into first brief topic |

---

## 3. Flow Overview

```
POST /sign-up (Clerk completes)
    ↓
Proxy detects: has_completed_onboarding === false
    ↓
Redirect to /onboarding
    ↓
┌────────────────────────────────────────────────────┐
│ STEP 1: Your Profile (unchanged from v1)           │
│ Industry · Role · Company size · Primary market    │
│  [Continue]   [Skip for now]                       │
└────────────────────────────────────────────────────┘
    ↓
┌────────────────────────────────────────────────────┐
│ STEP 2: Your First Brief                           │
│                                                     │
│ Brief topic + recipe (5 fields, unchanged from v1) │
│                                                     │
│ ─── DELIVERY ───                                   │
│ "When do you typically produce your weekly output?"│
│  [Mon] [Tue] [Wed] [Thu] [Fri] [Sat] [Sun]        │
│  Default: Monday morning (before team sync)        │
│                                                     │
│ ─── OPTIONAL ───                                   │
│ "What do you produce with this brief?" (skip OK)  │
│  [LinkedIn post] [Client update] [Slide / memo]   │
│  [Board update] [Competitor review] [Other]       │
│                                                     │
│  [Create my brief]                                 │
└────────────────────────────────────────────────────┘
    ↓
Success state: "Your first brief arrives next Monday at 6 AM"
    ↓
Redirect to /trackers
```

---

## 4. Step 2 Specification (the v2-changed step)

### 4.1 Brief topic + recipe (unchanged from v1)

5-field structured form:

- **What to track** (textarea, primary)
- **Why it matters** (textarea, optional but recommended)
- **Industry context** (select, prefilled from profile)
- **Audience for actions** (select: yourself / your team / your clients / leadership)
- **Geographic focus** (select, prefilled from profile)

Plus inspiration cards below (industry-matched templates) — kept from v1.

### 4.2 NEW: Delivery-day picker

**Section header:**

> **Delivery**
> When do you typically produce your weekly output?

**UI:**

```
┌──────────────────────────────────────────────────────┐
│ When do you typically produce your weekly output?   │
│                                                       │
│  ○ Monday morning (before team sync)                │
│  ○ Tuesday morning                                  │
│  ○ Wednesday morning                                │
│  ○ Thursday morning (before content batch)          │
│  ○ Friday afternoon (before week-end wrap)          │
│  ○ Saturday morning                                 │
│  ○ Sunday evening (Sunday-prep)                     │
│                                                       │
│ Your brief will arrive a few hours before this so   │
│ you have it when you need it.                       │
└──────────────────────────────────────────────────────┘
```

**Specs:**

- Section label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground` — "DELIVERY"
- Question: `text-base font-medium text-foreground`
- Radio list: `space-y-2`, each row `flex items-center gap-3`, label `text-sm`
- Each label includes parenthetical context (workflow framing) where it adds value
- Helper text below: `text-xs text-muted-foreground mt-3` — explains the implicit timing logic

**Default selection logic:**

```
if profile.role === "Content creator" → default: Thursday morning
if profile.role === "Consultant" → default: Friday afternoon
if profile.role === "Founder" → default: Monday morning
if profile.role === "PM" → default: Wednesday morning
if profile.role === "Policy / Regulatory" → default: Friday afternoon
otherwise → default: Monday morning
```

**Underlying timing model (engineering-tied):**

- "Monday morning" → delivery at Mon 06:00 user-local
- "Tuesday morning" → Tue 06:00 user-local
- … (one row per day, "morning" = 06:00, "afternoon" = 14:00, "evening" = 18:00)
- All schedule cron expressions in `weekly-cron.ts` (replacing `daily-cron.ts`) compute from this

**Why workflow framing matters:**

- A user planning to write a LinkedIn post Friday morning should get the brief Thursday evening or Friday at 6 AM, not "whenever Monday."
- Asking as "when do you produce" rather than "when do you want delivery" makes the product fit the existing workflow rather than impose a new commitment.

### 4.3 NEW: Optional job-to-be-done picker

**Section header:**

> **Optional**
> What do you produce with this brief?

**UI:**

```
┌──────────────────────────────────────────────────────┐
│ What do you produce with this brief? (optional)     │
│                                                       │
│ ○ LinkedIn / social post                             │
│ ○ Client update / weekly email                       │
│ ○ Internal slide / memo                              │
│ ○ Board update                                       │
│ ○ Competitor / market review                         │
│ ○ Regulatory digest                                  │
│ ○ Other / general                                    │
│                                                       │
│ [Skip this]                                         │
└──────────────────────────────────────────────────────┘
```

**Specs:**

- Section label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground` — "OPTIONAL"
- Question: `text-base font-medium text-foreground`
- Radio list: same pattern as delivery picker
- "Skip this" link: `Button variant="link" size="sm" className="text-muted-foreground"` — submits with `jtbd: null`

**Storage:**

- `profiles.primary_jtbd` (new column, nullable) — used by downstream surfaces:
  - Brief-page footer copy ("Now go write that LinkedIn post →" if `jtbd === 'linkedin'`)
  - Sample-brief teaser personalization
  - Email-opening line tuning
  - Future: persona-tuned curated brief recommendations

### 4.4 Removed from v1

- **Cadence picker** (Daily / Weekly / Manual) — entire UI removed
- **Timeframe picker** (24h / 7d / 30d) — entire UI removed
- **"Free tier: cadence grayed out" logic** — moot, no picker exists

### 4.5 Submit / success state

**CTA on Step 2:**

```
[Create my brief]
```

- `Button variant="default" size="lg" className="w-full mt-8"`
- Disabled until "What to track" + delivery day are populated; JTBD is optional

**Success state (in-page after submit, before redirect):**

```
┌─────────────────────────────────────────────┐
│ ✓ Your brief is set up.                     │
│                                              │
│ Your first brief arrives next Monday        │
│ at 6:00 AM.                                 │
│                                              │
│ [Take me to my briefs →]                    │
└─────────────────────────────────────────────┘
```

**Specs:**

- Container: `bg-card border border-border rounded-md p-8 text-center`
- Check icon: `text-primary text-4xl`
- Heading: `text-xl font-semibold mt-4`
- Date line: `text-base text-foreground mt-2` — date computed: next occurrence of selected day-of-week from now
- CTA: `Button size="lg" className="mt-6"` — links to `/trackers`

**Auto-redirect:** After 2 seconds, auto-redirect to `/trackers` (success state remains visible during transition for confirmation).

---

## 5. Step 1 Specification (unchanged structurally; minor copy)

### 5.1 Profile fields (unchanged from v1)

- Industry (select)
- Role (select)
- Company size (select)
- Primary market (select)

All optional; user can [Skip for now]. Storage in `profiles` table.

### 5.2 Copy adjustments

- v1 heading: "Your Profile" → kept
- v1 sub: "Tell us about yourself so we can tailor your briefs to your business context." → kept
- v1 step indicator: "Step 1 of 2 · Your Profile" → updated to "Step 1 of 2 · Profile"

---

## 6. Content Strategy

### Voice

- Workflow-fit, not feature-presentation
- Ask questions that map to the user's existing rhythm
- Set expectations in absolute terms ("next Monday at 6 AM"), not relative ("first delivery tomorrow")

### Microcopy

| Surface                 | Copy                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------ |
| Step 1 heading          | "Your Profile"                                                                       |
| Step 1 sub              | "Tell us about yourself so we can tailor your briefs to your business context."      |
| Step 1 skip             | "Skip for now"                                                                       |
| Step 2 heading          | "Your First Brief"                                                                   |
| Step 2 sub              | "Describe what you want to track — we'll deliver it on the day you choose."          |
| Brief topic field label | "What to track"                                                                      |
| Brief topic placeholder | "Track regulatory developments in EU fintech licensing and MiCA enforcement weekly." |
| Delivery section label  | "DELIVERY"                                                                           |
| Delivery question       | "When do you typically produce your weekly output?"                                  |
| Delivery helper         | "Your brief will arrive a few hours before this so you have it when you need it."    |
| JTBD section label      | "OPTIONAL"                                                                           |
| JTBD question           | "What do you produce with this brief?"                                               |
| JTBD skip link          | "Skip this"                                                                          |
| Submit CTA              | "Create my brief"                                                                    |
| Success heading         | "✓ Your brief is set up."                                                            |
| Success rhythm cue      | "Your first brief arrives next [DayName] at [Time]."                                 |
| Success CTA             | "Take me to my briefs →"                                                             |

### Banned copy

- "First delivery tomorrow at 6 AM" — v1 daily implication
- "Daily / Weekly / Manual" — cadence concept fully retired
- "Watch / tracker / digest / development" — all retired per nomenclature
- "Configure your delivery" — feature framing
- "We'll start tracking immediately" — implies real-time; we deliver weekly

---

## 7. Anonymous vs Authenticated Variants

`/onboarding` is **authenticated-only**. Anonymous users hitting it redirect to `/sign-in` with `redirect_url=/onboarding`.

No anonymous variant.

---

## 8. Mobile Responsive Behavior

| Element              | Desktop             | Mobile                                   |
| -------------------- | ------------------- | ---------------------------------------- |
| Form container       | `max-w-2xl mx-auto` | Full width with `px-4`                   |
| Step indicator       | Top-right           | Top-center                               |
| Profile fields       | 2-col grid          | 1-col stack                              |
| Brief topic textarea | Full width          | Full width, `min-h-32`                   |
| Delivery picker      | Vertical radio list | Same vertical list, `h-11` touch targets |
| JTBD picker          | Vertical radio list | Same                                     |
| Submit CTA           | `w-full` (already)  | `h-12` for thumb comfort                 |
| Success state        | Centered card       | Full-width card with vertical padding    |

### Touch targets

- All radio rows: `h-11` minimum for the entire row to be tappable (not just the radio dot)
- Submit + Skip buttons: `h-12` on mobile
- Continue / Skip on Step 1: `h-12` on mobile

---

## 9. Verification Checklist

### Step 2 — delivery picker (the v2-changed surface)

- [ ] No "Daily / Weekly / Manual" cadence picker anywhere in the flow
- [ ] No timeframe picker (24h / 7d / 30d)
- [ ] Delivery section header reads "DELIVERY" + workflow question
- [ ] 7 day options render with parenthetical workflow context where applicable
- [ ] Default selection driven by `profiles.role` per §4.2 logic
- [ ] Helper text under picker explains implicit timing

### Step 2 — JTBD picker

- [ ] JTBD section header reads "OPTIONAL"
- [ ] 7 JTBD options render
- [ ] "Skip this" link submits with `jtbd: null`
- [ ] `profiles.primary_jtbd` column populates on submit (if not skipped)

### Step 2 — submit / success

- [ ] CTA disabled until "What to track" + delivery day populated
- [ ] On submit: brief saved, profile updated, success state renders
- [ ] Success copy: "Your first brief arrives next [Day] at [Time]" — date computed correctly
- [ ] Auto-redirect to `/trackers` after 2 seconds
- [ ] User lands on Briefs page with the new brief in Zone 2 (pipeline) and "Next delivery [Day]" cue

### Vocabulary (per word-level audit §1)

- [ ] No "tracker" / "watch" / "digest" / "development" anywhere in onboarding copy
- [ ] No "first delivery tomorrow" — must be "next [DayName]"
- [ ] No "daily / real-time / live" framing

### Engineering-tied

- [ ] Submit creates a `tracker` record with `delivery_day_of_week` + `delivery_time` set
- [ ] No `cadence` field is required (or it defaults to `weekly` regardless)
- [ ] `weekly-cron.ts` (replacing `daily-cron.ts`) picks up the new brief and schedules it correctly
- [ ] First brief delivery scheduled to next occurrence of selected day-of-week + time

### Done-criteria from alignment-tasks §6

- [ ] Doc references core-design-philosophy.md as source
- [ ] No "daily / real-time / live / alert / dashboard" framing
- [ ] Implemented page passes browser review for "supports periodic workflow"

### Build

- [ ] `pnpm tsc --noEmit` — no type errors
- [ ] `pnpm build` — successful

---

## Implementation Notes

### Component changes

| Component (path)                                                      | Status        | Notes                                                                                |
| --------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------ |
| `src/app/(app)/onboarding/page.tsx`                                   | **MODIFIED**  | Step 2 form structure — remove cadence/timeframe; add delivery + JTBD                |
| `src/components/onboarding/Step1Profile.tsx`                          | **UNCHANGED** | Profile form unchanged                                                               |
| `src/components/onboarding/Step2FirstBrief.tsx` (was Step2FirstWatch) | **MODIFIED**  | Rename + restructure; remove cadence/timeframe; add delivery picker; add JTBD picker |
| `src/components/onboarding/DeliveryDayPicker.tsx`                     | **NEW**       | Reusable; also used in Create/Edit Brief (§2.6)                                      |
| `src/components/onboarding/JtbdPicker.tsx`                            | **NEW**       | Optional, can be skipped                                                             |
| `src/components/onboarding/SuccessState.tsx`                          | **NEW**       | "Your first brief arrives…" rhythm cue + auto-redirect                               |
| `src/components/onboarding/CadencePicker.tsx`                         | **DELETED**   | Or keep file as deprecated stub                                                      |
| `src/components/onboarding/TimeframePicker.tsx`                       | **DELETED**   | Or keep as deprecated stub                                                           |

### Data needs

- Add `profiles.primary_jtbd` column (nullable string) — values: `linkedin`, `client_email`, `slide_memo`, `board_update`, `competitor_review`, `regulatory_digest`, `other`
- Brief / tracker creation API accepts `delivery_day_of_week` (0-6) + `delivery_time` (HH:MM 24h)
- Successor: `weekly-cron.ts` reads these fields to schedule first delivery

### Analytics

- `onboarding_step1_completed` (with profile fields)
- `onboarding_step2_completed` (with delivery_day, jtbd_or_null)
- `onboarding_completed` (overall, fires after success state renders)
- `onboarding_jtbd_skipped` (when JTBD picker is skipped explicitly)

---

## Out of scope for v2

- Multi-brief setup in onboarding (still 1 brief; user can create more from `/trackers`)
- Inviting team members during onboarding (Business tier feature; out of v3.1 launch)
- Advanced delivery time picker (HH:MM custom) — v3.1 uses 3 fixed times: morning / afternoon / evening
- Previewing the first brief inside onboarding (currently delivered on cron schedule; preview-on-demand is a v3.2 candidate)

---

## Open questions

1. **Pre-select day from JTBD instead of role?** If user picks "LinkedIn post", we know Thursday is likely. But JTBD is optional and below day picker — chicken-and-egg. v2 uses role as default; v3.2 could move JTBD above and pre-select day from it.
2. **Allow user to set delivery time independent of "morning/afternoon/evening" presets?** Power-user request anticipated. v3.2.
3. **Show a preview of the first brief inside onboarding?** Currently the brief generates on the next scheduled cron tick. Preview-on-demand at the cost of 8 credits could lift "aha moment" but requires UX care for the credit deduction (or use a free first brief allowance — already exists in v1).

These do not block v3.1 launch.
