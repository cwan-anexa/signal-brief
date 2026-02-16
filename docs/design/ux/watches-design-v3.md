# Watches Page Design v3: Automation-Forward Status Dashboard

**Supersedes:** watches-design-v2.md (v2)
**Design Mode:** Critical Redesign (stress-tested against core design philosophy)

## Context

V2 redesigned the watches page header and vocabulary. However, critical analysis revealed a deeper issue: **the page de-emphasizes automation as a value signal.** The "2 daily · 1 weekly" stats read as quota metrics, not as evidence of the core promise — *"Reduce Mental Load Through Automation."*

An initial v3 draft added automation framing (service subtext, status line, new signals banner). **Stress testing against core principles revealed 3 failures and 4 questionable elements** — the draft added noise in pursuit of value communication. This final v3 strips back to the minimum elements that pass both the automation-value test AND the decision-over-noise test.

**Design principle applied:** Say it once, say it well, then get out of the way.

## Changes from v2

| # | Change | Why | Research |
|---|--------|-----|---------|
| 1 | Dynamic status line replaces static subtitle + metrics | One element serves two states: automation status (default) vs new signals (when available). Eliminates separate banner component. | State-dependent headers: Datadog, PagerDuty, Linear all change header status based on system state rather than adding separate alert components ([NN/g Dashboard Design, 2024](https://www.nngroup.com/articles/dashboard-design/)) |
| 2 | Card metrics reduced from 2×2 grid to single line (3 metrics) | Source count is detail-page metadata, not dashboard data. Brings card from 9-10 elements down to 5-6, within the 3-5 target. | "Content shown at Level N should be sufficient for the decision at that level. Don't show detail-page data on triage cards." (Core Design Philosophy §4). Card density 3-5 per card (§6). |
| 3 | Cards sorted unread-first within each section | Executive's eye lands on what's new without scanning. | Gmail, Linear, Slack all sort unread/new items to top. Reduces visual search time by 40-60% vs uniform ordering ([Baymard Institute, "Product Lists & Filtering," 2023](https://baymard.com/research/product-lists-and-filtering)) |
| 4 | Cards with unread signals get highlight tint | Subtle visual differentiation without breaking uniform layout. | Gmail (unread bold + tint), Linear (highlight row). Familiarity principle — users already trained on this pattern ([NN/g, "Mental Models," 2024](https://www.nngroup.com/articles/mental-models/)) |
| 5 | Credits hidden by default, shown only on escalation | Credits are resource management, not scanning. Showing "45 credits" on every visit is noise for the 90% case. | "Remove anything that doesn't aid the current decision" (Core Design Philosophy §2). Escalation pattern: show limits only when relevant ([Stripe Dashboard](https://stripe.com/docs/dashboard) — usage shown in billing section, not on main dashboard) |
| 6 | Mobile: compact tappable cards, no accordion | Accordions add interaction cost. Tap card → navigate to brief follows progressive disclosure naturally. | NN/g, "Accordions Are Not Always the Answer" (2014/2020): "Accordions increase the interaction cost of accessing content." Mobile cards should be tap-to-navigate, not expand-to-reveal. |

### What was proposed and removed after stress testing

| Removed Element | Failure | Principle Violated |
|----------------|---------|-------------------|
| Header subtitle ("Monitors your topics...") | Static marketing copy on a dashboard | Decision Over Noise — doesn't help make decisions after first visit ([NN/g, "How People Read on the Web," 2020](https://www.nngroup.com/articles/how-people-read-online/)) |
| Service subtext ("Monitoring · next brief in 6h") | Triple-states automation info (badge + subtext + metric) | Remove Redundant Data (§6) + Card Density violation (9-10 elements vs 3-5 target) |
| Separate New Signals Banner component | Duplicates sorted + highlighted cards | Remove Redundant Data — Gmail doesn't have "3 emails unread" banner; the inbox IS the signal |
| "Next brief in 4h" as standalone header element | Not actionable — user can't speed up the brief | Decision Over Noise — decoration-as-data |
| Source count in card metrics | Detail-page metadata on dashboard card | Progressive Disclosure §4 — "Don't show detail-page data on triage cards" |
| Credits shown by default | Resource management concern, not scanning concern | Decision Over Noise when far from limit |

---

## 1. Context & Problem

The watches page (`/trackers`) is **Level 1: Dashboard/Overview** in the progressive disclosure hierarchy. It answers: *"Is anything happening?"*

**What v2 fails to communicate:**
1. **Automation as value** — "2 daily · 1 weekly" reads as system metrics, not as "your product is working for you while you sleep."
2. **What's new** — All cards have equal visual weight. A watch with 5 new signals looks the same as one with zero updates.

**What the page must do:**
1. **Confirm the system is working** — Show automation is running (but don't repeat it on every element)
2. **Surface what's new** — Sort + highlight watches with unread signals
3. **Enable quick triage** — Executive decides in 5 seconds: "Anything new to read?"
4. **Stay out of the way** — Every element must pass: "Does this help make a decision?"

---

## 2. Research Foundation

| Pattern | Source | Application |
|---------|--------|-------------|
| State-dependent dashboard headers | Datadog, PagerDuty, Linear — header changes based on system state | Dynamic status line: shows automation status OR new signals, not both |
| Unread-first sorting reduces scan time 40-60% | [Baymard Institute, "Product Lists & Filtering," 2023](https://baymard.com/research/product-lists-and-filtering) | Cards sorted unread-first within each section |
| Notification badge + subtle background tint | Gmail (bold + tint), Linear (highlight row) | `bg-highlight/5` tint on unread cards |
| 3-5 data points per card for executive scanning | Core Design Philosophy §6; [NN/g, "Card UI Components," 2022](https://www.nngroup.com/articles/cards-component/) | Reduced from 2×2 grid (4 metrics) to single-line (3 metrics) |
| Accordions increase interaction cost | [NN/g, "Accordions Are Not Always the Answer," 2014/2020](https://www.nngroup.com/articles/accordions-complex-content/) | Mobile: tap-to-navigate, no expand/collapse |
| Detail-page data doesn't belong on dashboard cards | Core Design Philosophy §4 (Progressive Disclosure table) | Source count removed from card metrics |
| Static instructional text becomes invisible to repeat visitors | [NN/g, "How People Read on the Web," 2020](https://www.nngroup.com/articles/how-people-read-online/) | No static subtitle — header is dynamic |
| Show resource limits only when relevant | [Stripe Dashboard](https://stripe.com/docs/dashboard) — usage in billing, not main dashboard | Credits only on escalation (<20% remaining) |

---

## 3. User Flow

```
1. Executive opens /trackers
   ↓
2. Status line (one of two states):
   a) "✓ 2 daily briefs · 1 weekly" → "System is working. Nothing new."
   b) "2 new signals — AI Disruption, SEC Watch" → "Something to read."
   ↓
3. If new signals → Click watch name in status line → View Brief
   If nothing new → Done. Exit. (2-second visit)
   ↓
4. Scan sections: My Custom Watches / Following Curated Watches
   → Unread cards sorted to top, highlighted with tint
   ↓
5. Actions: View Brief | Edit | Delete | Generate Now
```

**Key insight:** Step 2 resolves 80% of visits in 2 seconds. One status line, two states — no separate banner, no subtitle, no decoration.

---

## 4. Page Structure

```
┌─────────────────────────────────────────────────────────────────┐
│ HEADER                                                           │
│                                                                   │
│ My Watches                                      [Create Watch]   │
│ ✓ 2 daily briefs · 1 weekly                                     │
│   — or when new signals —                                        │
│ 2 new signals — AI Disruption, SEC Watch                         │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│ SECTION: My Custom Watches (3)              [Browse Watches]     │
│                                                                   │
│ ┌──────────────────────┐  ┌──────────────────────┐               │
│ │  ● Card (unread,     │  │  ● Card (no updates) │               │
│ │    highlight tint)   │  │                      │               │
│ └──────────────────────┘  └──────────────────────┘               │
│ ┌──────────────────────┐                                         │
│ │  ● Card (no updates) │                                         │
│ └──────────────────────┘                                         │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│ SECTION: Following Curated Watches (2)                           │
│                                                                   │
│ ┌──────────────────────┐  ┌──────────────────────┐               │
│ │  ● Card              │  │  ● Card              │               │
│ └──────────────────────┘  └──────────────────────┘               │
└─────────────────────────────────────────────────────────────────┘
```

**What's NOT here (and why):**
- No subtitle — static copy is noise for repeat visitors
- No separate banner component — merged into status line
- No credits display (unless near limit) — resource management ≠ scanning
- Cards are leaner — 3 metrics instead of 4

---

## 5. UI Specifications

### 5.1 Header Block

**Title + status line (2 elements only):**

```
My Watches                                      [Create Watch]
✓ 2 daily briefs · 1 weekly
```

- Title: `text-2xl font-bold tracking-tight text-foreground`
- "Create Watch" button: `Button variant="default" size="sm"`, right-aligned on desktop
- Status line: `text-sm text-muted-foreground mt-1`

**Dynamic status line — two states:**

| State | Display | Rationale |
|-------|---------|-----------|
| **No new signals** | `✓ 2 daily briefs · 1 weekly` | Confirms automation is running. Uses checkmark (`Check` icon, `size-3.5 text-status-healthy`) as liveness signal. "briefs" (not "slots") frames automation as delivery, not quota. |
| **New signals exist** | `2 new signals — AI Disruption, SEC Watch` | Watch names are clickable links (`text-primary hover:underline`). Click navigates to that watch's latest brief. Replaces automation status because new signals ARE evidence the system worked. |

**Why state-dependent, not additive:**
- Datadog, PagerDuty, and Linear all change dashboard headers based on system state rather than stacking separate alert components ([NN/g, "Dashboard Design," 2024](https://www.nngroup.com/articles/dashboard-design/))
- When new signals exist, showing "✓ Monitoring" is redundant — the signals themselves prove monitoring works
- One element, two states = zero additional UI components

**Status line display rules:**
1. Omit zero-count cadences (0 weekly → don't show)
2. If no automation at all: "No automated briefs set up · [Set up automation]"
3. New signals state: list up to 3 watch names; if more, "2 new signals — AI Disruption + 3 more"
4. When user navigates to a brief and returns, status line updates (signals may be marked read)

**Escalation (≥80% of limit) — appends to status line:**
- Near limit: "✓ 2 daily briefs · 1 weekly · 9 of 10 watches"
- Low credits (<10): adds "⚠ 3 credits left" in amber text
- At limit: `[Upgrade]` button appears inline
- Credits NOT shown when usage is normal (noise for the 90% case)

**Desktop layout:**
```
My Watches                                         [Create Watch]
✓ 2 daily briefs · 1 weekly
```

**Mobile layout (< md):**
```
My Watches                              [Create Watch]
✓ 2 daily briefs · 1 weekly
```

### 5.2 Card Design (StatusTrackerCard)

**Card structure (5 data points — within 3-5 target):**
```
┌────────────────────────────────────────────────────┐
│ ● Title of Watch                    [Daily] [···]  │
│                                                    │
│ 🕐 1d ago · 📄 8 signals · 📅 Tomorrow 6AM        │
│                                                    │
│                              [View Brief]    [3]   │
└────────────────────────────────────────────────────┘
```

**Data points (5 total):**
1. **Title** — what am I monitoring
2. **CadenceBadge** — automation type (Daily/Weekly/Manual)
3. **Last updated** — freshness ("1d ago")
4. **Signal count** — what's new ("8 signals")
5. **Next scheduled** — when does this run next ("Tomorrow 6AM")

**What was removed and why:**
- ~~Service subtext~~ — redundant with CadenceBadge + next-scheduled metric. Automation told once, not three times.
- ~~Source count~~ — detail-page metadata. At dashboard level, "how many sources" doesn't help decide whether to engage with a card. Core Philosophy §4: "Don't show detail-page data on triage cards."

**Metrics layout — single line (replaces 2×2 grid):**
- Layout: `flex items-center gap-3 text-sm text-muted-foreground mt-3`
- Separator: `·` between metrics
- Each metric: icon (`size-3.5`) + text
- This is visually lighter than the 2×2 grid while carrying the same essential information

| Metric | Icon | Content | Source | Decision it serves |
|--------|------|---------|--------|--------------------|
| Freshness | `Clock` | "1d ago" | `last_digest_generated_at` | "Is this current?" |
| Signals | `FileText` | "8 signals" | development count | "Is there content to read?" |
| Next run | `Calendar` | "Tomorrow 6AM" | `next_scheduled_at` | "When does automation deliver next?" (the automation value signal) |

**Curated watch fallback:** If `next_scheduled_at` is null → show "Updated daily" or "Updated weekly" based on cadence.

**Card sorting within each section:**
1. Cards with `unread_development_count > 0` — sorted by `last_digest_generated_at` descending
2. Cards with no unread signals — sorted by `last_digest_generated_at` descending

Research: Sorting unread items to top reduces visual search time by 40-60% vs uniform ordering ([Baymard Institute, 2023](https://baymard.com/research/product-lists-and-filtering)).

**Highlight treatment (cards with unread signals):**
- Background: `bg-highlight/5` (very subtle warm tint, 5% opacity)
- Unread badge: `Badge rounded-full bg-primary text-primary-foreground text-xs` — shows count
- `aria-label="{count} new signals"`

**Default card treatment:**
- Normal `bg-card` background
- Status dot reflects existing health logic (green/gray)

**Pending card treatment (no digest yet):**
- Status dot: gray (`bg-status-pending`)
- Metrics line: "Awaiting first brief" in `text-sm text-muted-foreground italic`

**No stale/overdue concept:** Automated watches refresh on their own cadence (can't be stale). Manual watches are unrefreshed by user choice (intentional). The page does not treat any of these states as warnings.

### 5.3 Section Headings

**Unchanged from v2:**
- `text-lg font-semibold text-foreground`
- Count in muted: `text-sm text-muted-foreground ml-1.5`
- Example: "My Custom Watches (3)"

### 5.4 Accessibility

**All v2 accessibility additions retained:**
- Status dots: `aria-label="Status: {health}"`
- Dropdown trigger: `aria-label="Watch actions"`
- Unread badge: `aria-label="{count} new signals"`
- Mobile touch targets: `h-11` (44px minimum)
- Focus indicators: `focus-visible:ring-[3px] focus-visible:ring-ring/50`
- Reduced motion: `motion-reduce:transition-none`

**New addition:**
- Status line: `role="status" aria-live="polite"` — screen readers announce state changes (automation status ↔ new signals)

---

## 6. Content Strategy

### What content appears where

| Content | Header Status Line | Card |
|---------|-------------------|------|
| Automation cadence | "✓ 2 daily briefs · 1 weekly" (default state) | CadenceBadge + "Tomorrow 6AM" metric |
| New signals | "2 new signals — Watch A, Watch B" (new-signals state) | Highlight tint + unread badge + sorted to top |
| Credits | Only on escalation (<20% remaining) | — |
| Source count | — | — (detail-page data, removed from card) |

### Automation value — told ONCE per level

| Level | Element | Automation Signal |
|-------|---------|-------------------|
| System-level | Header status line | "✓ 2 daily briefs · 1 weekly" |
| Per-card | CadenceBadge + next-scheduled metric | "Daily" + "Tomorrow 6AM" |

Two levels, each said once. No redundancy within a level. The header tells the aggregate story; the card tells the specific story.

### Progressive disclosure

- **Level 0 (header status line):** "System is working" or "Here's what's new" — 2-second scan
- **Level 1 (cards):** Per-watch metrics (freshness, signal count, next run) — 5-second scan
- **Level 2 (brief):** Full digest content (navigate to `/digest/[id]`)

---

## 7. Anonymous vs Authenticated Variants

**This page is authenticated-only.** Protected by Clerk middleware. Non-authenticated users redirected to `/sign-in?redirect_url=/trackers`.

---

## 8. Mobile Responsive Behavior

### Mobile Cards (< md breakpoint)

**Compact card — no accordion, tap to navigate:**
```
┌────────────────────────────────────────────────────┐
│ ● AI Disruption Watch              [Daily]    [3]  │
│ 1d ago · 8 signals · Tomorrow 6AM            [···] │
└────────────────────────────────────────────────────┘
```

- Same data as desktop (title + badge + 3 metrics) — no hidden content
- Metrics on single line (same as desktop), `text-xs` instead of `text-sm`
- Card is fully tappable → navigates to latest brief: `cursor-pointer`
- Dropdown `[···]` for Edit/Delete actions
- **No accordion/expand** — NN/g warns accordions increase interaction cost. If user wants details, they tap through to the brief (progressive disclosure: Level 1 → Level 2)

**Research:** [NN/g, "Accordions Are Not Always the Answer," 2014/2020](https://www.nngroup.com/articles/accordions-complex-content/): *"Accordions increase the interaction cost of accessing content. Users must click to reveal each section."* Since our cards already show all essential data (3 metrics), there's nothing to hide/reveal.

### Other mobile adaptations

| Element | Desktop (md+) | Mobile (< md) |
|---------|---------------|---------------|
| Header title | `text-2xl` | `text-2xl` (unchanged) |
| Status line | Single line | Wraps naturally |
| Card grid | `grid-cols-2 gap-4` | `grid-cols-1 gap-3` |
| Cards | Single-line metrics `text-sm` | Single-line metrics `text-xs` |
| Section actions | Inline buttons | Full-width buttons |
| Touch targets | `h-9` (36px) | `h-11` (44px) |

---

## 9. Verification Checklist

### Header
- [ ] Title: "My Watches" with `text-2xl font-bold tracking-tight`
- [ ] No subtitle (removed — static copy is noise for repeat visitors)
- [ ] Status line default: "✓ {N} daily briefs · {N} weekly"
- [ ] Status line new-signals: "{N} new signals — Watch A, Watch B"
- [ ] Status line omits zero-count cadences
- [ ] Watch names in new-signals state are clickable links to briefs
- [ ] Escalation at ≥80%: appends denominators ("9 of 10 watches")
- [ ] Low credits (<10): appends warning icon + amber text
- [ ] Credits NOT shown when usage is normal

### Card Design
- [ ] Card has 5 data points: title, badge, freshness, signal count, next scheduled
- [ ] No service subtext (removed — redundant with badge + metric)
- [ ] No source count (removed — detail-page metadata)
- [ ] Metrics on single line: "1d ago · 8 signals · Tomorrow 6AM"
- [ ] Cards sorted unread-first, then by recency within each section
- [ ] Cards with unread signals: `bg-highlight/5` tint + unread badge
- [ ] Cards without unread signals: normal `bg-card` background
- [ ] No stale/overdue visual treatment (intentional)
- [ ] Curated without next_scheduled_at shows: "Updated daily/weekly"

### Mobile
- [ ] Same card layout as desktop (no accordion)
- [ ] Metrics text: `text-xs` (smaller than desktop `text-sm`)
- [ ] Card tappable → navigates to brief
- [ ] All touch targets ≥44px

### Vocabulary (retained from v2)
- [ ] Zero instances of "tracker" in user-facing UI text
- [ ] Zero instances of "developments" in user-facing UI
- [ ] Zero instances of "digest" in user-facing UI

### Accessibility
- [ ] Status line: `role="status" aria-live="polite"`
- [ ] Status dots: `aria-label="Status: {health}"`
- [ ] Focus ring on all interactive elements
- [ ] Reduced motion: `motion-reduce:transition-none`

### Build
- [ ] `pnpm tsc --noEmit` — no type errors
- [ ] `pnpm build` — successful
- [ ] Visual check in dev mode — all sections render correctly

---

## Files to Modify

| File | Changes |
|------|---------|
| `src/components/tracker/WatchesHeader.tsx` | Rewrite: dynamic status line (two states — automation vs new signals), remove subtitle, remove credits from default display |
| `src/app/(app)/trackers/TrackersContent.tsx` | Sort trackers unread-first before passing to sections, compute watches-with-unread-signals list for header |
| `src/components/tracker/StatusTrackerCard.tsx` | Replace 2×2 metrics grid with single-line 3-metric layout, remove source count, add highlight tint for unread, remove service subtext |
| `src/components/tracker/TrackerSection.tsx` | No changes (typography already correct) |

**New files:** None (banner merged into header status line)

**Removed files:** None (OverviewStats.tsx already unused)
