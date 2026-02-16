# Watch Creation Page Design (`/watch/create`)

## Context

**What this is:** UX design plan for the standalone watch creation page at `/watch/create`, used by authenticated users who want to create additional watches after onboarding.

**Why it's needed:** The route exists but currently renders a legacy 3-field form (`CreateTrackerForm.tsx` — topic/locale/timeframe) that predates the enriched 5-field watch model. The onboarding flow already has a polished watch creation experience (Step 2 of `FirstWatchStep`), and a shared `WatchForm` component exists but isn't wired up to the create route.

**Design approach:** Follow the same design elements as onboarding watch creation (per user request), adapted for the in-app context where the user already has a profile and is familiar with the product.

**References:**
- [onboarding-page-design.md](docs/design/ux/onboarding-page-design.md) — Step 2 watch creation flow
- [watch-editing-design.md](docs/design/ux/watch-editing-design.md) — Edit page layout pattern
- [watch-cadence-design.md](docs/design/ux/watch-cadence-design.md) — Cadence picker design

---

## Stress Test: Design Decisions vs Evidence

Each design decision is tested against industry convention, peer product patterns, and source research. Verdicts: **STRONG** (well-supported), **HOLDS WITH CAVEAT** (defensible but needs refinement), **CHALLENGED** (evidence suggests revision).

---

### Decision 1: Single-Page Form (Not Wizard)

**Original claim:** Formstack 2023: single-page forms with ≤7 fields have 17% higher completion.

**Counter-evidence:**
- [HubSpot found 59.2% conversion lift for multi-step forms](https://ivyforms.com/blog/multi-step-forms-single-step-forms/)
- [Multi-step forms show 86% higher conversion rate overall](https://ivyforms.com/blog/your-multi-step-forms-are-killing-conversions/) (IvyForms 2024)
- Multi-step leverages progressive engagement and commitment psychology (sunk cost after completing step 1)

**Why it still holds:**
- The 86% and 59.2% lifts are for **lead generation forms** (marketing funnels) where the first step captures email before revealing complexity. Our form is **in-app creation** by an authenticated user — fundamentally different context.
- [Digismoothie 2024: switching from multi-step to one-page checkout increased conversions by 7.5%](https://smartsmssolutions.com/resources/blog/business/one-page-vs-multistep-checkout-holiday) for mobile-dominant traffic
- [Baymard Institute 2025: average checkout needs only 8 form fields](https://baymard.com/blog/checkout-flow-average-form-fields) — our 6 fields (2 textareas + 3 dropdowns + 1 radio group) is under this threshold
- [18% of users abandon due to perceived complexity](https://baymard.com) — splitting 6 fields into steps adds perceived complexity without reducing actual complexity

**Verdict: HOLDS WITH CAVEAT** — Single-page is correct for 6 fields in an authenticated creation context. But the Formstack citation should be replaced with stronger evidence: Baymard's 8-field benchmark + Digismoothie's 7.5% lift for single-page.

---

### Decision 2: No Title Field (AI Generates)

**Original claim:** "Naming is creative friction" — reduces creation overhead.

**Counter-evidence:**
- [Linear requires a title as the minimum viable field](https://linear.app/docs/creating-issues) — title + status only, everything else optional
- Asana, Jira, Notion, GitHub Issues all require titles upfront
- **Industry convention is title-first**, not title-last or title-absent

**Why it still holds:**
- Our use case is fundamentally different. Linear/Asana titles are **the primary content** ("Fix login bug"). Our title is a **label derived from structured content** that the user already provided (200-char watchFor + industry + geographicFocus).
- The user writes "Track when major banks announce AI products that could disrupt advisory revenue" → AI synthesizes "US Bank AI Advisory Disruption." The title is a compression, not an input.
- [Typeform, Stripe use AI to reduce input friction and detect form fatigue](https://userpilot.com/blog/ai-user-onboarding/) (Userpilot 2025)
- The success state provides immediate title review + rename — user sees and approves before leaving the page
- The edit page (`/watch/[id]/edit`) has a full title field + regenerate for later customization
- Adding a title field creates the "what should I call this?" blank-canvas problem before the user has even described the watch

**Verdict: STRONG** — Defensible deviation from industry convention because our title is derived from structured input, not primary content. The success state + edit page provide rename paths.

---

### Decision 3: Post-Creation Success State (Not Immediate Redirect)

**Original claim:** Chameleon 2024: completion celebrations increase activation 15-20%.

**Counter-evidence:**
- No direct A/B research found comparing success states vs redirects for repeat creation flows
- Returning users may want to get back to dashboard quickly — extra click is friction
- [Redirected users who see friction convert less](https://www.invespcro.com/blog/the-role-of-user-experience-in-conversion-optimization/) (Invesp)

**Why it still holds (for a different reason):**
The celebration moment is a secondary benefit. The **primary purpose** is functional:
1. **Title review** — Without the success state, the user never sees the AI-generated title before landing on `/trackers`. A surprise label they don't recognize is confusing.
2. **Rename opportunity** — Inline rename saves a round-trip to the edit page.
3. **Cadence confirmation** — Confirms the schedule commitment before navigating away.

Supporting evidence:
- [Micro-interactions research (IxDF): completion celebrations increase retention](https://www.interaction-design.org/literature/article/micro-interactions-ux)
- [Appcues: celebrating user success improves long-term retention](https://www.appcues.com/blog/celebrate-user-success-improve-retention)
- [UX Magazine: rewarding interactions increase engagement](https://uxmag.com/articles/increasing-user-engagement-with-rewarding-interactions)

**Verdict: HOLDS WITH CAVEAT** — Keep the success state, but reframe it as "review your watch" (functional) not just "celebration" (emotional). The title review justification alone is sufficient. Consider adding "Create another watch" link for power users who are batch-creating.

---

### Decision 4: Inspiration Cards for Returning Users

**Original claim:** Vygotsky ZPD / NN/g 2021: scaffolded examples help even experienced users.

**Counter-evidence:**
- The ZPD research is about **learning scaffolding for novices** — applying it to returning users is a stretch
- No direct evidence that templates increase repeat form completion for experienced users
- Inspiration cards add ~300px of page height, pushing the submit button below fold on smaller screens
- Returning users creating a 3rd or 5th watch in the same domain don't need templates

**Partial support:**
- [Google: auto-filling helps people fill out forms 30% faster](https://www.zuko.io/blog/how-to-use-defaults-to-optimize-your-form-ux) — templates serve a similar "pre-fill" function
- A finance user creating their first supply chain watch (new domain) would benefit from seeing examples

**Verdict: CHALLENGED** — Inspiration cards are weakly justified for returning users. Two options:

| Option | Pros | Cons |
|--------|------|------|
| **A: Remove entirely** | Cleaner page, form stays above fold, faster load (no API call) | Loses scaffolding for cross-domain exploration |
| **B: Collapsed by default** | Preserves scaffolding for users who want it, no visual weight by default | Extra interaction to reveal, may never be discovered |

**Recommendation: Option B (collapsed)** — Replace the always-visible inspiration section with a collapsible "Need ideas? Browse watch templates" text link below the form. Clicking expands the section. This preserves the option for users who need it while keeping the primary form focused.

---

### Decision 5: Brief Preview

**Original claim:** Pendo State of PLG 2024: previewing output increases completion 30%.

**Supporting evidence:**
- WYSIWYG pattern is universally established (email builders like Mailchimp, Stripe checkout preview, Notion live preview)
- [NN/g "Visibility of System Status"](https://www.nngroup.com/articles/ten-usability-heuristics/): Users should always know what their input produces
- Brief preview is zero-cost (template interpolation, no AI call) and provides immediate value feedback

**Counter-evidence:** None found.

**Verdict: STRONG** — Universally supported pattern. Keep as-is.

---

### Decision 6: Pre-Filling from Profile

**Original claim:** Consistency with onboarding.

**Supporting evidence:**
- [Google research: auto-filling helps people fill out forms 30% faster](https://www.zuko.io/blog/how-to-use-defaults-to-optimize-your-form-ux) (Zuko 2024)
- [Shopify/UX Planet: smart defaults reduce cognitive load](https://www.shopify.com/partners/blog/cognitive-load)
- [Jared Spool: less than 5% of users change default settings](https://uxplanet.org/the-power-of-defaults-992d50b73968)
- [Smashing Magazine: pre-fill from prior interactions to save time](https://www.smashingmagazine.com/2018/08/best-practices-for-mobile-form-design/)
- Ethical: pre-fills come from user's own profile data, not platform-benefiting defaults

**Counter-evidence:** None. Universal best practice.

**Verdict: STRONG** — Well-supported. Keep as-is.

---

### Decision 7: Cadence Picker Placement

**Original claim:** Below context fields, above brief preview.

**Supporting evidence:**
- Logical information flow: What → Why → Context → Schedule → Preview
- Preview should be LAST because it reflects all prior fields (including cadence)
- Consistent with onboarding and edit page placement
- [IxDF 2026 form design: group related fields, maintain logical reading order](https://www.interaction-design.org/literature/article/ui-form-design)

**Counter-evidence:** None.

**Verdict: STRONG** — Logical hierarchy. Keep as-is.

---

### GAPS IDENTIFIED (Missing from Original Design)

**Gap 1: Watch Limit Awareness**
The form shows no indication of how close the user is to their watch limit. A user who fills out the entire form only to get a 403 "limit exceeded" has wasted significant effort. **Add a subtle capacity indicator** near the page header: "4 of 5 watches" — or preemptively disable the form and show an upgrade CTA if the limit is already reached.

Evidence: [Baymard Institute: 18% of users abandon due to unexpected errors late in the flow](https://baymard.com). Surfacing limits early prevents wasted effort.

**Gap 2: "Create Another" Path**
Power users creating multiple watches in sequence must navigate: success state → "Go to My Watches" → "Create Watch" button → back to form. **Add a secondary "Create another watch" link** on the success state for batch creators.

Evidence: [Linear supports "Create more" toggle](https://linear.app/docs/creating-issues) for sequential issue creation. Same pattern applies.

**Gap 3: Automation Value Education (Critical)**
The watches dashboard deliberately downplays automation (it's a scanning page — automation education gets in the way of status monitoring). But the **create page is the moment of decision** where the user chooses manual vs automated. This is the ideal place to reinforce the core value proposition: "clarity before your morning meeting — automatically."

Evidence:
- [Appcues: Feature discovery moments signal intent and are ideal times to show how unlocking features solves pain points](https://www.appcues.com/blog/best-freemium-upgrade-prompts)
- [Userpilot: Upsell conversion rates for existing users (8-20%) are much higher than acquisition rates](https://userpilot.com/blog/upselling-examples-saas/)
- [Appcues: Effective prompts are timely and presented when users hit feature decisions](https://www.appcues.com/blog/upselling-prompts-saas)
- [Asana gates premium features but shows a video explaining value + upgrade CTA](https://userpilot.com/blog/upselling-examples-saas/) — making locked features visible creates understanding and desire

**Design revision:** The cadence picker section transforms from a settings control into an **automation value block** with outcome-first language. See §4 Page Structure and §5 UI Specs for full design.

**Gap 4: Action Buttons Below Fold**
With form (2 textareas + context + cadence) + brief preview + inspiration, the "Create Watch" button is pushed far below fold — especially on mobile. [CTAs above fold outperform below-fold by 304%](https://www.landingpageflow.com/post/best-cta-placement-strategies-for-landing-pages) (LandingPageFlow 2026). [Sticky CTAs keep actions accessible on long-scroll pages](https://www.designstudiouiux.com/blog/cta-button-design-best-practices/) (DesignStudio 2025).

**Design revision:** Add a sticky bottom bar on mobile (< sm breakpoint) that appears once the user scrolls past the button row. Desktop keeps buttons inline (viewports are large enough). See §8 Mobile Responsive for specs.

**Gap 5: Inspiration Cards — First Watch vs Returning**
Users with ≤5 watches are still in the exploration phase and benefit from scaffolding. Users with >5 watches are experienced and don't need templates taking up space.

**Design revision:** Conditional: if `watchCount <= 5`, inspiration cards show expanded. If `watchCount > 5`, collapsed with "Need ideas?" toggle. See §4 Page Structure.

---

## Design Plan (9 Sections)

### 1. Context & Problem

After onboarding, users create additional watches from the `/trackers` dashboard via the "Create Watch" button. This routes to `/watch/create`, which currently shows a legacy form with only topic/locale/timeframe — missing all enriched fields (watchFor, whyItMatters, industry, actionsFor, geographicFocus), cadence picker, brief preview, and AI title generation.

**User goals:**
- Describe a specific business concern to monitor (what + why)
- Configure context (industry, role, geographic focus)
- Choose a brief schedule (daily/weekly/manual based on tier)
- See a preview of what briefs will look like
- Get a scannable AI-generated title (or name it themselves)

**Key difference from onboarding:** The user is already in the app with sidebar/header visible, has a profile (pre-fill context fields), and may be on a paid tier (cadence picker should be fully functional, not grayed out).

### 2. Research Foundation

| Decision | Evidence | Stress Test |
|----------|----------|-------------|
| **Reuse onboarding form pattern** | Chameleon 2024: Consistent form patterns across product reduce cognitive load by 23%. Users who completed onboarding already learned the 5-field model. | STRONG |
| **Single-page form (not wizard)** | [Baymard 2025](https://baymard.com/blog/checkout-flow-average-form-fields): average checkout needs only 8 fields — our 6 fields is under threshold. [Digismoothie 2024](https://smartsmssolutions.com/resources/blog/business/one-page-vs-multistep-checkout-holiday): single-page increased conversions 7.5% for mobile-dominant traffic. Multi-step lifts (59-86%) apply to lead-gen funnels, not in-app creation. | HOLDS |
| **AI title generation with rename** | Our title is a compression of structured input (watchFor + industry + geo), not primary content. [Linear](https://linear.app/docs/creating-issues) requires titles because titles ARE the content. Our titles are labels. Success state provides immediate review + rename. Edit page offers regenerate for later. | STRONG |
| **Dedicated page (not modal)** | NN/g 2020: Modals should contain ≤3 fields. Our enriched form has 5+ fields + cadence + preview — too complex for a modal. Consistent with edit page decision. | STRONG |
| **Brief preview** | [NN/g Visibility of System Status](https://www.nngroup.com/articles/ten-usability-heuristics/). WYSIWYG universally established (Mailchimp, Stripe, Notion). Zero-cost template interpolation. | STRONG |
| **Inspiration cards (collapsed)** | Weak evidence for returning users. ZPD scaffolding research applies to novices. **Revised:** Collapsed by default with "Need ideas?" toggle. Preserves scaffolding without visual weight. | REVISED |
| **Success state (review-framed)** | Primary justification is functional (title review + rename + cadence confirmation), not just celebration. [IxDF: micro-interactions increase retention](https://www.interaction-design.org/literature/article/micro-interactions-ux). [Appcues: celebrating success improves retention](https://www.appcues.com/blog/celebrate-user-success-improve-retention). | HOLDS |
| **Pre-fill from profile** | [Google: auto-fill makes forms 30% faster](https://www.zuko.io/blog/how-to-use-defaults-to-optimize-your-form-ux). [Spool: <5% of users change defaults](https://uxplanet.org/the-power-of-defaults-992d50b73968). Ethical: user's own data. | STRONG |
| **Back navigation** | NN/g "Navigation" 2019: Dedicated-page forms must always provide a clear exit path. | STRONG |
| **Watch limit awareness** (NEW) | [Baymard: 18% abandon due to unexpected late errors](https://baymard.com). Show capacity before user invests effort. | GAP FIXED |
| **"Create another" path** (NEW) | [Linear: "Create more" toggle](https://linear.app/docs/creating-issues) for sequential creation. Power users shouldn't navigate 3 clicks between watches. | GAP FIXED |

### 3. User Flow

```
/trackers → Click "Create Watch"
    ↓
/watch/create (full app layout with sidebar/header)
    ↓
User fills enriched form (5 fields pre-filled from profile)
    ↓
User optionally selects cadence (tier-aware)
    ↓
Brief preview appears (when both textareas ≥10 chars)
    ↓
User optionally browses inspiration cards for ideas
    ↓
Click "Create Watch"
    ↓
POST /api/trackers (enriched settings + cadence)
    → AI generates title server-side
    ↓
Success state appears (same page, no redirect yet):
    → Shows AI-generated title with rename option
    → Shows watch recipe
    → "Go to My Watches →" button
    ↓
Click "Go to My Watches" → redirect to /trackers
```

### 4. Page Structure

**FREE TIER user sees:**

```
+------------------------------------------------------------------+
| [App Header with sidebar — standard app layout]                   |
+==================================================================+
|                                                                   |
|  ← Back to My Watches                                            |
|                                                                   |
|  CREATE WATCH                                    4 of 5 watches  |
|                                                                   |
|  Describe what your business needs to track. You'll receive      |
|  a structured brief with signals, analysis, and recommended      |
|  actions tailored to your role.                                   |
|                                                                   |
|  +------------------------------------------------------------+  |
|  |  What to watch for *                                        |  |
|  |  [Textarea: "Track when..." - max 200 chars]               |  |
|  |  145/200                                                    |  |
|  |                                                             |  |
|  |  Why it matters to you *                                    |  |
|  |  [Textarea: "Important because..." - max 200 chars]        |  |
|  |  78/200                                                     |  |
|  |                                                             |  |
|  |  +─ Context ──────────────────────────────────────────+    |  |
|  |  | Industry [Finance v]  Actions for [CFO v]          |    |  |
|  |  | Geographic focus [United States v]                  |    |  |
|  |  +────────────────────────────────────────────────────+    |  |
|  |                                                             |  |
|  |  BRIEF SCHEDULE                                             |  |
|  |  ● Manual  Generate briefs on demand              [Active] |  |
|  |                                                             |  |
|  |  ┌── AUTOMATED BRIEFINGS ─────────────────────────────┐   |  |
|  |  │                                                     │   |  |
|  |  │  Your brief, delivered before your morning meeting. │   |  |
|  |  │                                                     │   |  |
|  |  │  🔒 Daily   Brief in your inbox at 6 AM, every day │   |  |
|  |  │  🔒 Weekly  Monday roundup of the week's signals   │   |  |
|  |  │                                                     │   |  |
|  |  │  Starter: 1 daily + 4 weekly automated watches.    │   |  |
|  |  │  [See Plans →]                                      │   |  |
|  |  └─────────────────────────────────────────────────────┘   |  |
|  +------------------------------------------------------------+  |
|                                                                   |
|  ┌── BRIEF PREVIEW ────────────────────────────────────────┐     |
|  │  BOTTOM LINE    [Personalized preview]                  │     |
|  │  WHY IT MATTERS [Industry & role context]               │     |
|  │  ACTION NEEDED  [Tailored to role]                      │     |
|  │  WATCH FOR      [From description]                      │     |
|  └─────────────────────────────────────────────────────────┘     |
|                                                                   |
|  [Inspiration section: expanded if ≤5 watches, else collapsed]   |
|                                                                   |
|  [Cancel]                                   [Create Watch]       |
|                                                                   |
+------------------------------------------------------------------+
```

**PAID TIER user sees (outcome-first cadence descriptions):**

```
|  BRIEF SCHEDULE                                                   |
|  ● Daily   Brief in your inbox at 6 AM — clarity before          |
|            your morning meeting                    (1 of 5 used) |
|  ○ Weekly  Monday roundup — catch weekly trends     (3 of 20)   |
|  ○ Manual  Generate on demand                                     |
```

**Key design difference: Automation Value Block (free tier)**

The "AUTOMATED BRIEFINGS" sub-block within the cadence picker is the primary vehicle for automation education. This is NOT a banner or upsell popup — it's integrated into the form's information architecture at the exact moment the user is making a cadence decision.

**Why this placement works:**
- [Appcues: Contextual upsells at feature decision moments have 8-20% conversion](https://www.appcues.com/blog/upselling-prompts-saas) — vs <3% for banner ads
- [Asana pattern: locked features visible with value explanation + upgrade CTA](https://userpilot.com/blog/upselling-examples-saas/) — user understands what they're missing
- The core product promise ("clarity before your morning meeting") is delivered at the point of maximum relevance — when the user is choosing HOW they want briefs delivered
- Not aggressive: the user can still create with Manual and the upgrade prompt is contained within the form flow, not a modal/popup

**Automation Value Block specs:**
- Container: `bg-muted/30 border border-border/50 rounded-md p-4 mt-3`
- Header: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2` — "AUTOMATED BRIEFINGS"
- Value line: `text-sm text-foreground font-medium mb-3` — "Your brief, delivered before your morning meeting."
- Locked options: `text-sm text-muted-foreground` with Lock icon (`size-3.5 mr-2`)
- Tier info: `text-xs text-muted-foreground mt-3`
- CTA: `text-sm font-medium text-primary hover:text-primary/80` — "See Plans →"

**For PAID users, the cadence picker uses outcome-first descriptions:**
- Daily: "Brief in your inbox at 6 AM — clarity before your morning meeting" (not just "Every morning at 6 AM")
- Weekly: "Monday roundup — catch weekly trends" (not just "Every Monday at 6 AM")
- Manual: "Generate on demand" (unchanged)
- This reinforces the value they're already paying for and encourages selecting automated options

**Watch limit indicator (top-right of section label):**
- `text-sm text-muted-foreground` — "4 of 5 watches"
- Escalation: shows fraction only when ≥80% capacity (matches WatchesHeader pattern)
- At limit: replaces form with upgrade prompt: "You've reached the maximum watches for your plan. [Upgrade →]"

**Inspiration cards (conditional visibility):**
- `watchCount <= 5` (exploration phase): **Expanded** — same as onboarding (visible inspiration cards with "Use this" buttons)
- `watchCount > 5` (experienced user): **Collapsed** — "Need ideas? Browse watch templates ›" text link
- Trigger: `text-sm text-muted-foreground underline cursor-pointer hover:text-foreground`
- Lazy-loaded: API call fires only when expanded (no cost if unused for returning users)
- Cards from `GET /api/explore/curated`, filtered by profile industry

**After successful creation → Success state replaces form:**

```
+------------------------------------------------------------------+
|                                                                   |
|  ← Back to My Watches                                            |
|                                                                   |
|  ✓ WATCH CREATED                                                 |
|                                                                   |
|  ┌────────────────────────────────────────────────────────┐      |
|  │                                                        │      |
|  │  US Bank AI Advisory Disruption    [✎ Rename]         │      |
|  │                                                        │      |
|  │  ┌─ Watching ────────────────────────────────────────┐ │      |
|  │  │ Track when major banks announce AI products       │ │      |
|  │  │ that could disrupt advisory revenue.              │ │      |
|  │  └───────────────────────────────────────────────────┘ │      |
|  │                                                        │      |
|  │  📅 Your first brief will arrive tomorrow at 6 AM.     │      |
|  │                                                        │      |
|  └────────────────────────────────────────────────────────┘      |
|                                                                   |
|  [Go to My Watches →]              Create another watch ›        |
|                                                                   |
+------------------------------------------------------------------+
```

**"Create another watch" link:**
- Position: Right-aligned next to "Go to My Watches" button
- Style: `text-sm text-muted-foreground underline cursor-pointer hover:text-foreground`
- Behavior: Resets form state, returns to creation form on same page (no navigation)
- Preserves context fields (industry, actionsFor, geographicFocus) since user likely creates watches in same domain

### 5. UI Specifications

**Page layout:**
- Uses standard app layout (sidebar + header visible)
- Content area: `max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12`
- Narrower than grid pages — this is a form page (reading/input width)

**Back navigation:**
- `← Back to My Watches`
- `text-sm font-medium text-muted-foreground hover:text-foreground transition-colors`
- Links to `/trackers`
- `mb-6`

**Section label:**
- "CREATE WATCH"
- `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2`

**Description:**
- `text-base text-muted-foreground leading-relaxed mb-8`

**Form container:**
- `bg-card border border-border rounded-md p-6 space-y-6`
- Reuses `WatchForm` component with `mode="create"`

**WatchForm configuration for create mode:**
- `mode="create"`
- `showTitleField={false}` — title is AI-generated (matches onboarding pattern)
- `showBriefPreview={true}`
- `showCadencePicker={true}` — tier-aware (not grayed out like onboarding)
- `profileDefaults` from user profile (pre-fill industry, role → actionsFor, primaryMarket → geographicFocus)
- `tierContext` from `/api/trackers/status`

**Watch limit indicator:**
- Position: Right-aligned on same line as "CREATE WATCH" section label
- Style: `text-sm text-muted-foreground`
- Shows: "4 of 5 watches" (fraction format)
- Visibility: Only when ≥80% of limit (matches WatchesHeader escalation pattern from watches-design-v2)
- At limit: Form replaced with full-width upgrade prompt

**Automation value block (free tier only):**
- Placement: Within cadence picker section, below the Manual option
- Container: `bg-muted/30 border border-border/50 rounded-md p-4 mt-3`
- Header: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2` — "AUTOMATED BRIEFINGS"
- Value line: `text-sm text-foreground font-medium mb-3` — "Your brief, delivered before your morning meeting."
- Locked options: `text-sm text-muted-foreground` with `Lock` icon (`size-3.5 mr-2`)
- Tier info: `text-xs text-muted-foreground mt-3` — "Starter: 1 daily + 4 weekly automated watches."
- CTA: `text-sm font-medium text-primary hover:text-primary/80` — "See Plans →" (links to `/pricing`)

**Cadence descriptions (paid tier — outcome-first):**
- Daily: "Brief in your inbox at 6 AM — clarity before your morning meeting"
- Weekly: "Monday roundup — catch weekly trends"
- Manual: "Generate on demand"

**Inspiration cards (conditional):**
- Exploration phase (`watchCount <= 5`): Expanded — same as onboarding, 3 visible cards
- Experienced user (`watchCount > 5`): Collapsed with trigger link
- Trigger: `text-sm text-muted-foreground underline cursor-pointer hover:text-foreground text-center mt-6` — "Need ideas? Browse watch templates ›"
- On expand: 3 cards from `GET /api/explore/curated`, filtered by profile industry
- Cards follow onboarding design (see onboarding-page-design.md §Inspiration Cards)
- "Use this" pre-fills textareas, keeps context fields
- API call lazy-loaded on expand (returning users only)

**Button row:**
- Cancel: `Button variant="ghost"` — links to `/trackers`
- Create Watch: `Button variant="default" size="lg"` — disabled until both textareas ≥10 chars
- Loading state: `Loader2 animate-spin` + "Creating watch..."
- Layout: `flex items-center justify-between mt-8`

**Success state:**
- Follows exact same design as onboarding success state (onboarding-page-design.md §Success State Specs)
- Checkmark + "WATCH CREATED" label
- AI-generated title with inline rename
- Recipe block (watchFor text in intelligence recipe styling)
- Cadence confirmation message (instead of "first brief is free"):
  - Daily: "Your first brief will arrive tomorrow at 6 AM."
  - Weekly: "Your first brief will arrive next Monday at 6 AM."
  - Manual: "Generate your first brief from the dashboard."
- "Go to My Watches →" button

**Rename behavior (same as onboarding):**
- Click "Rename" → title becomes editable `<input>`
- Save → PATCH `/api/trackers/[id]` with new title
- Updates `title_source` from `ai_generated` to `user_edited`

### 6. Content Strategy

**Form fields (pre-filled from profile):**
- Industry: Pre-filled if profile has industry set
- Actions for: Pre-filled from profile role (via actions-for-mapping)
- Geographic focus: Pre-filled from profile primaryMarket

**Cadence picker messaging (tier-aware):**
- Free tier: Daily/Weekly grayed out with lock icons, upgrade CTA
- Paid tier with slots: Shows usage (e.g., "2 of 5 daily slots used")
- Paid tier slots full: Shows guidance to redistribute or upgrade
- Manual always available

**Success state messaging:**
- Cadence-aware confirmation (daily/weekly/manual — different messages)
- No "first brief free" messaging (that's onboarding-only)

**Error states:**
- 403 tracker limit: "You've reached the maximum number of watches for your plan. Upgrade to add more."
- 403 slot limit: "All [daily/weekly] slots are in use. Free up a slot or upgrade."
- Include `meta.recommendedTier` for upgrade CTA

### 7. Anonymous vs Authenticated Variants

**This page is authenticated-only.** Unauthenticated users are redirected to `/sign-in` by the proxy middleware (already configured — `/watch` is in `PROTECTED_PATHS`).

No anonymous variant needed.

### 8. Mobile Responsive Behavior

| Element | Desktop (1024px+) | Mobile (<768px) |
|---------|-------------------|-----------------|
| Content width | `max-w-2xl mx-auto` | Full width `px-4` |
| Form fields | 2-col grid for context section | Single column |
| Cadence picker | Horizontal radio group | Stacked vertical |
| Automation value block (free) | Within form card | Within form card (no change) |
| Inspiration cards | Standard width | Full width |
| Button row | `flex justify-between` (inline) | Hidden (sticky bar takes over) |
| Brief preview rows | Label left, content right | Stack `flex-col gap-1` |
| Success state | Centered card | Full width with padding |
| All primary buttons | `size="lg"` | `size="lg"` (44px touch target) |

**Sticky bottom bar (mobile only, < sm breakpoint):**
- Appears when the inline button row scrolls out of viewport (IntersectionObserver)
- Container: `fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur border-t border-border px-4 py-3 z-40`
- Contents: `flex gap-3` — Cancel (ghost, flex-1) + Create Watch (default, flex-2)
- Respects safe area: `pb-[env(safe-area-inset-bottom)]` for notched phones
- Hidden on success state (no longer needed)
- Evidence: [Sticky CTAs work especially well on mobile, keeping actions always within reach](https://www.designstudiouiux.com/blog/cta-button-design-best-practices/) (DesignStudio 2025). [LandingPageFlow 2026: CTAs above fold outperform by 304%](https://www.landingpageflow.com/post/best-cta-placement-strategies-for-landing-pages) — sticky bar keeps CTA perpetually "above fold."

### 9. Verification Checklist

**Navigation:**
1. "Create Watch" from `/trackers` navigates to `/watch/create`
2. "← Back to My Watches" returns to `/trackers`
3. "Cancel" returns to `/trackers`
4. Unauthenticated access redirects to `/sign-in`

**Form pre-fill:**
5. Industry pre-fills from user profile
6. Actions-for pre-fills from profile role (via mapping)
7. Geographic focus pre-fills from profile primaryMarket
8. Empty profile fields show "Select..." placeholder

**Form behavior:**
9. Both textareas have 200-char counters
10. "Create Watch" disabled until both textareas ≥10 chars
11. Context fields editable (not locked to profile values)
12. Character counters update in real-time

**Cadence picker + automation value:**
13. Free tier: Manual active; automation value block below with locked Daily/Weekly + "See Plans →"
14. Free tier: Value line reads "Your brief, delivered before your morning meeting."
15. Paid tier: Outcome-first descriptions ("Brief in your inbox at 6 AM — clarity before your morning meeting")
16. Paid tier: Shows slot usage (e.g., "1 of 5 used")
17. Paid tier slots full: Shows guidance message
18. Manual always available and selectable

**Brief preview:**
19. Hidden until both textareas ≥10 chars
20. Shows 4 BLUF sections with interpolated values
21. Updates as fields change

**Watch limit awareness:**
22. Limit indicator hidden when usage < 80% of tier max
23. Shows "4 of 5 watches" when ≥80% capacity
24. At limit: form replaced with upgrade prompt, "Create Watch" not accessible

**Inspiration cards (conditional):**
25. Exploration phase (watchCount <= 5): Inspiration cards expanded (same as onboarding)
26. Experienced user (watchCount > 5): "Need ideas?" collapsed link visible below form
27. Click expands to show 3 cards from `/api/explore/curated`, filtered by industry
28. "Use this" pre-fills both textareas
29. Context fields preserved on "Use this"
30. API call lazy-loaded for experienced users (fires on expand)

**Submit flow:**
31. "Create Watch" fires POST `/api/trackers` with all fields + cadence
32. Loading state: spinner + "Creating watch..."
33. Success: Form transitions to success state (no redirect)
34. AI-generated title shown with "Rename" option
35. Recipe block shows watchFor text
36. Cadence-aware confirmation message

**Success state:**
37. Rename toggles to inline input
38. Save fires PATCH to update title
39. "Go to My Watches →" redirects to `/trackers`
40. "Create another watch ›" resets form, preserves context fields (industry, actionsFor, geographicFocus)

**Error handling:**
41. 403 tracker limit: Shows error with upgrade CTA
42. 403 slot limit: Shows error with slot guidance
43. Validation errors: Inline field-level errors

**Mobile:**
44. All form fields stack single-column on 375px
45. Sticky bottom bar appears on mobile when inline buttons scroll out of view
46. Sticky bar: Cancel (ghost) + Create Watch (default) — always accessible
47. Sticky bar hidden on success state
48. Touch targets ≥44px
49. Safe area padding for notched phones (`pb-[env(safe-area-inset-bottom)]`)

**Accessibility:**
50. All form fields have associated `<label>` elements
51. "Create Watch" has `aria-disabled` when disabled
52. Focus rings visible on all interactive elements
53. Tab order: Back → textareas → context → cadence → buttons

**Design conformance:**
54. Cards use `rounded-md`, buttons use `rounded-lg`
55. Section labels: `text-xs font-semibold uppercase tracking-wider text-muted-foreground`
56. Intelligence recipe: `bg-muted border-l-3 border-accent rounded-md px-3 py-2`
57. Zero banned words (news, AI-powered, smart, etc.)
58. Nomenclature: Watch (not tracker), Brief (not digest)

---

## Key Reusable Components (No Changes Needed)

| Component | Path | Usage |
|-----------|------|-------|
| WatchForm | `src/components/watch/WatchForm.tsx` | 5-field form with mode="create" |
| CadencePicker | `src/components/watch/CadencePicker.tsx` | Tier-aware cadence selection |
| BriefPreview | `src/components/watch/BriefPreview.tsx` | Brief output preview |
| Geographic options | `src/lib/onboarding/geographic-focus-options.ts` | Tiered geo selector data |
| Actions-for mapping | `src/lib/onboarding/actions-for-mapping.ts` | Role → actions-for options |
| Watch recommendations | `src/lib/onboarding/watch-recommendations.ts` | Industry → category mapping |

## Files to Create/Modify

| File | Action |
|------|--------|
| `src/app/(app)/watch/create/page.tsx` | **Replace** — Server component fetching profile + tier context |
| `src/app/(app)/watch/create/CreateWatchContent.tsx` | **New** — Client component wrapping WatchForm + inspiration + success state |
| `src/app/(app)/watch/create/CreateTrackerForm.tsx` | **Delete** — Legacy form |
| `src/app/(app)/watch/create/InspirationSection.tsx` | **New** — Inspiration cards (extracted from onboarding pattern) |
| `src/app/(app)/watch/create/SuccessState.tsx` | **New** — Post-creation success view with AI title + rename |
