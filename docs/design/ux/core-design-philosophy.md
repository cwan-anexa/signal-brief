# Core Design Philosophy: SignalBrief

**Purpose:** This document is the backbone of all UX/UI design decisions across the app. Every page-level design doc should reference and align with these principles. When in doubt, return here.

**Established from:** [Digest Page Design](digest-page-design.md), [Explore Page Design](explore-page-design.md), and [Landing Page Design](landing-page-design.md) — the pages where this unified paradigm was first codified.

> **Scope of this doc (2026-04-22):** vocabulary, naming, voice, banned words, typography discipline, and editorial principles. **Canonical source.**
>
> For **positioning, ICP, cadence, tier structure, and pricing** — see [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md). If this doc contradicts v3 on those dimensions, v3 wins.

---

## Vocabulary & Naming Decisions (Research-Based)

### Word Choices

| Decision              | Choice                               | Evidence                                                                                                                                                                   |
| --------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Delivery format       | **"Brief"** (keep)                   | Strongest delivery-format word for executives — Presidential Daily Brief association. McKinsey, BCG, Deloitte all use "brief." No better alternative exists.               |
| Core descriptor       | **"Clarity"** over "intelligence"    | "Intelligence" risks BI-tool association and implies spy/military. "Clarity" is what executives actually buy from consultants. Consulting firms sell clarity, not data.    |
| Positioning keyword   | **"Decision-ready"** (keep)          | Unoccupied in competitor vocabulary. Concrete, measurable, implies work-already-done.                                                                                      |
| What the product does | **"Surfaces" / "Distills"**          | Active verbs that describe the transformation from noise → signal. Not "aggregates" (that's RSS). Not "curates" (that's editorial).                                        |
| What user gets        | **"Signal" / "Insight"**             | "Signal" implies noise-reduction (our core value). "Insight" is universally understood.                                                                                    |
| Technology framing    | **Outcome-first, technology-buried** | 42% of companies abandoned AI initiatives (Deloitte 2025). "AI-powered" is now a negative credibility signal. Lead with what executives GET, mention AI only as mechanism. |

### Words to NEVER use

| Banned                        | Why                                                     | Use instead                       |
| ----------------------------- | ------------------------------------------------------- | --------------------------------- |
| News                          | Raw, unprocessed, abundant — opposite of our value prop | Briefs, signals, insights         |
| AI-powered                    | AI fatigue — triggers skepticism, not trust             | Omit or use "automated" sparingly |
| Smart / Intelligent           | Empty modifiers that signal marketing, not substance    | Specific outcomes instead         |
| Revolutionary / Game-changing | Hyperbole destroys executive trust instantly            | Concrete claims with specifics    |
| Comprehensive / End-to-end    | Vague scale claims signal BS at early stage             | Precise numbers ("50+ watches")   |
| Solution                      | The most overused word in B2B SaaS                      | Name the specific thing           |
| Empower                       | Meaningless consulting-speak                            | Show the actual capability        |
| Leverage                      | Corporate jargon — executives notice and distrust it    | "Use"                             |

### App Name: **SignalBrief** (DECIDED)

- **Meaning:** Signal (noise→clarity) + Brief (delivery format) — directly encodes our core value proposition
- **SEO:** EASY — zero competing products, instantly ownable search term
- **Executive feel:** "My SignalBrief arrived" — natural, newsletter-like adoption
- **Research basis:** Compound names dramatically outperform single-word names for SEO. All single-word candidates (Vantage, Dispatch, Arbiter, Precis) face 8-15+ established competitors. SignalBrief has zero.

### Unified Nomenclature (DECIDED — updated 2026-02-19)

The brand name encodes the entire taxonomy: **Signal** (what's detected) + **Brief** (what you set up and what you receive). Two concepts. No third term.

#### The Two Concepts

**Brief** — does double duty as both the monitoring instruction and the daily output.

| Context | What "Brief" means                  | Example                                   |
| ------- | ----------------------------------- | ----------------------------------------- |
| Setup   | The topic instruction you configure | "Create a brief on EU fintech regulation" |
| Output  | The daily structured delivery       | "Your brief on EU fintech arrived"        |
| List    | Your collection of monitored topics | "Your Briefs"                             |
| Curated | Pre-built topics to follow          | "Follow this brief"                       |

Executives already use "brief" this way: "I need a brief on competitor pricing" = standing instruction. "Here's your brief" = delivery. Same word, temporal context differentiates. The intelligence community (CIA PDB, McKinsey) operates identically. **Precedent:** Google Alerts uses "alert" for both setup and notification; Feedly uses "feed" for both subscription and content.

**Signal** — an individual development or event detected inside a brief.

| Context     | Example                                   |
| ----------- | ----------------------------------------- |
| Count       | "5 new signals"                           |
| In brief    | "Your brief found 3 signals this morning" |
| Empty state | "No new signals since your last brief"    |

Signals exist inside a brief. Users navigate: Brief → see its signals → drill into a signal.

#### The Chain

```
Brief (set up) → detects Signals → delivered as your Brief
```

> "Your brief on EU fintech detected 5 new signals. Here's this morning's brief."

#### Retired Terms

| Retired         | Reason                                                                                          | Use instead                 |
| --------------- | ----------------------------------------------------------------------------------------------- | --------------------------- |
| **Watch**       | Count noun fails ("3 watches" = wristwatches). Orphaned from brand name — not in "SignalBrief". | **Brief**                   |
| **Tracker**     | Generic, no brand association                                                                   | **Brief**                   |
| **Digest**      | Internal output term                                                                            | **Brief** / "Today's Brief" |
| **Development** | Internal jargon                                                                                 | **Signal**                  |

#### UI Copy Reference

| Surface             | Copy                                              |
| ------------------- | ------------------------------------------------- |
| Primary CTA         | "Create a Brief"                                  |
| Nav label           | "Briefs"                                          |
| List page title     | "Your Briefs"                                     |
| Followed section    | "Briefs You Follow"                               |
| Card CTA            | "View latest brief"                               |
| After creation      | "Brief created. First delivery tomorrow at 6 AM." |
| Empty state         | "You haven't set up any briefs yet."              |
| Explore page        | "Explore Briefs" / "Follow this brief"            |
| Signal count        | "5 new signals"                                   |
| Daily email subject | "Your SignalBrief: [Topic] — [Day, Date]"         |
| Sharing             | "Share this brief"                                |

#### The Double-Duty Disambiguation Pattern

When "Brief" could mean setup or output in the same view, use temporal qualifiers:

| Ambiguous       | Clear                                                                 |
| --------------- | --------------------------------------------------------------------- |
| "Your brief"    | "Today's brief" (output) or "Your brief on X" (topic name anchors it) |
| "Brief created" | "Brief created. First delivery tomorrow at 6 AM."                     |

**Note:** This nomenclature applies to **user-facing copy only**. Internal code retains existing variable/table names (`trackers`, `digests`, `developments`) — renaming those is a separate engineering migration.

---

## Design Principles (Evidence-Based)

| Principle                                    | Evidence                                                                                                 | Implication                                                                        |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 5-8 second decision window                   | NN/g, Contentsquare 2024                                                                                 | Above the fold must carry the FULL conversion argument                             |
| ~50% of page goes unseen                     | Contentsquare 2024 Digital Experience Benchmark                                                          | Top half must convert independently; bottom half is supporting evidence only       |
| Show product OUTPUT, not UI chrome           | 88% won't demo without seeing product (Howdygo); intelligence platforms show results, not config screens | Hero shows a real rendered intelligence brief, not an interface screenshot         |
| Never say "news"                             | AlphaSense, CB Insights, Tegus all avoid it — "news" = raw, unprocessed, abundant                        | Use: intelligence, insights, briefs, signals. Zero instances of "news" on the page |
| Time compression = universal executive value | "5 minutes" (Morning Brew), "weeks into minutes" (Tegus)                                                 | Frame value as time returned, not features gained                                  |
| Specificity > scale for early-stage          | Precise small numbers signal honesty; vague large claims signal BS                                       | "50+ curated watches" not "thousands of insights"                                  |
| Transparent pricing builds trust             | Biggest B2B conversion killer = hidden pricing (Unbounce 2025)                                           | Show pricing on the page                                                           |
| Simple copy converts 2x                      | 5th-7th grade reading level: 11.1% vs 5.3% conversion (Unbounce)                                         | Short sentences, concrete nouns, no jargon                                         |
| Dual CTA for SaaS                            | Enterprise intelligence pattern (AlphaSense, Palantir)                                                   | Low-commitment "Explore Briefs" + high-commitment "Get Started Free"               |

---

## Positioning (The Unoccupied Gap)

```
Enterprise Intelligence          YOUR PRODUCT              Free Newsletters
(AlphaSense, CB Insights)                                  (Morning Brew, Daily Upside)
$20K+/year                       $0-$50/mo                 $0
Requires analyst operators       Delivered to the executive Generic, same for everyone
Query-based (you search)         Monitor-based (it watches) Curated by editors
```

**Our position:** Structured clarity delivered directly to the decision-maker. No analyst required. No query required. Describe what matters → get decision-ready briefs with action items.

**The word we own:** "Decision-ready." Not "breaking." Not "curated." Not "real-time." Decision-ready briefs.

**AI fatigue counter-positioning (critical):** Executives don't need another AI tool. They need a tool that clarifies ambiguity, defines risk boundaries, and fits into their existing workflow without spill-over complexity. Lead with outcome: **clarity before your morning meeting.** AI is mentioned exactly once, as mechanism ("monitors, distills, and delivers"), not as value proposition.

---

## 1. Target Audience

**Primary:** C-suite executives, company decision makers, SMB owners, professionals.

**What defines them:**

- Time-poor — 10-20 seconds to decide if content is worth their attention (NN/g, "How People Read Online," 2020)
- Decision-oriented — they don't consume information for its own sake; they consume it to act
- Low tolerance for noise — marketing speak, redundant data, and visual clutter erode trust
- Share-to-team workflow — they scan, decide what matters, and forward to their teams
- Mobile and desktop — scan on mobile, drill down on desktop

**Implication for design:** Every screen, every component, every data point must pass the test: **"Does this help an executive make a decision faster?"** If not, remove it.

---

## 2. Core Values

### Decision Over Noise

Information is not value. Decisions are value. The product's job is to convert raw information into actionable intelligence — before the reader has to think.

- Show synthesized insight, not raw data
- Surface actions, not just facts
- Prioritize with visual hierarchy, not equal-weight lists
- Remove anything that doesn't aid the current decision

### Reduce Mental Load Through Automation

The AI does the cognitive work — parsing, synthesizing, prioritizing, recommending actions. The user's mental effort should be close to zero.

- AI synthesizes facts into significance statements (not bullet lists for the reader to parse)
- AI assigns importance tiers (the reader doesn't rank items themselves)
- AI generates action recommendations (the reader doesn't figure out "so what?")
- Structured layouts with labeled sections eliminate scanning ambiguity

### Relevant Intelligence, Not Generic News

The product differentiates from news apps through specificity. Trackers use natural language prompts (up to 50 words of specific instruction), not keyword categories. The "aha moment" is when a user sees a tracker's intelligence recipe and thinks: _"This isn't a news app. I could build one for my specific concern."_

---

## 3. Decision-First Framework

The organizing principle for all AI-generated content. Every piece of content answers the executive's question chain in order:

| Step | Question                           | Framework field    | Purpose                          |
| ---- | ---------------------------------- | ------------------ | -------------------------------- |
| 1    | "What's the most important thing?" | **Bottom Line**    | BLUF — if they read nothing else |
| 2    | "Why should I care?"               | **Why It Matters** | Business relevance bridge        |
| 3    | "What do I do?"                    | **Action Needed**  | Decision catalyst                |
| 4    | "What's coming next?"              | **What to Watch**  | Forward-looking anticipation     |

**Applied at two levels:**

- **Digest executive summary** — 4 labeled fields answering all 4 questions for the entire digest
- **Development cards** — `significance` (combines steps 1+2 into synthesized prose) + `actionHint` (step 3)

**Key principle: BLUF (Bottom Line Up Front)**
Convention used by CIA President's Daily Brief, McKinsey, BCG. Lead with the conclusion, not the evidence. Evidence belongs deeper in the progressive disclosure stack (detail pages, source lists).

---

## 4. Information Architecture: Progressive Disclosure

Each level of depth serves a different question. Users drill deeper only when they've decided the content is relevant.

```
Level 1: Dashboard / Overview
  "Is anything happening?" → Trackers page (status monitoring)

Level 2: Triage
  "What matters most?" → Digest page (executive summary + development cards)

Level 3: Discovery
  "What else can I track?" → Explore page (catalog + intelligence recipes)

Level 4: Deep Dive
  "Tell me everything" → Development detail page (full context + sources)

Level 5: Interaction
  "I have questions" → Chat Q&A
```

**Rule:** Content shown at Level N should be sufficient for the decision at that level. Don't force drill-down for basic triage. Don't show detail-page data on triage cards.

**What goes where:**

| Data                      | Triage card (digest) | Detail page                     | Rationale                                                   |
| ------------------------- | -------------------- | ------------------------------- | ----------------------------------------------------------- |
| Title                     | Yes                  | Yes                             | Entry point at both levels                                  |
| Synthesized significance  | Yes                  | No (replaced by full sections)  | Card-level "so what?"                                       |
| Action hint               | Yes                  | Expanded into full action items | Decision catalyst                                           |
| Raw fact bullets          | No                   | Yes ("What Happened")           | Raw facts = mental parsing = wrong for triage               |
| Full summary              | No                   | Yes                             | Comprehensive context for deep dive                         |
| Why it matters (detailed) | No                   | Yes                             | Business implications with nuance                           |
| Source list               | No (count only)      | Yes                             | Credibility signal vs full attribution                      |
| Image                     | No                   | Yes                             | Visual space without triage value                           |
| Per-item timestamp        | No                   | Yes                             | Redundant at digest level (all items share generation time) |

---

## 5. Layout Philosophy

**Layout follows purpose, not habit.**

| Page purpose                     | Layout                            | Why                                                                                        |
| -------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------ |
| **Discovery** (explore)          | Card grid (3-col → 2-col → 1-col) | Z-pattern scanning works for browsing; grid maximizes catalog visibility                   |
| **Triage / Reading** (digest)    | Single-column list                | F-pattern scanning (NN/g, 2006); vertical list enables top-to-bottom reading in 10 seconds |
| **Status monitoring** (trackers) | Card grid                         | Dashboard convention; status cards are compact, uniform                                    |
| **Deep dive** (detail)           | Single-column, labeled sections   | Long-form reading; labeled sections enable selective scanning                              |

**Never use a grid for reading content.** Grids are for discovery and overview.
**Never use a single column for browsing catalogs.** Single columns waste horizontal space when items are uniform cards.

---

## 6. Card Design Principles

### Density: 3-5 data points per card

Optimal density for executive scanning. Every element must pass: _"Does this help the user decide whether to engage with this card?"_

**Include on cards:** Title, primary insight (recipe or significance), key metric (sources or followers), primary action affordance.

**Exclude from cards:** Full summaries, source lists, detailed timestamps, topic pill lists, images (unless the card's purpose is visual). These belong on detail pages.

### Remove redundant data aggressively

If information is available from the surrounding context (e.g., page header already shows generation timestamp), don't repeat it on every card. Within a digest, all developments share the same generation time — per-card timestamps are noise.

### Every card should end with a purpose

- Digest cards end with ACTION — "what to do"
- Explore cards end with a CTA — "View Latest Brief"
- Tracker cards end with status — "next run in 6h"

No card should leave the reader thinking "so what?"

---

## 7. Visual Hierarchy & Color Semantics

### Semantic color usage (consistent across all pages)

| Color                                          | Meaning                       | Usage                                                                                                                                                                             |
| ---------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Amber** (`amber-500/600`)                    | Attention / priority / action | High-impact card borders, "HIGH IMPACT" section headers, ACTION labels. Not red — red means error/danger. Amber means "this needs your attention." (Bloomberg, Reuters precedent) |
| **Primary** (`text-primary`)                   | Interactive / clickable       | Links, CTA text, active states                                                                                                                                                    |
| **Muted foreground** (`text-muted-foreground`) | Secondary / structural        | Labels, timestamps, metrics, descriptions                                                                                                                                         |
| **Foreground** (`text-foreground`)             | Primary content               | Titles, significance statements, content body                                                                                                                                     |
| **Muted background** (`bg-muted/50`)           | Contained blocks              | Executive summary container, intelligence recipe blocks, empty states. Creates visual grouping without heavy borders.                                                             |

### Typography hierarchy

| Level         | Class                                                             | Usage                                                     |
| ------------- | ----------------------------------------------------------------- | --------------------------------------------------------- |
| Page title    | `text-2xl font-bold tracking-tight` (desktop), `text-xl` (mobile) | Tracker title on digest, page header on explore           |
| Card title    | `text-base font-semibold leading-snug`                            | Development card titles, explore card titles              |
| Section label | `text-xs font-semibold uppercase tracking-wider`                  | "HIGH IMPACT", "UPDATES", "EXECUTIVE SUMMARY", "Tracking" |
| Body text     | `text-sm leading-relaxed`                                         | Significance statements, summary content, recipes         |
| Metadata      | `text-sm text-muted-foreground`                                   | Timestamps, metrics rows, source counts                   |
| Badges        | `text-xs font-medium`                                             | Source count, category, "Shared Brief", "Featured"        |

### Structural labels

Section labels use `text-xs font-semibold uppercase tracking-wider` — the convention of financial reports and analyst briefs. Small caps/uppercase at small sizes signals "this is a structural label, not content" (Edward Tufte, _The Visual Display of Quantitative Information_).

---

## 8. Anonymous vs Authenticated Experience

### Principle: Show, Don't Gate

Anonymous users see **100% of content**. No paywalls, no blurred cards, no "sign in to see more." Actions that require account state (follow, clone, ask, share) trigger sign-up at the point of intent.

**Research:** 43% of B2B buyers prefer anonymous browsing before engaging with a vendor (Brixon Group, 2025). Partial gating reduces form abandonment by 47%.

### One component, two contexts

Pages that serve both authenticated and anonymous users use a single shared component with a `viewContext` prop — not two separate implementations. This ensures content parity and eliminates maintenance debt.

```typescript
type ViewContext =
  | { mode: "authenticated" /* auth-specific props */ }
  | { mode: "anonymous" };
```

### What changes by context

| Element                 | Authenticated | Anonymous                            |
| ----------------------- | ------------- | ------------------------------------ |
| Full content            | Visible       | Visible (identical)                  |
| Navigation (back links) | Shown         | Hidden                               |
| Actions (share, follow) | Functional    | Redirect to sign-up with `returnUrl` |
| Conversion CTAs         | Hidden        | Shown (contextual, not aggressive)   |
| Auth buttons            | Hidden        | Header: Sign Up + Sign In            |

### Conversion: Contextual, Not Aggressive

Anonymous users encounter CTAs at natural decision points, not as interruptions:

1. **Header** (always visible) — Utility-style Sign Up / Sign In. Low friction.
2. **Mid-content** (between items) — Subtle, dashed-border insert. Doesn't gate content.
3. **End of content** (after full scroll) — Persuasive block for high-intent users who read everything. "Earned CTA" (Mouseflow).

Executives have low tolerance for pushy tactics. Every CTA must feel like a natural next step, not a demand.

---

## 9. AI Content Design Principles

### Synthesized over raw

The AI's job is not to list facts — it's to **do the thinking for the reader**. Wherever AI content appears on a card or summary, it should be a synthesis, not a dump.

| Bad (raw)                                                                                               | Good (synthesized)                                                                                                                           |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| "All public companies must disclose AI usage" / "Compliance deadline Q3 2026" / "Penalties up to $500K" | "New rules require all public companies to disclose AI usage in operations — non-compliance risks $500K+ penalties with a Q3 2026 deadline." |

### Structure over prose

When AI generates multi-dimensional content (executive summaries, detail page sections), use **labeled structured fields** — not prose paragraphs. Labels reduce scanning ambiguity to zero.

### Concrete over vague

AI-generated actions should name teams, roles, or functions: "Legal and compliance teams should begin gap analysis" — not "Consider reviewing your compliance posture."

### 3-tier importance (not 5, not 10)

With 5-10 items per digest, 3 tiers provide sufficient differentiation. Decision makers think "must-read / should-read / can-skip" — not percentiles. (Miller's Law: 7+/-2 applies to categories. Bloomberg uses 3 urgency levels; Slack uses 3 notification priorities.)

---

## 10. Responsive Design Conventions

### Mobile-first with executive awareness

| Pattern            | Desktop                                                  | Mobile                                 |
| ------------------ | -------------------------------------------------------- | -------------------------------------- |
| Page container     | `max-w-3xl mx-auto px-4` (reading) or `max-w-4xl` (grid) | `px-4` full width                      |
| Card grid          | 3-col (`lg:grid-cols-3`)                                 | 1-col                                  |
| Labeled rows       | Label left, content right (`flex gap-3`)                 | Label above content (`flex-col gap-1`) |
| CTA buttons        | Inline (`flex-row gap-3`)                                | Stacked (`flex-col gap-2 w-full`)      |
| Horizontal shelves | 4 items visible                                          | 1.5 items (peek pattern)               |
| Category pills     | Full row, scrollable                                     | Scrollable with fade edges             |

### Content width for reading

`max-w-3xl` (768px) for text-heavy pages (digest). Optimal line length: 50-75 characters (Robert Bringhurst, _The Elements of Typographic Style_). Narrower than grid pages (`max-w-4xl` / 896px) because prose needs tighter lines.

---

## 11. Interaction Patterns

### Clickable cards

Cards that drill into detail pages are fully wrapped in `<Link>`. The entire card surface is the click target — not just a "Read More" link or button. Hover state: `transition-shadow hover:shadow-md`. Cursor: `cursor-pointer`.

### Timestamps: Absolute for persistent content

Content that may be viewed hours or days later (shared digests, cached briefs) uses **absolute timestamps**: "Friday, February 14, 2026 · 6:00 AM" — not "2h ago." Relative time is meaningless when a shared link is opened next week. (NN/g "Date Stamps" guidelines)

**Exception:** Explore page's "Updated 2h ago" uses relative time because freshness is an active-browsing signal, not a shared-content reference.

### Empty states: Helpful, not apologetic

Empty states explain _why_ there's no content and _what happens next_. Different copy for authenticated ("Your tracker will check again on its next scheduled run") vs anonymous ("Explore more intelligence briefs to find topics relevant to your business").

If a section has no items (e.g., "Following" on explore), hide the section entirely — don't show an empty container.

---

## 12. Component Consistency

### Shared visual treatments across pages

| Treatment                                            | Explore page              | Digest page                                | Meaning                                          |
| ---------------------------------------------------- | ------------------------- | ------------------------------------------ | ------------------------------------------------ |
| `bg-muted/50 rounded-lg p-4 border border-border/50` | Intelligence recipe block | Executive summary container                | "This is a contained AI-generated insight block" |
| `Badge variant="secondary"`                          | Category badge            | Source count badge                         | Metadata tag                                     |
| `text-xs font-semibold uppercase tracking-wider`     | "Tracking" label          | "HIGH IMPACT" / "EXECUTIVE SUMMARY" labels | Structural section label                         |
| `hover:shadow-md transition-shadow`                  | Explore card hover        | Digest card hover                          | "This card is clickable"                         |
| `border-l-2 border-amber-500`                        | Featured badge accent     | HIGH IMPACT section header                 | Priority/attention signal                        |

### shadcn/ui component conventions

- `Card` for all card containers
- `Badge` for metadata tags (never for status — use color-coded dots for status)
- `Button variant="default"` for primary CTAs, `variant="outline"` for secondary, `variant="ghost"` for tertiary
- `cn()` from `src/lib/utils.ts` for conditional class merging

---

## Using This Document

**When designing a new page:**

1. Identify the page's purpose (discovery, triage, deep dive, status)
2. Choose layout accordingly (grid vs single-column)
3. Apply Decision-First Framework to AI-generated content
4. Follow card density rules (3-5 data points)
5. Design authenticated and anonymous variants as one component with `viewContext`
6. Use semantic colors and typography hierarchy from sections 7

**When reviewing an existing design:**

- Does every data point on screen help the user make a decision?
- Is the AI doing the synthesis, or is the reader doing mental work?
- Are section labels clear and structural (uppercase, tracked)?
- Does the anonymous experience show full content with contextual CTAs?
- Are we showing the same data at two levels when it should only appear at one?

**When something feels wrong but you can't name it:**
It's probably one of these:

- Showing raw data where synthesis should be (violates "Synthesized over raw")
- Showing detail-level data at triage level (violates progressive disclosure)
- Repeating information already available from context (violates "Remove redundant data")
- Missing the "so what?" at the end of a content block (violates Decision-First)
