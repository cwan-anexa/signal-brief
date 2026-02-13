# Trackers Page Redesign: Status-Focused Executive Dashboard

**Status:** In Progress
**Date:** 2026-02-12
**Branch:** `feat/status-focused-trackers-page`

---

## Context

The trackers page (`/trackers`) currently shows tracker cards with minimal status info (title, description, cadence badge, relative time, source count). For busy executives and decision makers, the card doesn't answer the key question: **"Is this tracker doing its job?"** Users must click into each digest to understand what's happening.

The redesign follows the app's core theme: **cut through noise, reduce mental load, signal over noise**. Every pixel must earn its place. Content previews (bullet points) belong on the digest detail page, not the dashboard. The dashboard is for **status scanning and tracker management**.

---

## Schema Analysis

**No database or API changes needed.** The current schema fully supports this redesign:

- `trackers` table already has: `last_digest_id`, `last_digest_generated_at`, `unread_development_count`, `last_digest_source_count` (added in Day 1 migration with auto-update trigger)
- `automation_slots` table provides cadence (daily/weekly), absence = manual
- `profiles` table provides `subscription_tier`, `flex_credits_remaining`, `flex_credits_monthly_allowance`
- `/api/trackers/status` endpoint already returns all needed data as `TrackersPageData`
- Health status (healthy/stale/pending) is computed client-side from `last_digest_generated_at` + cadence

This is a **pure frontend/UI redesign**.

---

## Design Decisions

### Card Philosophy: Status over Content
- Per requirement 7+8: Status is what matters, NOT preview bullet points
- The card answers: Is this tracker healthy? When was it last updated? When will it update next? How many findings?
- Content drill-down happens on the existing `/digest/[id]` page

### Actions: Dropdown Menu over Inline Buttons
- Current inline "Change Schedule" + "Delete" buttons clutter the card
- Replace with a `...` dropdown menu (MoreHorizontal icon) - cleaner, executive-friendly
- Confirmation dialogs replace browser `confirm()` calls

### Summary: Compact Bar over 4-Card Grid
- Current OverviewStats (4 cards with progress bars) is visual noise for status scanning
- Replace with a single-line summary bar: `Trackers: 3/10 | Daily: 2/5 | Weekly: 1/2 | Credits: 45`

### Two Sections Retained
- "My Custom Trackers" and "Following Curated Trackers" stay separate because actions differ (delete vs unfollow, schedule change vs view-only)

---

## Redesigned Card Layout

```
+-----------------------------------------------------------+
| [●] Title                        [CadenceBadge]  [⋮]     |
| Description (1 line, truncated)                            |
+-----------------------------------------------------------+
| 🕐 Last updated: 2h ago     📄 5 developments             |
| 📅 Next: Tomorrow 6AM       🔗 12 sources                 |
+-----------------------------------------------------------+
| [ View Brief ]  or  [ Generate Now (manual only) ]         |
+-----------------------------------------------------------+
```

### Status Dot (●)
- **Green**: Healthy - has recent digest within expected cadence window
- **Amber**: Stale - digest older than expected (daily: >36h, weekly: >10 days)
- **Gray**: Pending - no digest generated yet
- Manual trackers are never "stale" (user controls timing)

### Dropdown Menu (⋮)
- **User trackers**: "Change Schedule", separator, "Delete Tracker" (destructive)
- **Curated trackers**: "Unfollow" (destructive)

### Metrics (2x2 compact grid)
- Last updated (relative time) + Development count
- Next update (scheduled time) + Source count
- If no digest: "Awaiting first digest" message

### Footer
- "View Brief" button (highlighted if unread > 0)
- "Generate Now" for manual trackers without digest (existing GenerateNowButton)

### Removed from Card
- Follower count (doesn't answer "is this doing its job?" for the dashboard user)
- Separate "Latest digest" info box (replaced by compact metrics row)

---

## Workstream Breakdown (Parallelizable)

### Workstream A: Foundation - Utilities & Primitives (no dependencies)

**Can run in parallel with Workstream B.**

| Task | File(s) | Description |
|------|---------|-------------|
| A1 | `src/components/ui/dropdown-menu.tsx` | Add shadcn DropdownMenu primitive. Run `pnpm dlx shadcn@latest add dropdown-menu` or create manually. Exports: DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator |
| A2 | `src/lib/utils/tracker-health.ts` | Create `getTrackerHealth(tracker: TrackerStatus): "healthy" \| "stale" \| "pending"`. No digest = pending; older than threshold = stale; else healthy. Thresholds: daily/curated = 36h, weekly = 240h (10 days), manual = never stale |
| A3 | `src/components/tracker/ConfirmDialog.tsx` | Create reusable confirmation dialog. Props: `open`, `onOpenChange`, `title`, `description`, `confirmLabel`, `confirmVariant` (default/destructive), `onConfirm`, `isLoading`. Uses existing shadcn Dialog primitive |
| A4 | `src/components/tracker/index.ts` | Add ConfirmDialog to barrel exports |

**Completion criteria**: All three new files created, type-check passes (`pnpm tsc --noEmit`).

---

### Workstream B: OverviewStats Summary Bar (no dependencies)

**Can run in parallel with Workstream A.**

| Task | File(s) | Description |
|------|---------|-------------|
| B1 | `src/components/tracker/OverviewStats.tsx` | Rewrite from 4-card grid to compact single-line summary bar. Single Card with horizontal flex layout. Stats separated by vertical dividers (`border-l`). Each stat: label (`text-xs text-muted-foreground`) + value (`text-sm font-semibold`). Color-coded: normal = foreground, >=80% = `text-amber-500`, at limit = `text-destructive`. Mobile: `flex-wrap` to 2x2 grid. No progress bars. Same `TrackersPageData` prop interface — no API change |

**Completion criteria**: OverviewStats renders compact bar, responsive on mobile, type-check passes.

---

### Workstream C: StatusTrackerCard Rewrite (depends on A1 + A2)

**Depends on**: Workstream A (needs DropdownMenu + getTrackerHealth).

| Task | File(s) | Description |
|------|---------|-------------|
| C1 | `src/components/tracker/StatusTrackerCard.tsx` | Complete rewrite. New interface replaces `actionSlot` with callbacks: `onChangeSchedule?`, `onDelete?`, `onUnfollow?`, `onDigestView?`. Renders: status dot (via `getTrackerHealth`), title + unread badge, cadence badge, dropdown menu (via DropdownMenu), 2x2 compact metrics grid, footer with View Brief / Generate Now. Reuses: CadenceBadge, GenerateNowButton, formatRelativeTime, formatScheduledTime |

**New StatusTrackerCard props:**
```typescript
interface StatusTrackerCardProps {
  tracker: TrackerStatus;
  variant: "user" | "curated";
  availableCredits?: number;
  onChangeSchedule?: (tracker: TrackerStatus) => void;
  onDelete?: (tracker: TrackerStatus) => void;
  onUnfollow?: (tracker: TrackerStatus) => void;
  onDigestView?: (tracker: TrackerStatus) => void;
}
```

**Completion criteria**: Card renders with all new elements, dropdown triggers callbacks, type-check passes.

---

### Workstream D: Page Integration (depends on A3 + B + C)

**Depends on**: All prior workstreams.

| Task | File(s) | Description |
|------|---------|-------------|
| D1 | `src/app/(app)/trackers/TrackersContent.tsx` | Replace `confirm()` with ConfirmDialog state: `confirmDialog: { open, type: 'delete'\|'unfollow', tracker }`. Change StatusTrackerCard from `actionSlot` prop to callback props (`onChangeSchedule`, `onDelete`, `onUnfollow`, `onDigestView`). Remove inline Button rendering for card actions. Wire ConfirmDialog for delete and unfollow with loading states. Keep existing SlotAssignmentDialog integration for schedule changes |

**Completion criteria**: Full page works end-to-end — dropdown actions trigger dialogs, schedule changes work, all analytics fire, type-check passes.

---

## Dependency Graph

```
Workstream A (primitives)  ──┐
                              ├──▶ Workstream C (card) ──┐
Workstream B (summary bar) ──┘                           ├──▶ Workstream D (page integration)
                              ───────────────────────────┘
```

**Parallel execution**: A + B run simultaneously. C starts when A completes. D starts when B + C complete.

---

## Files Summary

| Action | File | Workstream |
|--------|------|------------|
| Create | `src/components/ui/dropdown-menu.tsx` | A |
| Create | `src/lib/utils/tracker-health.ts` | A |
| Create | `src/components/tracker/ConfirmDialog.tsx` | A |
| Modify | `src/components/tracker/index.ts` | A |
| Modify | `src/components/tracker/OverviewStats.tsx` | B |
| Modify | `src/components/tracker/StatusTrackerCard.tsx` | C |
| Modify | `src/app/(app)/trackers/TrackersContent.tsx` | D |

**Unchanged**: types.ts, CadenceBadge.tsx, GenerateNowButton.tsx, SlotAssignmentDialog.tsx, TrackerSection.tsx, TrackerGrid.tsx, all API routes, formatters.ts, use-relative-time.ts, all database schema

**Tests deferred**: Will re-implement tests once UX/UI is locked down.

---

## Verification

1. **Type check**: `pnpm tsc --noEmit` - no errors
2. **Build**: `pnpm build` - successful
3. **Visual check**: Navigate to `/trackers` in dev, verify:
   - Summary bar shows compact stats with color-coded limits
   - Cards show status dot, dropdown menu, compact metrics
   - Dropdown menu actions work (schedule, delete, unfollow)
   - ConfirmDialog appears for destructive actions (not browser confirm)
   - Mobile responsive (1-col cards, summary bar wraps to 2x2)
   - "View Brief" button highlighted when unread > 0
   - "Generate Now" appears for manual trackers without digest
