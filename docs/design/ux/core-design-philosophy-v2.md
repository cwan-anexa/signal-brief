# Core Design Philosophy: SignalBrief (v2)

**Purpose:** Backbone of all UX/UI design decisions. Every page-level design doc references and aligns with these principles. When in doubt, return here.

**Supersedes:** `core-design-philosophy.md` (v1, 2026-02-19)
**Date:** 2026-04-22
**Status:** Canonical — binding for all downstream design work

> **Scope of this doc (v2):** vocabulary, naming, voice, banned words, typography discipline, editorial principles, target-audience definition, positioning language, and design-level encoding of v3.1 workflow-automation framing. **Canonical source for design language.**
>
> For **pricing, tier math, cost model, and ICP market sizing** — see [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md). v3 wins on those dimensions; v2 wins on design language.
>
> For **per-page audit, prioritization, and the v3.1 design-pass punch list** — see [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md).

---

## 1. Vocabulary & Naming Decisions (Research-Based)

### Word Choices

| Decision              | Choice                               | Evidence                                                                                                                      |
| --------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Delivery format       | **"Brief"**                          | Strongest delivery-format word for professionals — Presidential Daily Brief association. McKinsey, BCG, Deloitte use "brief." |
| Core descriptor       | **"Clarity"** over "intelligence"    | "Intelligence" risks BI/spy association. "Clarity" is what cadence-bound professionals buy.                                   |
| Positioning keyword   | **"Decision-ready"**                 | Unoccupied in competitor vocabulary. Implies work-already-done.                                                               |
| What the product does | **"Surfaces" / "Distills"**          | Active verbs for noise → signal. Not "aggregates" (RSS), not "curates" (editorial).                                           |
| What user gets        | **"Signal" / "Insight"**             | "Signal" implies noise reduction.                                                                                             |
| What the brief IS     | **"Artifact" / "Deliverable"**       | The brief is the user's periodic output, not a monitoring tool.                                                               |
| Technology framing    | **Outcome-first, technology-buried** | 42% AI-initiative abandonment (Deloitte 2025). Lead with outcome; mention AI only as mechanism.                               |

### Words to NEVER use

| Banned                                          | Why                                                            | Use instead                                  |
| ----------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------- |
| News                                            | Raw, unprocessed, abundant                                     | Briefs, signals, insights                    |
| AI-powered                                      | AI fatigue — triggers skepticism                               | Omit or "automated" sparingly                |
| Smart / Intelligent                             | Empty modifiers                                                | Specific outcomes                            |
| Revolutionary / Game-changing                   | Hyperbole destroys trust                                       | Concrete claims                              |
| Comprehensive / End-to-end                      | Vague scale                                                    | Precise numbers                              |
| Solution                                        | Overused B2B word                                              | Name the specific thing                      |
| Empower                                         | Consulting-speak                                               | Show capability                              |
| Leverage                                        | Corporate jargon                                               | "Use"                                        |
| **Daily briefings / Daily brief**               | **Contradicts the weekly-cadence product**                     | **"Weekly brief," "scheduled brief"**        |
| **Real-time / Breaking / Hourly / Live**        | **Wrong architecture, wrong promise**                          | **"Scheduled," "weekly"**                    |
| **Alerts / Notifications (as primary framing)** | **Implies interruption-driven. Brief is artifact, not alert.** | **"Delivery," "arrival," "scheduled brief"** |
| **Dashboard (for the brief itself)**            | **Implies live monitoring**                                    | **"Brief," "weekly rollup," "signal pack"**  |

_"Alerts" can still describe edge-case UX (e.g., credit-exhaustion banner). Banned only when describing the brief-as-product._

### App Name: **SignalBrief** (DECIDED)

Signal (noise → clarity) + Brief (delivery format) directly encodes the value proposition. EASY SEO; "My SignalBrief arrived" reads newsletter-natural. Compound names outperform single-word names for SEO; all single-word candidates (Vantage, Dispatch, Arbiter, Precis) face 8-15+ competitors.

---

## 2. Unified Nomenclature

The brand name encodes the taxonomy: **Signal** (what's detected) + **Brief** (what you set up and what you receive). Two concepts. No third term.

### The Two Concepts

**Brief** — double-duty as both the monitoring instruction and the scheduled weekly output.

| Context | Meaning                             | Example                                   |
| ------- | ----------------------------------- | ----------------------------------------- |
| Setup   | The topic instruction you configure | "Create a brief on EU fintech regulation" |
| Output  | The scheduled weekly delivery       | "Your weekly brief on EU fintech arrived" |
| List    | Your collection of monitored topics | "Your Briefs"                             |
| Curated | Pre-built topics to follow          | "Follow this brief"                       |

Professionals already use "brief" this way: _"I need a brief on competitor pricing"_ (standing instruction) vs _"here's your brief"_ (delivery). Same word, temporal context differentiates. **Precedent:** Google Alerts uses "alert" for both setup and notification; Feedly uses "feed" for both subscription and content.

**Signal** — an individual development detected inside a brief.

| Context     | Example                                       |
| ----------- | --------------------------------------------- |
| Count       | "5 new signals"                               |
| In brief    | "Your weekly brief found 3 signals this week" |
| Empty state | "No new signals since your last brief"        |

### The Chain

```
Brief (set up) → detects Signals → delivered as your weekly Brief
```

> "Your brief on EU fintech detected 5 signals this week. Here's this week's brief."

### Retired Terms

| Retired     | Reason                                                                   | Use instead                     |
| ----------- | ------------------------------------------------------------------------ | ------------------------------- |
| Watch       | Count noun fails ("3 watches" = wristwatches). Orphaned from brand name. | **Brief**                       |
| Tracker     | Generic, no brand association                                            | **Brief**                       |
| Digest      | Internal output term                                                     | **Brief** / "This week's Brief" |
| Development | Internal jargon                                                          | **Signal**                      |

### UI Copy Reference

| Surface                   | Copy                                                 |
| ------------------------- | ---------------------------------------------------- |
| Primary CTA               | "Create a Brief"                                     |
| Nav label                 | "Briefs"                                             |
| List page title           | "Your Briefs"                                        |
| Followed section          | "Briefs You Follow"                                  |
| Card CTA                  | "View latest brief"                                  |
| After creation            | "Brief created. First delivery next Monday at 6 AM." |
| Empty state               | "You haven't set up any briefs yet."                 |
| Explore                   | "Explore Briefs" / "Follow this brief"               |
| Signal count              | "5 new signals"                                      |
| Email subject             | "Your weekly brief: [Topic] — Week of [Date]"        |
| Scheduled delivery banner | "Arrives every Monday before 7 AM."                  |
| Sharing                   | "Share this brief"                                   |
| Export label              | "Export brief as PDF / Markdown / CSV"               |
| Team share (Business)     | "Send to your team (up to 3 recipients)"             |

### Double-Duty Disambiguation

| Ambiguous       | Clear                                                                     |
| --------------- | ------------------------------------------------------------------------- |
| "Your brief"    | "This week's brief" (output) or "Your brief on X" (topic name anchors it) |
| "Brief created" | "Brief created. First delivery next Monday at 6 AM."                      |

**Note:** This applies to **user-facing copy only**. Internal code retains `trackers`, `digests`, `developments` — renaming those is a separate engineering migration.

---

## 3. Design Principles (Evidence-Based)

| Principle                                | Evidence                                                  | Implication                                                                   |
| ---------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 5-8 second decision window               | NN/g, Contentsquare 2024                                  | Above the fold carries the FULL conversion argument                           |
| ~50% of page goes unseen                 | Contentsquare 2024                                        | Top half converts independently; bottom is supporting evidence                |
| Show product OUTPUT, not UI chrome       | 88% won't demo without seeing product (Howdygo)           | Hero shows a real rendered weekly brief, not an interface screenshot          |
| Never say "news"                         | AlphaSense, CB Insights, Tegus avoid it                   | Zero instances of "news" on the page                                          |
| Time compression → workflow substitution | v3 §3.1 ROI math: "2 hours/week × $75/hr = $600/mo value" | Frame value as "the Sunday-night scramble replaced," not generic "time saved" |
| Specificity > scale for early-stage      | Precise small numbers signal honesty                      | "10 weekly briefs on autopilot" not "thousands of insights"                   |
| Transparent pricing builds trust         | Unbounce 2025                                             | Show pricing on the page                                                      |
| Simple copy converts 2x                  | 5th-7th grade reading level: 11.1% vs 5.3%                | Short sentences, no jargon                                                    |
| Dual CTA for SaaS                        | Enterprise intelligence pattern (AlphaSense, Palantir)    | Low-commitment "Explore Briefs" + high-commitment "Get Started Free"          |

---

## 4. Positioning (The Unoccupied Gap)

```
Manual workflow effort         YOUR PRODUCT                 Free Newsletters
(Sunday-night research,         (automated, personal,         (Morning Brew, TLDR)
 Google Alerts, 5 tabs open)    periodic output)              editorial, same for everyone
──────────────────────────    ──────────────────────        ──────────────────────
Your own time × $75/hr          $7.99 – $49.99/mo             $0
Unstructured, you synthesize    Structured, AI synthesizes    Editorial, one-to-many
Output is whatever you build    Brief IS the output           Output = consumption
```

**Our position:** Periodic workflow automation for knowledge workers who produce periodic output. You describe what matters → on your cadence, you receive a structured, cited, shareable brief — the artifact you were about to build for yourself, delivered instead.

**The word we own:** "Decision-ready." Not "breaking." Not "curated." Not "real-time." Not "live."

**AI fatigue counter-positioning (critical):** Cadence-bound professionals don't need another AI tool. They need a tool that replaces the manual research workflow they're already running — the Sunday-night scramble across 10 tabs — with a scheduled, structured artifact. Lead with outcome: **"Clarity before you write, report, or plan."** AI is mentioned exactly once, as mechanism ("monitors, distills, and delivers"), not as value proposition.

**Canonical hero candidates (v3 §2.2, A/B set):**

1. _"Stop researching on Sunday night. SignalBrief delivers the brief you were about to make yourself."_ (job-first)
2. _"Weekly intelligence, decision-ready — before you need it."_ (artifact-first)
3. _"The weekly intelligence stack for people who write, report, and plan."_ (workflow-first)

All three keep "decision-ready" anchored. Use **#1** on conversion-heavy landing pages, **#2** on meta descriptions, **#3** in sales decks and founder-consulting synergy posts.

---

## 5. Target Audience

### Primary: Cadence-Bound Knowledge Workers

People whose job includes a **recurring output** that requires current domain inputs.

| Sub-segment                                   | Recurring output                                            | Current pain                                   | SignalBrief replaces                           |
| --------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------- |
| Content creators / thought-leadership posters | 2-5 LinkedIn posts/week, weekly newsletter, podcast episode | Sunday-night research across 10 tabs           | Weekly brief per content theme                 |
| Solo consultants / fractional executives      | Weekly client update, monthly trend memo                    | Reading 3-5 newsletters + manual Google Alerts | Weekly brief on each client's industry         |
| Founders / operators (SMB)                    | Monday team sync, monthly board update                      | "What happened last week in our market?"       | Monday-morning brief on competitors + category |
| PMs / growth marketers                        | Weekly competitor review, bi-weekly category report         | Dashboards + Slack + manual scans              | Weekly brief per competitor cluster            |
| Policy / comms professionals                  | Weekly regulatory digest for internal audience              | Manual scan of regulators + trade press        | Weekly brief per regulatory domain             |

### What defines them

- **Time-poor** — 10-20 sec decision window (NN/g, 2020)
- **Output-oriented** — they consume information to produce their next deliverable, not for its own sake
- **Cadence-bound** — calendar has a recurring delivery slot (Monday sync, Thursday newsletter, Sunday post)
- **Decision-oriented within output** — they decide which signals go into their next output and which get dropped
- **Low tolerance for noise** — marketing speak, redundant data, visual clutter erode trust
- **Share-to-output workflow** — they scan, extract citable signals, and drop those signals directly into their deliverable
- **Mobile and desktop** — scan on mobile between meetings, drill down on desktop when producing the deliverable

### Secondary audiences (still served, not lead)

- **"Executives who want to stay informed in general"** — too vague for lead framing; arrive via referral
- **Local SMB owner-operators** — served via consultancy-referral channel, not direct marketing
- **Daily news junkies** — architectural mismatch; should use Feedly

### Implication for design

Every screen must pass **two tests**:

1. _"Does this help a cadence-bound professional produce their weekly output faster?"_
2. _"Does this surface a signal worth citing in their next deliverable, and show enough context to decide without drilling deeper?"_

If not, remove it.

---

## 6. Core Values

### Decision Over Noise

Information is not value. Decisions are value. Convert raw information into actionable intelligence — before the reader has to think.

- Show synthesized insight, not raw data
- Surface actions, not just facts
- Prioritize with visual hierarchy, not equal-weight lists
- Remove anything that doesn't aid the current decision

### Reduce Mental Load Through Automation

The AI does the cognitive work — parsing, synthesizing, prioritizing, recommending actions. The user's mental effort is close to zero.

- AI synthesizes facts into significance statements
- AI assigns importance tiers
- AI generates action recommendations
- Structured layouts with labeled sections eliminate scanning ambiguity

### Relevant Intelligence, Not Generic News

The product differentiates from news apps through specificity. Briefs are configured via natural-language prompts (up to 50 words of specific instruction), not keyword categories. The "aha moment" is when a user sees a brief's intelligence recipe and thinks: _"This isn't a news app. I could build one for my specific concern."_

### Artifact, Not Alert

The brief is the user's periodic deliverable, not a notification stream. Design treats the brief as the final output — cited, exportable, shareable — not as a stepping stone to the "real" output the user has to assemble elsewhere.

- **Brief arrivals are deliveries, not interruptions.** Monday's email lands in "content I consume to produce this week's output," not "alerts I react to."
- **Export and share are first-class,** not afterthoughts. Every signal and brief is cleanly exportable (PDF, Markdown, CSV) and shareable (link, team email) because the artifact's downstream life matters more than its in-app presentation.
- **Citations are promises.** Every signal carries sources; the signal's likely destination is the user's own post/report/deck, where originals get cited.
- **No live monitoring UI.** No "last refresh 2h ago." No dashboards for the brief itself. Absolute timestamps for the brief's publish moment ("Week of April 22, 2026"), not relative freshness.
- **Design for the "I'm about to write my Monday post" moment,** not the "I want to check the news" moment.

This value resolves an ambiguity v1 left open: is the brief a tool the user operates on, or a document they consume? v3 positioning says it's a document — specifically, the document they were going to build for themselves anyway.

---

## 7. Decision-First Framework

The organizing principle for all AI-generated content. Every piece of content answers the executive's question chain in order:

| Step | Question                           | Framework field    | Purpose                          |
| ---- | ---------------------------------- | ------------------ | -------------------------------- |
| 1    | "What's the most important thing?" | **Bottom Line**    | BLUF — if they read nothing else |
| 2    | "Why should I care?"               | **Why It Matters** | Business relevance bridge        |
| 3    | "What do I do?"                    | **Action Needed**  | Decision catalyst                |
| 4    | "What's coming next?"              | **What to Watch**  | Forward-looking anticipation     |

**Applied at two levels:**

- **Brief summary** — 4 labeled fields answering all 4 questions for the entire brief
- **Signal cards** — `significance` (combines steps 1+2) + `actionHint` (step 3)

**Key principle: BLUF (Bottom Line Up Front).** Convention from CIA PDB, McKinsey, BCG. Lead with the conclusion, not the evidence. Evidence belongs deeper in progressive disclosure.

---

## 8. Information Architecture: Progressive Disclosure

Each level of depth serves a different question. Users drill deeper only when they've decided content is relevant.

```
Level 1: Dashboard / Overview
  "Is anything happening?" → Briefs page (status monitoring)

Level 2: Triage
  "What matters most?" → Brief page (executive summary + signal cards)

Level 3: Discovery
  "What else can I track?" → Explore page (catalog + intelligence recipes)

Level 4: Deep Dive
  "Tell me everything" → Signal detail page (full context + sources)

Level 5: Interaction
  "I have questions" → Ask (chat Q&A)
```

**Rule:** Content at Level N is sufficient for the decision at that level. Don't force drill-down for basic triage. Don't show detail-page data on triage cards.

**What goes where:**

| Data                      | Triage card (brief) | Signal detail page              | Rationale                                                                   |
| ------------------------- | ------------------- | ------------------------------- | --------------------------------------------------------------------------- |
| Title                     | Yes                 | Yes                             | Entry point at both levels                                                  |
| Synthesized significance  | Yes                 | No (replaced by full sections)  | Card-level "so what?"                                                       |
| Action hint               | Yes                 | Expanded into full action items | Decision catalyst                                                           |
| Raw fact bullets          | No                  | Yes ("What Happened")           | Raw facts = mental parsing = wrong for triage                               |
| Full summary              | No                  | Yes                             | Comprehensive context for deep dive                                         |
| Why it matters (detailed) | No                  | Yes                             | Business implications with nuance                                           |
| Source list               | No (count only)     | Yes                             | Credibility signal vs full attribution                                      |
| Export / share affordance | Brief-level only    | Signal-level                    | Artifact-as-output — user exports either the whole brief or a single signal |
| Image                     | No                  | Yes                             | Visual space without triage value                                           |
| Per-item timestamp        | No                  | Yes                             | Redundant at brief level                                                    |

---

## 9. Layout Philosophy

**Layout follows purpose, not habit.**

| Page purpose                        | Layout                            | Why                                                                                        |
| ----------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------ |
| **Discovery** (explore)             | Card grid (3-col → 2-col → 1-col) | Z-pattern scanning works for browsing                                                      |
| **Triage / Reading** (brief)        | Single-column list                | F-pattern scanning (NN/g, 2006); vertical list enables top-to-bottom reading in 10 seconds |
| **Status monitoring** (briefs page) | Card grid                         | Dashboard convention; status cards compact and uniform                                     |
| **Deep dive** (signal detail)       | Single-column, labeled sections   | Long-form reading; labeled sections enable selective scanning                              |

**Never use a grid for reading content.** Grids are for discovery and overview.
**Never use a single column for browsing catalogs.**

---

## 10. Card Design Principles

### Density: 3-5 data points per card

Optimal density for executive scanning. Every element must pass: _"Does this help the user decide whether to engage with this card?"_

**Include on cards:** Title, primary insight (recipe or significance), key metric (sources or followers), primary action affordance.
**Exclude from cards:** Full summaries, source lists, detailed timestamps, topic pill lists, images. These belong on detail pages.

### Remove redundant data aggressively

If information is available from surrounding context (e.g., page header shows generation timestamp), don't repeat it on every card.

### Every card should end with a purpose

- **Signal cards (inside a brief) end with ACTION** — "what to do"
- **Explore cards end with a CTA** — "View Latest Brief"
- **Brief cards (on Briefs page) end with status and next scheduled delivery** — "next delivery in 3 days"

No card should leave the reader thinking "so what?"

---

## 11. Visual Hierarchy & Color Semantics

### Semantic color usage

| Color                                          | Meaning                       | Usage                                                                                                                          |
| ---------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Amber** (`amber-500/600`)                    | Attention / priority / action | HIGH IMPACT borders, ACTION labels. Not red (red = error). Amber = "this needs your attention." (Bloomberg, Reuters precedent) |
| **Primary** (`text-primary`)                   | Interactive / clickable       | Links, CTA text, active states                                                                                                 |
| **Muted foreground** (`text-muted-foreground`) | Secondary / structural        | Labels, timestamps, metrics, descriptions                                                                                      |
| **Foreground** (`text-foreground`)             | Primary content               | Titles, significance statements, body                                                                                          |
| **Muted background** (`bg-muted/50`)           | Contained blocks              | Summary container, intelligence recipe blocks, empty states                                                                    |

### Typography hierarchy

| Level         | Class                                                             | Usage                                         |
| ------------- | ----------------------------------------------------------------- | --------------------------------------------- |
| Page title    | `text-2xl font-bold tracking-tight` (desktop), `text-xl` (mobile) | Brief title, page header on explore           |
| Card title    | `text-base font-semibold leading-snug`                            | Signal card titles, explore card titles       |
| Section label | `text-xs font-semibold uppercase tracking-wider`                  | "HIGH IMPACT", "UPDATES", "EXECUTIVE SUMMARY" |
| Body text     | `text-sm leading-relaxed`                                         | Significance, summary content, recipes        |
| Metadata      | `text-sm text-muted-foreground`                                   | Timestamps, metrics rows, source counts       |
| Badges        | `text-xs font-medium`                                             | Source count, category, "Shared Brief"        |

### Structural labels

Section labels use `text-xs font-semibold uppercase tracking-wider` — the convention of financial reports and analyst briefs. Small caps/uppercase at small sizes signals "structural label, not content" (Tufte, _Visual Display of Quantitative Information_).

---

## 12. Anonymous vs Authenticated Experience

### Principle: Show, Don't Gate

Anonymous users see **100% of content**. No paywalls, no blurred cards. Actions that require account state (follow, clone, ask, share, export) trigger sign-up at point of intent.

**Research:** 43% of B2B buyers prefer anonymous browsing before engaging (Brixon Group, 2025). Partial gating reduces form abandonment by 47%.

### One component, two contexts

Pages serving both audiences use a single component with a `viewContext` prop — not two implementations.

```typescript
type ViewContext =
  | { mode: "authenticated" /* auth-specific props */ }
  | { mode: "anonymous" };
```

### What changes by context

| Element                 | Authenticated                 | Anonymous                                                  |
| ----------------------- | ----------------------------- | ---------------------------------------------------------- |
| Full content            | Visible                       | Visible (identical)                                        |
| Navigation (back links) | Shown                         | Hidden                                                     |
| Actions (share, follow) | Functional                    | Redirect to sign-up with `returnUrl`                       |
| Export (PDF / Markdown) | Functional (tier-gated: Pro+) | Redirect to sign-up                                        |
| Team share              | Functional (Business tier)    | Hidden                                                     |
| Share link              | Always functional             | Functional — public share links work for anonymous viewing |
| Conversion CTAs         | Hidden                        | Shown (contextual, not aggressive)                         |
| Auth buttons            | Hidden                        | Header: Sign Up + Sign In                                  |

### Conversion: Contextual, Not Aggressive

1. **Header** — utility-style Sign Up / Sign In (low friction, always visible)
2. **Mid-content** — subtle, dashed-border insert between items (doesn't gate content)
3. **End of content** — persuasive block for high-intent users who read everything ("earned CTA," Mouseflow)

Cadence-bound professionals have low tolerance for pushy tactics. Every CTA is a natural next step, not a demand.

---

## 13. AI Content Design Principles

### Synthesized over raw

The AI's job is not to list facts — it's to do the thinking for the reader.

| Bad (raw)                                                                                               | Good (synthesized)                                                                                                             |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| "All public companies must disclose AI usage" / "Compliance deadline Q3 2026" / "Penalties up to $500K" | "New rules require all public companies to disclose AI usage — non-compliance risks $500K+ penalties with a Q3 2026 deadline." |

### Structure over prose

When AI generates multi-dimensional content, use **labeled structured fields** — not prose paragraphs. Labels reduce scanning ambiguity to zero.

### Concrete over vague

AI-generated actions name teams, roles, or functions: _"Legal and compliance teams should begin gap analysis"_ — not _"Consider reviewing your compliance posture."_

### 3-tier importance (not 5, not 10)

With 5-10 items per brief, 3 tiers provide sufficient differentiation. Decision makers think "must-read / should-read / can-skip" — not percentiles. (Miller's Law; Bloomberg 3 urgency levels; Slack 3 notification priorities.)

---

## 14. Responsive Design Conventions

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

`max-w-3xl` (768px) for text-heavy pages. Optimal line length: 50-75 characters (Bringhurst, _Elements of Typographic Style_).

---

## 15. Interaction Patterns

### Clickable cards

Cards that drill into detail pages are fully wrapped in `<Link>`. The entire card surface is the click target. Hover: `transition-shadow hover:shadow-md`. Cursor: `cursor-pointer`.

### Timestamps: Absolute for persistent content

Content that may be viewed days or weeks later (shared briefs, cached briefs) uses **absolute timestamps**: _"Week of April 22, 2026"_ or _"Monday, April 22, 2026 · 6:00 AM"_ — not "2h ago." Relative time is meaningless when a shared link is opened next week (NN/g "Date Stamps").

**Exception:** Explore page's "Updated 2h ago" uses relative time because freshness is an active-browsing signal, not a shared-content reference.

### Empty states: Helpful, not apologetic

Empty states explain _why_ there's no content and _what happens next_.

- Authenticated: _"Your brief will check again on its next scheduled run — Monday at 6 AM."_
- Anonymous: _"Explore more briefs to find topics relevant to your workflow."_

If a section has no items (e.g., "Following" on explore), hide the section entirely.

---

## 16. Component Consistency

### Shared visual treatments across pages

| Treatment                                            | Explore                   | Brief                               | Meaning                                |
| ---------------------------------------------------- | ------------------------- | ----------------------------------- | -------------------------------------- |
| `bg-muted/50 rounded-lg p-4 border border-border/50` | Intelligence recipe block | Summary container                   | "Contained AI-generated insight block" |
| `Badge variant="secondary"`                          | Category badge            | Source count badge                  | Metadata tag                           |
| `text-xs font-semibold uppercase tracking-wider`     | "Tracking" label          | "HIGH IMPACT" / "EXECUTIVE SUMMARY" | Structural label                       |
| `hover:shadow-md transition-shadow`                  | Explore card hover        | Brief card hover                    | "This card is clickable"               |
| `border-l-2 border-amber-500`                        | Featured badge accent     | HIGH IMPACT section header          | Priority signal                        |

### shadcn/ui conventions

- `Card` for all card containers
- `Badge` for metadata tags (never for status — use color-coded dots for status)
- `Button variant="default"` primary, `variant="outline"` secondary, `variant="ghost"` tertiary
- `cn()` from `src/lib/utils.ts` for conditional class merging

---

## 17. Using This Document

### When designing a new page

1. Identify the page's purpose (discovery, triage, deep dive, status)
2. Choose layout accordingly (grid vs single-column)
3. Apply Decision-First Framework to AI-generated content
4. Follow card density rules (3-5 data points)
5. Design authenticated and anonymous variants as one component with `viewContext`
6. Use semantic colors and typography hierarchy from §11
7. Check the §18 Artifact vs Dashboard pattern library — confirm your surface uses the artifact pattern, not the dashboard pattern

### When reviewing an existing design

- Does every data point on screen help the user make a decision?
- Is the AI doing the synthesis, or is the reader doing mental work?
- Are section labels clear and structural (uppercase, tracked)?
- Does the anonymous experience show full content with contextual CTAs?
- Are we showing the same data at two levels when it should only appear at one?
- **Does this design support the user's periodic workflow, or does it treat the brief as a dashboard to monitor?** (Core Value §6 "Artifact, Not Alert" check)

### When something feels wrong but you can't name it

It's probably one of these:

- Showing raw data where synthesis should be (violates "Synthesized over raw")
- Showing detail-level data at triage level (violates progressive disclosure)
- Repeating information already available from context (violates "Remove redundant data")
- Missing the "so what?" at the end of a content block (violates Decision-First)
- Treating the brief as a live dashboard instead of a periodic artifact (violates "Artifact, Not Alert")
- Using daily-cadence language ("today," "this morning," "latest") where weekly-cadence language is accurate (violates §2 Unified Nomenclature)

---

## 18. Artifact vs Dashboard Patterns (Pattern Library)

A reference library of design patterns, bucketed by whether they encode "artifact/workflow" framing or "dashboard/monitoring" framing. Per-page designers use this to audit their own work.

### Pattern pairs

| Dimension            | Dashboard pattern (AVOID as primary)                        | Artifact pattern (USE as primary)                                                                                                   |
| -------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Primary timestamp    | "2h ago," "updated 5 min ago"                               | "Week of April 22, 2026"                                                                                                            |
| Arrival affordance   | Red badge count, notification tray, "3 unread"              | Inbox-style list ordered by delivery date, no unread counts                                                                         |
| Refresh control      | Refresh button, pull-to-refresh, auto-polling               | Scheduled delivery — no manual refresh; a "Regenerate this week's brief" CTA exists but is deliberately secondary and costs credits |
| Status surfacing     | Always-visible status dots on every card                    | Status dots only on the Briefs _list_ page (pipeline-health view), not inside the brief itself                                      |
| Density per card     | High (5-8 data points — Bloomberg terminal, admin consoles) | Moderate (3-5 data points — newsletter card, Notion page entry)                                                                     |
| Top-of-page action   | "Create" / "Add" / "New" (primary CTA)                      | "View this week's brief" (latest artifact) as primary anchor; configure is secondary                                                |
| Background animation | Live-updating numbers, skeleton-reloads on visit            | Static — the artifact is stamped and final until next week's delivery                                                               |
| Badge language       | "Live," "New," "Now"                                        | "Delivered Monday," "This week," "Week of [date]"                                                                                   |
| Navigation spine     | Monitor → Live data → Detail                                | Schedule → Delivered artifact → Cited signal                                                                                        |
| Empty state          | "No activity yet" (implies it's your job to check)          | "Your first brief arrives Monday at 6 AM" (implies the system's job to deliver)                                                     |
| Interaction tempo    | Continuous attention (dashboard left open)                  | Discrete attention (visit when about to write, report, or plan)                                                                     |
| Share treatment      | Export CSV in a menu under "Actions"                        | Share / Export / PDF as top-row primary buttons next to title                                                                       |
| Action verbs         | "Monitor," "Track," "Watch," "Refresh"                      | "Read," "Export," "Cite," "Share"                                                                                                   |

### Decision rule

> **"If the user closed the tab and didn't reopen it until Monday morning, would they miss anything they needed?"**
>
> If **no**, you're designing an artifact. If **yes**, you're probably designing a dashboard — step back.

Our product answer is almost always "no — the brief arrives again on schedule and all past briefs are in the archive." That's the artifact frame.
