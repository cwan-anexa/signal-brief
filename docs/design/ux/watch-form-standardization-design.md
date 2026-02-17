# Watch Form Standardization Design

**Version:** 1.0
**Date:** 2026-02-16
**Status:** Ready for Implementation
**Reference Standard:** [watch-create-page-design.md](watch-create-page-design.md)
**Surfaces Affected:** [onboarding-page-design.md](onboarding-page-design.md), [watch-editing-design.md](watch-editing-design.md), [watch-cadence-design.md](watch-cadence-design.md)
**References:** [core-design-philosophy.md](core-design-philosophy.md), [design-theme.md](design-theme.md)

---

## 1. Context & Problem

The watch create page design (`/watch/create`) introduced several UX improvements during its stress-testing process that are not yet reflected in the other two watch form surfaces (onboarding, watch editing) or the shared CadencePicker component:

1. **Automation Value Block** (Gap 3 in watch-create-page-design): Education about automation value at the cadence decision moment — the moment of maximum relevance
2. **Outcome-first cadence descriptions**: Value-reinforcing language ("Brief in your inbox at 6 AM — clarity before your morning meeting") instead of functional descriptions ("Every morning at 6 AM")
3. **Sticky mobile bottom bar**: Keeps CTA accessible when long forms push buttons below fold
4. **Border-radius consistency**: `rounded-md` for contained blocks per design-theme.md

Without standardization, users encounter different cadence picker presentations, different automation messaging, and different mobile patterns depending on which form surface they're using — violating the "Consistent mental model" principle established in [watch-cadence-design.md](watch-cadence-design.md) §Design Decision: "The cadence picker appears in ALL three contexts. Only the available options change based on tier/slots."

### What this document covers

This is a **cross-surface standardization spec**. It documents:
- Which design elements from the watch create page should propagate to onboarding and watch editing
- Which differences between surfaces are **intentional** and should be preserved
- Full UI specs for each change

### What this document does NOT change

The following are **correctly different** across surfaces and remain untouched:

| Element | Why It Stays Different |
|---------|----------------------|
| **Success state messaging** | Onboarding: "first brief free" (business logic). Create: cadence-aware. Edit: save banner. Each context has different post-action needs. |
| **Watch limit indicator** | Only on create page (adding new watches). Not on edit (existing) or onboarding (first watch). |
| **"Create another watch" link** | Only on create page success state. |
| **Inspiration cards** | Create: conditional (≤5 expanded, >5 collapsed). Onboarding: always expanded. Edit: absent. All correct per context. |
| **Title field** | Create + onboarding: `showTitleField=false` (AI generates). Edit: `showTitleField=true` with Regenerate. |
| **Back navigation target** | Create/Edit: "← Back to My Watches" → `/trackers`. Onboarding: "← Back" → Step 1. |
| **"I'll browse watches first" escape** | Onboarding only — not needed on create/edit. |

---

## 2. Research Foundation

| Decision | Evidence | Verdict |
|----------|----------|---------|
| **Consistent form patterns across product** | [Chameleon 2024](https://www.chameleon.io/blog/user-onboarding-best-practices): Consistent form patterns reduce cognitive load by 23%. [NN/g "Consistency and Standards"](https://www.nngroup.com/articles/ten-usability-heuristics/): Users should not wonder whether different words, situations, or actions mean the same thing. | STRONG |
| **Automation education at cadence decision moment** | [Appcues: Contextual upsells at feature decision moments have 8-20% conversion](https://www.appcues.com/blog/upselling-prompts-saas) vs <3% for banner ads. [Asana pattern: locked features visible with value explanation + upgrade CTA](https://userpilot.com/blog/upselling-examples-saas/). | STRONG |
| **Outcome-first descriptions reinforce value** | [Appcues: Value reinforcement at usage moments increases retention](https://www.appcues.com/blog/celebrate-user-success-improve-retention). [Userpilot: Upsell conversion rates for existing users (8-20%) are much higher than acquisition rates](https://userpilot.com/blog/upselling-examples-saas/). | STRONG |
| **Sticky CTA on long-scroll mobile forms** | [LandingPageFlow 2026: CTAs above fold outperform by 304%](https://www.landingpageflow.com/post/best-cta-placement-strategies-for-landing-pages). [DesignStudio 2025: Sticky CTAs keep actions accessible on long-scroll pages](https://www.designstudiouiux.com/blog/cta-button-design-best-practices/). | STRONG |
| **`rounded-md` for contained blocks** | [design-theme.md](design-theme.md) §Component Border Radius: Cards/inputs = `rounded-md` (6px), buttons = `rounded-lg` (8px). CadencePicker banners are contained blocks, not buttons. | DESIGN SYSTEM |

---

## 3. User Flow

The standardized elements appear at these points in each flow:

### Onboarding Flow (Step 2: Your First Watch)

```
Step 1: Profile → [Continue]
    ↓
Step 2: Watch form (5 fields + context)
    ↓
[STANDARDIZED] Cadence picker with Automation Value Block (free tier)
    ↓
Brief Preview (when both textareas ≥10 chars)
    ↓
Inspiration cards (always expanded — first watch)
    ↓
[STANDARDIZED] Sticky bottom bar on mobile (← Back + Create Watch)
    ↓
[Create Watch] → Success state (unchanged — "first brief free" messaging)
```

### Watch Create Flow (`/watch/create`)

```
/trackers → Click "Create Watch"
    ↓
Watch form (5 fields + context)
    ↓
[ALREADY STANDARD] Cadence picker with Automation Value Block / outcome-first
    ↓
Brief Preview
    ↓
Inspiration cards (conditional)
    ↓
[ALREADY STANDARD] Sticky bottom bar on mobile
    ↓
[Create Watch] → Success state (cadence-aware)
```

### Watch Edit Flow (`/watch/[id]/edit`)

```
/trackers → Dropdown → "Edit Watch"
    ↓
Title field + Regenerate
    ↓
Watch form (5 fields + context, pre-filled from existing watch)
    ↓
[STANDARDIZED] Cadence picker with Automation Value Block (free) / outcome-first (paid)
    ↓
Brief Preview
    ↓
[STANDARDIZED] Sticky bottom bar on mobile (Cancel + Save Changes)
    ↓
[Save Changes] → Save banner (unchanged)
```

---

## 4. Page Structure

This section documents the **changes only**. All other page structure elements remain as specified in their respective design documents.

### 4.1 CadencePicker — Free Tier: Automation Value Block

**Replaces:** Simple upgrade banner (`bg-accent/5 border border-accent/20 rounded-lg p-3` with "Upgrade to Starter for 1 daily + 4 weekly automatic briefings. [See Plans →]")

**New rendering:**

```
BRIEF SCHEDULE

● Manual  Generate briefs on demand                [Active]

┌── AUTOMATED BRIEFINGS ─────────────────────────────┐
│                                                     │
│  Your brief, delivered before your morning meeting. │
│                                                     │
│  🔒 Daily   Brief in your inbox at 6 AM, every day │
│  🔒 Weekly  Monday roundup of the week's signals   │
│                                                     │
│  Starter: 1 daily + 4 weekly automated watches.    │
│  [See Plans →]                                      │
└─────────────────────────────────────────────────────┘
```

**Key difference from old banner:** The locked options are now **visible with outcome-first descriptions** inside the value block, not just "All daily slots require a paid plan." Users see what they'd get ("Brief in your inbox at 6 AM, every day") rather than just what's locked. [Asana pattern: making locked features visible creates understanding and desire](https://userpilot.com/blog/upselling-examples-saas/).

### 4.2 CadencePicker — Paid Tier: Outcome-First Descriptions

**Replaces:** Functional descriptions ("Every morning at 6 AM", "Every Monday at 6 AM")

**New rendering:**

```
BRIEF SCHEDULE

● Daily    Brief in your inbox at 6 AM — clarity before
           your morning meeting                (1 of 5 used)
○ Weekly   Monday roundup — catch weekly trends  (3 of 20)
○ Manual   Generate on demand
```

### 4.3 Sticky Mobile Bottom Bar

**Added to:** Onboarding Step 2, Watch Editing

**Structure (all surfaces):**

```
[when inline buttons scroll out of viewport on mobile < sm]

┌──────────────────────────────────────────────────────┐
│  [Secondary Action]              [Primary Action]     │
│               (flex-1)               (flex-2)         │
└──────────────────────────────────────────────────────┘
```

**Surface-specific content:**

| Surface | Secondary (flex-1) | Primary (flex-2) |
|---------|-------------------|-------------------|
| Onboarding | ← Back (ghost) | Create Watch (default) |
| Watch Create | Cancel (ghost) | Create Watch (default) |
| Watch Editing | Cancel (ghost) | Save Changes (default) |

---

## 5. UI Specifications

### 5.1 Automation Value Block (Free Tier)

**Manual option (active, selected):**
- Container: `w-full rounded-md border border-primary bg-primary/5 p-3 text-left`
- Label: `text-sm font-medium text-foreground` — "Manual"
- Description: `text-xs text-muted-foreground` — "Generate briefs on demand"
- Active badge: `text-xs text-primary font-medium` — "[Active]"

**Automation Value Block container:**
- `bg-muted/30 border border-border/50 rounded-md p-4 mt-3`
- Header: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2` — "AUTOMATED BRIEFINGS"
- Value line: `text-sm text-foreground font-medium mb-3` — "Your brief, delivered before your morning meeting."
- Locked options: `flex items-center gap-2 py-1.5`
  - Lock icon: `Lock` from lucide-react, `size-3.5 text-muted-foreground`
  - Label: `text-sm font-medium text-muted-foreground` — "Daily" / "Weekly"
  - Description: `text-sm text-muted-foreground` — outcome-first text
- Tier info: `text-xs text-muted-foreground mt-3` — "Starter: 1 daily + 4 weekly automated watches."
- CTA: `text-sm font-medium text-primary hover:text-primary/80 transition-colors` — "See Plans →" (links to `/pricing`)

### 5.2 Outcome-First Cadence Descriptions (Paid Tier)

**Radio option layout:**
- Container: `w-full rounded-md border p-3 text-left transition-colors`
- Selected: `border-primary bg-primary/5`
- Available: `border-border hover:border-primary/50 cursor-pointer`
- Disabled: `border-border opacity-50 cursor-not-allowed`
- Primary label: `text-sm font-medium text-foreground` — "Daily" / "Weekly" / "Manual"
- Description: `text-xs text-muted-foreground`
- Slot count: `text-xs text-muted-foreground` right-aligned — "(1 of 5 used)"
- Slot count at capacity: `text-xs text-destructive` — "(5 of 5)"

**Descriptions:**

| Cadence | Description |
|---------|-------------|
| Daily | "Brief in your inbox at 6 AM — clarity before your morning meeting" |
| Weekly | "Monday roundup — catch weekly trends" |
| Manual | "Generate on demand" |

### 5.3 Sticky Mobile Bottom Bar

- **Trigger:** IntersectionObserver on the inline button row `<div>`. When element exits viewport (not intersecting), sticky bar appears.
- **Breakpoint:** Only on mobile (< sm, 640px). Hidden on desktop.
- **Container:** `fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t border-border px-4 py-3 z-40`
- **Safe area:** `pb-[env(safe-area-inset-bottom)]`
- **Contents:** `flex gap-3`
  - Secondary action: `Button variant="ghost" className="flex-1"`
  - Primary action: `Button variant="default" className="flex-2"`
- **Transition:** `transition-transform duration-200` — slides up from bottom
- **Hidden:** On success state (onboarding, watch create), or after successful save (watch editing)

### 5.4 Border-Radius Fixes (CadencePicker)

All contained blocks in CadencePicker change from `rounded-lg` to `rounded-md`:

| Element | Before | After |
|---------|--------|-------|
| Radio option containers | `rounded-lg` | `rounded-md` |
| Upgrade banner (free) | `rounded-lg` | `rounded-md` (now Automation Value Block) |
| Guidance banner (Scenario 3: daily full) | `rounded-lg` | `rounded-md` |
| Slots full banner (Scenario 4) | `rounded-lg` | `rounded-md` |
| Top tier banner (Scenario 5) | `rounded-lg` | `rounded-md` |

### 5.5 Description Text (Onboarding Step 2)

**Before:** "Create a watch by describing what your business needs to track. You'll receive a structured brief with signals, analysis, and recommended actions tailored to your role."

**After:** "Describe what your business needs to track. You'll receive a structured brief with signals, analysis, and recommended actions tailored to your role."

**Why:** Section label "YOUR FIRST WATCH" already establishes creation context. "Create a watch by" is redundant. Aligns with watch create page text.

---

## 6. Content Strategy

### Automation Value Block Messaging (Free Tier)

The Automation Value Block uses **outcome-first language** that answers "what do I get?" rather than "what's locked":

| Element | Copy | Purpose |
|---------|------|---------|
| Value headline | "Your brief, delivered before your morning meeting." | Core product promise at moment of cadence decision |
| Daily (locked) | "Brief in your inbox at 6 AM, every day" | Outcome, not schedule mechanics |
| Weekly (locked) | "Monday roundup of the week's signals" | Outcome, not schedule mechanics |
| Tier info | "Starter: 1 daily + 4 weekly automated watches." | Concrete tier benefit, not generic "upgrade" |
| CTA | "See Plans →" | Low-pressure directional link (not "Upgrade Now!") |

### Paid Tier Cadence Descriptions

Outcome-first descriptions reinforce the value paid users are already receiving:

| Cadence | Functional (old) | Outcome-first (new) |
|---------|-----------------|---------------------|
| Daily | "Every morning at 6 AM" | "Brief in your inbox at 6 AM — clarity before your morning meeting" |
| Weekly | "Every Monday at 6 AM" | "Monday roundup — catch weekly trends" |
| Manual | "Generate on demand (uses Flex Credits)" | "Generate on demand" |

**Note:** "uses Flex Credits" removed from Manual description. Credit mechanics are implementation detail that adds anxiety without aiding the cadence decision. Credit info is available in account settings.

### Copy Consistency Check

All copy follows nomenclature rules:
- "Watch" (not tracker), "Brief" (not digest), "Signals" (not developments)
- Zero banned words: no "news", "AI-powered", "smart", "revolutionary", "solution"
- Outcome-first, technology-buried

---

## 7. Anonymous vs Authenticated Variants

**All three watch form surfaces are authenticated-only.** No anonymous variants needed.

- `/onboarding` — Protected by proxy middleware (user must be authenticated + not onboarded)
- `/watch/create` — Protected by proxy middleware (`/watch` in `PROTECTED_PATHS`)
- `/watch/[id]/edit` — Protected by proxy middleware + ownership check

No changes from existing behavior.

---

## 8. Mobile Responsive Behavior

### Sticky Bottom Bar (New — All Three Surfaces)

| Element | Desktop (≥640px) | Mobile (<640px) |
|---------|-----------------|-----------------|
| Inline button row | Visible: `flex items-center justify-between` | Visible (but may scroll out of viewport) |
| Sticky bottom bar | Hidden | Appears when inline buttons scroll out |
| Sticky bar layout | N/A | `flex gap-3` — secondary (flex-1) + primary (flex-2) |
| Safe area padding | N/A | `pb-[env(safe-area-inset-bottom)]` |
| Backdrop | N/A | `bg-background/95 backdrop-blur-sm` |

### Onboarding Mobile Change

**Before:** Buttons stack with `flex-col-reverse gap-3 w-full` (primary on top per Fitts's Law)

**After:** Buttons rendered inline at natural position. Sticky bar provides mobile accessibility when scrolled past. This is consistent with the create page and edit page patterns.

**"I'll browse watches first" link:** Remains **inline only** (not in sticky bar). It's a tertiary escape hatch — not a primary action that warrants sticky bar space.

### CadencePicker Mobile (Unchanged)

The CadencePicker already stacks vertically on mobile. The Automation Value Block and outcome-first descriptions don't require additional responsive changes — they inherit the CadencePicker's existing responsive behavior.

### All surfaces retain existing responsive behavior for:
- Form fields: single-column on mobile
- Context section: stacked on mobile
- Brief preview rows: `flex-col gap-1` on mobile
- Touch targets: ≥44px on all primary buttons

---

## 9. Verification Checklist

### Automation Value Block (Free Tier)
1. **Onboarding:** CadencePicker shows Automation Value Block (not simple upgrade banner)
2. **Watch Create (free user):** CadencePicker shows Automation Value Block (already correct)
3. **Watch Edit (free user):** CadencePicker shows Automation Value Block
4. Value line reads: "Your brief, delivered before your morning meeting."
5. Locked Daily option shows: "Brief in your inbox at 6 AM, every day" with Lock icon
6. Locked Weekly option shows: "Monday roundup of the week's signals" with Lock icon
7. Tier info shows: "Starter: 1 daily + 4 weekly automated watches."
8. "See Plans →" links to `/pricing`
9. Manual option shows "[Active]" badge when selected

### Outcome-First Descriptions (Paid Tier)
10. **Watch Edit (paid user):** Daily shows "Brief in your inbox at 6 AM — clarity before your morning meeting"
11. **Watch Edit (paid user):** Weekly shows "Monday roundup — catch weekly trends"
12. **Watch Create (paid user):** Same outcome-first descriptions (already correct)
13. Manual shows "Generate on demand" (no "uses Flex Credits")
14. Slot usage still shows "(X of Y used)" right-aligned
15. Full slot count shows in `text-destructive`

### Sticky Mobile Bottom Bar
16. **Onboarding (375px):** Sticky bar appears when inline buttons scroll out of viewport
17. **Onboarding:** Sticky bar shows ← Back (ghost, flex-1) + Create Watch (default, flex-2)
18. **Watch Create (375px):** Sticky bar present (already specified — verify)
19. **Watch Edit (375px):** Sticky bar appears with Cancel (ghost, flex-1) + Save Changes (default, flex-2)
20. All sticky bars use `bg-background/95 backdrop-blur-sm border-t border-border`
21. All sticky bars use safe area padding `pb-[env(safe-area-inset-bottom)]`
22. All sticky bars hidden on success state (where applicable)
23. All sticky bars hidden on desktop (≥640px)

### Border-Radius
24. CadencePicker radio options use `rounded-md` (not `rounded-lg`)
25. CadencePicker upgrade/guidance banners use `rounded-md` (not `rounded-lg`)
26. Automation Value Block container uses `rounded-md`

### Description Text
27. Onboarding Step 2: "Describe what your business needs to track. You'll receive a structured brief with signals, analysis, and recommended actions tailored to your role."
28. Watch Create: Same text (already correct)

### Cross-Surface Consistency
29. Free user sees **identical** Automation Value Block in all three contexts (onboarding, create, edit)
30. Paid user sees **identical** outcome-first descriptions in create and edit
31. Sticky mobile bar appears in **all three** form surfaces with correct button labels
32. `rounded-md` used for **all** contained blocks in CadencePicker

### Intentional Differences Preserved
33. Onboarding success state still shows "Your first brief is on us — no credits used"
34. Watch create success state shows cadence-aware confirmation
35. Watch edit shows save banner (no success state)
36. Watch create shows watch limit indicator; onboarding and edit do not
37. Inspiration cards: expanded in onboarding, conditional in create, absent in edit
38. Title field: hidden in onboarding + create, visible with Regenerate in edit

### Accessibility
39. Automation Value Block locked options have `aria-disabled="true"`
40. Lock icons have `aria-hidden="true"` (decorative — label provides context)
41. Sticky bar buttons have visible focus rings
42. Sticky bar touch targets ≥44px
43. Sticky bar respects `prefers-reduced-motion` (no slide animation)

### Design Conformance
44. Cards use `rounded-md`, buttons use `rounded-lg`
45. Section labels: `text-xs font-semibold uppercase tracking-wider text-muted-foreground`
46. Automation Value Block: `bg-muted/30 border border-border/50 rounded-md p-4`
47. Zero banned words in all new copy
48. Nomenclature: Watch (not tracker), Brief (not digest), Signals (not developments)

---

## Changes Summary Table

| # | Change | Section | Surfaces | Why |
|---|--------|---------|----------|-----|
| 1 | Automation Value Block replaces simple upgrade banner for free tier | §4.1, §5.1 | Onboarding, Edit, CadencePicker | Automation education at decision moment (8-20% conversion vs <3% for banners) |
| 2 | Outcome-first cadence descriptions for paid tier | §4.2, §5.2 | Edit, CadencePicker | Value reinforcement at usage moments increases retention |
| 3 | Sticky mobile bottom bar added | §4.3, §5.3 | Onboarding, Edit | CTAs above fold outperform by 304%; all forms push buttons below fold on mobile |
| 4 | `rounded-lg` → `rounded-md` on CadencePicker sub-blocks | §5.4 | CadencePicker | Design system compliance (contained blocks = `rounded-md`) |
| 5 | Description text aligned | §5.5 | Onboarding | Remove redundant "Create a watch by" prefix; align with create page |

---

## Key Reusable Components

| Component | Path | Standardization Impact |
|-----------|------|----------------------|
| CadencePicker | `src/components/watch/CadencePicker.tsx` | Changes 1, 2, 4 — primary affected component |
| WatchForm | `src/components/watch/WatchForm.tsx` | No changes — already standardized |
| BriefPreview | `src/components/watch/BriefPreview.tsx` | No changes — already consistent |

## Files Affected

| File | Changes |
|------|---------|
| `src/components/watch/CadencePicker.tsx` | Automation Value Block (free), outcome-first descriptions (paid), `rounded-md` fix |
| `src/app/(app)/onboarding/FirstWatchStep.tsx` | Sticky mobile bar, updated description text |
| `src/app/(app)/watch/[id]/edit/EditWatchContent.tsx` | Sticky mobile bar |
| `src/app/(app)/watch/create/CreateWatchContent.tsx` | No changes (reference standard) |
