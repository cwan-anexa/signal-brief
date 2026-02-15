# Watch Cadence & Automation Design

**Version:** 1.0
**Date:** 2026-02-14
**Status:** Ready for Implementation
**References:** [implementation-plan-tier-system.md](implementation-plan-tier-system.md), [core-design-philosophy.md](core-design-philosophy.md)

---

## Context: Automation as Core Paid Value

Automation slots are the primary conversion lever. Free users get ZERO automation — every brief costs credits (~8 per generation from 40 lifetime). Paid users get scheduled generation that runs without credit cost.

### Tier Limits

| Tier | Daily Slots | Weekly Slots | Manual | Credits |
|------|------------|-------------|--------|---------|
| **Free** | 0 | 0 | Yes | 40 lifetime |
| **Starter** | 1 | 4 | Yes | 300/month |
| **Pro** | 5 | 20 | Yes | 1,500/month |
| **Business** | 15 | 85 | Yes | 5,000/month |

### Current State

- `POST /api/trackers` creates with `generation_cadence: null` (always manual)
- `POST /api/trackers/[id]/schedule` is a separate call to assign slots
- `SlotAssignmentDialog` component exists (accessible from card dropdown "Change Schedule")
- **Creation and scheduling are decoupled** — user creates watch, then must separately discover "Change Schedule" in dropdown

---

## Design Decision: Inline Cadence Picker

**For all watch creation contexts** (onboarding, regular create, edit), the cadence picker appears inline in the form.

### Why Inline?

1. **One-flow completion** — User defines "what to watch" + "how often" in a single form. No need to create, then hunt for "Change Schedule" in a dropdown.
2. **Tier education** — Free users see what automation looks like (conversion lever). Paid users get immediate setup.
3. **Reduces post-creation drop-off** — If cadence is separate, many users never set it. The watch sits on "manual" and generates zero value. Inline cadence ensures intentional scheduling.
4. **Consistent mental model** — The cadence picker appears in ALL three contexts (onboarding, regular create, edit). Only the available options change based on tier/slots.

---

## Cadence Picker Placement

**In watch forms:** Below Context fields (Industry, Actions for, Geographic focus), above Brief Preview.

**Visual grouping:** "BRIEF SCHEDULE" section label.

---

## Cadence Picker — Tier-Aware Scenarios

The cadence picker renders differently based on user tier and slot availability. **Five distinct states:**

### Scenario 1: Free User (0 daily, 0 weekly slots)

All automation options are disabled. Manual is pre-selected and locked. Upgrade CTA is prominent.

```
+------------------------------------------------------------+
| BRIEF SCHEDULE                                              |
|                                                             |
|  ○ Daily    All daily slots require a paid plan      [🔒]  |
|  ○ Weekly   All weekly slots require a paid plan     [🔒]  |
|  ● Manual   Generate on demand (uses Flex Credits)          |
|                                                             |
|  ┌──────────────────────────────────────────────────────┐  |
|  │ 🚀 Upgrade to Starter for 1 daily + 4 weekly        │  |
|  │    automatic briefings.            [See Plans →]     │  |
|  └──────────────────────────────────────────────────────┘  |
+------------------------------------------------------------+
```

**Specs:**
- Disabled options: `opacity-50 cursor-not-allowed`
- Lock icon: `text-muted-foreground`
- Upgrade banner: `bg-accent/5 border border-accent/20 rounded-lg p-3`
- "See Plans →" links to `/pricing`
- Manual is pre-selected and cannot be deselected

**Context-specific notes:**
- **Onboarding:** This is the ONLY state shown (all users are free tier)
- **Regular create/edit:** Free users see this state with upgrade CTA

### Scenario 2: Paid User — Slots Available

User has available daily AND weekly slots. All options are selectable.

```
+------------------------------------------------------------+
| BRIEF SCHEDULE                                              |
|                                                             |
|  ○ Daily    Every morning at 6 AM       (1 of 5 used)     |
|  ○ Weekly   Every Monday at 6 AM        (3 of 20 used)    |
|  ● Manual   Generate on demand (uses Flex Credits)          |
+------------------------------------------------------------+
```

**Specs:**
- Radio group with three options
- Slot usage shown as `text-xs text-muted-foreground`
- Default selection: `manual` (user must opt-in to automation)
- No upgrade banner (slots available)

### Scenario 3: Paid User — Daily Slots Full, Weekly Available

Daily is disabled with contextual guidance. Weekly and manual are available.

```
+------------------------------------------------------------+
| BRIEF SCHEDULE                                              |
|                                                             |
|  ○ Daily    All daily slots in use (5 of 5)         [🔒]  |
|  ○ Weekly   Every Monday at 6 AM        (3 of 20 used)    |
|  ● Manual   Generate on demand (uses Flex Credits)          |
|                                                             |
|  ┌──────────────────────────────────────────────────────┐  |
|  │ 💡 All daily slots are in use. Choose weekly for     │  |
|  │    automatic briefings, or free up a daily slot      │  |
|  │    from an existing watch.          [Manage Watches]  │  |
|  └──────────────────────────────────────────────────────┘  |
+------------------------------------------------------------+
```

**Specs:**
- Daily option: `opacity-50 cursor-not-allowed` with "(X of X)" in `text-destructive`
- Contextual banner: `bg-muted border border-border rounded-lg p-3`
- "Manage Watches" links to `/trackers` (user can change cadence on existing watches to free a slot)
- Does NOT immediately push upgrade — user may prefer to redistribute slots

### Scenario 4: Paid User — All Slots Full (Daily + Weekly)

Both automation options are disabled. Only manual is available. Two CTAs: redistribute or upgrade.

```
+------------------------------------------------------------+
| BRIEF SCHEDULE                                              |
|                                                             |
|  ○ Daily    All daily slots in use (5 of 5)         [🔒]  |
|  ○ Weekly   All weekly slots in use (20 of 20)      [🔒]  |
|  ● Manual   Generate on demand (uses Flex Credits)          |
|                                                             |
|  ┌──────────────────────────────────────────────────────┐  |
|  │ All automation slots are in use.                     │  |
|  │                                                      │  |
|  │ • Free up a slot from an existing watch              │  |
|  │   [Manage Watches]                                   │  |
|  │ • Upgrade for more slots                             │  |
|  │   [See Plans →]                                      │  |
|  └──────────────────────────────────────────────────────┘  |
+------------------------------------------------------------+
```

**Specs:**
- Both Daily and Weekly: `opacity-50 cursor-not-allowed`
- Contextual banner: `bg-muted border border-border rounded-lg p-3`
- Two action options (redistribute vs. upgrade) — user decides
- "Manage Watches" → `/trackers`, "See Plans →" → `/pricing`

### Scenario 5: Paid User — At Top Tier (Business), All Slots Full

Same as Scenario 4 but without "Upgrade" option (already at highest tier). Only redistribution.

```
+------------------------------------------------------------+
| BRIEF SCHEDULE                                              |
|                                                             |
|  ○ Daily    All daily slots in use (15 of 15)       [🔒]  |
|  ○ Weekly   All weekly slots in use (85 of 85)      [🔒]  |
|  ● Manual   Generate on demand (uses Flex Credits)          |
|                                                             |
|  ┌──────────────────────────────────────────────────────┐  |
|  │ 💡 All automation slots are in use. Free up a slot   │  |
|  │    from an existing watch.          [Manage Watches]  │  |
|  └──────────────────────────────────────────────────────┘  |
+------------------------------------------------------------+
```

---

## CadencePicker Component

### Interface

```typescript
// src/components/watch/CadencePicker.tsx
interface CadencePickerProps {
  value: "daily" | "weekly" | "manual";
  onChange: (cadence: "daily" | "weekly" | "manual") => void;
  tierContext: {
    tier: SubscriptionTier;
    dailySlotsUsed: number;
    dailySlotsMax: number;
    weeklySlotsUsed: number;
    weeklySlotsMax: number;
  };
}
```

### Styling Specs

- Container: `space-y-3`
- Section label: `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2` — "BRIEF SCHEDULE"
- Radio options: `w-full rounded-lg border p-3 text-left transition-colors` (reuses SlotAssignmentDialog styling)
- Selected: `border-primary bg-primary/5`
- Available: `border-border hover:border-primary/50 cursor-pointer`
- Disabled: `border-border opacity-50 cursor-not-allowed`
- Slot count: `text-xs text-muted-foreground` (or `text-destructive` when full)
- Contextual banner: `bg-muted/50 border border-border/50 rounded-lg p-3 text-sm`

---

## API Changes — Cadence During Creation

### Current Flow (Two API Calls)

1. `POST /api/trackers` creates tracker with `generation_cadence: null`
2. `POST /api/trackers/[id]/schedule` assigns slot (separate call)

### New Flow (Atomic Creation + Slot Assignment)

**Extend POST /api/trackers** to accept optional `cadence` field:

```typescript
// POST /api/trackers
// Body: {
//   title, description, settings, template_type,
//   cadence?: "daily" | "weekly" | "manual"
// }

// If cadence is "daily" or "weekly":
//   1. Create tracker
//   2. Validate slot availability (same logic as schedule endpoint)
//   3. Create automation_slot record
//   4. Return tracker + slot
//
// If cadence is "manual" or omitted:
//   1. Create tracker (no slot)
```

**Why atomic?** Cleaner than requiring two sequential API calls (create → schedule). The creation endpoint already validates tier limits for tracker count — extending it to validate slot limits is consistent.

**Rollback safety:** If slot assignment fails after tracker creation, the tracker still exists with `manual` cadence. User can retry slot assignment from the dashboard. No orphaned state.

---

## Onboarding-Specific: First Brief Free

### Context

During onboarding, 100% of users are free tier. The first brief is the "aha moment." Charging 8/40 lifetime credits (20% of total!) on the first interaction is punitive.

### Implementation

**Database:**
- Add `first_brief_used` boolean to `profiles` table (default `false`)
- When onboarding creates a watch, the generation pipeline checks `profiles.first_brief_used`
- If `false`: generate without deducting credits, then set `first_brief_used = true`
- If `true`: deduct credits normally

**Why on profiles, not trackers:**
- Prevents abuse: user can't delete watch and recreate to get infinite free briefs
- One free brief per account, not per watch
- Simple boolean check, no complex state management

**Edge case:** User creates watch during onboarding but never generates the free brief, then upgrades to paid. The `first_brief_used` flag is irrelevant for paid users with automation slots (automated briefs don't consume credits). The flag only matters for manual generation credit deduction.

### Success State Messaging

**Updated onboarding success state:**

```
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
```

**Changes from generic success state:**
- Replaced "Your first brief will arrive by tomorrow 6 AM" (implies automation, which free users don't have)
- New copy: "Your first brief is on us — no credits used." + "Generate it now from your dashboard."
- This is honest (manual generation required), generous (free first brief), and action-oriented (tells them what to do next)

---

## Dropdown Menu Update

Since cadence is now available in the edit page, the dropdown menu simplifies:

```
Dropdown menu (user watches):
  - Edit Watch          (opens /watch/[id]/edit with cadence picker)
  - ───────────────
  - Delete Watch (destructive)
```

**"Change Schedule" is removed** as a separate dropdown item — it's now part of "Edit Watch." This reduces dropdown complexity and consolidates all watch configuration into one place.

**Exception:** Keep `SlotAssignmentDialog` as a reusable component for quick cadence changes from the card directly (e.g., a click on the cadence badge could open the dialog). But the dropdown no longer needs a separate "Change Schedule" entry.

---

## Files Involved

| File | Purpose |
|------|---------|
| `src/components/watch/CadencePicker.tsx` | Tier-aware cadence selector (5 scenarios) |
| `src/app/api/trackers/route.ts` | Extend POST to accept `cadence` parameter, create slot atomically |
| `src/app/api/trackers/[id]/schedule/route.ts` | Keep as-is for standalone cadence changes |
| `src/components/tracker/StatusTrackerCard.tsx` | Remove "Change Schedule" from dropdown (now in Edit) |
| `src/lib/tier/limits.ts` | Reuse existing slot validation logic |
| `supabase/migrations/XXX_profiles_first_brief.sql` | Add `first_brief_used` boolean to profiles |

---

## Verification Checklist

### Onboarding Context
1. Cadence picker shown during onboarding with Daily/Weekly grayed out (free tier)
2. Manual pre-selected and locked (cannot be deselected)
3. Upgrade CTA visible: "Upgrade to Starter for 1 daily + 4 weekly automatic briefings. [See Plans →]"
4. "See Plans →" links to `/pricing`
5. Success state shows "Your first brief is on us — no credits used"
6. Success state shows "Generate it now from your dashboard" (action-oriented)

### First Brief Free
7. First manual generation for onboarding watch does NOT deduct credits
8. `profiles.first_brief_used` flag set to `true` after first free generation
9. Subsequent manual generations deduct credits normally (~8 credits)
10. Delete-and-recreate does NOT reset the free brief (flag is per-account, not per-tracker)

### Regular Watch Creation (Post-Onboarding)
11. Cadence picker appears inline in watch creation form (below Context fields, above Brief Preview)
12. **Free user:** Daily and Weekly disabled with lock icons. Manual pre-selected. Upgrade banner: "Upgrade to Starter for 1 daily + 4 weekly automatic briefings. [See Plans →]"
13. **Paid user, slots available:** All three options selectable. Slot usage shown as "(X of Y used)". Default: manual.
14. **Paid user, daily full / weekly available:** Daily disabled with "(X of X)" in red. Weekly and manual available. Banner: "All daily slots are in use. Choose weekly or free up a daily slot. [Manage Watches]"
15. **Paid user, all slots full:** Daily and weekly disabled. Manual only. Banner: two options — "Free up a slot [Manage Watches]" + "Upgrade for more slots [See Plans →]"
16. **Business tier, all slots full:** Same as above but no upgrade option (already top tier). Only "Free up a slot [Manage Watches]"

### API Integration
17. POST /api/trackers accepts optional `cadence` field
18. If cadence is "daily" or "weekly", creates tracker + automation_slot atomically
19. If slot validation fails, tracker still created as manual (graceful fallback)
20. Slot validation uses same logic as POST /api/trackers/[id]/schedule
21. Response includes both tracker and slot data (if slot created)

### Watch Editing
22. Edit page includes cadence picker with same tier-aware scenarios
23. Cadence picker shows current slot assignment (daily/weekly/manual)
24. Changing cadence on save calls PATCH with new cadence
25. Backend handles slot reassignment atomically (remove old, create new)

### Dropdown Menu
26. StatusTrackerCard dropdown for user watches shows: Edit Watch, separator, Delete Watch
27. "Change Schedule" is NOT present as a separate menu item
28. Edit Watch navigation works correctly (/watch/[id]/edit)

### Tier Enforcement
29. Free users cannot select daily or weekly (options disabled)
30. Paid users with full daily slots cannot select daily (option disabled)
31. Paid users with full weekly slots cannot select weekly (option disabled)
32. Slot counts are accurate (matches current usage from API)
33. Business tier users at max capacity see redistribution guidance only (no upgrade CTA)

### Visual & Accessibility
34. Lock icon visible on disabled options
35. Slot count color: `text-muted-foreground` when available, `text-destructive` when full
36. Contextual banners have correct background colors (accent for upgrade, muted for guidance)
37. Radio group has proper ARIA roles
38. Disabled options have `aria-disabled="true"`
39. Links in banners are keyboard accessible
