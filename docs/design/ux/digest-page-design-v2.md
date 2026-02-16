# Digest Page Design v2: Targeted Fixes from Critical Analysis

**Supersedes:** digest-page-design.md (v1)
**Design Mode:** Critical Redesign → V1 with targeted fixes

---

## Context

The v1 digest page design was stress-tested against core design philosophy and industry UX research. A full alternative (compact headline rows, 3-field summary, no per-card actions) was designed and then stress-tested back against the same principles. The stress test revealed that **v1's core design decisions were well-grounded** — visible significance, 4-field summary, and per-card action all serve real user needs backed by research.

However, 3 specific issues survived the stress test as genuine improvements:

1. **Action fatigue** — Per-card ACTION rows on all 5-7 cards creates 6+ action encounters per digest (Hick's Law)
2. **Mobile scanning** — V1's scaled-down desktop wastes mobile screen space; a purpose-built mobile view is better
3. **Card height optimization** — Removing ACTION from medium/low cards reduces card height, fitting more items in viewport

**What this v2 IS:** V1 with 3 targeted fixes. Same architecture, same visual language, same intelligence positioning.
**What this v2 IS NOT:** A paradigm shift. The compact headline list approach was explored and rejected after stress testing.

---

## Design Comparison Summary

| Dimension | V1 Approach | V2 Approach | Selection |
|-----------|-------------|-------------|-----------|
| Layout | Full prose cards (~120-150px each) | Full prose cards, optimized height (~90-100px for medium/low) | **V1 modified** |
| Executive Summary | 4 labeled fields always visible | 4 fields retained (unchanged) | **V1** |
| Action Placement | ACTION row on every card | ACTION on HIGH IMPACT cards only | **V2** |
| Importance Display | Section headers (HIGH IMPACT / UPDATES) | Section headers (unchanged) | **V1** |
| Mobile Strategy | Same structure, scaled down | Purpose-built compact list for mobile | **V2** |
| Anonymous CTAs | 3 touchpoints (header + inline + bottom) | 3 touchpoints (unchanged) | **V1** |

## Changes from v1

| # | Change | Section | Why | Trade-off |
|---|--------|---------|-----|-----------|
| 1 | ACTION rows only on HIGH IMPACT cards | §Development List | Action fatigue: 6 action encounters for 5-item digest. Hick's Law — when everything is actionable, nothing feels urgent. Removing ACTION from medium/low cards reduces noise while preserving it where it matters most. | Medium/low cards lack explicit next steps at triage level (available on detail page) |
| 2 | Purpose-built mobile compact view | §Mobile | Mobile execs scan on the go. V1's scaled-down desktop shows 1-2 cards after summary. Compact headline list shows 5-6 items. Gmail/Outlook inbox pattern. | Different experience from desktop |
| 3 | Reduced card height for medium/low items | §Development List | Without ACTION row, medium/low cards are ~90px instead of ~120-150px. More items visible in viewport. 2 high + 5 medium = ~380px + ~450px = ~830px (vs ~1050px in v1). | Inconsistent card height between importance tiers (but this reinforces visual hierarchy) |

---

## What v1 Got Right (Validated by Stress Test)

These v1 decisions were challenged by the v2 alternative and **survived stress testing**:

### 1. Visible Significance on Every Card — VALIDATED

**Challenge:** Compact headline rows (v2) hide significance behind expand/collapse.
**Stress test result:** [NN/g information scent research](https://www.nngroup.com/articles/information-scent/) shows "preview snippets provide better decision-making support than titles alone." [NN/g accordion research](https://www.nngroup.com/articles/accordions-on-desktop/) warns "valuable content hidden under an accordion may be missed altogether." Hiding significance undermines the "intelligence, not news" positioning that differentiates SignalBrief from news feeds.
**Decision:** Keep significance visible on all cards. The AI synthesis is the product's core value — hiding it contradicts [core-design-philosophy.md §9](docs/design/ux/core-design-philosophy.md): "Wherever AI content appears, it should be a synthesis."

### 2. 4-Field Executive Summary — VALIDATED

**Challenge:** Drop "Watch For" to save ~50px vertical space (3-field summary).
**Stress test result:** [Core-design-philosophy.md §3](docs/design/ux/core-design-philosophy.md) explicitly defines a 4-step Decision-First Framework (What → Why → Do → Next). The summary-level "Watch For" is a **cross-development synthesis** (aggregate forward-looking signals) that doesn't exist at any other level — the detail page's OUTLOOK is per-development. Dropping it creates a gap in the framework.
**Evidence:** CIA PDB includes forward-looking signals. Bloomberg Terminal alerts include "Watch for." The 4-field framework aligns with intelligence convention.
**Decision:** Retain all 4 fields. The compact card optimization saves ~220px — more than enough headroom.

### 3. Share-to-Team Workflow Context — VALIDATED

**Challenge:** Compact headline rows provide no context for shared link recipients.
**Stress test result:** [Core-design-philosophy.md §1](docs/design/ux/core-design-philosophy.md) defines the target audience as having a "Share-to-team workflow — they scan, decide what matters, and forward to their teams." [Executive email delegation research (Superhuman)](https://blog.superhuman.com/executive-email-management/) confirms the pattern centers on "highlighting what matters without requiring the recipient to scan everything." Visible significance + action on shared links gives recipients immediate context.
**Decision:** Keep full cards with visible content. Shared links should be self-explanatory without additional interaction.

### 4. 3 Anonymous CTAs — RETAINED (user choice)

Per user selection. [CTA research (Sender.net 2025)](https://www.sender.net/blog/call-to-action-statistics/) supports content-embedded CTAs. [HubSpot](https://hubspot.com) recommends 3-7 touchpoints. [Contentsquare 2024](https://contentsquare.com/insights/digital-experience-benchmark/) shows ~50% don't scroll past midpoint — inline CTA catches mid-scroll abandoners.

---

## 1. Context & Problem

**Unchanged from v1.** The digest page sits between Level 1 (watches) and Level 4 (signal detail). Its job is triage.

---

## 2. Research Foundation

**Retained from v1** plus stress test sources. Key additions:

### Stress Test Research (New)
- [Information Scent — NN/g](https://www.nngroup.com/articles/information-scent/) — Preview snippets provide better decision-making than titles alone
- [Accordions on Desktop — NN/g](https://www.nngroup.com/articles/accordions-on-desktop/) — Hidden content has reduced discoverability
- [Accordions on Mobile — NN/g](https://www.nngroup.com/articles/mobile-accordions/) — Accordions are "one of the most useful design elements" on mobile
- [Accordion Icons — NN/g](https://www.nngroup.com/articles/accordion-icons/) — Caret and plus work best as expand signifiers
- [Text Scanning Patterns — NN/g (2024)](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/) — Layer-cake pattern (headings + skip body) for content-heavy pages
- [Progressive Disclosure in SaaS — Lollypop (2025)](https://lollypop.design/blog/2025/may/progressive-disclosure/) — Show minimum needed to decide; deeper detail one step away
- [B2B UX Cognitive Load — Influencers-Time (2025)](https://www.influencers-time.com/designing-b2b-ux-optimizing-cognitive-load-for-clarity/) — Progressive disclosure keeps density high
- [Dashboard Design Principles — UXPin (2025)](https://www.uxpin.com/studio/blog/dashboard-design-principles/) — Cognitive overload from too much information at once
- [Mobile-First UX — Trinery Digital (2026)](https://www.trinergydigital.com/news/mobile-first-ux-design-best-practices-in-2026) — Collapsible sections for secondary info on mobile
- [Executive Email Management — Superhuman](https://blog.superhuman.com/executive-email-management/) — Share-to-team delegation pattern

---

## 3. User Flow

**Unchanged from v1.** Same authenticated and anonymous flows.

---

## 4. Page Structure

### Section 1: Brief Header — UNCHANGED

Same as v1. Title, timestamp, metrics, share/auth buttons.

### Section 2: Executive Summary — UNCHANGED

All 4 fields retained: BOTTOM LINE, WHY IT MATTERS, ACTION NEEDED, WATCH FOR.

All specs from v1 apply identically.

### Section 3: Development List (MODIFIED — ACTION on HIGH IMPACT only)

**Layout: Single-column vertical list (unchanged). Card content modified.**

#### Desktop View

```
+--------------------------------------------------------------------+
| HIGH IMPACT                                                         |
+--------------------------------------------------------------------+
| ┌────────────────────────────────────────────────────────────────┐  |
| │▌ SEC Finalizes AI Disclosure Requirements        5 sources    │  |
| │▌                                                              │  |
| │▌ New rules require all public companies to disclose AI usage   │  |
| │▌ in operations — non-compliance risks $500K+ penalties with a  │  |
| │▌ Q3 2026 deadline.                                             │  |
| │▌                                                              │  |
| │▌ ACTION  Legal and compliance teams should begin gap analysis  │  |
| └────────────────────────────────────────────────────────────────┘  |
|                                                                     |
+--------------------------------------------------------------------+
| UPDATES                                                             |
+--------------------------------------------------------------------+
| ┌────────────────────────────────────────────────────────────────┐  |
| │ Regional Banks Report 30%+ AI Cost Savings       3 sources    │  |
| │                                                                │  |
| │ Two mid-size regional banks reported significant cost savings  │  |
| │ from AI deployment in loan processing and fraud detection —    │  |
| │ a signal that wider industry adoption is accelerating.         │  |
| └────────────────────────────────────────────────────────────────┘  |
+--------------------------------------------------------------------+
```

#### What changed: ACTION rows on HIGH IMPACT cards only

**HIGH IMPACT cards (~120px):** Title + source count + significance + ACTION row. Full v1 card treatment. These are the "must-read" items — they earn the extra ACTION visibility.

**UPDATES cards (~90px):** Title + source count + significance only. **No ACTION row.** The triage question for medium/low items is "is this worth drilling into?" not "what should I do?" Action items for these developments live on the detail page (Level 4).

**Why this works:**
1. **Reduces action fatigue** — For a digest with 2 high + 5 medium items, the user encounters ACTION 3 times (1 summary + 2 high cards) instead of 8 times (1 summary + 7 cards). Hick's Law: fewer choices = faster decisions.
2. **Reinforces visual hierarchy** — HIGH IMPACT cards are visually distinct: amber left border + ACTION row. UPDATES cards are leaner. The structural difference signals importance through density, not just color.
3. **Respects progressive disclosure** — Level 2 action is appropriate for high-importance items (the exec might delegate immediately). For medium/low items, action at Level 4 is sufficient.
4. **Preserves share-to-team** — The items most likely to be the reason for sharing (HIGH IMPACT) retain full action context for recipients.

#### Card specifications

**HIGH IMPACT cards (unchanged from v1):**
- Container: `Card` from shadcn/ui, `border border-border`, `rounded-lg`, `p-4 sm:p-5`
- Left border: `border-l-4 border-amber-500`
- Hover: `transition-shadow hover:shadow-md`
- Entire card clickable (`<Link>` to `/development/[id]?digestId=[digestId]`)
- Title: `text-base font-semibold text-foreground leading-snug`, `line-clamp-2`
- Source badge: `Badge variant="secondary"`, `text-xs font-medium`
- Significance: `text-sm leading-relaxed text-muted-foreground`, `mt-2.5`
- ACTION row: `flex items-start gap-2 mt-3 pt-3 border-t border-border/50`
  - Label: `text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400`
  - Content: `text-sm text-foreground`

**UPDATES cards (modified — no ACTION row):**
- Same container, border, hover, click behavior as HIGH IMPACT
- **No** left border accent (default card border)
- Title: same specs
- Source badge: same specs
- Significance: same specs
- **No ACTION row** — card ends after significance statement

**Card height comparison:**
| Card type | V1 height | V2 height | Change |
|-----------|-----------|-----------|--------|
| HIGH IMPACT | ~120-150px | ~120-150px (unchanged) | 0 |
| UPDATES | ~120-150px | ~85-100px (no ACTION row) | -30-50px |

**Total list height for 2 high + 5 medium:**
- V1: ~120px × 7 = ~840px + headers = ~890px
- V2: ~130px × 2 + ~90px × 5 = ~710px + headers = ~760px
- **Saving: ~130px** — meaningful on mobile, modest on desktop

#### Importance Tier Grouping — UNCHANGED from v1

Same section headers, same logic:
- "HIGH IMPACT": `text-xs font-semibold uppercase tracking-wider text-amber-600`, `border-l-2 border-amber-500 pl-2`
- "UPDATES": `text-xs font-semibold uppercase tracking-wider text-muted-foreground`
- Flat list when all same tier

#### Card spacing — UNCHANGED

`space-y-3` between cards within each section.

### Section 4: Inline Mid-Content CTA — UNCHANGED from v1

Same specs, same placement (after 2nd card or last card if < 3).

### Section 5: Bottom CTA — UNCHANGED from v1

Same specs.

### Section 6: Empty State — UNCHANGED from v1

Same specs.

---

## 5. UI Specifications Summary

**Mostly unchanged from v1.** Only difference: UPDATES cards omit ACTION row.

### Typography — UNCHANGED from v1

All typography specs from v1 apply.

### Spacing — UNCHANGED from v1

All spacing specs from v1 apply.

### Interactive States — UNCHANGED from v1

All hover/focus/active specs from v1 apply.

---

## 6. Content Strategy

### What appears at each level (modified)

| Data | HIGH IMPACT card | UPDATES card | Detail page |
|------|-----------------|-------------|-------------|
| Title | ✓ | ✓ | ✓ |
| Importance tier | ✓ (accent border) | ✓ (no accent) | ✓ |
| Source count | ✓ (badge) | ✓ (badge) | Full source list |
| Significance | ✓ | ✓ | ✗ (replaced by full sections) |
| Action hint | **✓** | **✗** (Level 4 only) | ✓ (expanded action items) |
| Raw bullets | ✗ | ✗ | ✓ (SITUATION section) |
| Why it matters | ✗ | ✗ | ✓ (IMPACT section) |
| Outlook | ✗ | ✗ | ✓ (OUTLOOK section) |

### "Every card ends with a purpose" — Updated interpretation

- **HIGH IMPACT cards** end with ACTION — "what to do" (unchanged from v1)
- **UPDATES cards** end with significance — "why this matters" (the triage purpose at this level)
- This is consistent with [core-design-philosophy.md §6](docs/design/ux/core-design-philosophy.md): "Every card should end with a purpose." The purpose of UPDATES cards is confirming "is this worth drilling into?" — answered by significance, not action.

---

## 7. Anonymous vs Authenticated — UNCHANGED from v1

Same `DigestViewContext` architecture. Same behavior per context.

---

## 8. Mobile Responsive Behavior (NEW — Purpose-Built)

### Desktop (≥768px) — Card View

Standard v1 card layout with the ACTION modification above. Full cards with visible significance.

### Mobile (<768px) — Compact Headline List

On mobile, the development list switches to a **compact headline format** optimized for on-the-go scanning.

```
+--------------------------------------------+
| HIGH IMPACT                                 |
+--------------------------------------------+
| ▌ SEC Finalizes AI Disclosure    5 src  ›  |
|   New rules require all public              |
|   companies to disclose AI usage...         |
+--------------------------------------------+
| ▌ Google AI Agents for Compl.    8 src  ›  |
|   Google launched AI agent product          |
|   targeting financial compliance...         |
+--------------------------------------------+
| UPDATES                                     |
+--------------------------------------------+
|   Regional Banks AI Savings      3 src  ›  |
|   Two mid-size banks reported               |
|   significant cost savings from AI...       |
+--------------------------------------------+
```

#### Mobile List Item Design

Each mobile list item shows:
- **Title:** `text-sm font-medium text-foreground`, single line truncate
- **Source count:** `text-xs text-muted-foreground`, right-aligned
- **Significance preview:** `text-xs text-muted-foreground`, 2 lines max (`line-clamp-2`), `mt-0.5`
- **Chevron:** `ChevronRight size-4 text-muted-foreground`, indicates tappable

**High-impact accent:** `border-l-4 border-amber-500` (same as desktop cards)

**Tap behavior:** Navigates directly to `/development/[id]?digestId=[digestId]` (no expand/collapse on mobile — drill straight to detail page)

**Why direct navigation on mobile (not expand/collapse):**
- [NN/g mobile accordion research](https://www.nngroup.com/articles/mobile-accordions/): Accordions are useful on mobile but "the extra interaction is often more cognitive load than scrolling"
- The significance preview (2 lines) provides enough information scent for the triage decision
- Mobile users triage with one hand — fewer taps is better. Tap title → detail page is 1 tap. Expand → read → tap drill-down is 2 taps.

**Item height:** ~72px (title line + 2-line significance preview + padding). Meets 44px WCAG AAA tap target minimum.

**Items visible without scroll:** After header + summary on mobile (~300px), approximately 5-6 items visible in a typical 812px viewport (iPhone size). vs V1's 1-2 full cards.

#### Mobile Executive Summary

Same 4 fields, stacked layout (`flex-col gap-1` per row, label above content). Unchanged from v1.

#### Mobile Layout Specs

| Element | Mobile Treatment |
|---------|-----------------|
| Page container | `px-4` full width |
| Tracker title | `text-xl font-bold` |
| Summary labels | Stacked above content (`flex-col gap-1`) |
| Summary container | `p-3` (reduced from `p-4`) |
| Development list | Compact headline items (not full cards) |
| Item tap target | 72px (exceeds 44px minimum) |
| Item significance | `text-xs`, 2-line clamp |
| Inline CTA | `flex-col items-start gap-1.5` |
| Bottom CTA buttons | Stacked (`flex-col gap-2 w-full`) |
| Share button | Full width below metrics, `mt-3` |

#### Breakpoint Behavior

| Viewport | Development List Format |
|----------|----------------------|
| ≥768px (tablet/desktop) | Full cards (significance visible, ACTION on HIGH IMPACT only) |
| <768px (mobile) | Compact headline items (title + 2-line significance preview, direct navigation) |

**Why 768px breakpoint:** Aligns with `md:` Tailwind breakpoint. Below this, horizontal space is insufficient for full card typography to render readably.

---

## 9. Schema Changes Required

### No schema changes needed

All fields already exist:
- `significance` — used on desktop cards (visible) and mobile items (2-line preview)
- `actionHint` — used on HIGH IMPACT desktop cards only
- `importance` — used for visual accent and section grouping
- `ExecutiveSummarySchema` — all 4 fields retained

Purely a **component-level rendering change**. No AI prompt changes, no database migration.

---

## Verification Checklist

### Executive Summary — UNCHANGED
1. **4 fields rendered:** BOTTOM LINE, WHY IT MATTERS, ACTION NEEDED, WATCH FOR.
2. **Legacy fallback:** String summary → single `<p>`.

### Development Cards — Desktop (≥768px)
3. **HIGH IMPACT cards:** Show title + source badge + significance + ACTION row + amber left border.
4. **UPDATES cards:** Show title + source badge + significance only. **No ACTION row.** No left border accent.
5. **Section headers:** "HIGH IMPACT" / "UPDATES" shown when mixed tiers. No headers when all same tier.
6. **Click behavior:** Entire card clickable → `/development/[id]?digestId=...`.
7. **Card spacing:** `space-y-3` between cards.

### Development List — Mobile (<768px)
8. **Compact items:** Each item shows title (1 line) + significance preview (2 lines, `line-clamp-2`) + source count.
9. **Tap behavior:** Direct navigation to detail page (no expand/collapse).
10. **High-impact accent:** `border-l-4 border-amber-500` on high-importance items.
11. **Items visible:** 5-6 items visible without scrolling after header + summary.
12. **Tap targets:** ≥72px per item (exceeds 44px WCAG AAA).

### Anonymous Experience — UNCHANGED
13. **3 CTAs:** Header auth buttons + inline CTA + bottom CTA.
14. **Inline CTA placement:** After 2nd card/item.
15. **100% content visible:** No gating.

### Cross-cutting
16. **Back navigation:** "← Back to Watches" works (authenticated).
17. **Share flow:** Share button → incognito → anonymous view renders full cards.
18. **Responsive breakpoint:** Cards (≥768px), compact items (<768px).
19. **Type check:** `pnpm tsc --noEmit` passes.
20. **Build:** `pnpm build` succeeds.

---

## Critical Analysis: What Was Explored and Why It Was Rejected

### Full Alternative Explored: "Scannable Triage Terminal" (Compact Headline Rows)

A complete alternative design was created replacing full cards with 48px compact headline rows (expand/collapse). This was stress-tested against core design philosophy across 8 dimensions:

| Test | Issue Found | Severity |
|------|------------|----------|
| Information scent | Title-only rows lack context for triage decisions | WARNING |
| Accordion discoverability | Hidden significance may be missed (NN/g) | WARNING |
| ACTION removed entirely | Violates core philosophy §6 verbatim | WARNING |
| Share-to-team context | Collapsed rows give recipients no context | WARNING |
| Section headers + compact rows | Headers become 50% of row height (3x more prominent) | WARNING |
| 3-field summary | Breaks 4-step Decision-First Framework | WARNING |
| Intelligence positioning | Headline list looks like news feed without visible synthesis | WARNING |
| Inline CTA proportions | CTA becomes tallest element in compact list | WARNING |

**All 8 tests returned WARNING** — no FAILs, but the cumulative weight of warnings indicated the alternative traded too much intelligence positioning and information quality for scanning speed.

**Key insight:** V1's visible significance and per-card action were solving real problems grounded in information scent theory, share-to-team workflow needs, and product positioning. The "intelligence, not news" differentiation depends on AI synthesis being visible, not hidden.

**What survived from the alternative:** 2 targeted improvements (ACTION on HIGH IMPACT only + purpose-built mobile view) that address real issues without undermining v1's strengths.

---

## Research Sources

### V1 Design Sources (Retained)
- [F-Pattern for Reading Web Content — NN/g (updated 2024)](https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/)
- [How People Read Online — NN/g](https://www.nngroup.com/reports/how-people-read-web-eyetracking-evidence/)
- [McKinsey Presentation Structure — SlideModel](https://slidemodel.com/mckinsey-presentation-structure/)
- [McKinsey Executive Summary — Slideworks](https://slideworks.io/resources/how-to-write-executive-summary)
- [CTA Statistics 2025 — Sender.net](https://www.sender.net/blog/call-to-action-statistics/)
- [SaaS CTA Strategies — Mouseflow](https://mouseflow.com/blog/ctas-for-saas/)
- [Digital Experience Benchmark — Contentsquare (2024)](https://contentsquare.com/insights/digital-experience-benchmark/)

### Stress Test Sources (New)
- [Information Scent: How Users Decide Where to Go Next — NN/g](https://www.nngroup.com/articles/information-scent/)
- [Text Scanning Patterns: Eyetracking Evidence — NN/g (2024)](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)
- [Accordions on Desktop: When and How to Use — NN/g](https://www.nngroup.com/articles/accordions-on-desktop/)
- [Accordions on Mobile — NN/g](https://www.nngroup.com/articles/mobile-accordions/)
- [Accordion Icons: Which Signifiers Work Best? — NN/g](https://www.nngroup.com/articles/accordion-icons/)
- [5 Scenarios to Avoid Accordions — NN/g](https://www.nngroup.com/videos/avoid-accordions/)
- [Progressive Disclosure in SaaS — Lollypop (2025)](https://lollypop.design/blog/2025/may/progressive-disclosure/)
- [Progressive Disclosure Types — LogRocket (2025)](https://blog.logrocket.com/ux-design/progressive-disclosure-ux-types-use-cases/)
- [B2B UX Cognitive Load — Influencers-Time (2025)](https://www.influencers-time.com/designing-b2b-ux-optimizing-cognitive-load-for-clarity/)
- [Dashboard Design Principles — UXPin (2025)](https://www.uxpin.com/studio/blog/dashboard-design-principles/)
- [UX Strategies for Real-Time Dashboards — Smashing Magazine (2025)](https://www.smashingmagazine.com/2025/09/ux-strategies-real-time-dashboards/)
- [Table vs List vs Cards — UX Patterns (2025)](https://uxpatterns.dev/pattern-guide/table-vs-list-vs-cards)
- [Morning Brew Design Pattern — Newsletter Examples](https://www.newsletterexamples.co/p/want-to-design-a-morning-brew-style-email-here-s-a-cheat-sheet)
- [Mobile-First UX Best Practices 2026 — Trinery Digital](https://www.trinergydigital.com/news/mobile-first-ux-design-best-practices-in-2026)
- [Mobile UX Best Practices — NoGood (2025)](https://nogood.io/2024/12/19/mobile-user-experience/)
- [Executive Email Management — Superhuman Blog](https://blog.superhuman.com/executive-email-management/)
- [Designing Effective Accordion UIs — LogRocket (2025)](https://blog.logrocket.com/ux-design/accordion-ui-design/)
