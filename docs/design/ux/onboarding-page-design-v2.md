# Onboarding Page Design v2: Workflow-Aligned First Run

**Supersedes:** [`onboarding-page-design.md`](./onboarding-page-design.md) (v1)
**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.5
**Date:** 2026-04-22
**Priority:** P0 (launch-blocking — first paid-user touchpoint)

---

## Context

v1 onboarding chose 2 steps: profile (industry/role/company size/primary market) → first watch. That structure was wrong for two reasons:

1. **Cadence model mismatch (v3.1 surface issue).** v1 still offers Daily / Weekly / Manual cadence + a 24h/7d/30d timeframe picker. v3.1 is weekly-only; both pickers are bugs, not copy issues. Day-of-week selection is missing; should be framed as a workflow question, not a delivery setting.

2. **Profile collection adds friction without pipeline value (the bigger insight).** Industry / role / company size / primary market were collected so briefs could be "tailored." In practice the brief generation pipeline derives all relevance from the brief config itself — specifically the "What to track" + "Why it matters" + "Audience for actions" + "Geographic focus" fields on the brief recipe. Asking for industry/role at signup adds a step the user can't skip cleanly without feeling they've degraded the product, but adds no measurable lift to brief quality.

**v2 collapses onboarding to a single step: create your first brief.** Profile demographic fields are removed from onboarding entirely. Relevance comes from the brief config (recipe), not from the user's profile.

The "What do you produce?" (JTBD) picker — proposed in earlier drafts — is also dropped. The product has no JTBD-conditional output paths (we have web brief, email, shared link, PDF/Markdown/CSV exports, all the same regardless of JTBD answer). User intent for outputs is captured by **page-level action buttons** on the brief/signal pages where the user is consuming the content, not by an upfront declaration.

Cadence + timeframe pickers are removed. A workflow-framed delivery-day picker is added. The first-run copy ("Your first brief arrives next Monday at 6 AM") sets weekly rhythm.

---

## Changes from v1

| #   | Change                                                                                                      | Section | Why                                                                                                                                                                                                                                                                                                                                                                             |
| --- | ----------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Drop the Profile step entirely** (industry / role / company size / primary market collection removed)     | §3, §5  | Empirical insight: the brief generation pipeline derives all relevance from the brief config (recipe fields), not from user demographic profile. Profile collection added onboarding friction with zero measurable lift to brief quality. **Strategic shift, not just copy.**                                                                                                   |
| 2   | **Onboarding collapses to 1 step** = "Create your first brief"                                              | §3, §4  | Without the profile step, there's nothing else to collect before brief creation. Single-step onboarding maximizes activation.                                                                                                                                                                                                                                                   |
| 3   | **Relevance derives from brief config, not profile** — explicitly documented in microcopy                   | §6      | "Industry context" + "Audience for actions" + "Geographic focus" already exist as fields on the brief recipe. They're per-brief, not per-user — which is correct because users may run multiple briefs across domains.                                                                                                                                                          |
| 4   | **Remove cadence picker entirely** (was: Daily / Weekly / Manual)                                           | §4      | Weekly is the single scheduled cadence post-v3.1. Removing eliminates a bug surface and reduces choice burden.                                                                                                                                                                                                                                                                  |
| 5   | **Replace cadence picker with delivery-day picker** framed as workflow question                             | §4      | "When do you typically produce your weekly output?" matches the user's existing rhythm.                                                                                                                                                                                                                                                                                         |
| 6   | **Drop timeframe picker** (was: 24h / 7d / 30d)                                                             | §4      | Weekly briefs cover the past week by definition.                                                                                                                                                                                                                                                                                                                                |
| 7   | **Drop the JTBD picker entirely** (no "What do you produce with this brief?" question)                      | §4      | Decided 2026-04-22 (same conversation as #1): the product has no JTBD-conditional output paths. We have web brief, email, shared link, PDF/Markdown/CSV — none vary based on JTBD answer. Replaced by page-level action buttons on brief/signal pages (Share, Export PDF, Copy citation) per `brief-page-design-v2-addendum.md` and `signal-detail-page-design-v4-addendum.md`. |
| 8   | **First-run copy update**: "Your first brief arrives next [DayName] at 6 AM"                                | §4      | Sets weekly rhythm expectation explicitly.                                                                                                                                                                                                                                                                                                                                      |
| 9   | **Vocabulary sweep**: tracker → brief; watch → brief; Daily / Weekly / Manual labels removed                | All     | Per philosophy nomenclature §2 + alignment-tasks §1 word-level audit.                                                                                                                                                                                                                                                                                                           |
| 10  | **Default day-picker selection**: Monday morning (most universally fits "Monday team sync prep" pain point) | §4      | Removed the role-based default-selection logic from the prior v2 draft (since role is no longer collected). Monday morning serves the "Sunday Scaries" pain across the broadest persona set.                                                                                                                                                                                    |
| 11  | **Step indicator removed** (since 1 step, no progress to indicate)                                          | §3      | "Step 1 of 1" is noise.                                                                                                                                                                                                                                                                                                                                                         |
| 12  | **Profile editing retained at `/settings`** but de-emphasized                                               | §10     | Existing `profiles` columns (industry/role/company_size/primary_market) stay in DB for back-compat. Settings exposes them as optional. Generation pipeline ignores them.                                                                                                                                                                                                        |

---

## 1. Context & Problem

### Surface

`/onboarding` — entered after signup if `has_completed_onboarding === false`.

### Users

- New paid user (just signed up via landing page Get Started Free)
- New free user (also signed up; tier defaults to Free unless they upgrade later)

In both cases, the onboarding flow is the **first hands-on product moment**. A successful onboarding sets up the cadence + first brief; user lands on `/trackers` already configured, with the next delivery date visible.

### Job-to-be-done

1. Get the user's first brief topic and recipe (relevance comes from this, not from a separate profile step)
2. Get the user's delivery day-of-week (workflow-framed)
3. Confirm with rhythm cue: "Your first brief arrives next [Day]"

(No JTBD/intent collection — page-level action buttons on the brief/signal pages handle output choice.)

### Why v1 fails

- v1 asks for a cadence (daily/weekly/manual) and a timeframe (24h/7d/30d) — v3.1 has neither concept exposed; daily is a bug.
- v1 collects industry/role/company size/primary market to "tailor" briefs — but the brief generation pipeline derives relevance from the brief recipe (What to track + Why it matters + Audience + Geographic focus), not from the user's profile. Profile collection is friction with no value.

### Strategic shift (v2)

**Brief relevance is per-brief, not per-user.** A single user may run a brief on EU Fintech Regulation and another on competitive AI Safety positioning. Their "industry" and "role" are constant; the recipes that drive relevance are different. Collecting industry/role at the user level over-generalizes and under-serves multi-brief users. Collecting it at the brief level (which already happens via the recipe fields) is the correct granularity.

---

## 2. Research Foundation (additive)

| Pattern                                          | Evidence                                                                                                 | Application                                                                 |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Workflow framing > feature framing in onboarding | Pendo State of PLG 2024: framing setup as "fit my workflow" vs "configure features" lifts completion 22% | Day picker framed as "when do you typically produce…" not "delivery day"    |
| Default selection beats forced choice            | Hick's law / Choice overload (Iyengar 2000): defaults reduce cognitive load                              | Pre-select Monday morning as universal default                              |
| Concrete first-run promise > abstract welcome    | NN/g "First-Run Experience" (2019)                                                                       | "Your first brief arrives next Monday at 6 AM" — concrete, dated            |
| Pre-population from landing page query           | Amplitude 2023: prefilling first-run forms from landing-page query lifts activation 18%                  | Carry `?prefill=` from landing recipe-showcase input into first brief topic |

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
│  Welcome, {first name}.                            │
│  Set up your first brief — it takes about 2 min.   │
│                                                     │
│  RECIPE (5 fields)                                 │
│  • What to track  (required)                       │
│  • Why it matters (recommended)                    │
│  • Industry context (optional)                     │
│  • Audience for actions (optional)                 │
│  • Geographic focus (optional)                     │
│                                                     │
│  ─── DELIVERY ───                                  │
│  "When do you typically produce your weekly       │
│   output?"                                          │
│  [Mon] [Tue] [Wed] [Thu] [Fri] [Sat] [Sun]        │
│  Default: Monday morning (before team sync)        │
│                                                     │
│  [Create my brief]                                 │
└────────────────────────────────────────────────────┘
    ↓
Success state: "Your first brief arrives next Monday at 6 AM"
    ↓
Redirect to /trackers
```

**Single-step flow.** No Step 1/Step 2 progress indicator. The user lands on a single page with the brief recipe form + delivery picker. The page header sets context ("Welcome, {first name}. Set up your first brief…") instead of a multi-step wizard.

> The brief recipe's "Industry context", "Audience for actions", and "Geographic focus" fields ARE relevance carriers — they're per-brief, asked at brief creation. There's no separate user-level profile collection.

---

## 4. Single-Step Specification

### 4.1 Page header

- Heading: `text-2xl font-bold tracking-tight` — "Welcome, {first_name}." (falls back to "Welcome." if name not available)
- Sub: `text-sm text-muted-foreground` — "Set up your first brief — it takes about 2 minutes."
- No step indicator

### 4.2 Brief topic + recipe (recipe fields = relevance source)

5-field structured form (these ARE the relevance signals):

- **What to track** (textarea, primary, required)
- **Why it matters** (textarea, recommended)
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

### 4.3 ~~Optional job-to-be-done picker~~ — REMOVED (2026-04-22)

**The JTBD picker is dropped from onboarding entirely.**

**Why removed:**

- The product has no JTBD-conditional output paths. Real outputs are: web brief, email, shared link, PDF/Markdown/CSV export. None of those vary based on whether the user said "LinkedIn post" or "board update."
- Asking the user to pre-declare intent before they've seen the artifact is friction with no payoff.
- The downstream copy/example tuning rationale was hand-wavy at best (footer microcopy variants don't justify the collection cost).

**What replaces it:** Page-level action buttons on the brief and signal pages, where the user is already consuming the content and has actual context to choose:

- Brief page: `Share` · `Export PDF` · `Export Markdown` · `Ask` (per `brief-page-design-v2-addendum.md` §3)
- Signal page: `Copy citation` · `Export Markdown` · `Share signal` · `Ask` (per `signal-detail-page-design-v4-addendum.md` §3)

The user picks an action when they need it, not in advance.

**No `primary_jtbd` column or field anywhere** — the schema, repositories, services, and APIs do NOT include this field.

If we ever want JTBD as a research signal (PM data: "what do users produce?"), it should be a single optional question on `/trackers` after the user's first brief delivers — when they have actual context. Not v3.1 scope.

### 4.4 Removed from v1

- **Cadence picker** (Daily / Weekly / Manual) — entire UI removed
- **Timeframe picker** (24h / 7d / 30d) — entire UI removed
- **"Free tier: cadence grayed out" logic** — moot, no picker exists

### 4.5 Submit / success state

**Submit CTA:**

```
[Create my brief]
```

- `Button variant="default" size="lg" className="w-full mt-8"`
- Disabled until "What to track" + delivery day are populated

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

## 5. Profile Step REMOVED in v2

The v1 Profile step (industry / role / company size / primary market) is **deleted** in v2. Rationale:

- The brief generation pipeline derives all relevance from the brief recipe (`What to track` + `Why it matters` + `Audience for actions` + `Geographic focus`), not from user profile demographics.
- Empirical observation: profile collection adds onboarding friction and does not measurably lift brief quality.
- Per-brief relevance is the correct granularity. A user may run multiple briefs across domains; one user-level "industry" over-generalizes.

### What happens to the existing `profiles` columns?

- `profiles.industry` / `profiles.role` / `profiles.company_size` / `profiles.primary_market` columns **stay in the database** (not dropped — back-compat for users who set them under v1).
- The brief generation pipeline **stops reading them** (already the case in practice).
- `/settings` continues to expose them as **optional** profile fields, demoted in visual priority. See `settings-page-design.md` §2.1.
- `Step1Profile.tsx` component is **deleted** from the onboarding flow but may live on (or be deleted) — see eng plan §6.

### What we keep

- `display_name` — pulled from Clerk on signup, no separate collection needed.
- ~~`primary_jtbd`~~ — JTBD field is NOT collected (per Change #7); page-level Share/Export/Copy-citation buttons on brief and signal pages express user intent post-consumption.

---

## 6. Content Strategy

### Voice

- Workflow-fit, not feature-presentation
- Ask questions that map to the user's existing rhythm
- Set expectations in absolute terms ("next Monday at 6 AM"), not relative ("first delivery tomorrow")

### Microcopy

| Surface                 | Copy                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------ |
| Page heading            | "Welcome, {first_name}." (fallback "Welcome.")                                       |
| Page sub                | "Set up your first brief — it takes about 2 minutes."                                |
| Section header (recipe) | "Your first brief"                                                                   |
| Brief topic field label | "What to track"                                                                      |
| Brief topic placeholder | "Track regulatory developments in EU fintech licensing and MiCA enforcement weekly." |
| Delivery section label  | "DELIVERY"                                                                           |
| Delivery question       | "When do you typically produce your weekly output?"                                  |
| Delivery helper         | "Your brief will arrive a few hours before this so you have it when you need it."    |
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
| Brief topic textarea | Full width          | Full width, `min-h-32`                   |
| Delivery picker      | Vertical radio list | Same vertical list, `h-11` touch targets |
| Submit CTA           | `w-full` (already)  | `h-12` for thumb comfort                 |
| Success state        | Centered card       | Full-width card with vertical padding    |

### Touch targets

- All radio rows: `h-11` minimum for the entire row to be tappable (not just the radio dot)
- Submit + Skip buttons: `h-12` on mobile

---

## 9. Verification Checklist

### Step 2 — delivery picker (the v2-changed surface)

- [ ] No "Daily / Weekly / Manual" cadence picker anywhere in the flow
- [ ] No timeframe picker (24h / 7d / 30d)
- [ ] Delivery section header reads "DELIVERY" + workflow question
- [ ] 7 day options render with parenthetical workflow context where applicable
- [ ] Default selection: Monday morning (universal; no role-based logic)
- [ ] Helper text under picker explains implicit timing

### Profile step removal

- [ ] No `Step1Profile` component rendered in `/onboarding`
- [ ] No industry / role / company size / primary market fields collected during onboarding
- [ ] `profiles` table columns retained but not written by onboarding flow

### JTBD removal (Change #7)

- [ ] No JTBD/intent picker anywhere in onboarding
- [ ] No `primary_jtbd` field in API request payload
- [ ] No `primary_jtbd` column on `trackers` (or `briefs`) — schema does NOT include it
- [ ] No JTBD-conditional output paths anywhere in the codebase

### Submit / success

- [ ] CTA disabled until "What to track" + delivery day populated
- [ ] On submit: brief saved, success state renders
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

| Component (path)                                  | Status        | Notes                                                                 |
| ------------------------------------------------- | ------------- | --------------------------------------------------------------------- |
| `src/app/(app)/onboarding/page.tsx`               | **REWRITTEN** | Single-step flow — render OnboardingForm directly; no Step 1/2 wizard |
| `src/components/onboarding/Step1Profile.tsx`      | **DELETED**   | Profile collection removed from onboarding entirely                   |
| `src/components/onboarding/Step2FirstWatch.tsx`   | **REPLACED**  | → `OnboardingForm.tsx` (single-step form: recipe + delivery)          |
| `src/components/onboarding/DeliveryDayPicker.tsx` | **NEW**       | Reusable; also used in Create/Edit Brief (§2.6)                       |
| `src/components/onboarding/SuccessState.tsx`      | **NEW**       | "Your first brief arrives…" rhythm cue + auto-redirect                |
| `src/components/onboarding/CadencePicker.tsx`     | **DELETED**   | Or keep file as deprecated stub                                       |
| `src/components/onboarding/TimeframePicker.tsx`   | **DELETED**   | Or keep as deprecated stub                                            |

### Data needs

- Brief / tracker creation API accepts `delivery_day_of_week` (0-6) + `delivery_time` (HH:MM 24h)
- Successor: `weekly-cron.ts` reads these fields to schedule first delivery
- **No `primary_jtbd` column** — JTBD picker dropped entirely; output intent expressed via page-level action buttons on brief/signal pages

### Analytics

- `onboarding_completed` (overall, fires after success state renders) — properties: `delivery_day_of_week`, `delivery_time_slot`, `recipe_field_count_filled`

---

## Out of scope for v2

- Multi-brief setup in onboarding (still 1 brief; user can create more from `/trackers`)
- Inviting team members during onboarding (Business tier feature; out of v3.1 launch)
- Advanced delivery time picker (HH:MM custom) — v3.1 uses 3 fixed times: morning / afternoon / evening
- Previewing the first brief inside onboarding (currently delivered on cron schedule; preview-on-demand is a v3.2 candidate)

---

## Open questions

1. **Allow user to set delivery time independent of "morning/afternoon/evening" presets?** Power-user request anticipated. v3.2.
2. **Show a preview of the first brief inside onboarding?** Currently the brief generates on the next scheduled cron tick. Preview-on-demand at the cost of 8 credits could lift "aha moment" but requires UX care for the credit deduction (or use a free first brief allowance — already exists in v1).
3. **Post-first-brief research touchpoint** for "what did you produce with this brief?" — captures the JTBD signal at the moment the user has actual context. Not a v3.1 requirement; defer to v3.2 if PM team wants the data.

These do not block v3.1 launch.
