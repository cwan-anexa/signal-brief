# Watch Editing Design

**Version:** 1.0
**Date:** 2026-02-14
**Status:** Ready for Implementation
**References:** [onboarding-page-design.md](onboarding-page-design.md), [core-design-philosophy.md](core-design-philosophy.md), [design-theme.md](design-theme.md)

---

## Context

After onboarding introduces the enriched 5-field watch model, users need a way to modify their watches post-creation. Currently:
- **PATCH /api/trackers/[id]** exists but has no UI
- Only actions available: Change Schedule (dropdown), Delete (dropdown)
- **No way to change what a watch monitors** after creation

The enriched watch has 5 fields (watchFor, whyItMatters, industry, actionsFor, geographicFocus) + title + cadence. This requires a full-featured edit experience.

---

## Design Decision: Dedicated Edit Page

### Where Should Editing Happen?

| Approach | Pros | Cons |
|----------|------|------|
| **Dedicated page** (`/watch/[id]/edit`) | Full space for 5 fields + title + cadence + brief preview, consistent with onboarding | Navigation away from dashboard, heavier UX for small edits |
| **Modal/dialog** | Quick, stays in context of dashboard | 5 fields + title + brief preview is too much for a modal. Modals should be ≤3 fields (NN/g 2020). |
| **Inline expansion** on card | Fastest for small tweaks | Card grid layout breaks with expanded forms. Visual noise. |

**Recommendation: Dedicated page** — `/watch/[id]/edit`

The enriched watch matches onboarding form complexity. A dedicated page gives proper space and reuses the same `WatchForm` component.

---

## Edit Page Layout

```
+------------------------------------------------------------------+
| ← Back to My Watches                                              |
+==================================================================+
|                                                                   |
|  EDIT WATCH                                                       |
|                                                                   |
|  +------------------------------------------------------------+  |
|  |  Watch name                                                 |  |
|  |  [US Bank AI Advisory Disruption          ]  [↻ Regenerate] |  |
|  |                                                             |  |
|  |  What to watch for *                                        |  |
|  |  [Track when major banks announce AI products...]           |  |
|  |  145/200                                                    |  |
|  |                                                             |  |
|  |  Why it matters to you *                                    |  |
|  |  [Advisory revenue is 40% of our business...]               |  |
|  |  78/200                                                     |  |
|  |                                                             |  |
|  |  +─ Context ──────────────────────────────────────────+    |  |
|  |  | Industry [Finance v]  Actions for [CFO v]          |    |  |
|  |  | Geographic focus [United States v]                  |    |  |
|  |  +────────────────────────────────────────────────────+    |  |
|  |                                                             |  |
|  |  BRIEF SCHEDULE                                             |  |
|  |  ● Daily   Every morning at 6 AM      (1 of 5 used)       |  |
|  |  ○ Weekly  Every Monday at 6 AM       (3 of 20 used)      |  |
|  |  ○ Manual  Generate on demand                               |  |
|  +------------------------------------------------------------+  |
|                                                                   |
|  ┌─ BRIEF PREVIEW ───────────────────────────────────────────┐   |
|  │  Updated preview reflecting your changes                  │   |
|  └───────────────────────────────────────────────────────────┘   |
|                                                                   |
|  [Cancel]                                    [Save Changes]       |
|                                                                   |
+------------------------------------------------------------------+
```

---

## Key Design Decisions

### 1. Reuse WatchForm Component

Extract shared component from onboarding: `src/components/watch/WatchForm.tsx`

**Interface:**
```typescript
interface WatchFormProps {
  mode: "create" | "edit" | "onboarding";
  initialValues?: {
    title?: string;
    watchFor?: string;
    whyItMatters?: string;
    industry?: string;
    actionsFor?: string;
    geographicFocus?: string;
    cadence?: "daily" | "weekly" | "manual";
  };
  profileDefaults?: {
    industry?: string;
    role?: string;
    primaryMarket?: string;
  };
  tierContext?: {
    tier: SubscriptionTier;
    dailySlotsUsed: number;
    dailySlotsMax: number;
    weeklySlotsUsed: number;
    weeklySlotsMax: number;
    creditsRemaining: number;
  };
  onSubmit: (data: WatchFormData) => Promise<void>;
  submitLabel: string;
  showTitleField: boolean; // false for onboarding, true for edit
  showBriefPreview: boolean;
  showCadencePicker: boolean;
}
```

**Edit mode specifics:**
- `showTitleField = true` — editable text input at the top
- All fields pre-fill from `initialValues` (existing watch data)
- `submitLabel = "Save Changes"`
- `showCadencePicker = true` — cadence picker shows current slot assignment

### 2. Title Field (AI-Assisted)

The title already exists. Show it as an **editable text input** with a "Regenerate" button.

**Layout:**
```
Watch name
[US Bank AI Advisory Disruption                    ]  [↻ Regenerate]
```

**Behavior:**
- Text input: User can directly edit the title
- Regenerate button: Re-runs AI title generation from current field values (watchFor + industry + geographicFocus)
- On regenerate: Show loading state, call title generation API, replace input value
- This respects user edits while offering AI assistance

**Specs:**
- Input: `rounded-md border border-input bg-transparent px-3 py-2 text-sm`
- Regenerate button: `Button variant="outline" size="sm"` with RotateCw icon
- Icon: `h-4 w-4`

### 3. Brief Preview (Live Updates)

Same behavior as onboarding. As user edits fields, the preview reflects changes immediately using template interpolation (zero AI cost).

**Purpose:** Teaches users that richer descriptions = richer briefs.

### 4. Save Behavior

"Save Changes" calls `PATCH /api/trackers/[id]` with:
- All 5 enriched fields (watchFor, whyItMatters, industry, actionsFor, geographicFocus)
- Updated title (if changed)
- Updated cadence (if changed) — backend handles slot reassignment atomically

**Post-save:**
- Show subtle banner: "Changes saved. Your next brief will reflect these updates."
- Don't auto-regenerate immediately (costs credits, may not be desired)
- User can manually trigger generation from dashboard

### 5. Entry Point: Dropdown Menu

Add "Edit Watch" to the StatusTrackerCard dropdown menu (for user-owned watches only, not curated).

**Updated dropdown:**
```
Dropdown menu (user watches):
  - Edit Watch          ← NEW (opens /watch/[id]/edit)
  - ───────────────
  - Delete Watch (destructive)
```

**Note:** "Change Schedule" is removed as a separate dropdown item — it's now part of "Edit Watch." This consolidates all watch configuration into one place.

---

## Legacy Watch Migration (Progressive Enhancement)

Watches created before the enriched model have:
- `title` = topic keyword (e.g., "Artificial Intelligence")
- `description` = null
- `settings` = `{ topics: ["artificial intelligence"], locale: {...}, timeframe: "24h" }`

**When user opens Edit for a legacy watch:**
- **watchFor** pre-fills from `settings.topics[0]` or `title` (best available)
- **whyItMatters** is empty (user can fill in)
- **Industry, actionsFor, geographicFocus** pre-fill from profile if available, otherwise empty
- **Title** stays as-is (user can edit or regenerate)
- **Cadence** shows current slot assignment (or manual if none)

**No automatic migration** — watches upgrade to the enriched model when the user edits them. This is progressive enhancement, not a forced migration.

---

## Files Involved

| File | Purpose |
|------|---------|
| `src/components/watch/WatchForm.tsx` | Shared enriched 5-field form (extracted from onboarding) |
| `src/app/(app)/watch/[id]/edit/page.tsx` | Edit page: server component, fetch watch + profile, render form |
| `src/app/(app)/watch/[id]/edit/EditWatchContent.tsx` | Client component: form state, submit handler, brief preview |
| `src/components/tracker/StatusTrackerCard.tsx` | Add "Edit Watch" to dropdown menu |
| `src/app/(app)/trackers/TrackersContent.tsx` | Wire "Edit Watch" navigation |

---

## Verification Checklist

### Navigation
1. "Edit Watch" from StatusTrackerCard dropdown navigates to `/watch/[id]/edit`
2. "Back to My Watches" returns to `/trackers`
3. Unauthenticated access to edit page redirects to `/login`
4. Editing a watch user doesn't own returns 403

### Form Pre-Fill
5. Edit page pre-fills all 5 enriched fields from existing watch data
6. Legacy watches (topic-only) pre-fill watchFor from `settings.topics[0]`
7. Legacy watches show empty whyItMatters (user can fill in)
8. Context fields pre-fill from profile if legacy watch has no values
9. Title shows current value in editable text input
10. Cadence picker shows current slot assignment (daily/weekly/manual)

### Title Regeneration
11. "Regenerate" button visible next to title input
12. Click "Regenerate" → shows loading state (RotateCw spinning)
13. AI generates new title from current watchFor + industry + geographicFocus
14. New title replaces input value (user can still edit)
15. If AI generation fails, show error toast, keep existing title

### Brief Preview
16. Brief Preview updates live as user edits fields
17. Preview uses template interpolation (no AI calls, instant updates)
18. Preview shows all 4 BLUF sections with field values

### Save Flow
19. "Save Changes" calls PATCH /api/trackers/[id] with enriched settings + cadence
20. If cadence changed, backend handles slot reassignment atomically
21. Post-save banner appears: "Changes saved. Your next brief will reflect these updates."
22. Banner auto-dismisses after 5 seconds
23. Form stays on edit page (doesn't redirect) — user can make additional changes

### Cancel Flow
24. "Cancel" button returns to `/trackers` without saving changes
25. No confirmation dialog (unsaved changes are lost) — acceptable for consistency with other forms

### Mobile Responsive
26. Edit page on 375px: all fields stack single-column
27. Title input + Regenerate button: stack on mobile (`flex-col gap-2`)
28. Buttons: stack vertically on mobile (Cancel on bottom, Save on top per Fitts's Law)

### Accessibility
29. Title input has associated `<label>`
30. "Regenerate" button has `aria-label="Regenerate title from watch description"`
31. Form has proper semantic structure (`<form>` element)
32. Tab order: Title → Regenerate → watchFor → whyItMatters → Context fields → Cadence → Save/Cancel

### Cadence Integration
33. Cadence picker shows tier-aware states (same as watch creation)
34. Free users see Daily/Weekly grayed out with upgrade CTA
35. Paid users with full slots see guidance to redistribute or upgrade
36. Cadence change on save creates/removes automation_slot records correctly
