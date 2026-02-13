# Explore Page Redesign: UX Design Document

**Status:** UX Design Phase (iterate before implementation)
**Target Audience:** SMB owners, enterprise executives, C-suite, decision makers
**Branch:** `feat/status-focused-trackers-page` (will build on existing work)

---

## Context & Problem

The current explore page (`/explore`) is a functional but undifferentiated template gallery. It uses a generic hero + card grid layout that doesn't serve its three distinct audiences (anonymous, free, paid) or its core purpose: **educating users about what intelligence briefs can do, and converting browsers into followers/creators.**

The current page has:
- A flat hero section with generic copy
- Three sections: Followed Trackers, Featured Briefs, Template Library (tabs)
- CuratedTrackerCard with: title, description, category badge, topics, digest preview, View/Clone buttons
- No differentiation between anonymous and authenticated experiences
- No social proof, no engagement signals, no progressive CTAs

### The critical missing purpose: Inspiration

The explore page's most important job is **inspiring users to create complex custom trackers**. Users default to simple keyword searches ("AI", "crypto") which turns the product into a generic news app. The curated trackers must demonstrate that a tracker's power comes from its **natural language intelligence prompt** — up to 50 words of specific instruction passed to the AI.

**Current curated tracker data fails at this.** Titles like "AI & Machine Learning" with topics `["artificial intelligence", "machine learning"]` are indistinguishable from CNN categories. The `description` field — which is what gets passed to the AI as `trackerDescription` in `buildDigestPrompt()` — is equally generic: "Track breakthroughs in artificial intelligence."

The "aha moment" must come from seeing something like:
> **AI Disruption in Financial Services**
> "Track when major banks or fintechs announce AI products that could replace financial advisors, loan officers, or compliance teams. Focus on deployment timelines, customer impact, and regulatory response."

That's when a user thinks: *"This isn't a news app. I could create one for [my specific concern]."*

This requires changes at **two levels**:
1. **Data quality** — Curated tracker descriptions must be rewritten as specific, sophisticated natural language prompts (separate task, not in this UX plan)
2. **Card design** — The card must surface this prompt prominently as the "intelligence recipe," not hide it behind a generic title

### What needs to change

The explore page must serve as both **a product showcase** (for anonymous/new users) and **an educational tool** (for authenticated users), while maintaining visual consistency with the redesigned trackers page.

---

## Design Principles

1. **Show, don't gate** — Anonymous users see 100% of the catalog. Actions (follow, clone) trigger sign-up. (43% of B2B buyers prefer anonymous browsing; partial gating reduces form abandonment by 47% — Brixon Group 2025)
2. **5-7 data points per card** — Optimal density for executive scanning (Orbix Studio). Every element must answer: "What is this?" and "Is it relevant to me?"
3. **Social proof over feature lists** — Follower counts validate interest and signal quality. 76% of marketers confirm social proof lifts conversion (Trustmary).
4. **Contextual CTAs, not aggressive modals** — CTAs appear when relevant (trying to follow, browsing depth). Executives have low tolerance for pushy tactics. (Mouseflow SaaS CTA research)
5. **Progressive disclosure** — The page itself educates. Card copy explains what trackers do. Depth reveals capability. No onboarding tutorials needed. (Userpilot, Pendo research)

---

## Page Structure

### Section 1: Page Header (replaces generic hero)

```
+------------------------------------------------------------------+
| Explore Intelligence Briefs                                       |
| Curated trackers built by our research team.                     |
| Follow them for regular updates, or clone and customize your own.|
|                                                                  |
| [Search field: "Search trackers..."]                             |
+------------------------------------------------------------------+
```

**Design rationale:**
- Concise value prop in 2 lines — executives scan, they don't read
- Search bar prominently placed — 80% of user time is above the fold (Mouseflow). Search is the fastest path to relevance for power users.
- No aggregate social proof number yet (e.g., "followed by 10,000+ professionals") — add this once we have real numbers. Fake social proof destroys trust with executives.

**Anonymous user variant:** Add a subtle inline banner below the search:
```
| Free to browse. Sign up to follow trackers and get briefs.  [Create Account] |
```

---

### Section 2: Category Navigation (horizontal pill bar)

```
| [All]  [Technology]  [Market Intel]  [Competitive]  [Regulation]  [Job Market]  [Climate]  ... |
```

**Design rationale:**
- Horizontal tabs/pills for primary categories (Baymard Institute: horizontal works well with fewer than 10 filter types; provides instant scannability)
- Skip sidebar — our catalog is ~50 curated trackers, not 500. Sidebar is over-engineering.
- "All" tab is default — users see the full breadth immediately
- Pills scroll horizontally on mobile with fade indicator on edges
- Active pill uses primary color fill; inactive uses ghost/outline style

**Remove the current Tabs component** — replace with a scrollable pill bar that doesn't hide content behind tab panels. Instead, category selection filters the single grid below it.

---

### Section 3: Followed Trackers (authenticated users only)

**Only shown if user has followed trackers.** If user has zero followed trackers, this section is hidden (no empty state — it just doesn't exist yet).

```
+------------------------------------------------------------------+
| Following (3)                                          [View All] |
+------------------------------------------------------------------+
| [Card] [Card] [Card]  →  (horizontal scroll if >3)              |
+------------------------------------------------------------------+
```

**Design rationale:**
- Horizontal scroll row (not grid) — this is a "shelf" pattern used by Netflix, Spotify, Notion template gallery. It separates "your stuff" from "browse" without taking vertical real estate.
- Max 4 visible on desktop, scroll for more. On mobile: 1.5 cards visible (peek pattern encourages scroll).
- Each card uses the **ExploreTrackerCard** design (see below).
- "View All" links to `/trackers` page where followed trackers appear in the curated section.

---

### Section 4: Curated Tracker Grid (main content)

This is the primary content area — the full catalog filtered by the category pills above.

```
+------------------------------------------------------------------+
| [ExploreTrackerCard] [ExploreTrackerCard] [ExploreTrackerCard]   |
| [ExploreTrackerCard] [ExploreTrackerCard] [ExploreTrackerCard]   |
| [ExploreTrackerCard] [ExploreTrackerCard] [ExploreTrackerCard]   |
+------------------------------------------------------------------+
```

**Layout:**
- Desktop: 3 columns (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`)
- No "Featured Briefs" as a separate section — featured trackers get a "Featured" badge and sort to top of "All" view
- Empty state (no results for category filter): "No trackers in this category yet."

**Scroll behavior: Standard vertical scroll, NO infinite scroll.**
- With ~50 curated trackers total and category filtering reducing to ~3-8 per category, the full filtered set renders at once
- No pagination, no "load more," no infinite scroll — the catalog is small enough that any of these would be over-engineering
- When "All" is selected, all ~50 cards render in the grid (50 cards at 3-col = ~17 rows, entirely reasonable for vertical scroll)
- Category filtering is instant (client-side filter, no API call) — selecting "Technology" immediately shows only Technology trackers
- No loading state needed for the grid after initial page load. Initial page load shows a skeleton/loading state while fetching data, but once loaded, category switching is instantaneous

---

### Section 5: Bottom CTA Banner (authenticated users who've scrolled)

After the full grid, show a conversion/education banner:

**For authenticated users (the inspiration CTA):**
```
+------------------------------------------------------------------+
| These trackers are just starting points.                          |
|                                                                   |
| Describe what matters to YOUR business in plain English —         |
| a competitor move, a regulation change, a market shift —          |
| and get a custom intelligence brief delivered automatically.      |
|                                                                   |
|                                              [Create Your Tracker] |
+------------------------------------------------------------------+
```

**For anonymous users:**
```
+------------------------------------------------------------------+
| Want to build trackers like these for your business?              |
|                                                                   |
| Describe any topic in plain English and get an AI-powered         |
| intelligence brief — no keywords, no filters, just tell it        |
| what to watch for.                                                |
|                                                                   |
|                                              [Get Started Free]    |
+------------------------------------------------------------------+
```

**Design rationale:**
- End-of-scroll CTAs capture users who have demonstrated high intent by browsing the full catalog — the "earned CTA." (Mouseflow: scroll-depth-triggered CTAs outperform above-fold-only)
- The copy explicitly reinforces the "aha" from the intelligence recipe blocks: "describe what matters in plain English." It bridges from "these curated trackers are impressive" to "I can make my own."
- The phrase "no keywords, no filters" directly differentiates from news app mental models.

---

## ExploreTrackerCard Design

This is the core card component for the explore page. It differs from `StatusTrackerCard` (trackers page) because the explore page is about **discovery, evaluation, and inspiration**, not **status monitoring**.

**The card's #1 job: show users what a sophisticated tracker looks like** — so they think "I could build one like this for my business."

### Card Layout

```
+-----------------------------------------------------------+
| [Featured]  [Category: Technology]       [Follow/Following] |
|                                                             |
| AI Disruption in Financial Services                         |
|                                                             |
| ┌─ Tracking ──────────────────────────────────────────────┐ |
| │ "Track when major banks or fintechs announce AI         │ |
| │ products that could replace financial advisors, loan    │ |
| │ officers, or compliance teams. Focus on deployment      │ |
| │ timelines, customer impact, and regulatory response."   │ |
| └─────────────────────────────────────────────────────────┘ |
|                                                             |
+-----------------------------------------------------------+
| 📰 12 developments  ·  🕐 Updated 2h ago  ·  👥 1.2K       |
+-----------------------------------------------------------+
| [ View Latest Brief ]                                       |
+-----------------------------------------------------------+
```

### The "Intelligence Recipe" Block

This is the card's most important element — a visually distinct block that shows the tracker's **actual natural language prompt**. This is what creates the "aha moment."

**Visual treatment:**
- Subtle background: `bg-muted/50` with `rounded-md` and `px-3 py-2`
- Small label above: "Tracking" in `text-xs text-muted-foreground font-medium`
- Prompt text in `text-sm` with `line-clamp-4` (4 lines max, expandable on detail page)
- Uses italic or slightly different weight to visually distinguish it from regular description text — this looks like a "recipe" or "instruction," not a news headline
- The prompt text comes from `tracker.description` field (which is what `buildDigestPrompt()` uses as `trackerDescription`)

**Why this works:** It's the single design element that differentiates this product from every news aggregator. When a user reads "Track when major banks announce AI products that could replace financial advisors..." they immediately understand:
1. This is not a generic "AI news" category
2. Trackers can have specific, nuanced instructions
3. "I could write one of these for [my business concern]"

**Design research backing:** Progressive disclosure research (Userpilot) shows that the best SaaS products educate through the product itself, not through tutorials. The card copy IS the education. Notion's template gallery follows this exact pattern — each template card shows enough of the template's structure that users understand what's possible before clicking.

### Card Elements (7 data points — at the top of the 5-7 optimal range)

1. **Featured badge** (conditional) — Only on featured trackers. Gold/amber badge, top-left.

2. **Category badge** — e.g., "Technology", "Market Intel". Secondary variant. Always visible.

3. **Follow button** (top-right) — The primary action on the explore page.
   - Anonymous: Shows "Follow" → clicking triggers sign-in redirect
   - Authenticated, not following: Shows "+" icon + "Follow"
   - Authenticated, following: Shows checkmark + "Following" (hover reveals "Unfollow")
   - This replaces the current separate FollowedTrackerCard — one card design handles both states.

4. **Title** — Bold, `text-base` to `text-lg`. Single line, truncated.

5. **Intelligence recipe block** — The tracker's natural language prompt in a visually distinct container (see above). 4-line clamp. This is the "hero" content of the card — what makes users understand tracker sophistication.

6. **Metrics row** (compact, single line) — Three metrics separated by `·` dots:
   - Development count (from latest digest): "12 developments"
   - Last updated (relative time): "Updated 2h ago"
   - Follower count: "1.2K" (social proof signal)
   - If no digest exists: "Awaiting first brief"

7. **Primary CTA button** — "View Latest Brief" (outline style, full width).
   - Links to `/explore/[id]` detail page
   - If no digest: button reads "Coming Soon" (disabled)

### What's removed from the current card

- **Topics list** (5 keyword badges per card = visual noise; the intelligence recipe block replaces this with far more expressive content)
- **Clone button** (belongs on detail page — progressive disclosure)
- **Digest preview box** (the brief is on the detail page)
- **`template_outcome` as description** (replaced by the intelligence recipe, which is more compelling)

### Prerequisite: Curated Tracker Data Quality

For this card design to deliver the "aha moment," the curated tracker `description` field must contain sophisticated, specific natural language prompts — NOT generic category descriptions. This is a **separate data task** that should be done before or alongside the UI implementation.

**Current (fails at inspiration):**
> Title: "AI & Machine Learning"
> Description: "Track breakthroughs in artificial intelligence and machine learning research"

**Required (creates the aha):**
> Title: "AI Disruption in Financial Services"
> Description: "Track when major banks or fintechs announce AI-powered products that could displace traditional financial advisors, loan officers, or compliance roles. Focus on deployment timelines, affected job functions, customer adoption signals, and regulatory response."

Every curated tracker needs this treatment — specific angles, named entities, clear "what to watch for" framing.

### Visual styling (consistent with StatusTrackerCard)

- `Card` with `transition-shadow hover:shadow-md`
- Same spacing patterns: `CardHeader`, `CardContent`, `CardFooter`
- Same text sizing: `text-base` for title, `text-sm` for description, `text-xs`/`text-sm` for metrics
- Same icon sizing: `size-3.5` for metric icons
- Badges use same variant system: `default` (featured), `secondary` (category), `outline` (not used on card — reserved for detail page topics)

---

## User Flow by Audience

### Anonymous User Flow

```
Explore Page (full catalog visible)
  → Browse cards, filter by category, search
  → Click "View Latest Brief" → Detail page (full digest visible)
    → Click "Follow" → Redirect to /auth/sign-in with return URL
    → Click "Clone & Customize" → Redirect to /auth/sign-in with return URL
    → Drill into development → Development detail page
      → "Ask a Question" → Sign-in CTA
```

**Key principle:** Anonymous users can see everything — the full catalog, full briefs, full development details. Every action that requires account state (follow, clone, ask) redirects to sign-in with a return URL so they land back exactly where they were.

### Free Authenticated User Flow

```
Explore Page
  → "Following" shelf shows their followed trackers
  → Browse/filter curated trackers
  → Click "Follow" → Instant follow (optimistic update)
  → Click "View Latest Brief" → Detail page
    → "Clone & Customize" → Clone modal (tier limits enforced)
    → "Ask a Question" → Costs 1 flex credit
  → Bottom banner → "Create Tracker" → Tracker creation flow
```

### Paid User Flow

Same as free, but clone modal shows more available slots/trackers. The explore page experience is identical — the differentiation happens in the clone/create modals where tier limits appear.

---

## Mobile Responsive Behavior

| Element | Desktop | Tablet | Mobile |
|---------|---------|--------|--------|
| Category pills | Full row, scrollable | Scrollable with fade | Scrollable with fade |
| Following shelf | 4 cards visible | 2.5 cards visible | 1.5 cards (peek pattern) |
| Tracker grid | 3 columns | 2 columns | 1 column |
| Card metrics | Single row with dots | Single row | Single row (wraps if needed) |
| Search bar | Full width in header | Full width | Full width |
| Bottom CTA | Horizontal layout | Horizontal | Stacked (text above button) |

---

## Key Differences: Explore Page vs Trackers Page

| Aspect | Trackers Page | Explore Page |
|--------|--------------|--------------|
| **Purpose** | Status monitoring ("Is my tracker healthy?") | Discovery & education ("What can I track?") |
| **Primary action** | View Brief / Generate Now | Follow / View Brief |
| **Card data** | Status dot, last updated, next scheduled, dev count, source count | Category, description, dev count, last updated, follower count |
| **Menu** | Dropdown (Change Schedule, Delete/Unfollow) | Follow/Unfollow button (no dropdown needed) |
| **Sections** | My Custom Trackers + Following Curated | Following shelf + Full catalog grid |
| **Summary bar** | Yes (tracker/slot/credit counts) | No (not relevant for browsing) |
| **Clone** | Not applicable | On detail page (not on card) |

---

## Design Decisions (Confirmed)

1. **Follower count:** Shown on explore cards as social proof. Not shown on trackers page (different purpose). Follower count is a discovery signal, not a status signal.

2. **Follow/Unfollow:** On the card (top-right button). Low-commitment, reversible, no tier limits. Primary action for the explore page.

3. **Clone & Customize:** Detail page only. High-commitment (creates resource, uses tracker slot). User should read the brief first (progressive disclosure).

4. **Page layout:** Single grid with featured badge. No separate "Featured Briefs" section. Reduces cognitive load.

5. **Following shelf:** Horizontal scroll (Netflix/Spotify pattern). Compact, doesn't push catalog down.

6. **Search scope:** Title + description + topics (power user path to relevance).

7. **"Coming Soon" trackers:** Show with "Coming Soon" badge and disabled View button — signals growing catalog.

8. **Grid scroll:** Standard vertical scroll, all cards rendered at once. No pagination or infinite scroll needed for ~50 items. Category filtering is instant (client-side).

9. **Curated tracker data rewrite (prerequisite):** All ~50 curated tracker `description` fields must be rewritten as specific, sophisticated natural language prompts. This is what makes the "intelligence recipe" block on the card compelling. Generic category descriptions ("Track AI breakthroughs") must become specific instructions ("Track when major banks announce AI products that could displace financial advisors..."). This is a separate task from the UI implementation.

---

## Verification (post-implementation)

1. **Anonymous user**: Navigate to `/explore` without signing in. Verify: full catalog visible, categories work, search works, clicking Follow redirects to sign-in, clicking View shows full brief.
2. **Free user**: Sign in, follow a tracker, verify it appears in Following shelf. Clone a tracker, verify tier limits enforced.
3. **Paid user**: Same as free but verify higher limits in clone modal.
4. **Mobile**: Verify category pills scroll, Following shelf uses peek pattern, grid collapses to single column.
5. **Type check**: `pnpm tsc --noEmit` passes.
6. **Build**: `pnpm build` succeeds.
