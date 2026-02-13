# Development Detail Page: UX/UI Design Document

**Status:** UX Design Phase
**Target Audience:** C-suite, company executives, decision makers, professionals, SMB owners
**References:** [core-design-philosophy.md](core-design-philosophy.md), [digest-page-design.md](digest-page-design.md)

---

## Context & Problem

The development detail page is **Level 4: Deep Dive** in the progressive disclosure hierarchy. The user has already triaged this development on the digest card (Level 2) and decided it warrants full attention. The current page at `/development/[id]` fails this purpose:

1. **No BLUF** — Starts with hero image/title, then raw bullet lists. No significance statement above the fold.
2. **No Decision-First structure** — Generic `<h2>Summary</h2>` and `<h2>Why It Matters</h2>` headers with raw bullet arrays. No labeled structural sections.
3. **"Ask a Question" breaks flow** — Navigates to separate `/development/[id]/chat` page. Context lost. Free-form input has high cognitive load ("what should I ask?"). Chat is simulated (no real AI).
4. **No importance signal** — `importance` field exists in schema but isn't displayed.
5. **No back navigation** — No "Back to Brief" link.
6. **Redundant metadata** — Publisher name, topic pills, per-item timestamp all redundant within digest context.

### What the detail page must do

1. **Confirm the decision** — Restate significance prominently (BLUF)
2. **Provide full context** — Everything the triage card omitted: full summary, detailed implications, sources
3. **Enable action** — Structured sections answering What? → Why? → What to do? → What's next?
4. **Support deeper exploration** — Interactive intelligence system without leaving the page
5. **Drive sharing** — Executives who drill deep often forward specific developments to their team

---

## Page Structure Overview

```
1. Back navigation + breadcrumb
2. Title + metadata bar (importance, source count, date)
3. Significance statement (BLUF — above the fold)
4. SITUATION — What Happened (fullSummary)
5. IMPACT — Why It Matters (whyItMatters)
6. ACTION — What To Do (actionItems — NEW expanded field)
7. OUTLOOK — What's Next (outlook — NEW field)
8. SOURCES (evidence trail)
9. INTELLIGENCE ASSIST (interactive system — replaces "Ask a Question")
10. Anonymous conversion CTA (anonymous users only)
```

---

## Section 1: Back Navigation

**Authenticated:**
```
← Back to Brief
```
- `text-sm font-medium text-muted-foreground`, `hover:text-foreground transition-colors`
- Links to `/digest/[digestId]` (from query param). Hidden if no `digestId`.
- Spacing: `mb-6`

**Anonymous (shared link):**
```
[NewsAgg logo]                              [Sign Up]  [Sign In]
```
- Same pattern as digest page anonymous header

---

## Section 2: Title + Metadata Bar

```
▌ SEC Finalizes AI Disclosure Requirements
▌ HIGH IMPACT  ·  5 sources  ·  Friday, February 14, 2026
```

- **Title:** `text-2xl font-bold tracking-tight` (desktop), `text-xl` (mobile). No `line-clamp`.
- **High-impact accent:** `border-l-4 border-amber-500` on title block when `importance === "high"`
- **Metadata row:** `text-sm text-muted-foreground`, `flex items-center gap-1.5 flex-wrap mt-2`
  - Importance badge (high only): `Badge` with `bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-semibold uppercase`
  - Source count: `"{N} sources"` plain text
  - Date: Full absolute format (no relative time)
- **No Card wrapper** — plain content block. `pb-6 border-b border-border`
- **Removed:** Hero image (no triage value above fold), publisher name (redundant), topic pills (redundant)

---

## Section 3: Significance Statement (BLUF)

```
┌────────────────────────────────────────────────────────────────┐
│ New rules require all public companies to disclose AI usage    │
│ in operations — non-compliance risks $500K+ penalties with a   │
│ Q3 2026 deadline. This positions early movers to gain          │
│ competitive advantage in compliance tooling.                   │
└────────────────────────────────────────────────────────────────┘
```

- **Source:** `development.significance`
- **Container:** `bg-muted/50 rounded-lg p-4 border border-border/50` (same as exec summary block on digest)
- **Font:** `text-base leading-relaxed text-foreground` (larger than card's `text-sm` — this is the deep-dive page)
- **No label** — the container treatment signals "this is the headline insight"
- **Spacing:** `mt-6 mb-8`
- **Rationale:** Repeating significance from the digest card confirms "you are looking at the right thing" and provides a mental anchor. Inverted-pyramid structure (CIA PDB, McKinsey).

---

## Section 4: SITUATION — What Happened

**Source:** `development.fullSummary` array

```
SITUATION

• The SEC voted 3-2 to approve the AI Transparency in Public
  Companies Act...

• The rule takes effect Q3 2026, with a 180-day comment period...

• Commissioner Johnson dissented, arguing the timeline is too
  aggressive...
```

- **Label:** `text-xs font-semibold uppercase tracking-wider text-muted-foreground`, `mb-3`
- **Bullets:** `list-disc pl-5 space-y-3 text-sm leading-relaxed text-foreground`
- **Why "SITUATION" not "Summary":** Intelligence briefing convention (SITREP). "Summary" implies condensation; these ARE the AI's synthesis. Aligns with McKinsey SCQA framework.

---

## Section 5: IMPACT — Why It Matters

**Source:** `development.whyItMatters` array

```
IMPACT

• This creates a new compliance category for public companies...

• Early compliance movers gain competitive positioning...

• RegTech and GRC vendors will see accelerated demand...
```

- **Label:** `text-xs font-semibold uppercase tracking-wider text-muted-foreground`, `mt-8 mb-3`
- **Bullets:** Same treatment as SITUATION
- **Why "IMPACT" not "Why It Matters":** More concise for structural label. Aligns with impact assessment terminology.

---

## Section 6: ACTION — What To Do

**Source:** `development.actionItems` (NEW field — expanded from single-sentence `actionHint`)

```
ACTION

• Legal & Compliance: Begin gap analysis against the new AI
  disclosure framework. Map existing AI systems to required
  reporting categories.

• CTO / Engineering: Compile an inventory of all AI/ML models
  in production, including vendor-supplied systems.

• Board / Executive: Add Q3 2026 compliance deadline to risk
  calendar. Request compliance readiness assessment.
```

- **Label:** `text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400`, `mt-8 mb-3`
- **Why amber:** Matches the amber semantic for "action/attention" across digest cards and exec summary.
- **Bold role prefix:** `<strong>` for team/role (e.g., "Legal & Compliance:") — enables scanning by role.
- **Tone: Role-attributed suggestions, not commands.** "Legal & Compliance: Begin gap analysis..." frames AI as the analyst presenting recommendations. The executive is the decision-maker who accepts, modifies, or dismisses. This is NOT arrogant — it's the established convention in intelligence briefings (McKinsey, BCG, CIA PDB, Bloomberg Terminal alerts all end with recommended actions). Executives expect recommendations because they want to make decisions, not figure out what the options are. The risk isn't being too prescriptive — it's being too vague ("Consider reviewing your compliance posture" is useless).
- **Rationale:** Digest card's `actionHint` = one sentence. Detail page = 2-4 assignable items with role attribution. Converts intelligence into delegation: "I forward items 1+3 to Legal, item 2 to CTO."

---

## Section 7: OUTLOOK — What's Next

**Source:** `development.outlook` (NEW field)

```
OUTLOOK

• SEC enforcement guidance expected Q3 2026. Watch for draft
  templates and "safe harbor" provisions.

• Industry legal challenges likely within 90 days. Chamber of
  Commerce has signaled intent to seek judicial review.
```

- **Label:** `text-xs font-semibold uppercase tracking-wider text-muted-foreground`, `mt-8 mb-3`
- **Bullets:** Same treatment. Typically 1-3 items.
- **Completes the Decision-First Framework** at full resolution: Situation (what) → Impact (why) → Action (do) → Outlook (next)

---

## Section 8: SOURCES

```
SOURCES                                       Based on 5 sources

┌────────────────────────────────────────────────────────────────┐
│  SEC.gov                                              ↗       │
│  SEC Adopts Final Rule on AI Disclosure Requirements          │
│  sec.gov/news/press-release/2026-...                          │
└────────────────────────────────────────────────────────────────┘
```

- **Header:** `flex items-center justify-between mb-3`
  - "SOURCES" label: standard structural label convention
  - "Based on {N} sources": `text-xs text-muted-foreground`
- **Source cards:** `rounded-lg border p-4 hover:bg-accent` — existing design, minor styling updates
- **Spacing:** `mt-8`
- Largely unchanged from current implementation.

---

## Section 9: Intelligence Assist (Replaces "Ask a Question")

### Naming Decision

| Current | Problem | Selected |
|---------|---------|----------|
| "Q&A" | Implies FAQ — passive, reference-oriented | — |
| "Ask a Question" | Curiosity-driven; high cognitive load | — |
| "Chat" | Casual conversation; no business value signal | — |
| **"Intelligence Assist"** | Decision-support signal. "Intelligence" = product positioning. "Assist" = AI helps YOU. | **Selected** |

**CTA verb:** "Get Analysis" (not "Ask"). "Get" implies structured output; "Analysis" signals depth.

### Same-Page vs Separate Page: **Same Page (Inline Panel)**

**Rationale:**
1. **Context retention** (NN/g, 2019): Navigation creates context-switch cost. Inline panel keeps development content scrollable while interacting.
2. **Scroll depth engagement** (Chartbeat, 2023): Users at page bottom = highest intent. Capture without navigation decision.
3. **Reference while querying** (Baymard Institute): Seeing reference content while querying improves query quality 30-40%.
4. **Mobile:** Separate page means "Back" loses scroll position. Inline preserves it.

**Not doing:** Slide-out drawer (covers content), sticky bottom bar (support widget association), floating chat bubble (same).

### Interaction Model: Structured Prompts + Optional Free-Form

Core insight: Executives don't want to think about what to ask. They want options matching their decision-making needs. "Menu vs blank input" principle (Sheena Iyengar, *The Art of Choosing*).

#### Initial State: Smart Prompt Buttons

```
INTELLIGENCE ASSIST

Get deeper analysis on this development.

┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ Impact on my     │  │ What are we   🔍 │  │ Quantify the  🔍 │
│ industry         │  │ missing?         │  │ impact           │
└──────────────────┘  └──────────────────┘  └──────────────────┘

                                       Ask something specific ›
```

**Three prompt buttons — 2 fixed + 1 contextual.**

The page already shows SITUATION, IMPACT, ACTION, and OUTLOOK. The prompt buttons answer questions the page content **raises but cannot resolve**. Exactly 3 — Miller's Law applied to choices. More buttons = more noise.

**Button layout:**

| Slot | Button | Clarity Need | Tier |
|---|---|---|---|
| Fixed | **What are we missing?** | Validate | Instant (1 credit), boost-recommended (🔍) |
| Fixed | **Quantify the impact** | Decide | Instant (1 credit), boost-recommended (🔍) |
| Contextual | Varies by tracker type | Personalize / Varies | Varies |

- **What are we missing?** — Always valuable. Contrarian/devil's advocate analysis — blind spots, counterarguments, what sources don't cover. Builds trust. Runs Instant first (1 credit); 🔍 icon signals that boosting with web research produces significantly better results (finds real counterarguments vs reasoning from available context).
- **Quantify the impact** — Always valuable. Translates qualitative IMPACT into numbers: cost estimates, headcount, market sizing. Executives decide with numbers, not adjectives. Runs Instant first (1 credit); 🔍 icon signals that boosting produces significantly better results (finds actual benchmarks vs estimating from context).

**Contextual third button — why it varies:**

Digests are generated per-tracker, not per-user. This creates a personalization gap that depends on tracker type:

- **Curated trackers:** Content is shared across all followers (a VP in fintech and a compliance officer see the same development). Show **"Impact on my industry"** — personalizes shared content to user's industry/role/company size via user profile. Instant (1 credit) since the AI reasons over existing data + user profile.
- **Custom trackers:** Content is already personalized — the tracker description IS the user's intelligence recipe. "Impact on my industry" would be redundant. AI selects the most relevant alternative from a pool (competitive implications, historical precedent, stakeholder analysis, etc.). Determined during digest generation and stored in the development schema.

**What was considered and removed:**

| Removed | Why |
|---|---|
| Impact on my industry (as fixed) | Only relevant for curated trackers. Custom tracker content is already personalized. Moved to contextual slot. |
| Brief my team | Already solved by the share link feature. Redundant. |
| Prepare for a meeting | Productivity/scheduling, not intelligence analysis. Outside core purpose. |
| Timeline & deadlines | OUTLOOK section already covers. Redundant with page content. |
| What to do first | ACTION section already has prioritized items. Redundant. |
| Risk assessment | IMPACT section already covers. Redundant. |

**Deep Research indicator on buttons:**
- Buttons where web search significantly improves quality show a small `Search` icon (`size-3`, `text-muted-foreground`) after the label
- Tooltip on hover: "Best results with Deep Research (10 credits)"
- Clicking still runs Instant Analysis first (consistent model) — but the indicator sets expectations that upgrading will be worthwhile
- On mobile: icon visible, no tooltip (touch devices)

**UI specs:**
- **Section label:** `text-xs font-semibold uppercase tracking-wider text-muted-foreground`, `mt-10 mb-2`
- **Subtitle:** `text-sm text-muted-foreground`, `mb-4`
- **Buttons:** `Button variant="outline" size="sm"`, `text-sm font-medium`, `flex flex-wrap gap-2`
- **Mobile:** Full width stacked (`w-full sm:w-auto`)

### Free-Form Input: Hidden Until Needed

**Design decision: Free-form is an escape hatch, not a primary interaction.**

The prompt buttons are the primary interface. A visible text input contradicts "Reduce Mental Load Through Automation" — it signals "you need to think about what to ask," which is exactly the cognitive work the product promises to eliminate.

**Research backing:**
- Pre-set options have 2-3x higher interaction rates than free-form input (NN/g, Form Design Guidelines)
- Quick-reply buttons get 3-4x higher engagement than text input in business contexts (Intercom/Drift)
- C-suite users scan on mobile where typing is high-friction; tap-to-select is native
- The user who types detailed queries is typically an analyst, not the executive decision-maker

**Interaction flow:**

```
INTELLIGENCE ASSIST

Get deeper analysis on this development.

┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ Impact on my     │  │ What are we   🔍 │  │ Quantify the  🔍 │
│ industry         │  │ missing?         │  │ impact           │
└──────────────────┘  └──────────────────┘  └──────────────────┘

                                       Ask something specific ›
```

**Collapsed state (default):**
- Text link: "Ask something specific ›"
- Font: `text-sm text-muted-foreground`
- Hover: `hover:text-foreground transition-colors`
- Position: Right-aligned below prompt buttons, `mt-3`
- Visually secondary — muted color, small text, no border/background

**Expanded state (after clicking the link):**

```
┌──────────────────────────────────────────────┐ ┌─────────┐
│ e.g., How does this affect mid-cap companies?│ │ Analyze │
└──────────────────────────────────────────────┘ └─────────┘
```

- Input: `Input` component, `flex-1`, contextual placeholder that rotates based on development content (e.g., "e.g., How does this affect mid-cap companies?" / "e.g., Compare this to GDPR rollout")
- Button: `Button variant="default" size="sm"` with text "Analyze"
- Layout: `flex gap-2 mt-3`
- Mobile: `flex-col gap-2` (input full width, button full width below)
- **Contextual placeholder** — NOT generic "Ask anything." The AI generates 1 example question during digest generation (added to `suggestedPrompts` as a `freeFormExample` field). This serves as both guidance and inspiration — shows the user what kind of question works, reducing blank-page paralysis.
- Follows same Instant-first tier model: query runs as Instant Analysis (1 credit), with "Deepen" CTA on response
- Close affordance: small `X` or clicking "Ask something specific ›" again collapses back

### Two-Tier Query Model: Instant Analysis vs Deep Research

**Problem:** Context-only queries (AI reasons over existing development data) cost ~1 credit. Web-search-backed queries (AI searches the web for additional context) cost ~10 credits. How do we convey this without making every interaction feel transactional?

**Solution: Progressive upgrade — run fast first, offer depth on the response.**

All prompt buttons and free-form queries default to **Instant Analysis** (1 credit, context-only, fast). After the response renders, a "Deepen" CTA offers to re-run the same query with web research (10 credits, richer, slower).

**Why this works better than a toggle or mode selector:**
- **Zero friction on initial interaction** — no mode decision before the user has even seen a result
- **Informed upgrade decision** — user sees the standard answer, *then* judges if it's sufficient
- **Progressive disclosure** — don't ask users to choose between options they can't evaluate yet
- **Prompt buttons stay clean** — no dual-state visual complexity
- **Aligns with "scan, then drill"** — get quick answer first, optionally go deeper

**What we're NOT doing:**
- Global toggle (Standard vs Deep Research mode) — adds decision overhead before every interaction
- Two separate button rows — doubles visual complexity, confuses which to click
- Per-button long-press — hidden affordance, not discoverable

#### Response Display: Structured Labeled Blocks (NOT Chat Bubbles)

**Instant Analysis response (1 credit):**

```
┌────────────────────────────────────────────────────────────────┐
│ YOUR QUERY    Impact on my industry           INSTANT ANALYSIS │
│                                                                │
│ ANALYSIS                                                       │
│ The SEC's AI disclosure requirements will disproportionately   │
│ affect financial services and healthcare firms...              │
│                                                                │
│ IMPLICATIONS                                                   │
│ • Compliance cost: Estimated $200K-$1.5M for initial setup... │
│ • Talent demand: AI governance roles will see 40-60% premium..│
│ • Vendor landscape: 3-5 new GRC vendors expected in 12 months │
│                                                                │
│ BOTTOM LINE                                                    │
│ Budget $500K+ for compliance readiness. Move now to avoid     │
│ rush pricing from SOX and GDPR precedent.                     │
│                                                                │
│ ── Want more depth? ─────────────────────────────────────────  │
│ 🔍 Deepen with web research · 10 credits                      │
└────────────────────────────────────────────────────────────────┘

┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ Follow up:   │  │ Follow up:   │  │ Follow up:   │
│ Cost by size │  │ Vendor comp. │  │ Timeline     │
└──────────────┘  └──────────────┘  └──────────────┘

                         Ask something specific ›
```

**Deep Research response (10 credits, after upgrade):**

```
┌────────────────────────────────────────────────────────────────┐
│ YOUR QUERY    Impact on my industry            DEEP RESEARCH 🔍│
│                                                                │
│ ANALYSIS                                                       │
│ [Richer, more detailed analysis backed by web sources...]      │
│                                                                │
│ IMPLICATIONS                                                   │
│ • [More specific, with cited data points from web search...]   │
│                                                                │
│ BOTTOM LINE                                                    │
│ [More confident conclusion backed by broader evidence...]      │
│                                                                │
│ WEB SOURCES                                                    │
│ • McKinsey: "AI Compliance Cost Survey 2026" — mckinsey.com   │
│ • Deloitte: "Regulatory Impact Analysis" — deloitte.com       │
│ • SEC.gov: "Implementation FAQ" — sec.gov/ai-disclosure       │
└────────────────────────────────────────────────────────────────┘
```

**Visual differentiation between tiers:**

| Element | Instant Analysis | Deep Research |
|---|---|---|
| Badge | "INSTANT ANALYSIS" in `text-xs text-muted-foreground` | "DEEP RESEARCH 🔍" in `text-xs font-medium text-primary` |
| Container border | `border-border/50` (subtle) | `border-primary/30` (slightly emphasized) |
| Web sources section | Not shown | "WEB SOURCES" section with cited links |
| Deepen CTA | Shown at bottom | Not shown (already deep) |

**"Deepen with web research" CTA specs:**
- Position: Bottom of response block, separated by `border-t border-border/30 pt-3 mt-3`
- Icon: Search icon (`Search` from lucide-react, `size-3.5`)
- Text: "Deepen with web research · 10 credits"
- Font: `text-sm font-medium text-primary`
- Hover: `hover:text-primary/80`
- Behavior: Replaces the Instant Analysis block with a loading state, then renders Deep Research response in its place (not appended — replaced, since it's the same query with more depth)

**Why structured blocks, not chat bubbles:**
- Prose/chat requires linear reading — high mental load
- Labeled sections enable selective scanning (jump to BOTTOM LINE)
- Matches Decision-First pattern used across entire app
- Differentiates from generic chatbot experience

**Response block specs:**
- Container: `bg-muted/30 rounded-lg p-5 border border-border/50`, `mt-4 mb-4`
- "YOUR QUERY" row: `text-xs font-semibold uppercase tracking-wider text-muted-foreground` + `text-sm font-medium text-foreground mt-1`, separated by `mb-4 pb-3 border-b border-border/30`
- Tier badge: Right-aligned in the query row header
- Section labels within response: same structural label convention
- Section content: `text-sm leading-relaxed text-foreground`

### Follow-Up Buttons: Pre-Generated + Dynamic, Context-Aware

**Core constraint:** For Instant Analysis (1 credit), the AI can only reason over data already in the development/digest structure. Follow-up questions must be **answerable from that context** — otherwise the user pays 1 credit for a shallow answer that should have been a Deep Research query.

**Solution: Two layers of follow-ups, both tagged with answerability.**

**Layer 1: Pre-generated follow-ups (during digest generation)**
- AI generates 2-3 development-specific follow-up questions during digest creation
- These are stored in the development schema as `suggestedFollowUps`
- Each tagged: `contextAnswerable: true` (answerable from development data, 1 credit) or `contextAnswerable: false` (needs web search, 10 credits)
- Shown alongside the primary prompt buttons before any query is made
- Example for an SEC regulation development:
  - "How does this differ from existing SOX requirements?" (`contextAnswerable: true` — the AI can reason from the development's fullSummary)
  - "What compliance tools are available?" (`contextAnswerable: false` — needs web search for vendor landscape)

**Layer 2: Dynamic follow-ups (returned with each AI response)**
- After each Intelligence Assist response, the AI returns 2-3 follow-up suggestions as part of the response payload
- Also tagged with `contextAnswerable`
- These are specific to what the AI just said — they extend that particular thread
- Example after an "Impact on my industry" response:
  - "How should we prioritize this vs existing compliance projects?" (`contextAnswerable: true`)
  - "What are competitors in our sector doing about this?" (`contextAnswerable: false`)

**Visual treatment:**

```
┌──────────────┐  ┌──────────────────┐  ┌─────────────────────┐
│ SOX vs this  │  │ Compliance tools 🔍│  │ Prioritize this vs  │
│ regulation   │  │                    │  │ existing projects   │
└──────────────┘  └──────────────────┘  └─────────────────────┘
```

- Context-answerable (1 credit): Normal `Button variant="outline" size="sm"`, no icon
- Needs web search (10 credits): Same button + `Search` icon (`size-3`) after label text, `text-muted-foreground`
- Both follow the same Instant-first model: context-answerable runs instantly. Web-search-tagged runs Instant first but the response will prominently suggest "Deepen with web research" since the AI knows the answer would be significantly better with external data.

**Schema addition for follow-ups:**
```typescript
// In suggestedPrompts (renamed from previous design)
suggestedFollowUps: z.array(
  z.object({
    label: z.string().min(1),
    promptKey: z.string().min(1),
    contextAnswerable: z.boolean(),  // true = 1 credit, false = recommends Deep Research
  })
).max(3).optional(),
```

#### Multi-Turn Accumulation

Responses stack vertically as self-contained blocks (not alternating chat bubbles).

- Max 5 visible before auto-collapsing oldest into "Show N earlier analyses" toggle
- Each block collapsible (click header). Most recent always expanded.
- New response scrolls into view smoothly.

### User Profile: Industry & Role Context

**Problem:** "Impact on my industry" requires knowing the user's industry. Without it, the prompt produces generic analysis that violates the core value "Relevant Intelligence, Not Generic News."

**Decision: Add lightweight user profile (industry + role) to settings, integrated into onboarding.**

This aligns directly with the core design philosophy: "The product differentiates from news apps through specificity." Knowing the user's context is foundational to delivering personalized intelligence — not just for this feature, but across the entire product.

**What to capture:**

| Field | Type | Examples | Purpose |
|---|---|---|---|
| **Industry** | Select (predefined list) | Financial Services, Healthcare, Technology, Manufacturing, Legal, Government, etc. | Frames "Impact on my industry" analysis. Used in AI prompt context. |
| **Role** | Select (predefined list) | C-Suite/Executive, VP/Director, Manager, Analyst, Founder/Owner, Legal/Compliance, Engineering/Technical | Determines which actions are relevant. A CTO gets different recommendations than a compliance officer. |
| **Company size** | Select | 1-50, 51-500, 501-5000, 5000+ | Scales recommendations appropriately (SMB vs enterprise). |

**Where it lives:**
- **Settings page** — New "Profile" section alongside existing tier display. Editable anytime.
- **Onboarding** — Captured during/after sign-up. 1 additional step: "Tell us about yourself so we can personalize your intelligence." Three dropdowns, takes 10 seconds.
- **Progressive collection** — If user skips during onboarding, prompt subtly when they first click "Impact on my industry" (inline: "To personalize this analysis, tell us your industry" with a dropdown right in the Intelligence Assist section).

**How it feeds into Intelligence Assist:**
- User profile (industry, role, company size) is included in the AI prompt context for ALL Intelligence Assist queries, not just "Impact on my industry"
- Example prompt context: `"The user is a VP/Director in Financial Services at a mid-size company (51-500 employees)."`
- This makes even generic prompts like "Risk assessment" more relevant — the AI can frame risks in terms of the user's sector and scale

**Schema addition (user profile, NOT on KeyDevelopment):**
```typescript
// In user/profile settings (separate from digest schema)
export const UserProfileSchema = z.object({
  industry: z.string().optional(),
  role: z.string().optional(),
  companySize: z.string().optional(),
});
```

**Fallback when profile is empty:** "Impact on my industry" still works — it uses the tracker's `description` field to infer domain context. Less precise, but functional. The prompt button is always shown; the quality of the response scales with how much context we have.

### Prompt Engineering (Light Touch)

**Context fed to AI per query:**
1. Full development data (title, fullSummary, whyItMatters, significance, actionHint, sources, importance)
2. Tracker context (trackerDescription — the intelligence recipe)
3. **User profile** (industry, role, company size — when available)
4. User's selected prompt or free-form text
5. Query tier: "context-only" (Instant Analysis) or "web-search" (Deep Research)
6. Response format instruction: "Respond using labeled sections: ANALYSIS, IMPLICATIONS (if applicable), BOTTOM LINE."
7. Conversation history (for follow-ups)

**Response structure instruction:**
```
Structure response as executive intelligence brief with labeled sections:
- ANALYSIS: 2-4 sentences synthesizing core insight
- IMPLICATIONS: 2-4 bullet points with specific, quantified impacts
- BOTTOM LINE: 1-2 sentences, single most important takeaway

Add TIMELINE, RISK MATRIX, or COMPETITIVE POSITIONING sections when relevant.
Be concrete — name teams, roles, timelines, dollar figures.

If user profile is available, frame all analysis through their industry,
role, and company scale. Address them as a peer professional, not a
generic audience.

For Deep Research queries: cite web sources at the end in a WEB SOURCES
section with publisher, title, and URL.
```

---

## Anonymous vs Authenticated Experience

| Element | Authenticated | Anonymous |
|---|---|---|
| Back navigation | "Back to Brief" link | Hidden |
| Header auth buttons | Hidden | "Sign Up" + "Sign In" |
| Full page content | Visible | Visible (100% — show, don't gate) |
| Intelligence Assist | Functional (AI responds) | Visible but triggers sign-up overlay on click |
| Share button | Visible in metadata | Hidden |
| Bottom CTA | Hidden | Tracker recipe + dual CTA (same as digest page) |

**Anonymous Intelligence Assist:** UI looks identical. On click, subtle overlay: "Sign up to get AI-powered analysis on any development. Free to start." Links with `returnUrl` + `?prompt=industry-impact` so prompt auto-fires after auth.

---

## Schema Changes Required

### Development schema additions

Add to `KeyDevelopmentSchema` in [src/contracts/digest.ts](../../src/contracts/digest.ts):

```typescript
// Expanded action items for detail page (2-4 assignable with role ownership)
actionItems: z.array(z.string().min(1)).min(1).max(4).optional(),

// Forward-looking signals for OUTLOOK section
outlook: z.array(z.string().min(1)).min(1).max(3).optional(),

// Pre-generated follow-up questions for Intelligence Assist
suggestedFollowUps: z.array(
  z.object({
    label: z.string().min(1),              // Button text
    promptKey: z.string().min(1),          // Machine key
    contextAnswerable: z.boolean(),        // true = context-only (1 credit), false = recommends Deep Research (10 credits)
  })
).max(3).optional(),

// AI-generated example question for free-form input placeholder
freeFormExample: z.string().optional(),    // e.g., "How does this affect mid-cap companies?"
```

All fields optional — existing digests without them render gracefully (sections hidden when absent). No database migration needed (JSONB column).

### User profile (separate concern)

New user profile fields for personalized intelligence. Stored in `profiles` table (already exists with `subscription_tier`).

```typescript
// User profile for personalized intelligence
export const UserProfileSchema = z.object({
  industry: z.string().optional(),     // e.g., "Financial Services"
  role: z.string().optional(),         // e.g., "VP/Director"
  companySize: z.string().optional(),  // e.g., "51-500"
});
```

**Integration points:**
- **Settings page** — New "Profile" section alongside tier display
- **Onboarding** — 1 additional step during sign-up (3 dropdowns, ~10 seconds)
- **Progressive fallback** — If profile empty, infer from tracker description; if user clicks "Impact on my industry" without profile, prompt inline with a dropdown

### AI prompt updates

In [src/lib/ai/prompts/digest.ts](../../src/lib/ai/prompts/digest.ts):
- Add `actionItems` instructions: 2-4 items, each starting with team/role prefix (role-attributed suggestions tone)
- Add `outlook` instructions: 1-3 forward-looking signals
- Add `suggestedFollowUps` instructions: generate 2-3 follow-up questions, each tagged `contextAnswerable: true/false` based on whether the answer is deducible from the development data
- Add `freeFormExample` instruction: generate 1 example question specific to this development for the free-form input placeholder

---

## Mobile Responsive Behavior

| Element | Desktop (1024px+) | Mobile (<768px) |
|---|---|---|
| Page container | `max-w-3xl mx-auto px-4` | `px-4` full width |
| Title | `text-2xl` | `text-xl` |
| Metadata row | Single line | Wraps to 2 lines |
| Significance block | `p-4` | `p-3` |
| Intelligence Assist prompts | `flex-wrap` horizontal | Stacked vertical `flex-col w-full` |
| Free-form input + button | Inline `flex-row` | Stacked `flex-col` |
| Anonymous CTA buttons | Inline `flex-row gap-3` | Stacked `flex-col gap-2 w-full` |

---

## Critical Files

| File | Change |
|---|---|
| [src/contracts/digest.ts](../../src/contracts/digest.ts) | Add `actionItems`, `outlook`, `suggestedPrompts` to KeyDevelopmentSchema |
| [src/app/(app)/development/[id]/DevelopmentDetailContent.tsx](../../src/app/(app)/development/[id]/DevelopmentDetailContent.tsx) | Redesign: new section layout, Intelligence Assist panel, ViewContext |
| [src/lib/ai/prompts/digest.ts](../../src/lib/ai/prompts/digest.ts) | Add output format for new fields |
| [src/lib/ai/schemas/digest.ts](../../src/lib/ai/schemas/digest.ts) | Add new fields to structured output schema |
| [src/lib/ai/generate-digest.ts](../../src/lib/ai/generate-digest.ts) | Pass through new fields in mapping |

---

## Verification Checklist

**Page structure:**
1. Significance statement (BLUF) appears above fold before bullet lists
2. Four labeled sections render: SITUATION, IMPACT, ACTION, OUTLOOK
3. All section labels use `text-xs font-semibold uppercase tracking-wider`
4. ACTION label uses amber color; action items use role-attributed suggestion tone
5. High-importance developments show `border-l-4 border-amber-500`

**Intelligence Assist:**
6. Shows exactly 3 prompt buttons: Impact on my industry, What are we missing?, Quantify the impact
7. Deep Research-recommended buttons (missing? + quantify) show 🔍 icon; all run Instant-first
8. Pre-generated follow-ups shown alongside prompt buttons, tagged context-answerable vs web-search-needed
9. AI responses display as structured labeled blocks (not chat bubbles)
10. Response block shows "Deepen with web research · 10 credits" CTA at bottom
11. Deep Research response replaces Instant with richer content + WEB SOURCES section + tier badge
12. Dynamic follow-ups returned with each response, also tagged with answerability
13. "Impact on my industry" uses user profile (industry/role/company size) when available; falls back to tracker description
14. Free-form input hidden by default; expands via "Ask something specific ›" link with contextual AI-generated placeholder

**Cross-cutting:**
15. Anonymous users see 100% content; Intelligence Assist triggers sign-up overlay
16. Legacy developments without new fields render gracefully (sections hidden)
17. Mobile responsive at all breakpoints
18. `pnpm tsc --noEmit` passes, `pnpm build` succeeds
