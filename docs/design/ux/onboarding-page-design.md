# Onboarding Page Design & Implementation Plan

**Version:** 1.0
**Date:** 2026-02-13
**Status:** Ready for Implementation
**References:** [core-design-philosophy.md](core-design-philosophy.md), [design-theme.md](design-theme.md)

---

## Context

After account creation, users currently land on `/trackers` — an empty dashboard with zero watches. This is the worst first impression for a time-poor executive:

- **No personalization** — The platform doesn't know who the user is (industry, role, company size, location). Briefs can't be tailored.
- **Cold start** — Empty trackers page. User must self-navigate to "Create Tracker" or "Explore."
- **No "aha moment"** — The Watch → Signal → Brief chain is never demonstrated.

The onboarding flow bridges the landing page promise ("clarity before your morning meeting") and the product's core value delivery.

---

## Research-Backed Design Decisions

| Decision | Evidence |
|----------|----------|
| **2 steps maximum** | Chameleon 2024: 3-step wizards = 74% completion; each additional step drops 15-20%. Appcues: top SaaS averages 2.2 steps. |
| **No welcome splash screen** | NN/g "First-Run Experience" (2019): Welcome screens with no input are wasted pageviews. |
| **Profile first, watch second** | Pendo State of PLG 2024: Gathering context before activation lets the product personalize the activation experience. |
| **Show curated watches as starting points** | ProductBoard 2023: Template-based activation outperforms blank-canvas by 3.2x for complex products. Linear, Notion, Airtable all use this pattern. |
| **Single-page flow (not multi-page wizard)** | Formstack 2023: Single-page forms with visible progress have 17% higher completion at ≤5 fields. |
| **Profile fields optional, first watch mandatory** | The watch IS the product. Skipping profile = low risk (can complete in settings). Skipping watch = zero value. |
| **"Pick or Create" dual-path** | Typeform UX Research 2023: Reduces blank-canvas anxiety. Serves both inspired and decisive users. |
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
| (Industry, Role, Company Size, Location)      |
| "Tell us about yourself so we can tailor      |
|  your briefs to your business context."       |
+-----------------------------------------------+
    |  [Continue] or [Skip for now]
    v
+-----------------------------------------------+
| STEP 2: Your First Watch                      |
|                                               |
| Path A: Pick from 3 recommended watches       |
|   (curated, matched to user's industry)       |
|                                               |
| Path B: Describe your own in natural language  |
|                                               |
| Brief preview shows what they'll receive      |
+-----------------------------------------------+
    |  [Start Watching]
    v
Follow curated watch OR create custom tracker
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
|  |  Company Size                 Location                    |  |
|  |  [Select size...        v]    [City               ]       |  |
|  |                               [Country            v]      |  |
|  +------------------------------------------------------------+  |
|                                                                   |
|  These fields are optional. You can update them                  |
|  anytime in Settings.                                            |
|                                                                   |
|          [Skip for now]              [Continue ->]               |
|                                                                   |
+------------------------------------------------------------------+
```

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
| City | `<Input>` | Free text, 100 char max | `profiles.city` **(NEW)** | No |
| Country | `<Select>` | Static ISO country list | `profiles.country` **(NEW)** | No |

### Location Fields

**City:** Plain `<Input type="text">` with `placeholder="City (e.g., San Francisco)"`. Not an autocomplete — executives may enter regions ("Bay Area", "Greater London") which geocoding rejects. Free text is more flexible for personalization.

**Country:** `<Select>` with US/UK/CA pinned at top, then alphabetical.

```tsx
<div className="space-y-3">
  <label className="text-sm font-medium text-foreground">Location</label>
  <Input placeholder="City (e.g., San Francisco)" maxLength={100} />
  <Select>
    <option value="">Country...</option>
    <option value="US">United States</option>
    <option value="GB">United Kingdom</option>
    <option value="CA">Canada</option>
    <option disabled>───────────</option>
    {/* ... alphabetical ISO countries ... */}
  </Select>
</div>
```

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
|  Pick a watch to follow, or describe what matters               |
|  to your business. You'll receive a structured brief            |
|  with signals, analysis, and recommended actions.                |
|                                                                   |
|  RECOMMENDED FOR FINANCE                                         |
|                                                                   |
|  +------------------------------------------------------------+  |
|  | (●) AI Disruption in Financial Services                    |  |
|  |                                                            |  |
|  |  ┌─ Watching ───────────────────────────────────────────┐  |  |
|  |  │ "Track when major banks or fintechs announce AI      │  |  |
|  |  │ products that could replace financial advisors..."    │  |  |
|  |  └─────────────────────────────────────────────────────┘  |  |
|  |                                                            |  |
|  |  12 signals · Updated 2h ago · 1.2K followers             |  |
|  +------------------------------------------------------------+  |
|                                                                   |
|  +------------------------------------------------------------+  |
|  | ( ) Fintech Regulation Watch                               |  |
|  |  ...                                                       |  |
|  +------------------------------------------------------------+  |
|                                                                   |
|  +------------------------------------------------------------+  |
|  | ( ) Market Share Shifts                                     |  |
|  |  ...                                                       |  |
|  +------------------------------------------------------------+  |
|                                                                   |
|  ───────── or describe your own ─────────                        |
|                                                                   |
|  +------------------------------------------------------------+  |
|  | Watch for...                                               |  |
|  | e.g., "Track when competitors in the EV market announce   |  |
|  | new battery partnerships or pricing changes"              |  |
|  +------------------------------------------------------------+  |
|  0/200                                                           |
|                                                                   |
|  ┌── BRIEF PREVIEW ────────────────────────────────────────┐     |
|  │  Here's what your daily brief will look like:           │     |
|  │                                                         │     |
|  │  BOTTOM LINE    [Preview text]                          │     |
|  │  WHY IT MATTERS [Preview text]                          │     |
|  │  ACTION NEEDED  [Preview text]                          │     |
|  │  WATCH FOR      [Preview text]                          │     |
|  └─────────────────────────────────────────────────────────┘     |
|                                                                   |
|  [<- Back]                             [Start Watching ->]       |
|                                                                   |
|               I'll browse watches first                          |
+------------------------------------------------------------------+
```

### Section Copy

- Section label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2` — "YOUR FIRST WATCH"
- Description: `text-base text-muted-foreground leading-relaxed mb-8`

### Recommended Watches Sub-Section

- Sub-label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4`
  - With industry: `RECOMMENDED FOR FINANCE` (uppercase)
  - Without industry (skipped Step 1): `POPULAR WATCHES`
- Three cards in `div.space-y-3`
- Data source: `GET /api/explore/curated`, filtered by industry-category mapping, top 3 (prefer featured)

### Industry-to-Category Mapping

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

### Selectable Watch Card (Radio-Style)

Each card is the full click target. Follows `ExploreTrackerCard` visual pattern but simplified.

```tsx
<div
  role="radio"
  aria-checked={selected}
  tabIndex={0}
  className={cn(
    "border rounded-md p-4 cursor-pointer transition-all duration-150",
    "hover:shadow-md",
    selected
      ? "border-primary ring-2 ring-primary/20 bg-primary/5"
      : "border-border"
  )}
>
```

Card internals (matching ExploreTrackerCard pattern):
- Title: `text-base font-semibold text-foreground`
- Intelligence recipe: `bg-muted/50 rounded-md px-3 py-2 mt-2`
  - Label: `text-xs text-muted-foreground font-medium mb-1` — "Watching"
  - Recipe: `text-sm italic line-clamp-3`
- Metrics row: `flex items-center gap-3 text-xs text-muted-foreground mt-2` with FileText, Clock, Users icons

### "Or Describe Your Own" Divider

```tsx
<div className="flex items-center gap-4 my-8">
  <div className="flex-1 border-t border-border/50" />
  <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
    or describe your own
  </span>
  <div className="flex-1 border-t border-border/50" />
</div>
```

### Custom Watch Textarea

- Component: `<textarea>` with `rounded-md border border-input bg-transparent px-3 py-2 text-sm`
- Height: `min-h-[80px]` (3 lines)
- Max: 200 characters with counter `text-xs text-muted-foreground text-right mt-1`
- Placeholder: `Watch for... (e.g., "Track when competitors in the EV market announce new battery partnerships or pricing changes")`
- **Mutual exclusivity:** Typing clears curated selection; selecting curated clears textarea

### Brief Preview Block

Reuses the exact layout from `ExecutiveSummary` component (`src/components/digest/ExecutiveSummary.tsx`). Shows static sample content mapped to selected watch, or a generic preview for custom input.

- Hidden when nothing is selected. Fades in with `transition-opacity duration-200`.
- Container: `bg-muted/50 border border-border/50 rounded-lg p-4` (matches ExecutiveSummary)
- Labeled rows: Same `flex flex-col sm:flex-row gap-1 sm:gap-3` with `min-w-[110px]` labels

Generic preview (for custom watch input):
```typescript
const GENERIC_BRIEF_PREVIEW = {
  bottomLine: "Your brief will synthesize the most significant signals into a single, actionable summary.",
  whyItMatters: "Each signal is analyzed for relevance to your business context, industry, and role.",
  actionNeeded: "Specific recommendations — teams to brief, decisions to make, risks to mitigate.",
  whatToWatch: "Forward-looking indicators and upcoming events that could affect your watch.",
};
```

### Button Row

- Back: `Button variant="ghost"` with ArrowLeft icon
- Start Watching: `Button variant="default" size="lg"` — disabled until selection made (curated selected OR custom text ≥ 10 chars)
- Loading state: `Loader2 className="mr-2 h-4 w-4 animate-spin"` + "Setting up..."
- Escape hatch: `text-center text-sm text-muted-foreground mt-4` — "I'll browse watches first" (underlined link)

### Two Completion Paths

**Path A — Follow Curated Watch:**
1. `POST /api/explore/[id]/follow`
2. `PATCH /api/profile { hasCompletedOnboarding: true }`
3. Redirect to `/trackers`

**Path B — Create Custom Watch:**
1. `POST /api/trackers` with auto-generated title from first ~50 chars, full description as watch recipe
2. `PATCH /api/profile { hasCompletedOnboarding: true }`
3. Redirect to `/trackers`

### Mobile Responsive

- Watch cards: Full width (already single column)
- Brief preview rows: Stack vertically on mobile (`flex-col gap-1`)
- Buttons: Stack `flex-col-reverse gap-3 w-full` on mobile

---

## Skip & Optional Behavior

| Element | Skippable? | What Happens |
|---------|-----------|--------------|
| Step 1 (Profile) | Yes — "Skip for now" | Fields remain null. Step 2 shows featured watches instead of industry-matched. |
| Step 2 (First Watch) | **No** | "Start Watching" is the only forward path. |
| Escape hatch | Yes — "I'll browse watches first" | Sets `hasCompletedOnboarding: true`, redirects to `/explore` (not empty `/trackers`). |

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

### New Database Migration

```sql
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS city VARCHAR(100),
  ADD COLUMN IF NOT EXISTS country VARCHAR(2),
  ADD COLUMN IF NOT EXISTS has_completed_onboarding BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX idx_profiles_onboarding ON profiles(user_id)
  WHERE has_completed_onboarding = false;
```

### Contract Updates (`src/contracts/user-profile.ts`)

Add `city`, `country`, `hasCompletedOnboarding` to `UserProfileSchema` and `UpdateUserProfileRequestSchema`.

### API Updates (`src/app/api/profile/route.ts`)

Accept and return new fields in GET and PATCH.

### Proxy Updates (`src/proxy.ts`)

1. Add `/onboarding` to `PROTECTED_PATHS`
2. After auth check: query `has_completed_onboarding` from profiles
3. If `false` and not on `/onboarding`, redirect to `/onboarding`
4. If `true` and on `/onboarding`, redirect to `/trackers`
5. Cookie optimization: set `onboarding-complete=true` cookie after completion to skip DB query on future requests

---

## Files Summary

### New Files (10)

| File | Purpose |
|------|---------|
| `src/app/(app)/onboarding/page.tsx` | Server component: auth check, fetch profile |
| `src/app/(app)/onboarding/OnboardingFlow.tsx` | Client component: 2-step state machine |
| `src/app/(app)/onboarding/ProfileStep.tsx` | Step 1: Profile form |
| `src/app/(app)/onboarding/FirstWatchStep.tsx` | Step 2: Watch selection/creation |
| `src/app/(app)/onboarding/OnboardingHeader.tsx` | Minimal branded top bar |
| `src/app/(app)/onboarding/WatchCard.tsx` | Radio-style selectable watch card |
| `src/app/(app)/onboarding/BriefPreview.tsx` | Static ExecutiveSummary-style preview |
| `src/lib/onboarding/watch-recommendations.ts` | Industry-to-category mapping logic |
| `src/lib/onboarding/country-options.ts` | ISO country list with pinned entries |
| `supabase/migrations/YYYYMMDD_profiles_add_onboarding.sql` | DB migration |

### Modified Files (4)

| File | Changes |
|------|---------|
| `src/proxy.ts` | Add `/onboarding` to `PROTECTED_PATHS`; onboarding redirect logic with cookie optimization |
| `src/contracts/user-profile.ts` | Add `city`, `country`, `hasCompletedOnboarding` fields |
| `src/app/api/profile/route.ts` | Handle new fields in GET and PATCH |
| `src/components/settings/ProfileSection.tsx` | Add city/country fields (consistency with onboarding) |

---

## Implementation Order

1. **DB migration** — New profile columns (city, country, has_completed_onboarding)
2. **Contracts & API** — Update user-profile.ts, GET/PATCH /api/profile
3. **Static data** — Country options, industry-category mapping
4. **Components** — Build leaf-up: OnboardingHeader → WatchCard → BriefPreview → ProfileStep → FirstWatchStep → OnboardingFlow → page.tsx
5. **Proxy** — Onboarding redirect logic with cookie optimization
6. **Settings update** — Add city/country to ProfileSection for post-onboarding editing
7. **E2E tests** — Full flow: signup → onboarding → trackers
8. **Polish** — Mobile, dark mode, accessibility audit

---

## Verification Checklist

1. `pnpm tsc --noEmit` — no type errors
2. `pnpm build` — production build succeeds
3. New user lands on `/onboarding` after signup (not `/trackers`)
4. Step 1 dropdowns populate; "Continue" saves profile; "Skip" advances without saving
5. Step 1 fields pre-fill on page refresh (data from API)
6. Step 2 curated watches load, filtered by industry (or featured if skipped)
7. Selecting curated card highlights it, shows brief preview, enables button
8. Typing custom text deselects curated; selecting curated clears custom
9. "Start Watching" (curated) follows watch → sets onboarding complete → redirects to `/trackers`
10. "Start Watching" (custom) creates tracker → sets onboarding complete → redirects to `/trackers`
11. "I'll browse watches first" → sets complete → redirects to `/explore`
12. Completed user on `/onboarding` → redirects to `/trackers`
13. Not-completed user on `/trackers` → redirects to `/onboarding`
14. Mobile: forms stack single-column, buttons stack vertically
15. Dark mode: all sections render correctly
16. Accessibility: radio cards have `role="radio"` + `aria-checked`, focus rings visible, 44px touch targets
17. Zero banned words: "news", "AI-powered", "smart", "revolutionary", "solution"
18. Nomenclature: Watch/Signal/Brief in all user-facing copy
19. Design conformance: `rounded-md` cards, `rounded-lg` buttons, structural labels use `text-xs font-semibold uppercase tracking-wider`
