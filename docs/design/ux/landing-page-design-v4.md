# Landing Page Design v4: Workflow-Pivot Conversion

**Supersedes:** `landing-page-design-v3.md` (v3, shipped — see [`../../technical/implementation/landing-page-v3-implementation-plan.md`](../../technical/implementation/landing-page-v3-implementation-plan.md)) and `Pending/landing-page-design-v4-productvisual-chrome-superseded.md` (a parallel ProductVisual-chrome iteration that this v4 obsoletes — its concerns are rolled into this doc's §3.6 product-visual rewrite)
**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.4
**Date:** 2026-04-22
**Priority:** P0 (launch-blocking — single biggest conversion risk per alignment-tasks §4)

> **Version history note:** This doc was originally drafted as "v2" during the v3.1 design sprint (before acknowledging that v3 had already shipped). Renamed to v4 on 2026-04-22 to reflect the actual version sequence: v1 (original) → v2 (preview) → v3 (shipped to prod) → v4 (this doc, v3.1 positioning rewrite).

---

## Context

v1–v3 landing pages were crafted for a different positioning thesis: **"Clarity before your morning meeting"** (v1), shifted to **"Clarity on what matters. Before you have to look for it"** (v3, currently live). Both hero variants are daily-implicit and miss the v3.1 ICP — content creators, consultants, PMs, policy professionals who frame work around weekly cadence, not daily monitoring.

The v3.1 positioning pivot reframes the product around **cadence-bound knowledge workers** producing periodic outputs (weekly LinkedIn posts, weekly client emails, bi-weekly competitor reviews, Monday team syncs, weekly regulatory digests). The hero, persona section, pricing block, and product visual all need rewriting — a more substantive change than any prior landing-page iteration.

Three additional v1 problems compound:

1. **Pricing block reflects v1's 4-variable tier model** (topic cap × daily slots × weekly slots × credits). v3.1 collapses this to 2 variables (weekly slots + credits) with unlimited brief configs as the differentiator.
2. **"Watches" terminology** is retired (per philosophy nomenclature §2).
3. **Product visual shows the ExecutiveSummary component** — but Brief Page v2 dropped the executive summary. The hero proves the wrong product.

This v2 rebuilds the page around the v3.1 ICP, with a real rendered weekly brief as the hero artifact and persona-driven sections that name the user's existing workflow.

---

## Changes from v3 (current production)

(Historical note: v2 and v3 iterations also departed from v1 in various ways; this table lists deltas against v3, since v3 is what's live today per `docs/technical/implementation/landing-page-v3-implementation-plan.md`.)

| #   | Change                                                                                                                                                | Section | Why                                                                                                                                                                                             |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Hero headline**: A/B test 3 candidates, default "Stop researching on Sunday night. SignalBrief delivers the brief you were about to make yourself." | §3      | v3 hero ("Clarity on what matters. Before you have to look for it.") still implies passive monitoring and excludes the v3.1 ICP. New copy names the painful workflow that the product replaces. |
| 2   | **Hero subheadline**: "Clarity before you write, report, or plan."                                                                                    | §3      | Replaces "Clarity before your morning meeting" — generalizes to all cadence-bound producers, not just meeting-prep readers.                                                                     |
| 3   | **Hero product visual**: render a real weekly brief artifact (post-v2 brief-page design), not the legacy ExecutiveSummary                             | §3      | "Show product OUTPUT" principle (philosophy §3). v1's executive-summary visual was retired in brief-page-v2. Mismatch is misleading.                                                            |
| 4   | **Add "See a sample weekly brief" CTA** above the fold, deep-linking to a public sample brief                                                         | §3      | Artifact-first conversion path. Lets prospects experience the artifact before signup. Matches alignment-tasks §2.4.                                                                             |
| 5   | **New Persona section** (was: Watch Showcase): 3-5 cadence-bound persona cards with usage hints                                                       | §4      | Persona-mapped landing pages convert 30-50% better than generic (Unbounce 2024). Names workflow at the surface where ICP self-identification matters most.                                      |
| 6   | **Pricing block rewrite**: 2-variable tier table (weekly slots + monthly credits), "Unlimited brief configs" called out per tier                      | §6      | v3.1 §4.2 tier model. Eliminates 4-variable cognitive load.                                                                                                                                     |
| 7   | **Vocabulary sweep**: "watches" → "briefs"; remove "morning meeting" / "daily" framing                                                                | All     | Philosophy nomenclature §2; alignment-tasks §1 word-level audit.                                                                                                                                |
| 8   | **Trust line update**: "50+ curated briefs · Free to follow · No credit card"                                                                         | §3      | v1 "watches" → "briefs"; otherwise unchanged.                                                                                                                                                   |
| 9   | **Section reordering**: Hero → Personas → Sample brief teaser → Recipe showcase → Pricing → Final CTA → Footer                                        | §2      | Persona section earns its place above the recipe showcase because ICP self-identification gates downstream attention.                                                                           |
| 10  | **Drop "no testimonials" stance carefully**: introduce a trust strip (logos / metrics) only if real assets exist by launch                            | §5      | v1 correctly avoided fake testimonials. v3.1 launch may have early users — open the door without forcing fake content.                                                                          |

---

## 1. Context & Problem

### Audience (v3.1 ICP)

**Cadence-bound knowledge workers** who produce a periodic output and currently do their own pre-output research:

| Sub-persona             | Periodic output             | Current pre-output behavior                              |
| ----------------------- | --------------------------- | -------------------------------------------------------- |
| Content creator         | LinkedIn posts (2-5×/week)  | Manual feed-skimming, news-app browsing, screenshotting  |
| Solo consultant         | Weekly client update        | News alerts, Substack tabs, manual synthesis             |
| Product manager         | Bi-weekly competitor review | Notion + a dozen tabs, manual capture                    |
| Founder                 | Monday team sync prep       | Sunday-night scrolling, panic-research                   |
| Policy / regulatory pro | Weekly regulatory digest    | Email subscriptions, manual filtering, deadline scramble |

These users share: a known cadence, a known output format, a known panic moment ("I need this by [day]"). The product's promise is **automating the research step** of an existing cadence-bound workflow.

### Conversion job

Land → identify own persona → see the artifact (sample brief) → identify pricing → sign up.

5-8 second decision window per philosophy §1. Above-the-fold must carry the entire conversion argument.

### Why v1 fails

- Hero ("Clarity before your morning meeting") names the wrong moment for 4 of 5 personas
- Hero visual proves the wrong product (executive summary block was retired)
- No persona self-identification path
- Pricing reflects retired tier model

---

## 2. Page Structure

```
0. Marketing Header (sticky, auth-aware)
1. ABOVE THE FOLD: Hero — headline + subhead + CTA + sample-brief teaser + product visual
2. PERSONA: "For [content creators / consultants / PMs / founders / policy pros]" — 3-5 persona cards
3. SAMPLE BRIEF TEASER: Embedded read-only brief preview (or link to a curated public sample)
4. RECIPE SHOWCASE: Natural-language brief examples (kept from v1, vocabulary updated)
5. PRICING: 2-variable tier comparison + unlimited-configs callout
6. FINAL CTA: Decision close
7. Footer
```

7 sections — adds Persona above Recipe Showcase. v1 was 4 sections (header, hero, recipes, pricing/CTA, footer). The added density is justified by ICP self-identification being a launch-blocking gap in v1.

---

## 3. Section 1: Hero

### 3.1 Layout

```
┌─────────────────────────────────────────────────────────────────────┐
│ [Hero text — left 50%]                  [Product visual — right 50%]│
│                                                                      │
│ {Headline}                              ┌──────────────────────┐  │
│ {Subhead}                                │ Week of April 22, 26 │  │
│                                          │ EU Fintech Reg       │  │
│ [Get Started Free]  [See sample brief]  │ ─────────────────── │  │
│                                          │ HIGH IMPACT          │  │
│ 50+ curated briefs · Free to follow      │ ▸ MiCA enforcement…  │  │
│                                          │   ACTION: Map…       │  │
│                                          │ ─────────────────── │  │
│                                          │ UPDATES (2)          │  │
│                                          └──────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

### 3.2 Hero copy — A/B test variants (3 candidates)

| Variant         | Headline                                                                                            | Use                                                                                                         |
| --------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **A (Default)** | "Stop researching on Sunday night. SignalBrief delivers the brief you were about to make yourself." | Names the pain moment + the action the product replaces. High specificity. Best for cadence-bound personas. |
| **B**           | "Weekly intelligence, decision-ready — before you need it."                                         | More general; better if persona broadens beyond Sunday-night researchers.                                   |
| **C**           | "The weekly intelligence stack for people who write, report, and plan."                             | Most direct ICP naming; risks alienating prospects who don't self-identify with one of those three verbs.   |

**A/B test setup:**

- Default: Variant A (highest specificity, expected highest conversion for the ICP)
- A/B/C round-robin via PostHog feature flag (`landing_hero_variant`)
- Conversion event: `signup_started` from landing page within session
- Sample size target: 200 conversions per variant before declaring (rough p<0.1 guidance)

### 3.3 Subheadline

Always (regardless of A/B variant):

> Clarity before you write, report, or plan.

- Class: `text-base sm:text-lg text-muted-foreground leading-relaxed max-w-xl mt-5`

### 3.4 CTAs

```
[Get Started Free →]   [See a sample brief]
```

| CTA                | Variant                              | Destination                  | Purpose                      |
| ------------------ | ------------------------------------ | ---------------------------- | ---------------------------- |
| Get Started Free   | `Button size="lg"` (primary)         | `/sign-up`                   | High-commitment conversion   |
| See a sample brief | `Button variant="outline" size="lg"` | `/share/[curated-sample-id]` | Low-commitment artifact view |

- Layout: `flex flex-col sm:flex-row gap-3 mt-8`
- "See a sample brief" replaces v1's "Explore Briefs" — more concrete, more artifact-first

### 3.5 Trust line

```
50+ curated briefs · Free to follow · No credit card
```

- Class: `text-sm text-muted-foreground mt-6 flex flex-wrap items-center gap-x-2`
- Each item separated by `·`

### 3.6 Hero product visual

**This is NOT a screenshot.** It is the actual `BriefPageV2` component layout rendered with curated sample data.

**Spec:**

- Mini brief header bar:
  - Title: `text-sm font-semibold` — "EU Fintech Regulation"
  - Timestamp: `text-xs text-muted-foreground` — "Week of April 22, 2026 · Delivered Monday 6:00 AM" (absolute, no relative)
- HIGH IMPACT section:
  - Section label: `text-xs font-semibold uppercase tracking-wider text-amber-600`
  - One sample signal: title + 1-line significance + ACTION callout
- UPDATES section: collapsed row showing "(2)" — implies depth without consuming space
- Wrapper: `shadow-lg border border-border rounded-md overflow-hidden bg-card`
- No decorative transforms; no fake browser chrome; no app-shell mockup

**Why this rendering:**

- Mirrors what users will receive (matches brief-page-v2 layout)
- Shows BLUF clarity (HIGH IMPACT signal proves "decision-ready")
- Demonstrates artifact framing (Week-of stamp, structured sections)

**Component:** `src/components/marketing/SampleBriefVisual.tsx` — uses real components from the brief module with hardcoded sample data; no separate UI implementation

### 3.7 Hero container specs

- Section: `py-16 lg:py-24`
- Inner: `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`
- Grid: `grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center`
- Headline class: `text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1]`
- Theme exception preserved: hero exceeds app `text-2xl` for marketing impact (per v1 design theme exception)

---

## 4. Section 2: Persona

### 4.1 Purpose

ICP self-identification. The user reads "For solo consultants sending weekly client updates" and thinks "that's me" — committing them to engagement before they evaluate features.

### 4.2 Layout

```
┌──────────────────────────────────────────────────────────────────────┐
│         For people who produce on a cadence:                        │
│                                                                       │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│ │ Content  │ │ Solo     │ │ Product  │ │ Founders │ │ Policy   │  │
│ │ creators │ │ consults │ │ managers │ │          │ │ pros     │  │
│ │          │ │          │ │          │ │          │ │          │  │
│ │ Weekly   │ │ Weekly   │ │ Bi-week  │ │ Monday   │ │ Weekly   │  │
│ │ posts    │ │ client   │ │ comp     │ │ team     │ │ regulato │  │
│ │          │ │ updates  │ │ reviews  │ │ syncs    │ │ digests  │  │
│ └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

### 4.3 Persona cards

Each card:

- Persona name (1 line, `text-base font-semibold`)
- Workflow descriptor (2 lines, `text-sm text-muted-foreground leading-relaxed`)
- Optional small icon at top (lucide-react: `PenLine`, `Users`, `BarChart3`, `Building2`, `ScrollText`)

| Persona          | Workflow descriptor                           |
| ---------------- | --------------------------------------------- |
| Content creators | "For people who post 2-5 times a week"        |
| Solo consultants | "For client updates that go out every Friday" |
| Product managers | "For bi-weekly competitor reviews"            |
| Founders         | "For Monday-morning team syncs"               |
| Policy pros      | "For weekly regulatory digests"               |

### 4.4 Card specs

- `rounded-md border border-border bg-card p-5`
- Hover: `hover:border-foreground/20 transition-colors duration-150`
- No CTA on persona cards (clicking does nothing — they're identification cues, not navigation)
- Optional: persona cards link to a deep-linked sample brief tuned for that persona (e.g., content creator → "Trending AI Tools" sample brief). Defer to v3.2.

### 4.5 Section container

- Section: `py-16 lg:py-20 bg-muted/20 border-y border-border/30`
- Inner: `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`
- Heading: `text-2xl font-bold tracking-tight text-center` — "For people who produce on a cadence:"
- Grid: `grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mt-10`
  - Mobile: 2-col (with policy-pro card spanning second row)
  - Tablet: 3-col (2 rows)
  - Desktop: 5-col (1 row)

---

## 5. Section 3: Sample Brief Teaser

### 5.1 Purpose

Reinforce the "show product output" principle. After persona identification, give the prospect an immediate path to read a real artifact.

### 5.2 Layout

Two presentation options (pick A unless engineering complexity blocks):

**Option A (preferred): Embedded brief preview**

- Inline first 2-3 signals of a curated sample brief
- "Read full brief →" link to `/share/[sample-id]` (anonymous shared-brief flow)
- No interaction inside the embed (no chat, no export) — read-only preview

**Option B (fallback): CTA card**

- Card with "See what a weekly brief looks like" + button → `/share/[sample-id]`
- Use only if embed engineering scope is too large for launch

### 5.3 Specs (Option A)

- Section: `py-16 lg:py-20`
- Container: `max-w-3xl mx-auto px-4 sm:px-6 lg:px-8` (reading-width per philosophy §10)
- Heading: `text-2xl font-bold tracking-tight text-center` — "What a brief actually looks like"
- Subhead: `text-base text-muted-foreground text-center max-w-xl mx-auto mt-3` — "Read a real weekly brief — no signup required."
- Embed wrapper: `mt-10 shadow-md border border-border rounded-md overflow-hidden bg-card`
- "Read full brief →" link: `text-sm text-primary hover:underline mt-6 inline-flex items-center gap-1`

---

## 6. Section 4: Recipe Showcase

### 6.1 Changes from v1

- **Vocabulary**: "watches" → "briefs" everywhere
- **CTA**: "View latest brief" (not "View latest digest" or "View latest watch")
- **Link**: cards link to `/share/[brief-id]` for anonymous viewing (was `/explore/[id]`)
- **Otherwise structurally unchanged from v1 §2 (Watch Showcase)**

### 6.2 "Or describe your own" input

- Placeholder: `"Describe a brief you'd like to receive…"` (was `"Watch for…"`)
- Button: `"Get Started"` → `/sign-up?prefill={query}`

### 6.3 Card content updates

Three sample brief cards. Same structure as v1; updated copy:

| Card | Title                 | Recipe preview                                                                                                   |
| ---- | --------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 1    | EU Fintech Regulation | "Track regulatory developments in EU fintech licensing, MiCA enforcement, and ECB stablecoin positions, weekly." |
| 2    | AI Safety Policy      | "Surface new AI safety frameworks, US/EU regulatory drafts, and notable lab safety publications, weekly."        |
| 3    | DTC Brand Performance | "Monitor weekly performance of mid-cap DTC brands — funding, distribution moves, and category share shifts."     |

(Real curated briefs to be selected at launch — these are placeholder examples.)

---

## 7. Section 5: Pricing

### 7.1 Layout

```
┌──────────────────────────────────────────────────────────────────────┐
│              Pricing — designed for your cadence                    │
│                                                                       │
│    ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐         │
│    │   Free   │  │ Starter  │  │   Pro ⭐ │  │ Business │         │
│    │   $0     │  │  $7.99   │  │  $19.99  │  │  $49.99  │         │
│    │          │  │          │  │          │  │          │         │
│    │ Manual   │  │ 2 weekly │  │ 10 weekly│  │ 30 weekly│         │
│    │ only     │  │ slots    │  │ slots    │  │ slots    │         │
│    │          │  │          │  │          │  │          │         │
│    │ 40 life- │  │ 300/mo   │  │ 1,500/mo │  │ 5,000/mo │         │
│    │ time crd │  │ credits  │  │ credits  │  │ credits  │         │
│    │          │  │          │  │          │  │          │         │
│    │ Unlimited│  │ Unlimited│  │ Unlimited│  │ Unlimited│         │
│    │ configs  │  │ configs  │  │ configs  │  │ configs  │         │
│    │          │  │          │  │          │  │          │         │
│    │ —        │  │ Email    │  │ +PDF·MD  │  │ +CSV·Tea │         │
│    │          │  │ delivery │  │ export   │  │ m share  │         │
│    │          │  │          │  │          │  │          │         │
│    │ [Start]  │  │ [Start]  │  │ [Start]  │  │ [Start]  │         │
│    └──────────┘  └──────────┘  └──────────┘  └──────────┘         │
└──────────────────────────────────────────────────────────────────────┘
```

### 7.2 Tier specs (per `app-positioning-v3-workflow-pivot.md` §4.2 / CLAUDE.md tier table)

| Tier         | Price     | Weekly slots | Monthly credits | Brief configs | Email delivery | Export         | History | Notes              |
| ------------ | --------- | ------------ | --------------- | ------------- | -------------- | -------------- | ------- | ------------------ |
| **Free**     | $0        | Manual only  | 40 lifetime     | Unlimited     | —              | —              | 14 days | —                  |
| **Starter**  | $7.99/mo  | 2            | 300             | Unlimited     | ✓              | —              | 90 days | —                  |
| **Pro ⭐**   | $19.99/mo | 10           | 1,500           | Unlimited     | ✓              | PDF + Markdown | 1 year  | Most popular       |
| **Business** | $49.99/mo | 30           | 5,000           | Unlimited     | ✓              | PDF + MD + CSV | 2 years | Team-share up to 3 |

### 7.3 Pricing card specs

- Container: `rounded-md border border-border bg-card p-6`
- Pro card: highlighted with `border-primary border-2` and `⭐ Most popular` ribbon at top-right (`text-xs font-semibold text-primary`)
- Tier name: `text-lg font-semibold tracking-tight`
- Price: `text-3xl font-bold` + `/mo` in `text-sm text-muted-foreground`
- Bullet rows: `space-y-3 mt-6 text-sm`
- Each bullet: `flex items-start gap-2` with checkmark or em-dash
- "Unlimited brief configs" highlighted with `text-foreground font-medium` (vs other rows in `text-muted-foreground`) — this is the differentiator
- CTA: `Button variant="default" size="sm" className="w-full mt-6"` — "Start Free" / "Start Starter" / etc.

### 7.4 Comparison strip below tiers

```
What's a "weekly slot"?  A scheduled brief delivered every week on autopilot.
What are credits?  Each manual brief = 8 credits. Each follow-up question = 1 credit.
```

- Class: `text-sm text-muted-foreground text-center max-w-2xl mx-auto mt-10`

### 7.5 Section container

- Section: `py-16 lg:py-24 bg-muted/20 border-y border-border/30`
- Container: `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`
- Heading: `text-2xl font-bold tracking-tight text-center`
- Subheading: `text-base text-muted-foreground text-center max-w-xl mx-auto mt-3`
- Grid: `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-12`

---

## 8. Section 6: Final CTA

```
                Ready to stop researching on Sunday night?
            Set up your first brief in under 2 minutes.

                   [Get Started Free →]   [See a sample brief]
```

- Section: `py-16 lg:py-24 text-center`
- Heading: `text-2xl sm:text-3xl font-bold tracking-tight`
- Subhead: `text-base text-muted-foreground mt-3`
- CTA row: `flex flex-col sm:flex-row gap-3 justify-center mt-8`

---

## 9. Anonymous vs Authenticated Variants

- Marketing Header: auth-aware. Authenticated users see "Dashboard" link instead of Sign In / Get Started Free.
- Authenticated user landing on `/`: should redirect to `/trackers` (or `/onboarding` if not onboarded). Existing logic preserved.
- Anonymous user: full v2 page renders.

No anonymous-specific copy variants on the page itself (the entire page is anonymous-targeted).

---

## 10. Mobile Responsive Behavior

| Element                   | Desktop                     | Mobile                                                        |
| ------------------------- | --------------------------- | ------------------------------------------------------------- |
| Hero                      | 2-col grid (text \| visual) | Stacked (text first, then visual)                             |
| Hero CTAs                 | Inline `flex-row`           | Stacked `flex-col`, full-width `Button size="lg"`             |
| Persona cards             | 5-col grid                  | 2-col grid (5 cards stack into 2-3 rows)                      |
| Sample brief teaser embed | Full reading-width embed    | Same, padded to viewport                                      |
| Recipe showcase           | 3-col grid                  | 1-col stack                                                   |
| Pricing tiers             | 4-col grid                  | 1-col stack with Pro card highlighted (border-primary) at top |
| Final CTA                 | Inline buttons              | Stacked, full-width                                           |

### Touch targets

- All primary CTAs `Button size="lg"` (`h-11` / 44px minimum)
- Persona cards `min-h-24` for comfortable thumb-tap (no nav action, but consistent treatment)
- Pricing CTAs `Button size="sm"` but `h-11` on mobile via min-height override

---

## 11. Verification Checklist

### Hero (§3)

- [ ] Headline matches selected A/B variant (default = Variant A)
- [ ] Subhead reads exactly "Clarity before you write, report, or plan."
- [ ] CTAs: "Get Started Free →" + "See a sample brief"
- [ ] "See a sample brief" links to a public `/share/[sample-id]` brief
- [ ] Trust line uses "briefs" (not "watches")
- [ ] Product visual renders BriefPageV2-style layout (Week-of stamp, HIGH IMPACT signal, UPDATES count)
- [ ] No "morning meeting" / "today" / "daily" copy anywhere in hero
- [ ] PostHog feature flag `landing_hero_variant` controls A/B selection

### Persona (§4)

- [ ] Section heading: "For people who produce on a cadence:"
- [ ] 5 persona cards render (or 3 if engineering scopes down — content creators, consultants, PMs minimum)
- [ ] Each card: persona name + workflow descriptor; no CTA
- [ ] Mobile: 2-col grid; Desktop: 5-col grid

### Sample brief teaser (§5)

- [ ] Embedded preview shows first 2-3 signals from a curated sample
- [ ] "Read full brief →" links to `/share/[sample-id]`
- [ ] No interactive elements inside the embed (read-only)

### Recipe showcase (§6)

- [ ] All copy uses "briefs" (not "watches")
- [ ] Cards link to `/share/[brief-id]`
- [ ] "Or describe your own" placeholder uses "brief" language
- [ ] Get Started button passes prefill query to `/sign-up`

### Pricing (§7)

- [ ] 4 pricing cards: Free / Starter / Pro / Business
- [ ] Pro highlighted with border + "⭐ Most popular" ribbon
- [ ] Each card explicitly shows "Unlimited brief configs" with `font-medium` weight
- [ ] No reference to "topic cap" or "daily slots" (4-variable model retired)
- [ ] Tier prices match: $0 / $7.99 / $19.99 / $49.99
- [ ] Comparison strip explains "weekly slot" + "credit" below tiers

### Final CTA (§8)

- [ ] Heading: "Ready to stop researching on Sunday night?"
- [ ] Sub: "Set up your first brief in under 2 minutes."
- [ ] CTAs match Hero CTAs (Get Started Free + See a sample brief)

### Vocabulary (per word-level audit §1)

- [ ] Zero instances of "morning meeting"
- [ ] Zero instances of "watches" (count noun) in user-facing copy
- [ ] Zero instances of "tracker" / "digest" / "development"
- [ ] Zero instances of "5 daily briefings"
- [ ] "Today's brief" replaced by "this week's brief" or "Week of [Date]" stamp anywhere it appears

### Authentication

- [ ] Authenticated users redirected to `/trackers` (or `/onboarding`)
- [ ] Marketing header shows "Dashboard" for authenticated users

### Build

- [ ] `pnpm tsc --noEmit` — no type errors
- [ ] `pnpm build` — successful
- [ ] PostHog event `landing_hero_variant` fires with variant ID
- [ ] PostHog event `signup_started` fires from CTA clicks with variant attribution

### Done-criteria from alignment-tasks §6

- [ ] Doc references core-design-philosophy.md as source
- [ ] No "daily / real-time / live / alert / dashboard" framing
- [ ] Implemented page passes browser review for "supports periodic workflow"

---

## Implementation Notes

### Component changes (engineering-handoff)

| Component (path)                                 | Status        | Notes                                                    |
| ------------------------------------------------ | ------------- | -------------------------------------------------------- |
| `src/components/marketing/HeroSection.tsx`       | **MODIFIED**  | New copy, new CTAs, swap visual to SampleBriefVisual     |
| `src/components/marketing/SampleBriefVisual.tsx` | **NEW**       | Renders BriefPageV2 layout with hardcoded sample data    |
| `src/components/marketing/PersonaSection.tsx`    | **NEW**       | 5 persona cards with descriptors                         |
| `src/components/marketing/SampleBriefTeaser.tsx` | **NEW**       | Embedded read-only brief preview                         |
| `src/components/marketing/RecipeShowcase.tsx`    | **MODIFIED**  | Vocabulary update (watches → briefs); link target update |
| `src/components/marketing/PricingSection.tsx`    | **MODIFIED**  | Rewrite to 2-variable v3.1 tier table                    |
| `src/components/marketing/FinalCTA.tsx`          | **NEW**       | Bottom-of-page conversion close                          |
| `src/components/marketing/MarketingHeader.tsx`   | **UNCHANGED** | v1 auth-aware logic preserved                            |
| `src/app/page.tsx`                               | **MODIFIED**  | Compose new section order                                |
| `src/lib/analytics/events.ts`                    | **MODIFIED**  | Add `landing_hero_variant_viewed` event                  |

### Data needs

- Curated public sample brief ID (must be `is_public=true` with shareable URL) for "See a sample brief" CTAs and teaser embed
- PostHog feature flag `landing_hero_variant` with A/B/C variants (33/33/33 split)

### Analytics

- `landing_hero_variant_viewed` (variant_id) — fires on hero render
- `landing_cta_clicked` (cta_id, variant_id) — fires on any CTA click
- `signup_started` (source: 'landing', variant_id) — fires when user reaches `/sign-up` from landing
- Existing `signup_completed` continues to attribute via UTM / referrer

---

## Out of scope for v2

- Trust strip (logos / metrics) — v3.2 once real assets exist
- Persona-deep-linked sample briefs (each persona card → sample tuned for them) — v3.2
- Interactive product demo (vs static visual) — v3.2 if conversion plateaus
- International pricing / locales — v3.2

---

## Open questions

1. **Default A/B variant**: Variant A is highest-specificity but narrowest. If the landing-page audience skews broader at launch (paid traffic / social), Variant B may convert better. Recommendation: launch all three; demote losing variants after 200 conversions per variant.
2. **Persona section: 5 vs 3?** 5 is comprehensive but cluttered on mobile (2 rows). 3 is tighter but excludes founders + policy-pros. Default 5; consider reducing to 3 if mobile heatmaps show fall-off.
3. **Sample brief teaser embedded vs link**: Engineering effort matters. If embed delays launch, fall back to CTA card (Option B). Re-evaluate post-launch.
4. **Pricing card order**: Free first (current) vs Pro first (anchor pricing). Anchor-pricing convention says Pro left, but executive transparency says Free → progression. Default Free → Starter → Pro → Business. Test post-launch.

These do not block v3.1 launch.
