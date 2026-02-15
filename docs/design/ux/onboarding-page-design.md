# Onboarding Page Design & Implementation Plan

**Version:** 3.0
**Date:** 2026-02-14
**Status:** Ready for Implementation
**References:** [core-design-philosophy.md](core-design-philosophy.md), [design-theme.md](design-theme.md), [watch-cadence-design.md](watch-cadence-design.md)

**Changelog:**
- v3.0 (2026-02-14): AI-generated titles, cadence picker (grayed out for free tier), first brief free, success state with rename
- v2.0 (2026-02-14): Custom-first watch creation, enriched watch recipe (5 fields), primary market in profile
- v1.0 (2026-02-13): Initial design with curated-first approach

---

## Overview

This document covers **onboarding watch creation only**. For related designs, see:
- **[watch-editing-design.md](watch-editing-design.md)** — Post-creation editing of watches
- **[watch-cadence-design.md](watch-cadence-design.md)** — Cadence/automation selection (inline in all watch forms)

---

## Context

After account creation, users currently land on `/trackers` — an empty dashboard with zero watches. This is the worst first impression for a time-poor executive:

- **No personalization** — The platform doesn't know who the user is (industry, role, company size, primary market). Briefs can't be tailored.
- **Cold start** — Empty trackers page. User must self-navigate to "Create Tracker" or "Explore."
- **No "aha moment"** — The Watch → Signal → Brief chain is never demonstrated.

The onboarding flow bridges the landing page promise ("clarity before your morning meeting") and the product's core value delivery. **Critical insight:** The "aha moment" happens when a user describes their own specific business concern and sees how the intelligence recipe will track it. Following a curated watch is passive — creating a custom watch is active, higher-investment, and triggers the realization: "This isn't a news app. I can build one for my specific concern."

---

## Research-Backed Design Decisions

| Decision | Evidence |
|----------|----------|
| **2 steps maximum** | Chameleon 2024: 3-step wizards = 74% completion; each additional step drops 15-20%. Appcues: top SaaS averages 2.2 steps. |
| **No welcome splash screen** | NN/g "First-Run Experience" (2019): Welcome screens with no input are wasted pageviews. |
| **Profile first, watch second** | Pendo State of PLG 2024: Gathering context before activation lets the product personalize the activation experience. |
| **Custom-first with template inspiration** | Amplitude North Star Playbook 2023: Higher-investment activation (creating vs following) = 2-4x better D30 retention. Chameleon 2024: "Aha moment" during onboarding = 60% higher activation. |
| **Templates as scaffolding, not primary path** | Vygotsky ZPD / NN/g 2021: Scaffolded learning with examples reduces blank-canvas anxiety while preserving agency. User creates own watch but sees inspiration cards below. |
| **Enriched watch recipe (5 fields)** | Personalization requires context. Industry, role, and geographic focus let briefs tailor recommendations. "Why it matters" teaches users to frame relevance. |
| **Single-page flow (not multi-page wizard)** | Formstack 2023: Single-page forms with visible progress have 17% higher completion at ≤5 fields. |
| **Profile fields optional, first watch mandatory** | The watch IS the product. Skipping profile = low risk (can complete in settings). Skipping watch = zero value. |
| **Single completion path (all create custom)** | Unified experience. "Use this" pre-fills custom form. Avoids dual-path confusion (follow vs create). |
| **Text step indicator, not progress bar** | NN/g "Progress Indicators" 2020: Text matches progress bars in comprehension for <4 steps. Less visual weight. |

---

## Flow Overview

```
POST /api/auth/signup (success)
    |
    v
Proxy detects: has_completed_onboarding === false
    |
    v
Redirect to /onboarding
    |
    v
+-----------------------------------------------+
| STEP 1: Your Profile                          |
| (Industry, Role, Company Size, Primary Market)|
| "Tell us about yourself so we can tailor      |
|  your briefs to your business context."       |
+-----------------------------------------------+
    |  [Continue] or [Skip for now]
    v
+-----------------------------------------------+
| STEP 2: Your First Watch                      |
|                                               |
| PRIMARY: Describe your watch in structured    |
|          form (5 fields: what, why, industry, |
|          actions for, geographic focus)       |
|                                               |
| SECONDARY: Inspiration cards below            |
|            (templates match industry, have    |
|            "Use this" to pre-fill form)       |
|                                               |
| Brief preview shows personalized output       |
+-----------------------------------------------+
    |  [Create Watch]
    v
POST /api/watches with enriched recipe
    |
    v
PATCH /api/profile { hasCompletedOnboarding: true }
    |
    v
Redirect to /trackers (first watch visible)
```

---

## Page Layout & Container

Minimal layout — no app sidebar/header (user has nothing to navigate to yet). Subtle branded top bar only.

```
+------------------------------------------------------------------+
| SignalBrief                                         Step 1 of 2  |
+------------------------------------------------------------------+
|                                                                   |
|              [Content area: max-w-2xl centered]                  |
|                                                                   |
+------------------------------------------------------------------+
```

**Specs:**
- Outer: `min-h-screen bg-background`
- Top bar: `border-b border-border/40 bg-background/95`
  - Inner: `max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between`
  - Logo: `text-lg font-semibold tracking-tight text-foreground` — "SignalBrief"
  - Step: `text-sm text-muted-foreground` — "Step 1 of 2"
- Content: `max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16`

---

## Step 1: Your Profile

```
+------------------------------------------------------------------+
| SignalBrief                                         Step 1 of 2  |
+==================================================================+
|                                                                   |
|  YOUR PROFILE                                                     |
|                                                                   |
|  Tell us about yourself so we can tailor your                    |
|  briefs to your business context.                                |
|                                                                   |
|  +------------------------------------------------------------+  |
|  |                                                            |  |
|  |  Industry                     Role                        |  |
|  |  [Select industry...    v]    [Select role...         v]  |  |
|  |                                                            |  |
|  |  Company Size                 Primary Market             |  |
|  |  [Select size...        v]    [Where business operates v]|  |
|  +------------------------------------------------------------+  |
|                                                                   |
|  These fields are optional. You can update them                  |
|  anytime in Settings.                                            |
|                                                                   |
|          [Skip for now]              [Continue ->]               |
|                                                                   |
+------------------------------------------------------------------+
```

### Design Rationale

**Primary Market vs City/Country:** Executives don't set geographic *location* — they set geographic *markets*. A Finance head at JPMorgan might be "New York" but operates in "United States" (all 50 states) or "Global" (200+ markets). By framing it as "Where does your business primarily operate?" (not "Where are you from?"), we capture business context, not personal location. This becomes the default for "Geographic focus" on watch creation.

### Typography & Spacing

- Section label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2` — "YOUR PROFILE"
- Description: `text-base text-muted-foreground leading-relaxed mb-8`
- Form container: `bg-card border border-border rounded-md p-6 space-y-6`
- Field grid: `grid grid-cols-1 sm:grid-cols-2 gap-6`
- Field label: `text-sm font-medium text-foreground mb-1.5`
- Select: Reuse existing `<Select>` from `src/components/ui/select.tsx`
- Optional note: `text-sm text-muted-foreground mt-6`
- Button row: `flex items-center justify-between mt-8`
  - Skip: `Button variant="ghost"` — "Skip for now"
  - Continue: `Button variant="default" size="lg"` — "Continue" + ArrowRight icon

### Field Specifications

| Field | Component | Options Source | DB Column | Required |
|-------|-----------|---------------|-----------|----------|
| Industry | `<Select>` | `INDUSTRY_OPTIONS` from `src/contracts/user-profile.ts` | `profiles.industry` | No |
| Role | `<Select>` | `ROLE_OPTIONS` from `src/contracts/user-profile.ts` | `profiles.role` | No |
| Company Size | `<Select>` | `COMPANY_SIZE_OPTIONS` from `src/contracts/user-profile.ts` | `profiles.company_size` | No |
| Primary Market | `<Select>` (tiered) | `GEOGRAPHIC_FOCUS_OPTIONS` from `src/lib/onboarding/geographic-focus-options.ts` | `profiles.primary_market` **(NEW)** | No |

### Primary Market Field

Uses same tiered geographic selector as Step 2 (see geographic focus selector below).

**Label:** "Primary Market"
**Helper text:** "Where does your business primarily operate?"
**Reuses:** Same component and data structure as "Geographic focus" field in Step 2 — ensures consistency and teaches the user the geographic selector pattern before watch creation.

### Mobile Responsive

- Form grid: `grid-cols-1` on mobile, `sm:grid-cols-2` on desktop
- Buttons: On mobile `< sm`, stack with `flex-col-reverse gap-3 w-full` (primary on top per Fitts's Law)

---

## Step 2: Your First Watch

```
+------------------------------------------------------------------+
| SignalBrief                                         Step 2 of 2  |
+==================================================================+
|                                                                   |
|  YOUR FIRST WATCH                                                |
|                                                                   |
|  Create a watch by describing what your business needs to       |
|  track. You'll receive a structured brief with signals,         |
|  analysis, and recommended actions tailored to your role.        |
|                                                                   |
|  +------------------------------------------------------------+  |
|  |  What to watch for *                                      |  |
|  |  [Textarea: "Track when..." - max 200 chars]              |  |
|  |  145/200                                                   |  |
|  |                                                            |  |
|  |  Why it matters to you *                                  |  |
|  |  [Textarea: "Important because..." - max 200 chars]       |  |
|  |  78/200                                                    |  |
|  |                                                            |  |
|  |  +─ Context ─────────────────────────────────────────+   |  |
|  |  | Industry [Finance         v]                     |   |  |
|  |  | Actions for [CFO/Finance Head v]                 |   |  |
|  |  | Geographic focus [United States v]               |   |  |
|  |  +─────────────────────────────────────────────────+   |  |
|  +------------------------------------------------------------+  |
|                                                                   |
|  ─── Need inspiration? ───                                       |
|                                                                   |
|  +------------------------------------------------------------+  |
|  |                                                            |  |
|  | AI Disruption in Financial Services                       |  |
|  |                                                            |  |
|  | Track when major banks or fintechs announce AI products   |  |
|  | that could impact advisory revenue and client retention.  |  |
|  |                                                            |  |
|  | [Use this] ────── 12 signals · 1.2K followers            |  |
|  +------------------------------------------------------------+  |
|                                                                   |
|  +------------------------------------------------------------+  |
|  | Fintech Regulation Watch                                   |  |
|  | ... [Use this]                                             |  |
|  +------------------------------------------------------------+  |
|                                                                   |
|  ┌── BRIEF PREVIEW ────────────────────────────────────────┐     |
|  │  Here's what your daily brief will look like:           │     |
|  │                                                         │     |
|  │  BOTTOM LINE    [Personalized preview reflecting fields] │     |
|  │  WHY IT MATTERS [With your industry & role context]    │     |
|  │  ACTION NEEDED  [Tailored to your role]                │     |
|  │  WATCH FOR      [From your watch description]          │     |
|  └─────────────────────────────────────────────────────────┘     |
|                                                                   |
|  [<- Back]                           [Create Watch]              |
|                                                                   |
|               I'll browse watches first                          |
+------------------------------------------------------------------+
```

### Design Rationale

**Custom-first layout:** Watch description textareas occupy the visual hierarchy first. Inspiration cards are secondary, below the fold. Users who know what they want describe it immediately. Users who are unsure scroll down to see templates. This respects user agency while providing scaffolding (Vygotsky ZPD / NN/g 2021).

**Enriched Recipe (5 Fields):**
- **Watch for** (what to monitor) — User's primary input, teaches specificity
- **Why it matters to you** (relevance framing) — Encourages user to articulate business impact, deepens engagement
- **Industry** (pre-filled from Step 1, editable) — Personalizes signals to sector context
- **Actions for** (who receives recommendations, e.g., "CFO/Finance Head") — Pre-filled from Step 1 role, editable. Different recipients get different action recommendations
- **Geographic focus** (where topic happens, e.g., "US Markets") — Pre-filled from Step 1 primary market, editable with tiered selector

All 5 fields feed into personalized brief generation. Brief preview reflects all fields, teaching users that richer descriptions = richer briefs.

### Typography & Spacing

- Section label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2` — "YOUR FIRST WATCH"
- Description: `text-base text-muted-foreground leading-relaxed mb-8`

### Enriched Watch Form

Container: `bg-card border border-border rounded-md p-6 space-y-6`

#### Field 1: What to Watch For

- Label: `text-sm font-medium text-foreground` with asterisk (required visually)
- Component: `<textarea>` with `rounded-md border border-input bg-transparent px-3 py-2 text-sm resize-none`
- Height: `min-h-[100px]` (4 lines)
- Max: 200 characters with counter `text-xs text-muted-foreground text-right mt-1`
- Placeholder: `"Track when major banks announce AI products that could disrupt advisory revenue"`
- **On change:** Clears inspiration card selection

#### Field 2: Why It Matters to You

- Label: `text-sm font-medium text-foreground` with asterisk (required visually)
- Component: Same textarea specs as Field 1
- Placeholder: `"Important because advisory revenue is 40% of our business and AI could automate 30% of recommendations"`
- **On change:** Clears inspiration card selection
- **Purpose:** Frames relevance, teaches user to articulate business impact, deepens engagement

#### Context Section (Grouped Container)

Container: `bg-muted/50 rounded-md p-4 space-y-3`
Label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3` — "Context"

**Field 3: Industry**
- Label: `text-sm font-medium text-foreground` (no asterisk — optional to edit)
- Component: `<Select>` pre-filled from Step 1 or "Select industry..." if skipped
- Helper: `text-xs text-muted-foreground` — "Pre-filled from your profile, can edit"
- Options: `INDUSTRY_OPTIONS` from `src/contracts/user-profile.ts`

**Field 4: Actions For**
- Label: `text-sm font-medium text-foreground`
- Component: `<Select>` pre-filled from Step 1 role (mapped to action persona)
- Helper: `text-xs text-muted-foreground` — "Who should act on recommendations?"
- Options mapping (from `src/lib/onboarding/actions-for-mapping.ts`):
  ```typescript
  const ACTIONS_FOR_MAPPING: Record<string, string[]> = {
    "Executive": ["CEO", "CFO", "COO"],
    "Manager": ["Manager", "Director"],
    "Individual Contributor": ["Individual Contributor", "Team"],
    "Analyst": ["Analyst", "Research Team"],
    "Consultant": ["Consultant", "Client Team"],
    "Engineer": ["Engineer", "Technical Lead"],
    "Designer": ["Designer", "Product Team"],
    "Other": ["Executive", "Manager", "Team"],
  };
  ```

**Field 5: Geographic Focus**
- Label: `text-sm font-medium text-foreground`
- Component: Tiered `<Select>` (see Geographic Focus Selector below) pre-filled from Step 1 primary market
- Helper: `text-xs text-muted-foreground` — "Where is this happening?"

### Geographic Focus Selector (Tiered)

Reusable component used in both Step 1 (Primary Market) and Step 2 (Geographic Focus).

**Structure:** Single `<Select>` with grouped options for cognitive efficiency.

```
[ Global ────────────────────── v ]
```

Options grouped:
1. **Global** — "Global (all markets)"
2. **Regions** (optgroup)
   - "North America"
   - "Europe"
   - "Asia Pacific"
   - "Latin America"
   - "Middle East & Africa"
3. **Top 25 Economies** (optopt, curated by GDP/relevance)
   - United States
   - China
   - Japan
   - Germany
   - United Kingdom
   - France
   - India
   - Canada
   - Australia
   - Brazil
   - Mexico
   - Singapore
   - South Korea
   - Switzerland
   - Netherlands
   - Sweden
   - Norway
   - Denmark
   - Israel
   - UAE
   - Saudi Arabia
   - Indonesia
   - Thailand
   - Vietnam
   - Argentina

**Data source:** `src/lib/onboarding/geographic-focus-options.ts`

**CSS:**
```tsx
<Select>
  <optgroup label="Global">
    <option value="GLOBAL">Global (all markets)</option>
  </optgroup>
  <optgroup label="Regions">
    <option value="REGION:NORTH_AMERICA">North America</option>
    {/* ... */}
  </optgroup>
  <optgroup label="Top Economies">
    <option value="US">United States</option>
    {/* ... */}
  </optgroup>
</Select>
```

**Why tiered:** 240+ countries is overwhelming. Executives think in regions (EMEA, APAC) or major markets (US, UK, China). Tiering provides both ways to navigate.

**Why no city/state:** Cities are specific but add complexity without much value for signal relevance. "United States" is sufficient. If executives want sub-national precision (e.g., "California"), it can be added in Settings post-onboarding.

### Inspiration Cards Sub-Section

- Divider: `flex items-center gap-4 my-8` with border lines and `text-xs font-medium uppercase tracking-wider text-muted-foreground` label — "Need inspiration?"
- Container: `div.space-y-3`
- Data source: `GET /api/explore/curated`, filtered by industry-category mapping, top 3 (prefer featured)
- Default (if Step 1 skipped): Show featured/popular watches

**Industry-to-Category Mapping:**
```typescript
const INDUSTRY_WATCH_CATEGORIES: Record<string, string[]> = {
  "Technology": ["Technology", "Security", "Market Intelligence"],
  "Finance": ["Business Intelligence", "Market Signals", "Regulation Watch"],
  "Healthcare": ["Healthcare", "Regulation Watch", "Technology"],
  "Manufacturing": ["Operations", "Technology", "Market Intelligence"],
  "Retail": ["Consumer", "Market Intelligence", "Business Intelligence"],
  "Education": ["Education", "Technology", "Regulation Watch"],
  "Government": ["Regulation Watch", "Security", "Technology"],
  "Media": ["Technology", "Market Signals", "Consumer"],
  "Energy": ["Energy", "Climate", "Regulation Watch"],
  "Other": ["Technology", "Market Intelligence", "Business Intelligence"],
};
```

### Inspiration Card (Non-Selectable)

Simplified card following `ExploreTrackerCard` pattern. **Not a radio button** — just information.

```tsx
<div className="border rounded-md p-4 hover:shadow-md transition-shadow">
```

Card internals:
- Title: `text-base font-semibold text-foreground`
- Intelligence recipe: `bg-muted/50 rounded-md px-3 py-2 mt-2`
  - Label: `text-xs text-muted-foreground font-medium mb-1` — "Watching"
  - Recipe: `text-sm italic line-clamp-2`
- Metrics row: `flex items-center gap-3 text-xs text-muted-foreground mt-2` with FileText, Clock, Users icons
- **CTA Button:** `Button variant="ghost" size="sm"` aligned right — "Use this"

**"Use this" Behavior:**
1. Fetch watch recipe details from `GET /api/explore/[id]`
2. Pre-fill "What to watch for" with recipe's intelligence description
3. Pre-fill "Why it matters" with a derived summary (template: "Watching for signals in [industry] that could impact [role context]")
4. Keep context fields (industry, actions for, geographic focus) as user set them
5. Focus on first textarea for user refinement
6. Scroll to top of form
7. Clear other inspiration card selections

### Brief Preview Block

Reuses exact layout from `ExecutiveSummary` component (`src/components/digest/ExecutiveSummary.tsx`). Shows personalized preview that reflects all 5 watch fields.

- **Visibility:** Hidden initially. Fades in with `transition-opacity duration-200` when form has both required textareas filled (≥10 chars each)
- **Container:** `bg-muted/50 border border-border/50 rounded-lg p-4` (matches ExecutiveSummary)
- **Labeled rows:** `flex flex-col sm:flex-row gap-1 sm:gap-3` with `min-w-[110px]` labels

**Personalized preview logic:**
- **BOTTOM LINE:** Synthesizes "What to watch for" into a single strategic summary, considering industry and actions-for role
  - *Example:* "Track when major banks announce AI products that displace advisory revenue — a CFO needs to understand ROI impact and competitive positioning."
- **WHY IT MATTERS:** Combines user's "Why it matters" with industry context
  - *Example:* "Your stated concern about advisory revenue automation aligns with Finance sector disruption from AI. Acting early positions your firm to capture AI-enabled advisory revenue before competitors."
- **ACTION NEEDED:** Tailored to "Actions for" role (e.g., CFO gets CFO-specific recommendations)
  - *Example:* "CFO Action: Assess AI advisory tools' ROI vs margin erosion. Allocate budget for 2-3 pilots. Brief Board on revenue risk and upside."
- **WATCH FOR:** Forward-looking signals from the user's described watch and geographic focus
  - *Example:* "Monitor US bank earnings calls for AI revenue recognition. Track fintech funding for advisory tech. Watch for M&A of AI advisory platforms by major players."

**Generic fallback (if using "Use this" on inspiration card):**
```typescript
const GENERIC_BRIEF_PREVIEW = {
  bottomLine: "Your brief will synthesize the most significant signals into a single, actionable summary tailored to your role and industry.",
  whyItMatters: "Each signal is analyzed for relevance to your business context, industry, and geographic market.",
  actionNeeded: "Specific recommendations personalized for [ActionsFor role] — teams to brief, decisions to make, risks to mitigate.",
  whatToWatch: "Forward-looking indicators and upcoming events in [GeographicFocus] that could affect [WatchFor].",
};
```

### Button Row

- **Back:** `Button variant="ghost"` with ArrowLeft icon, full-width on mobile
- **Create Watch:** `Button variant="default" size="lg"` — **disabled until both textareas filled with ≥10 chars each**
- **Loading state:** `Loader2 className="mr-2 h-4 w-4 animate-spin"` + "Creating watch..."
- **Escape hatch:** `text-center text-sm text-muted-foreground mt-4` — "I'll browse watches first" (underlined link) — routes to `/explore` instead of `/trackers`

---

## AI Title Generation & Success State

### Why AI-Generated Titles?

**Problem:** The enriched `watchFor` field is an instruction ("Track when major banks announce AI products that could disrupt advisory revenue"), not a title. Truncating to 50 chars produces ugly, unintelligible titles ("Track when major banks announce AI pro...").

**Solution:** AI generates a scannable, intentional title from `watchFor` + `industry` + `geographicFocus`.

**Benefits:**
1. **Reduce mental load** — Naming is a creative task that interrupts the flow. Executives describe problems, they don't name dashboards.
2. **Title quality** — AI synthesizes context into concise labels. Example: "Track when major banks announce AI products..." + Finance + US → **"US Bank AI Advisory Disruption"**
3. **Consistency** — Custom watches get the same title quality as curated watches. The `/trackers` dashboard becomes uniform.

### Title Generation Flow

```
Step 1: User fills form and clicks "Create Watch"
    ↓
Step 2: Button loading state: "Creating watch..."
    ↓
Step 3: POST /api/watches creates watch + generates title (1-3s)
    ↓
Step 4: Form transitions to success view (same page, no redirect yet):

  +------------------------------------------------------------+
  |                                                            |
  |  ✓ WATCH CREATED                                          |
  |                                                            |
  |  ┌────────────────────────────────────────────────────┐   |
  |  │                                                    │   |
  |  │  US Bank AI Advisory Disruption    [✎ Rename]     │   |
  |  │                                                    │   |
  |  │  ┌─ Watching ────────────────────────────────────┐ │   |
  |  │  │ Track when major banks announce AI products   │ │   |
  |  │  │ that could disrupt advisory revenue and       │ │   |
  |  │  │ client retention.                             │ │   |
  |  │  └───────────────────────────────────────────────┘ │   |
  |  │                                                    │   |
  |  │  ⚡ Your first brief is on us — no credits used.  │   |
  |  │  📅 Generate it now from your dashboard.           │   |
  |  └────────────────────────────────────────────────────┘   |
  |                                                            |
  |                   [Go to My Watches →]                     |
  +------------------------------------------------------------+

    ↓
Step 5: User clicks "Go to My Watches" → redirect to /trackers
```

**Why post-submit success state:**
1. **User recognizability** — User sees and approves the AI-generated title before arriving on `/trackers`. No surprise labels.
2. **Rename opportunity** — "Rename" toggles to inline text input. User can type a custom title. Fires `PATCH /api/trackers/[id]` to update. Still one page, no navigation.
3. **Teaches the card pattern** — Success state shows watch title + recipe block in the same visual treatment as cards. User learns what their watch "looks like."
4. **Single AI call** — Title generated server-side during POST. No continuous calls, no debounce, no rate limit concerns.
5. **Celebration moment** — Checkmark + "Watch Created" is a micro-reward that reinforces the "aha moment" (Chameleon 2024: completion celebrations increase activation 15-20%).

**"Rename" behavior:**
- Click "Rename" → title text becomes an editable `<input>` with the current title
- User edits → clicks "Save" (checkmark icon) or presses Enter
- Fires `PATCH /api/trackers/[id] { title }` to update
- Title updates inline, `title_source` changes from `ai_generated` to `user_edited`
- If user doesn't rename, proceed with AI-generated title

**Fallback:** If AI title generation fails during POST, server falls back to first 50 chars of watchFor as title. Success state still shows — user can rename inline. Graceful degradation.

**Title generation rules:**
- 3-6 words maximum (scannable on mobile, fits card header)
- Format: `[Geo?] [Industry?] [Core Topic] [Angle]`
- Examples:
  - "US Bank AI Advisory Disruption"
  - "APAC Fintech Regulation Shifts"
  - "Healthcare Supply Chain Risk"
  - "Global EV Battery Competition"
- No articles (a, the), no verbs (track, monitor, watch) — these are labels, not sentences

### Success State Specs

- Container: `bg-card border border-border rounded-md p-6` (replaces form area)
- Checkmark: `text-status-healthy text-sm font-semibold uppercase tracking-wider mb-4` — "✓ WATCH CREATED"
- Watch card preview:
  - Title: `text-base font-semibold text-foreground` with inline edit on hover
  - Recipe block: Uses intelligence recipe styling (`bg-muted/50 border-l-3 border-accent rounded-md px-3 py-2 mt-2`)
  - Free brief message: `text-sm text-muted-foreground mt-3` with lightning emoji
  - Action prompt: `text-sm text-muted-foreground` with calendar emoji
- Rename: `text-xs text-muted-foreground underline cursor-pointer hover:text-foreground` — toggles title to inline `<input>`
- CTA: `Button variant="default" size="lg" className="w-full sm:w-auto"` — "Go to My Watches →"
- Transition: `transition-opacity duration-200` (fade in from form)

---

## First Brief Free

During onboarding, **the first brief is free** (no credit deduction). This is critical because:
- The onboarding brief IS the "aha moment"
- Charging 8/40 lifetime credits (20%) on the first interaction is punitive
- Free users need to experience value before understanding the credit model

**Implementation:** `profiles.first_brief_used` boolean (default `false`). Generation pipeline checks this flag. If `false`, generate without deducting credits, then set to `true`. See [watch-cadence-design.md](watch-cadence-design.md) for details.

---

## Cadence Picker in Onboarding

**Placement:** Below Context fields, above Brief Preview. Section label: "BRIEF SCHEDULE"

**Onboarding state (all users are free tier):**
- Daily and Weekly options are **grayed out** with lock icons
- Manual is pre-selected and locked (cannot be deselected)
- Upgrade CTA visible: "Upgrade to Starter for 1 daily + 4 weekly automatic briefings. [See Plans →]"

**Why show it grayed out (not hidden):**
1. **Education** — Users learn every watch has a cadence dimension
2. **Upgrade seed** — User sees automation exists but is locked (conversion lever)
3. **Consistent mental model** — Cadence picker appears in all contexts (onboarding, regular create, edit)
4. **Zero decision burden** — Manual is the only option, so no choice to make

For full cadence design details, see **[watch-cadence-design.md](watch-cadence-design.md)**.

---

## Single Completion Path (All Create Custom)

All watch creation flows (custom form OR "Use this" from inspiration) follow this path:

1. **POST /api/watches** with enriched recipe:
   ```json
   {
     "settings": {
       "watchFor": "What to watch for (textarea 1)",
       "whyItMatters": "Why it matters (textarea 2)",
       "industry": "Selected industry",
       "actionsFor": "Selected actions-for role",
       "geographicFocus": "Selected geographic focus"
     },
     "cadence": "manual"
   }
   ```

   **Server-side processing:**
   - AI generates title from `watchFor` + `industry` + `geographicFocus` (single AI call)
   - Sets `description` = `watchFor` (full text for card recipe line)
   - Sets `title_source` = `"ai_generated"`
   - Cadence is always `"manual"` during onboarding (free tier has no automation slots)
   - Returns watch with generated title

2. **Show success state** with AI-generated title + rename option

3. **PATCH /api/profile** `{ hasCompletedOnboarding: true }` (after user clicks "Go to My Watches")

4. **Redirect to /trackers** (first watch visible with approved title)

### Mobile Responsive (< sm breakpoint)

- **Watch form:** Single column (default), no changes
- **Context section:** Flex wrap or stack fields if needed (test at 375px viewport)
- **Inspiration cards:** Full width (default)
- **Brief preview rows:** Stack vertically (`flex-col gap-1`)
- **Buttons:** Stack `flex-col-reverse gap-3 w-full` (back on bottom per Fitts's Law, create watch on top)

---

## Skip & Optional Behavior

| Element | Skippable? | What Happens |
|---------|-----------|--------------|
| Step 1 Profile fields | Yes — "Skip for now" | All fields remain null. Step 2 context dropdowns show "Select..." and inspiration cards show featured (not industry-filtered). |
| Step 2 Watch creation | **No** — form disabled until both textareas ≥10 chars | "Create Watch" is the mandatory forward path. Form is the primary interaction. |
| Inspiration cards | Optional | User can create entirely custom watch without using any template. "Use this" is convenience, not requirement. |
| Escape hatch | Yes — "I'll browse watches first" | Sets `hasCompletedOnboarding: true`, redirects to `/explore` (not empty `/trackers`). Useful if user wants to learn by watching others first. |

---

## Edge Cases

| Case | Behavior |
|------|----------|
| **Returning user (already onboarded)** | Proxy checks `has_completed_onboarding`. If `true`, `/onboarding` redirects to `/trackers`. |
| **Returning user (started but didn't finish)** | Proxy redirects to `/onboarding`. Step 1 fields pre-populated from `GET /api/profile`. |
| **Browser refresh on Step 2** | Returns to Step 1 (pre-populated from API). One click to advance. Acceptable cost. |
| **Back button (Step 2 → 1)** | Client-side navigation, all state preserved in component. |
| **API error on watch creation** | Inline error `text-sm text-destructive`. Button reverts. User can retry. |
| **Free tier limit (1 custom tracker)** | If 403 from `/api/trackers`, show message: "Follow a curated watch instead, or upgrade." Disable custom input. |
| **Direct URL /onboarding** | Authenticated + not onboarded: shows flow. Already onboarded: redirects to `/trackers`. Unauthenticated: redirects to `/login`. |

---

## Schema Changes

### Database Migrations

**Migration 1: Profile Fields**
```sql
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS primary_market VARCHAR(20),
  ADD COLUMN IF NOT EXISTS has_completed_onboarding BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS first_brief_used BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX idx_profiles_onboarding ON profiles(user_id)
  WHERE has_completed_onboarding = false;

COMMENT ON COLUMN profiles.first_brief_used IS 'One free brief per account (onboarding watch). Prevents abuse via delete-recreate.';
```

**Migration 2: Trackers Table** (enriched watch model)
```sql
-- Add title_source for analytics (tracks provenance)
ALTER TABLE trackers
  ADD COLUMN IF NOT EXISTS title_source VARCHAR(20) DEFAULT 'user_edited'
    CHECK (title_source IN ('ai_generated', 'user_edited', 'curated'));

-- Existing 'settings' JSONB already exists
-- New format uses settings.watchFor, settings.whyItMatters, industry, actionsFor, geographicFocus
-- Legacy format uses settings.topics[] (backwards compatible)

COMMENT ON COLUMN trackers.title_source IS 'Tracks title provenance for analytics: ai_generated (default for new watches), user_edited (after rename), curated (system watches)';
```

### Contract Updates (`src/contracts/user-profile.ts`)

Update `UserProfileSchema`:
```typescript
export const UserProfileSchema = z.object({
  industry: z.enum(INDUSTRY_OPTIONS).nullable(),
  role: z.enum(ROLE_OPTIONS).nullable(),
  companySize: z.enum(COMPANY_SIZE_OPTIONS).nullable(),
  primaryMarket: z.string().nullable(), // VARCHAR(20), e.g., "US", "GLOBAL", "REGION:EMEA"
  hasCompletedOnboarding: z.boolean(),
});
```

### Watch Settings Schema (`src/contracts/watch.ts` or similar)

```typescript
export const WatchSettingsSchema = z.object({
  watchFor: z.string().max(200),                    // What to monitor
  whyItMatters: z.string().max(200),                // Relevance framing
  industry: z.enum(INDUSTRY_OPTIONS).nullable(),    // Context: sector
  actionsFor: z.string().nullable(),                // Context: recipient (e.g., "CFO")
  geographicFocus: z.string().nullable(),           // Context: where (e.g., "US", "GLOBAL")
});

export type WatchSettings = z.infer<typeof WatchSettingsSchema>;
```

### API Updates (`src/app/api/profile/route.ts`)

- GET: Return `primaryMarket` and `hasCompletedOnboarding`
- PATCH: Accept optional `primaryMarket` and `hasCompletedOnboarding` in request body

### Watch Creation API (`src/app/api/trackers/route.ts`)

- POST /api/trackers accepts enriched watch:
  ```json
  {
    "settings": {
      "watchFor": "string (max 200)",
      "whyItMatters": "string (max 200)",
      "industry": "string (enum from INDUSTRY_OPTIONS)",
      "actionsFor": "string (role)",
      "geographicFocus": "string (GLOBAL | REGION:X | country code)"
    },
    "cadence": "daily" | "weekly" | "manual" (optional, defaults to "manual"),
    "template_type": "custom"
  }
  ```

  **Server-side processing:**
  1. Generate title using AI from `watchFor` + `industry` + `geographicFocus`
  2. Set `title_source = "ai_generated"`
  3. Set `description = settings.watchFor` (for card recipe line)
  4. If cadence is "daily"/"weekly", validate slot availability and create automation_slot
  5. Return watch with generated title + slot (if created)

  **Fallback:** If AI title generation fails, use first 50 chars of `watchFor`

### Proxy Updates (`src/proxy.ts`)

1. Add `/onboarding` to `PROTECTED_PATHS`
2. After auth check: query `has_completed_onboarding` from profiles
3. If `false` and not on `/onboarding`, redirect to `/onboarding`
4. If `true` and on `/onboarding`, redirect to `/trackers`
5. Cookie optimization: set `onboarding-complete=true` cookie after completion to skip DB query on future requests

---

## Related Design Documents

- **[watch-editing-design.md](watch-editing-design.md)** — Dedicated edit page for modifying watches post-creation
- **[watch-cadence-design.md](watch-cadence-design.md)** — Cadence/automation selection (tier-aware, inline in all watch forms)

---

## Files Summary

### New Files (13)

| File | Purpose |
|------|---------|
| `src/app/(app)/onboarding/page.tsx` | Server component: auth check, fetch profile, render flow |
| `src/app/(app)/onboarding/OnboardingFlow.tsx` | Client component: 2-step state machine, step navigation |
| `src/app/(app)/onboarding/ProfileStep.tsx` | Step 1: Profile form with 4 dropdowns (industry, role, company size, primary market) |
| `src/app/(app)/onboarding/FirstWatchStep.tsx` | Step 2: Enriched watch form (5 fields) + inspiration cards + brief preview |
| `src/app/(app)/onboarding/OnboardingHeader.tsx` | Minimal branded top bar with step indicator |
| `src/components/watch/WatchForm.tsx` | **Shared** reusable form component for 5-field watch creation (used in onboarding, regular create, edit) |
| `src/components/watch/CadencePicker.tsx` | Tier-aware cadence selector (5 scenarios: free, paid with slots, paid slots full, etc.) |
| `src/app/(app)/onboarding/InspirationCard.tsx` | Single inspiration watch card with "Use this" button |
| `src/app/(app)/onboarding/BriefPreview.tsx` | Template-interpolated BLUF preview (zero AI cost) |
| `src/app/(app)/onboarding/SuccessState.tsx` | Post-submit success view with AI title + rename + "Go to My Watches" |
| `src/lib/onboarding/geographic-focus-options.ts` | Tiered geographic selector options (Global → Regions → Top 25 economies) |
| `src/lib/onboarding/watch-recommendations.ts` | Industry-to-category mapping for curated watch filtering |
| `src/lib/onboarding/actions-for-mapping.ts` | Role-to-actions-for mapping (e.g., "CFO" → ["CFO", "Finance Head"]) |
| `supabase/migrations/YYYYMMDD_profiles_onboarding.sql` | DB migration for primary_market, has_completed_onboarding, watch settings |

### Modified Files (5)

| File | Changes |
|------|---------|
| `src/proxy.ts` | Add `/onboarding` to `PROTECTED_PATHS`; onboarding redirect logic with cookie optimization |
| `src/contracts/user-profile.ts` | Add `primaryMarket`, `hasCompletedOnboarding`, `firstBriefUsed` fields |
| `src/contracts/watch.ts` (NEW) | Define `WatchSettingsSchema` with 5-field enriched recipe |
| `src/app/api/profile/route.ts` | Handle new fields in GET and PATCH |
| `src/app/api/trackers/route.ts` | Extend POST to accept enriched settings + optional cadence; AI title generation; atomic slot creation |
| `src/app/api/trackers/[id]/route.ts` | PATCH accepts title updates (for rename); updates `title_source` to `user_edited` |
| `src/lib/ai/generate-title.ts` (NEW) | AI title generation from watchFor + industry + geographicFocus |
| `src/components/settings/ProfileSection.tsx` | Add primary market field (consistency with onboarding) |

---

## Implementation Order

1. **DB migrations** — primary_market, has_completed_onboarding on profiles; watch settings JSONB
2. **Contracts** — UserProfileSchema update, new WatchSettingsSchema, GeographicFocus enum
3. **Static data** — geographic-focus-options.ts, watch-recommendations.ts, actions-for-mapping.ts
4. **API routes** — GET/PATCH /api/profile (new fields), POST /api/watches (enriched settings)
5. **Components (leaf-up):**
   - OnboardingHeader (reusable across steps)
   - InspirationCard (single template card)
   - WatchForm (5-field form, reusable in onboarding + future edit flows)
   - BriefPreview (reuses ExecutiveSummary layout)
   - ProfileStep (Step 1 form)
   - FirstWatchStep (Step 2 form + inspiration + preview)
   - OnboardingFlow (state machine, step navigation)
   - page.tsx (server wrapper)
6. **Proxy** — Add /onboarding to PROTECTED_PATHS, redirect logic with cookie optimization
7. **Settings update** — Add primary_market field to ProfileSection (consistency)
8. **E2E tests** — Full flow: signup → onboarding (profile + watch creation) → /trackers with watch visible
9. **Polish** — Mobile viewport testing (375px, 768px), dark mode, accessibility (ARIA roles, focus management)

---

## Verification Checklist

### Type Safety & Build
1. `pnpm tsc --noEmit` — no type errors
2. `pnpm build` — production build succeeds
3. All new exports are tested in imports (geographic-focus-options, watch-recommendations, actions-for-mapping)

### Navigation & Redirects
4. New user (not onboarded) lands on `/onboarding` after signup (not `/trackers`)
5. User on `/trackers` (not onboarded) redirects to `/onboarding`
6. Completed user on `/onboarding` redirects to `/trackers`
7. Unauthenticated user on `/onboarding` redirects to `/login`

### Step 1 Profile Form
8. All 4 dropdowns populate correctly (industry, role, company size, primary market)
9. "Continue" with empty fields advances to Step 2 (fields remain null in DB)
10. "Skip for now" advances to Step 2 without saving (fields remain null in DB)
11. "Continue" with filled fields saves to profile, advances to Step 2
12. Page refresh on Step 1 pre-fills from API (fields reflect saved values)
13. Primary Market dropdown shows tiered options (Global → Regions → Top 25 economies)

### Step 2 Watch Form
14. Both textareas render with 200-char counters
15. "Create Watch" button disabled until both textareas ≥10 chars
16. Typing in "What to watch for" updates counter and enables button
17. Typing in "Why it matters" updates counter and enables button
18. Context section pre-fills: Industry from Step 1, Actions-for from Step 1 role, Geographic focus from Step 1 primary market
19. Context fields are editable (user can change any field)
20. Geographic focus dropdown uses tiered selector (reuses Step 1 component)

### Inspiration Cards
21. 3 inspiration cards load from `/api/explore/curated`, filtered by industry (or featured if Step 1 skipped)
22. Card shows title, intelligence recipe (watching), metrics (signals, followers)
23. "Use this" button pre-fills both textareas with watch recipe summary
24. "Use this" clears any other inspiration card selection
25. "Use this" keeps context fields as user set them (industry, actions-for, geographic focus)
26. Typing custom text clears inspiration card selection

### Brief Preview
27. Brief preview hidden until both textareas ≥10 chars filled
28. Brief preview fades in smoothly (`transition-opacity`)
29. Preview shows all 4 BLUF sections (Bottom Line, Why It Matters, Action Needed, Watch For)
30. Preview text reflects user's watch description, industry, role, and geographic focus
31. Preview on inspiration card selection shows tailored summary

### AI Title Generation & Success State
32. "Create Watch" fires POST /api/watches with enriched settings (all 5 fields)
33. Server generates title using AI (single call) from watchFor + industry + geographicFocus
34. Title follows format: 3-6 words, [Geo?] [Industry?] [Core Topic] [Angle]
35. If AI generation fails, falls back to first 50 chars of watchFor
36. Form transitions to success state (no redirect yet)
37. Success state shows:
    - Checkmark + "WATCH CREATED"
    - AI-generated title with [Rename] link
    - Recipe block (watchFor text)
    - "Your first brief is on us — no credits used"
    - "Generate it now from your dashboard"
    - "Go to My Watches →" button
38. Click "Rename" toggles title to inline text input
39. Edit title → Save → fires PATCH /api/trackers/[id] { title }, updates `title_source` to `user_edited`
40. Click "Go to My Watches" → PATCH /api/profile { hasCompletedOnboarding: true } → redirect to `/trackers`

### Cadence Picker (Onboarding)
41. Cadence picker visible in Step 2 form (below Context fields)
42. Daily and Weekly options grayed out with lock icons
43. Manual pre-selected and locked (cannot be deselected)
44. Upgrade banner visible: "Upgrade to Starter for 1 daily + 4 weekly automatic briefings. [See Plans →]"
45. "See Plans →" links to `/pricing`
46. Watch created with `cadence: "manual"` (only option for free tier)

### First Brief Free
47. First manual generation does NOT deduct credits (profiles.first_brief_used = false)
48. After first generation, profiles.first_brief_used set to true
49. Subsequent manual generations deduct credits normally (~8 credits)

### Completion Flow
50. First watch visible on `/trackers` immediately after redirect with approved title
51. "I'll browse watches first" link:
    - PATCH /api/profile { hasCompletedOnboarding: true }
    - Redirects to `/explore` (not empty `/trackers`)

### Mobile Responsiveness
35. Step 1 on 375px: 4 dropdowns stack single-column, spacing intact
36. Step 2 on 375px: watch textareas full width, context section responsive
37. Step 2 on 375px: inspiration cards full width, readable
38. Step 2 on 375px: buttons stack vertically (back on bottom, create watch on top)
39. Step 2 on 375px: brief preview rows stack vertically (flex-col)
40. All touch targets ≥44px on mobile

### Dark Mode
41. All background colors render correctly in dark mode
42. Text contrast meets WCAG AA (4.5:1 for body text, 3:1 for large text)
43. Borders and separators visible in dark mode

### Accessibility
44. "Create Watch" button has `aria-disabled` when disabled
45. Textareas have associated `<label>` (not placeholder-only)
46. Dropdowns have proper semantic `<select>` markup (not custom components without roles)
47. Inspiration cards have semantic markup (no ambiguous divs)
48. Focus rings visible on all interactive elements (not hidden by styles)
49. Tab order logical: Step 1 fields → buttons | Step 2 textareas → context section → inspiration cards → buttons

### Copy & Nomenclature
50. Zero banned words: "news", "AI-powered", "smart", "revolutionary", "solution"
51. Nomenclature: Watch (not tracker, story, signal), Brief (not digest, summary)
52. "Create Watch" (not "Start Watching", "Follow", "Add Tracker")
53. "What to watch for" (clear, active voice)
54. "Why it matters to you" (first-person, relatable)
55. "Geographic focus" (clear it's about topic location, not user location)
56. Context labels use proper nomenclature: Industry, Actions for, Geographic focus (not Role, Recipient, Location)

### Design Conformance
57. Cards use `rounded-md` (not `rounded-lg`)
58. Buttons use `rounded-lg` (not `rounded-md`)
59. Structural section labels: `text-xs font-semibold uppercase tracking-wider text-muted-foreground`
60. Textareas: `rounded-md border border-input bg-transparent px-3 py-2 text-sm`
61. Intelligence recipe styling: `bg-muted border-l-3 border-accent rounded-md px-3 py-2 mt-2`
62. Brief preview: matches ExecutiveSummary layout exactly
