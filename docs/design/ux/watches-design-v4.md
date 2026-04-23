# Briefs Page Design v4: Artifact-First Restructure (v3.1-aligned)

**Supersedes:** [`watches-design-v3.md`](./watches-design-v3.md) (v3, "Automation-Forward Status Dashboard") and [`watches-design-v2.md`](./watches-design-v2.md) (v2)
**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.1
**Date:** 2026-04-22
**Priority:** P0 (launch-blocking for v3.1)

---

## Why v4 (and why not v3)

A v3 doc exists — "Automation-Forward Status Dashboard" — but it pre-dates the v3.1 positioning pivot. v3 explicitly leaned **into** the dashboard paradigm (dynamic status line, unread-first sorting, automation-as-value framing).

v3.1 positioning (workflow pivot) requires the opposite move: **lead with the artifact, demote the pipeline.** v3 and v3.1 are incompatible at the framing layer, not the detail layer — restoring v2 and re-iterating wouldn't capture the restructure. Hence v4.

This doc is the v3.1-launch-blocking version. v3 is preserved for history but should not be implemented.

---

## Context

The Briefs page (`/trackers`) is the **home surface for existing users** and currently the single biggest contradiction between what we build and what we sell.

v2 fixed real problems (vocabulary, typography, escalation logic). v3 doubled down on status-dashboard framing (the exact thing v3.1 wants to move away from). v3.1 sells a **weekly artifact**, so the page must lead with the delivered artifact, not the pipeline that produced it.

This redesign restructures the page into two zones — artifact (primary) and pipeline (secondary) — adds an archive surface, retires daily-cadence visual cues, and softens slot-quota framing.

---

## Changes from v2 (and v3)

| #   | Change                                                                                                       | Section | Why                                                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------ | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Two-zone restructure**: Zone 1 "This week's briefs" feed at top; Zone 2 "Your briefs pipeline" cards below | §4, §5  | v2/v3 made the pipeline cards the only entry point to delivered briefs. Artifact products lead with the artifact (Substack, Notion).                                   |
| 2   | **Drop cadence badge entirely** (no "Daily"/"Weekly" pill on cards)                                          | §5      | v3.1 is weekly-only — the badge can no longer differentiate. Showing a "Weekly" pill on every card is noise. Cadence becomes implicit.                                 |
| 3   | **Rephrase "next run in 6h" → "Next delivery Monday"**                                                       | §5      | Hours reinforce daily-monitoring tempo. Day-of-week names match the user's calendar mental model.                                                                      |
| 4   | **Soften header from "3 of 5 weekly slots used" → "2 weekly briefs on autopilot · unlimited configs"**       | §5      | Quota-anxiety framing reads as scarcity. Workflow framing names the value (autopilot) and the differentiator (unlimited configs). Escalation to "X of Y" only at ≥80%. |
| 5   | **Add Archive section** below Zone 2: past weeks grouped by week with absolute date headers                  | §4, §5  | Reinforces artifact-library framing. v2/v3 had no archive surface.                                                                                                     |
| 6   | **Default sort = latest delivery first** (was: alphabetical)                                                 | §5      | Artifact recency matches reader expectation. Alphabetical is dashboard-think.                                                                                          |
| 7   | **Mobile default view = Zone 1 only** with a "Manage briefs" tab to expose Zone 2                            | §8      | Mobile is consumption surface — reading dominates over configuring.                                                                                                    |
| 8   | **Remove curated cadence-fallback label** ("Updated daily/weekly") from cards                                | §5      | Weekly-only post-v3.1; the disambiguation is moot.                                                                                                                     |
| 9   | **WatchesHeader → BriefsHeader** rename + softer copy contract                                               | §5      | Component name follows nomenclature; props express autopilot count + cap rather than raw slots used.                                                                   |
| 10  | **Rollback v3's "dynamic status line"**: do not promote pipeline state into header copy                      | §5      | v3 made automation visible everywhere; v3.1 makes the artifact visible and lets automation be implicit.                                                                |

---

## 1. Context & Problem

### Surface

`/trackers` (URL retained internally; UI labels are "Briefs" everywhere).

### Users and jobs-to-be-done

1. **"Show me this week's brief(s)"** — dominant repeat action (artifact consumption, ~90% of visits)
2. **"Generate this brief now"** — manual generation for ad-hoc needs
3. **"Configure / pause / delete a brief"** — pipeline management, ~8% of visits
4. **"Find a brief from 3 weeks ago"** — archive retrieval, ~2% of visits but high-value

### Why v2/v3 fail JTBD #1 and #4

Neither version has a feed surface for delivered artifacts. Reaching this week's brief takes **two clicks minimum**. Archive doesn't exist as a distinct surface.

Both versions treat #3 (configure) as the primary job. That inverts user reality.

---

## 2. Research Foundation

| Pattern                                    | Evidence                                                                                              | Application here                                                                     |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Artifact products lead with the artifact   | Substack (latest post on top), Notion (recently edited docs first), Google Docs (recents)             | Zone 1 surfaces the latest delivered brief; Zone 2 holds configuration               |
| F-pattern reading on consumption surfaces  | NN/g, "How People Read Online" (2006, reaffirmed 2020)                                                | Zone 1 = vertical list (F-pattern); Zone 2 = grid (Z-pattern, browsing)              |
| Quota framing increases churn anxiety      | Headspace, Calm: subscription-anxiety studies show usage-cap displays correlate with downgrade intent | Soft header default; escalation only ≥80% to keep the cap visible without dominating |
| Archive surfaces reinforce ownership       | Substack inbox, Reeder feed reader, Pocket archive — all expose past artifacts as a navigable history | Archive section grouped by week                                                      |
| Day-of-week beats hours for weekly cadence | NN/g "Date Stamps" — relative time loses meaning beyond ~24h; named day matches calendar mental model | "Next delivery Monday" instead of "Next run in 6h"                                   |
| Mobile is consumption surface              | Pew Research 2024: mobile use skews 4× more toward reading than configuring                           | Mobile defaults to Zone 1; Zone 2 is one tap away                                    |

---

## 3. User Flow

### Returning paid user — primary flow (90% of visits)

```
Land on /trackers
  ↓
Zone 1 "This week's briefs" visible above fold
  ↓
User scans 1-3 brief rows (title + week + 1-line summary)
  ↓
Click "Read →" on the brief they want
  ↓
Navigate to /brief/[id]
```

Expected time on page before click: 5-8 seconds (philosophy §1 decision window).

### Returning paid user — configure flow (8% of visits)

```
Land on /trackers
  ↓
Skim Zone 1, no actionable item
  ↓
Scroll to Zone 2 "Your briefs pipeline"
  ↓
Click brief card → /watch/[id] for edit
  OR ⋯ menu → Pause / Delete / Generate Now
```

### Returning paid user — archive retrieval (2% of visits)

```
Land on /trackers → Scroll past Zone 1+2 to Archive
  ↓
Find week ("Week of April 15") → click brief row → /brief/[id]
```

### Free user — manual generation flow

```
Land on /trackers
  ↓
Zone 1 empty-state: "You haven't generated any briefs yet" + Generate CTA
  ↓
Zone 2 shows configs with "Generate (8 credits)" affordance
  ↓
Generate → polling → /brief/[id]
```

### New paid user — first visit after onboarding

```
Land on /trackers
  ↓
Zone 1 empty-state: "Your first brief arrives Monday at 6 AM" + countdown
  ↓
Zone 2 shows the one config with "Next delivery Monday"
  ↓
(Optional) "Generate now (8 credits) for a preview" CTA
```

---

## 4. Page / Component Structure

```
┌────────────────────────────────────────────────────────────────────┐
│ BriefsHeader (sticky-eligible on scroll)                          │
│ ─────────────────────────────────────────────────────────────────  │
│ Your Briefs                                            45 credits │
│ 2 weekly briefs on autopilot · unlimited configs       [+ Create] │
└────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────┐
│ ZONE 1 — "This week's briefs"        (artifact feed, primary)    │
│ ─────────────────────────────────────────────────────────────────  │
│ ┌──────────────────────────────────────────────────────────────┐ │
│ │ EU Fintech Regulation                  Week of April 22, 2026│ │
│ │ Three signals this week — major MiCA enforcement update,     │ │
│ │ Klarna IPO filing, and a new ECB stablecoin position paper. │ │
│ │                                          [Read →]  [Export ⌄]│ │
│ └──────────────────────────────────────────────────────────────┘ │
│ ┌──────────────────────────────────────────────────────────────┐ │
│ │ AI Safety Policy                       Week of April 22, 2026│ │
│ │ Two signals — California's SB-1047 successor draft, and a    │ │
│ │ new Anthropic safety evaluation framework released.         │ │
│ │                                          [Read →]  [Export ⌄]│ │
│ └──────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────┐
│ ZONE 2 — "Your briefs pipeline"      (configuration, secondary)  │
│ Configure, pause, or generate manually.                          │
│ ─────────────────────────────────────────────────────────────────  │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐                          │
│ │ ● EU Fin │ │ ● AI Saf │ │ + New    │                          │
│ │ recipe…  │ │ recipe…  │ │ Brief    │                          │
│ │ 8 sig·20s│ │ 5 sig·12s│ │          │                          │
│ │ Next:Mon │ │ Next:Mon │ │          │                          │
│ │      ⋯   │ │      ⋯   │ │          │                          │
│ └──────────┘ └──────────┘ └──────────┘                          │
└────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────┐
│ ARCHIVE                                          [Show all weeks ▾]│
│ ─────────────────────────────────────────────────────────────────  │
│ Week of April 15, 2026                                            │
│   • EU Fintech Regulation         · Read · Export                 │
│   • AI Safety Policy              · Read · Export                 │
│ Week of April 8, 2026                                             │
│   • EU Fintech Regulation         · Read · Export                 │
│   • AI Safety Policy              · Read · Export                 │
│ [Load older weeks…]                                               │
└────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────┐
│ BRIEFS YOU FOLLOW (Curated)                                       │
│ ─────────────────────────────────────────────────────────────────  │
│ ┌──────────┐ ┌──────────┐                                        │
│ │  Curated │ │  Curated │                                        │
│ └──────────┘ └──────────┘                                        │
└────────────────────────────────────────────────────────────────────┘
```

### Component map

| Component (path)                                                        | Status         | Notes                                                                                |
| ----------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------ |
| `src/components/tracker/BriefsHeader.tsx`                               | **NEW**        | Replaces `WatchesHeader.tsx`; supports softer copy + escalation                      |
| `src/components/tracker/ThisWeekFeed.tsx`                               | **NEW**        | Zone 1 — feed list of delivered briefs                                               |
| `src/components/tracker/BriefRow.tsx`                                   | **NEW**        | Single row inside ThisWeekFeed; title + week + 1-line summary + Read/Export          |
| `src/components/tracker/BriefsPipelineGrid.tsx`                         | **NEW**        | Zone 2 wrapper around the existing card grid                                         |
| `src/components/tracker/StatusBriefCard.tsx`                            | **MODIFIED**   | Renames `StatusTrackerCard.tsx`; drops cadence badge; rephrases timer to day-of-week |
| `src/components/tracker/BriefsArchive.tsx`                              | **NEW**        | Archive section grouped by week with progressive load-more                           |
| `src/components/tracker/CuratedBriefsSection.tsx` (existing curated UI) | **UNCHANGED**  | Curated section retained                                                             |
| `src/app/(app)/trackers/page.tsx`                                       | **MODIFIED**   | Metadata title "Your Briefs"; data fetching adds recentDeliveredBriefs + archive     |
| `src/app/(app)/trackers/TrackersContent.tsx`                            | **MODIFIED**   | Composes new Zone 1 + Zone 2 + Archive layout                                        |
| `src/components/tracker/CadenceBadge.tsx`                               | **DEPRECATED** | Render call removed from card; file may stay if reused elsewhere                     |

---

## 5. UI Specifications

### 5.1 BriefsHeader

**Default (autopilot count < 80% of cap):**

```
Your Briefs                                              45 credits
2 weekly briefs on autopilot · unlimited configs       [+ Create]
```

**Escalated (autopilot count ≥ 80% of cap):**

```
Your Briefs                                              45 credits
9 of 10 weekly briefs on autopilot · unlimited configs [+ Create]
                                                       [Upgrade]
```

**Free user variant (no autopilot):**

```
Your Briefs                                              40 credits
Manual generation · 8 credits per brief    [+ Create] [Upgrade]
```

**At-cap variant (paid, 10 of 10):**

```
Your Briefs                                              45 credits
10 of 10 weekly briefs on autopilot                    [Upgrade]
                                                  ⚠ Cap reached
```

**Specs:**

- Title: `text-2xl font-bold tracking-tight text-foreground`
- Sub-line autopilot count: `text-sm text-foreground`
- Sub-line "unlimited configs": `text-sm text-muted-foreground`
- Credits: right-aligned, `text-sm text-muted-foreground`
- "+ Create": `Button variant="default" size="sm"`
- "Upgrade": `Button variant="outline" size="sm"` — at ≥80% cap or for Free
- Cap-reached marker: `text-xs text-amber-600` with `⚠`
- No subtitle paragraph (v2's "Monitors your topics…" is gone)

**Props (BriefsHeader.tsx):**

```typescript
interface BriefsHeaderProps {
  autopilotCount: number; // weekly briefs currently scheduled
  weeklySlotCap: number; // tier-derived cap
  creditsRemaining: number;
  subscriptionTier: "free" | "starter" | "pro" | "business";
  isAtCap: boolean;
  isNearCap: boolean;
}
```

**Escalation logic:**

```typescript
const isNearCap = autopilotCount / weeklySlotCap >= 0.8;
const isAtCap = autopilotCount >= weeklySlotCap;
const showFraction = isNearCap || isAtCap;
const showUpgrade = isNearCap || tier === "free";
```

### 5.2 Zone 1 — ThisWeekFeed

- Section header `<h2>` text-lg font-semibold reading `"This week's briefs"`
- Section header right side: optional secondary "Sort: latest delivery" indicator (read-only label)
- Container: vertical stack of BriefRow components, `space-y-3`, no card grid
- Max width: `max-w-3xl` (reading-width per philosophy §10)

**Empty state (paid, no delivery yet this week):**

```
You don't have a brief delivered this week yet.
Your next brief arrives Monday at 6 AM.
[Generate a brief now (8 credits)] (only if user has scheduled config + credits)
```

**Empty state (Free, never generated):**

```
You haven't generated any briefs yet.
Configure a brief below, then generate it on demand.
```

### 5.3 BriefRow

**Layout (desktop):**

```
┌───────────────────────────────────────────────────────────────────┐
│ EU Fintech Regulation                  Week of April 22, 2026   │
│ Three signals this week — major MiCA enforcement update, Klarna │
│ IPO filing, and a new ECB stablecoin position paper.            │
│                                          [Read →]  [Export ⌄]   │
└───────────────────────────────────────────────────────────────────┘
```

**Specs:**

- Container: `Card` shadcn primitive, `p-5`, `hover:shadow-md transition-shadow`; entire row wraps in `<Link href="/brief/[id]">`
- Title (line 1, left): `text-base font-semibold text-foreground`
- Week stamp (line 1, right): `text-sm text-muted-foreground`, **absolute** ("Week of April 22, 2026") per philosophy §11
- Summary (line 2, full width): `text-sm text-foreground leading-relaxed`, `line-clamp-2`
- Action row (line 3, right): "Read →" primary text-button + "Export ⌄" outline-button dropdown
- "Read" duplicates the wrapping `<Link>` for explicit affordance; whole row remains clickable

**Export dropdown (tier-gated):**

- Free / Starter: shows tooltip "Export to PDF · Pro feature — from $19.99/mo"
- Pro: PDF + Markdown enabled
- Business: PDF + Markdown + CSV enabled

**Mobile layout:**

```
EU Fintech Regulation
Week of April 22, 2026
Three signals this week — major MiCA enforcement update, Klarna
IPO filing, and a new ECB stablecoin position paper.
[Read →]                                              [Export ⌄]
```

(Title and week stack; summary full width; action row stays horizontal at `h-11` touch targets.)

### 5.4 Zone 2 — BriefsPipelineGrid + StatusBriefCard

**Section header:**

- `<h2>` `text-lg font-semibold text-foreground` reading `"Your briefs pipeline"`
- Subtitle: `text-sm text-muted-foreground` reading `"Configure, pause, or generate manually."`

**Grid:**

- Same responsive breakpoints as v2: 3-col → 2-col → 1-col
- One `+ New Brief` placeholder card at the end

**StatusBriefCard (renamed from StatusTrackerCard; modified):**

```
┌────────────────────────────────┐
│ ● EU Fintech Regulation     ⋯ │
│ recipe preview text…           │
│                                │
│ 📄 8 signals · 20 sources     │
│ 📅 Next delivery Monday        │
└────────────────────────────────┘
```

**Changes from v2:**

- **Drop cadence badge entirely.** No "Daily" / "Weekly" / "Manual" pill.
- **Rephrase timer:** "Next delivery Monday" (or "Next delivery Mon Apr 29" when ambiguous). Free / unscheduled: "Generate anytime · 8 credits".
- **Drop curated cadence-fallback label** ("Updated daily/weekly").
- **Status dot semantics retained:** healthy / stale / pending / paused.
- **Unread-signal badge retained**, positioned next to title.

**Card metrics:** 2-row icon+text layout (drop the 2×2 grid from v2). `text-xs text-muted-foreground`. Lower density appropriate for a configuration view.

### 5.5 BriefsArchive

**Section header:**

- `<h2>` `text-lg font-semibold text-foreground` reading `"Archive"`
- Right side: `[Show all weeks ▾]` toggle / link

**Default view:** Last 4 weeks (collapsible).

**Each week group:**

```
Week of April 15, 2026
  • EU Fintech Regulation        · Read · Export
  • AI Safety Policy             · Read · Export
```

**Week header:** `text-sm font-semibold text-muted-foreground uppercase tracking-wider` — "structural label" convention from philosophy §7

**Brief row inside week:** title `text-sm text-foreground`; action affordances `text-xs text-muted-foreground`

**Load more:** "Load older weeks…" — pages 4 weeks at a time

**Tier history caps:** Free 14d / Starter 90d / Pro 1y / Business 2y. At boundary, show "Older briefs available on Pro and above. [Upgrade]"

**Empty:** Hide entire section when no archived briefs exist.

### 5.6 Section ordering on page

1. BriefsHeader
2. Zone 1: ThisWeekFeed
3. Zone 2: BriefsPipelineGrid
4. BriefsArchive (collapsed by default, last 4 weeks)
5. Briefs You Follow (Curated, existing)

### 5.7 Removed from v2/v3

- WatchesHeader (replaced)
- CadenceBadge render on cards
- 2×2 metrics grid on cards
- Curated cadence-label fallback
- Header subtitle paragraph
- v3's dynamic status line
- v3's "new signals" highlight tint (we move signal-discovery to Zone 1; cards become a config view)

---

## 6. Content Strategy

### Voice and word choices

- **Brief** — primary noun for both config and delivered output
- **Signal** — count noun for items inside a brief
- **Autopilot** — preferred verb for "scheduled weekly delivery" in header copy
- **Pipeline** — used in Zone 2 header to honestly describe what those cards are; never for the artifact view
- **Decision-ready** — in section labels or hover text where reinforcement helps

### Banned words

Zero instances of: `news`, `daily` (as cadence framing), `tracker`, `watch`, `digest`, `development`, `AI-powered`, `smart`, `intelligent`, `comprehensive`, `dashboard` (for the artifact view).

### Microcopy reference

| Surface                                        | Copy                                                                                         |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Page metadata title                            | "Your Briefs"                                                                                |
| Header title                                   | "Your Briefs"                                                                                |
| Header sub-line (default, paid)                | "{n} weekly briefs on autopilot · unlimited configs"                                         |
| Header sub-line (escalated, paid)              | "{n} of {cap} weekly briefs on autopilot · unlimited configs"                                |
| Header sub-line (Free)                         | "Manual generation · 8 credits per brief"                                                    |
| Header sub-line (at-cap)                       | "{cap} of {cap} weekly briefs on autopilot — ⚠ Cap reached"                                  |
| Zone 1 section header                          | "This week's briefs"                                                                         |
| Zone 1 empty (paid, no delivery yet this week) | "You don't have a brief delivered this week yet. Your next brief arrives Monday at 6 AM."    |
| Zone 1 empty (Free, never generated)           | "You haven't generated any briefs yet. Configure a brief below, then generate it on demand." |
| BriefRow week stamp                            | "Week of April 22, 2026"                                                                     |
| BriefRow primary CTA                           | "Read →"                                                                                     |
| BriefRow secondary CTA                         | "Export ⌄"                                                                                   |
| Export tooltip (Free / Starter)                | "Export to PDF · Pro feature — from $19.99/mo"                                               |
| Zone 2 section header                          | "Your briefs pipeline"                                                                       |
| Zone 2 subtitle                                | "Configure, pause, or generate manually."                                                    |
| StatusBriefCard timer (paid scheduled)         | "Next delivery Monday" (or "Next delivery Mon Apr 29" when ambiguous)                        |
| StatusBriefCard timer (Free / unscheduled)     | "Generate anytime · 8 credits"                                                               |
| StatusBriefCard empty signal-state             | "Your brief will check again on its next scheduled run — Monday at 6 AM"                     |
| Archive section header                         | "Archive"                                                                                    |
| Archive week-group header                      | "Week of April 15, 2026"                                                                     |
| Archive load-more                              | "Load older weeks…"                                                                          |
| Archive (limited by tier)                      | "Older briefs available on Pro and above. [Upgrade]"                                         |
| Curated section header                         | "Briefs You Follow"                                                                          |
| Create CTA                                     | "+ Create"                                                                                   |

### What we don't say

- No "today's brief," "morning brief," "fresh," "new" as primary framing — those imply daily tempo
- No "missed your last brief?" — every brief is in the archive, framing implies failure
- No "running" / "queued" verbs in user-facing copy

---

## 7. Anonymous vs Authenticated Variants

The Briefs page is **authenticated-only**. Anonymous users hitting `/trackers` redirect to `/sign-in` with `redirect_url=/trackers`.

No anonymous variant. (Anonymous users browse `/explore` and `/share/[id]`.)

---

## 8. Mobile Responsive Behavior

### Breakpoints

| Width        | Layout                                                                                       |
| ------------ | -------------------------------------------------------------------------------------------- |
| `lg` (≥1024) | Header inline · Zone 1 list · Zone 2 3-col · Archive expanded last 4 weeks · Following 3-col |
| `md` (≥768)  | Header inline · Zone 1 list · Zone 2 2-col · Archive expanded last 4 weeks · Following 2-col |
| `sm` (≥640)  | Header stacked · Zone 1 list · Zone 2 1-col · Archive collapsed · Following 1-col            |
| `<sm`        | Mobile-first treatment (below)                                                               |

### Mobile-specific behavior (`<sm`, ~<640px)

**Default view = Zone 1 only**, with Zone 2 surfaced via a tab. Reasoning: mobile is consumption-first.

**Header on mobile:**

```
Your Briefs                            [+]
2 briefs on autopilot · 45 credits
```

**Tab strip below header:**

```
[ This week (2) ] [ Manage briefs (3) ] [ Archive ]
```

- Default tab: "This week"
- "Manage briefs" tab loads BriefsPipelineGrid 1-col
- "Archive" tab loads BriefsArchive

**BriefRow on mobile:**

- Title and week stack
- Summary `line-clamp-3`
- Action row: `[Read →]` and `[Export ⌄]` side-by-side; both `h-11` (44px touch target)

**StatusBriefCard on mobile:**

- 1-col, full-width
- Status dot, title, ⋯ menu in header row; menu has 44×44px hit area
- Single condensed metric row: `📄 8 signals · 📅 Next delivery Monday`

**Archive on mobile:**

- Week groups stack; week header sticky on scroll
- Each row: title (full-width), `Read · Export` text links below

### Touch targets

- Primary CTAs: `h-11` minimum on mobile
- ⋯ menus: 44×44px hit area
- Tab strip items: `h-12` (48px)

### Reduced motion

All transitions wrapped: `motion-reduce:transition-none`

---

## 9. Verification Checklist

### Two-zone restructure

- [ ] Zone 1 "This week's briefs" renders above Zone 2 on desktop
- [ ] Zone 1 lists all briefs delivered in the current ISO week, latest first
- [ ] Zone 2 "Your briefs pipeline" renders below Zone 1
- [ ] Zone 2 subtitle reads "Configure, pause, or generate manually."
- [ ] Archive section renders below Zone 2 with week groupings
- [ ] Following Curated Briefs renders last

### Cadence cleanup (per word-level audit §1)

- [ ] Zero instances of "Daily" cadence badge
- [ ] Zero instances of "next run in {n}h"
- [ ] Zero instances of "Updated daily/weekly" curated fallback
- [ ] CadenceBadge no longer rendered on StatusBriefCard

### Header

- [ ] Default copy: "{n} weekly briefs on autopilot · unlimited configs"
- [ ] Escalates to fraction "{n} of {cap}" only at ≥80% cap
- [ ] Free user copy correct
- [ ] At-cap copy includes "⚠ Cap reached" + Upgrade CTA
- [ ] No subtitle paragraph

### Zone 1 (BriefRow)

- [ ] Each row: title · week stamp (absolute) · 1-line summary · Read → · Export ⌄
- [ ] Week stamp **absolute** — never relative
- [ ] Entire row is single `<Link>` to /brief/[id]
- [ ] Export dropdown shows tier-appropriate options
- [ ] Free / Starter sees Pro tooltip on Export hover
- [ ] Default sort = latest delivery first
- [ ] Empty states match copy table

### Zone 2 (StatusBriefCard)

- [ ] Status dots retained
- [ ] Card timer reads "Next delivery {DayName}" or "Generate anytime · 8 credits"
- [ ] No cadence badge
- [ ] 2-row metric layout
- [ ] Unread badge present when unread_count > 0

### Archive

- [ ] Renders only when ≥1 archived brief exists
- [ ] Default shows last 4 weeks
- [ ] Week headers use absolute date format
- [ ] Load-more pagination works
- [ ] Tier-gated history depth respected
- [ ] At history boundary, shows upgrade hint

### Mobile

- [ ] At `<sm`: tab strip with "This week" default
- [ ] "Manage briefs" tab loads pipeline 1-col
- [ ] "Archive" tab loads archive 1-col
- [ ] All CTAs ≥44px touch target
- [ ] BriefRow title+week stack on mobile
- [ ] StatusBriefCard 1-col with metric row condensed

### Vocabulary

- [ ] Page metadata title "Your Briefs"
- [ ] Section headers correct
- [ ] Zero instances of "tracker" / "watch" (count noun) / "digest" / "development" in user-facing UI
- [ ] Internal code unchanged

### Accessibility

- [ ] Status dots: `aria-label="Status: {health}"`
- [ ] Card ⋯ menu: `aria-label="Brief actions"`
- [ ] Unread badges: `aria-label="{count} new signals"`
- [ ] BriefRow as Link: focus ring visible on Tab
- [ ] Mobile tab strip: arrow keys navigate, `aria-selected` reflects state
- [ ] `prefers-reduced-motion: reduce` disables transitions

### Done-criteria from alignment-tasks §6

- [ ] Doc references core-design-philosophy.md as source
- [ ] Brief/Signal nomenclature throughout
- [ ] Zero "daily" / "real-time" / "live" / "alert" / "dashboard" (for artifact view) as primary framing
- [ ] Passes 6-question philosophy review
- [ ] Implemented page passes browser review for "supports periodic workflow"

### Build

- [ ] `pnpm tsc --noEmit` — no type errors
- [ ] `pnpm build` — successful
- [ ] `pnpm lint` — clean

---

## Implementation Notes (engineering-tied)

### Data fetching

`TrackersContent.tsx` adds two queries beyond v2:

1. **This week's delivered briefs** — `digests` rows where `tracker_id IN user.tracker_ids AND created_at >= current_iso_week_start`, ordered `created_at DESC`
2. **Archive briefs** — `digests` rows older than current week, grouped client-side by ISO week, paginated 4 weeks at a time, respecting tier history caps

Both fetched in parallel; prefer server-side aggregation to avoid waterfall.

### Sort stability

When multiple briefs deliver in the same week, secondary sort by `tracker.created_at ASC` for deterministic ordering across visits.

### Day-of-week label generation

"Next delivery Monday" requires resolving the brief's configured `delivery_day_of_week` (added in §2.6 Create/Edit Brief design). When two briefs share the same day, expand to "Mon Apr 29". Use `Intl.DateTimeFormat` with user locale.

### Tier history caps

Client-side filter on archive query results based on `subscription_tier`:

- Free ≤14 days / Starter ≤90 days / Pro ≤365 days / Business ≤730 days

If query returns more, slice client-side and show upgrade hint.

### Mobile tab state

URL hash for mobile tab state (`#this-week`, `#manage`, `#archive`) so back/forward and link-share preserve view. Default `#this-week`.

### Component rename mapping (engineering-handoff)

| v2 component                                   | v4 component                                                  | Action                                |
| ---------------------------------------------- | ------------------------------------------------------------- | ------------------------------------- |
| `src/components/tracker/WatchesHeader.tsx`     | `src/components/tracker/BriefsHeader.tsx`                     | Rename + restructure                  |
| `src/components/tracker/StatusTrackerCard.tsx` | `src/components/tracker/StatusBriefCard.tsx`                  | Rename + modify                       |
| `src/components/tracker/TrackerSection.tsx`    | `src/components/tracker/BriefsPipelineGrid.tsx` (new wrapper) | Wrap with v4 header copy              |
| `src/components/tracker/CadenceBadge.tsx`      | (deprecated render path on cards)                             | Keep file if reused; remove from card |
| —                                              | `src/components/tracker/ThisWeekFeed.tsx`                     | NEW                                   |
| —                                              | `src/components/tracker/BriefRow.tsx`                         | NEW                                   |
| —                                              | `src/components/tracker/BriefsArchive.tsx`                    | NEW                                   |

URL path `/trackers` stays for v3.1 (copy-only nomenclature change per CLAUDE.md). A redirect to `/briefs` can ship as a separate later cleanup.

---

## Open Questions / Future Iterations

1. **Should Zone 2 collapse-by-default after first week?** Users may visit Zone 2 <10% of the time once in steady state. A "Show pipeline" toggle could reduce noise.
2. **Archive search?** At 1-2 year history, week-by-week scrolling becomes painful. Topic + date-range filter is a v3.2 candidate.
3. **Read-state indicators on archived briefs?** Light "✓ read" marker on rows the user has opened.
4. **Bulk export from archive?** "Export all of April" as a single multi-brief PDF — workflow value for consultants.

These do not block v3.1 launch.
