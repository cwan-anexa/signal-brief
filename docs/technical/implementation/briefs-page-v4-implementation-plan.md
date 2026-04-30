# Briefs Page V4 — Engineering Implementation Plan

**Design doc:** [`docs/design/ux/watches-design-v4.md`](../../design/ux/watches-design-v4.md)
**Supersedes:** v1 Tracker page (shipped), v2 WatchesHeader redesign (shipped), v3 "Automation-Forward Status Dashboard" (design doc only — never implemented; pre-dated v3.1 pivot)
**Driven by:** v3.1 design sprint — [`docs/design/ux/v3.1-design-plans-index.md`](../../design/ux/v3.1-design-plans-index.md) P0 #1
**Date:** 2026-04-22
**Priority:** P0 (launch-blocking — home surface for existing users; current page contradicts v3.1 artifact-first positioning)

---

## 1. Implementation Overview

**Summary:** Restructure `/briefs` from config-card grid to artifact-first two-zone layout. **Zone 1** ("This week's briefs") surfaces delivered-brief rows for the current ISO week with Read/Export affordances. **Zone 2** ("Your briefs pipeline") keeps the existing card grid, repositioned as configuration/status (drop CadenceBadge, replace hour-based timer with day-of-week name). **Archive** section below Zone 2 exposes past weeks grouped by ISO week, tier-gated by history caps. **Header** softens slot-usage framing from quota-anxiety ("3 of 5") to autopilot value ("X weekly briefs on autopilot · unlimited configs"), escalating to a fraction only at ≥80% cap. Mobile collapses to a tab strip ("This week" default / "Manage briefs" / "Archive").

**Critical route correction vs design plan:**

- Design doc says the URL is `/trackers`. **Actual URL is `/briefs`** — the rename already shipped. The design doc's "URL retained internally" note is out of date.
- Component directory is `src/components/brief-config/`, not `src/components/tracker/` as design says. Prior v2 work already moved files.
- `BriefConfigCard.tsx` (actual name) = `StatusTrackerCard` / `StatusBriefCard` in design. Card is already "Brief"-named; just needs behavioral updates.
- `BriefConfigSection.tsx` + `BriefConfigGrid.tsx` already exist; will be composed under a new "Your briefs pipeline" semantic wrapper.
- All component paths in this plan use the actual codebase paths, not the design doc's stale paths.

**Strategic context (per 2026-04-22 product decisions, inherited):**

- **NO JTBD picker anywhere on this page** — verification asserts absence.
- **NO profile demographic reads** — header strips any industry/role plumbing; header props derive from tier + slot counts only.
- **Daily cadence retired** — CadenceBadge render path removed; "Daily" text stripped from any label.

**Key technical challenges:**

- **Zone 1 data source**: `briefs.last_brief_delivery_*` denormalized columns (existing) are sufficient for the single-most-recent delivery row per brief — but Zone 1 needs **all deliveries this week**, which may include multiple per brief in edge cases (manual generation + scheduled). Solution: new repo method `findDeliveredThisWeekByUser(userId)` queries the `digests` / brief-deliveries table directly, joined with brief config for title.
- **Archive data source**: new repo method `findArchivedDeliveriesByUser(userId, { weeks, offsetWeeks })` — paginated 4 weeks at a time, respecting tier history caps.
- **Index likely missing** on `(brief_id, created_at DESC)` for the `digests` table — surface as T1 schema check.
- **`computeNextScheduledTime(cadence)`** already exists (`src/lib/scheduling/`) — update or replace with `computeNextDeliveryDayLabel(delivery_day_of_week, delivery_time_slot)` that returns "Monday" / "Mon Apr 29" / "Generate anytime · 8 credits".
- **Client-side state for current week's date**: needs to handle timezone consistently (user's TZ). Use `Intl.DateTimeFormat` + `luxon`/`date-fns` ISO week utilities.
- **Mobile tab-state persistence** via URL hash (`#this-week` / `#manage` / `#archive`) per design §8.

**Dependencies (inherited; do not duplicate):**

- **Onboarding v2 T1**: schema `briefs.delivery_day_of_week`, `briefs.delivery_time_slot`, `briefs.is_scheduled` + index. Briefs page v4 reads these for the "Next delivery Monday" label.
- **Create Brief v2 + Edit Brief v2**: shared components available (`ScheduleToggle`, `ManualModeNotice`, `PauseResumeButton`, `StatusPill`) — Zone 2 cards can use `StatusPill` for active/paused state.
- **Pricing page plan**: `src/lib/tiers.ts` as tier source of truth (the new `TIERS` constant from Pricing T1) drives slot caps and history caps. Prefer `import { TIERS } from "@/lib/tiers"` directly. The `TIER_LIMITS` back-compat alias re-exported from `tiers.ts` remains valid until Pricing T2 sweeps callers; do not rely on the legacy `src/lib/tier/limits.ts` path.

---

## 2. Architecture & Data Model

### Database Changes

**No new columns.** All schema delta inherited from Onboarding v2 T1.

**Potential new index (verify during T1):**

```sql
-- Archive query performance: briefs from a specific user ordered by recency
CREATE INDEX IF NOT EXISTS idx_digests_brief_created
  ON digests (brief_id, created_at DESC);
```

- Without this, archive queries degrade to sequential scan filtering on `brief_id` then sort by `created_at`.
- Verify via `\di digests*` on local Supabase first; if an equivalent index exists (possibly `(brief_id, generated_at DESC)` or similar), no migration needed.
- Migration is additive + non-blocking if created.

**No changes to `briefs` denormalized columns.** `last_brief_delivery_*` stays populated by the delivery pipeline (existing behavior).

### API Changes

**Modified endpoint: `GET /api/briefs/status`**

Current response shape: `BriefsPageData` with `user_briefs`, `followed_briefs`, `tier_limits`, etc.

v4 additions:

```ts
interface BriefsPageData {
  // Existing:
  user_briefs: BriefStatus[];
  followed_briefs: BriefStatus[];
  tier_limits: TierLimits;
  subscription_tier: string;
  user_id: string;
  daily_slots_used: number;
  weekly_slots_used: number;

  // NEW in v4:
  this_week_briefs: DeliveredBriefRow[];
  archive: {
    weeks: WeekGroup[]; // Last 4 weeks pre-populated
    hasMore: boolean; // Pagination hint
    historyLimitDays: number; // Tier-derived cap (14/90/365/730)
  };
}

interface DeliveredBriefRow {
  delivery_id: string; // digest row id (used for /brief/{id} link)
  brief_config_id: string; // brief config id (for traceability)
  brief_config_title: string;
  delivered_at: string; // ISO timestamp
  iso_week: string; // e.g. "2026-W17"
  summary: string; // 1-line summary (from digest.executive_summary.headline or digest.summary field)
}

interface WeekGroup {
  iso_week: string; // "2026-W16"
  week_start: string; // ISO date "2026-04-15"
  week_label: string; // "Week of April 15, 2026" — computed server-side
  deliveries: DeliveredBriefRow[];
}
```

**Behavior:**

- Single endpoint returns everything needed to render Zones 1/2/Archive on first paint — no client-side waterfall.
- Archive defaults to **last 4 weeks** past current week.
- Pagination via separate endpoint (T3 below).

**New endpoint: `GET /api/briefs/archive?offsetWeeks=N&limitWeeks=4`**

Returns next page of archived weeks. Used when user clicks "Load older weeks…" in Archive section.

Response: `{ success: true, data: { weeks: WeekGroup[], hasMore: boolean } }`

Server-side respects tier history caps — if `offsetWeeks` exceeds the tier limit, returns empty + `hasMore=false` with `upgrade_hint: true`.

**No other endpoints changed.** Existing actions (Generate Now, Delete Brief, Unfollow Brief, Regenerate Title) all reuse current endpoints.

### Component Hierarchy

**Rename + refactor:**

| Current path                                    | v4 path                                        | Reason                                                                              |
| ----------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------- |
| `src/components/brief-config/WatchesHeader.tsx` | `src/components/brief-config/BriefsHeader.tsx` | Nomenclature + softer copy contract. Rename file + exported function + all imports. |

**Net-new components (in `src/components/brief-config/` for consistency with existing):**

| Component               | File                                                    | Purpose                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ThisWeekFeed`          | `src/components/brief-config/ThisWeekFeed.tsx`          | Zone 1 section wrapper — renders list of `BriefRow` components or empty state                                                                                       |
| `BriefRow`              | `src/components/brief-config/BriefRow.tsx`              | Single delivered-brief row: title + week stamp + 1-line summary + [Read →] + [Export ⌄]                                                                             |
| `BriefsPipelineSection` | `src/components/brief-config/BriefsPipelineSection.tsx` | Zone 2 semantic wrapper — wraps existing `BriefConfigSection` + `BriefConfigGrid` with v4 copy ("Your briefs pipeline" / "Configure, pause, or generate manually.") |
| `BriefsArchive`         | `src/components/brief-config/BriefsArchive.tsx`         | Archive section wrapper — renders week groups, load-more button, tier-cap upgrade hint                                                                              |
| `ArchiveWeekGroup`      | `src/components/brief-config/ArchiveWeekGroup.tsx`      | Single collapsible week group with delivered-brief rows                                                                                                             |
| `MobileTabStrip`        | `src/components/brief-config/MobileTabStrip.tsx`        | Mobile-only tab strip: This week / Manage briefs / Archive — URL-hash-synced                                                                                        |
| `ExportDropdown`        | `src/components/brief-config/ExportDropdown.tsx`        | Tier-gated PDF/Markdown/CSV export dropdown used in `BriefRow` + `ArchiveWeekGroup` rows (reusable)                                                                 |

**Modified components:**

| Component                                   | File                                                | Changes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `BriefConfigCard.tsx`                       | `src/components/brief-config/BriefConfigCard.tsx`   | **Drop `<CadenceBadge />` render** (lines ~115-118 in current code). **Replace timer text**: `formatScheduledTime(next_scheduled_at)` → new `formatNextDeliveryLabel(brief.delivery_day_of_week, brief.delivery_time_slot, brief.is_scheduled)` returning "Next delivery Monday" / "Generate anytime · 8 credits". Collapse 2×2 metric grid to 2-row layout (per design §5.4). **Keep unread badge, status dot, dropdown menu**. Add `<StatusPill isActive={brief.is_active} />` next to title for Paused state (per design §2.1 contract). Drop "Updated daily/weekly" curated fallback branch. |
| `BriefsContent.tsx`                         | `src/app/(app)/briefs/BriefsContent.tsx`            | Compose `BriefsHeader` (renamed) + `ThisWeekFeed` (new) + `BriefsPipelineSection` (new wrapper around existing grid) + `BriefsArchive` (new) + existing followed-briefs section. Fetch `this_week_briefs` + `archive` from extended `/api/briefs/status`. Pass `autopilotCount = data.weekly_slots_used` to header. Handle mobile tab state via URL hash.                                                                                                                                                                                                                                        |
| `BriefsHeader` (renamed from WatchesHeader) | `src/components/brief-config/BriefsHeader.tsx`      | Replace props: drop `dailyAutomationCount` (daily retired); add `autopilotCount` (= weekly_slots_used); rename `userTrackersCount` → `briefConfigCount` (still used for "+ Create" disabled state if at max). Replace copy per design §5.1: default "{n} weekly briefs on autopilot · unlimited configs"; escalated "{n} of {cap} weekly briefs on autopilot · unlimited configs"; Free "Manual generation · 8 credits per brief"; at-cap "{cap} of {cap} weekly briefs on autopilot — ⚠ Cap reached". Drop the v2 subtitle paragraph "Monitors your topics…".                                   |
| `formatScheduledTime`                       | `src/lib/utils/formatters.ts`                       | **Add** a new sibling `formatNextDeliveryLabel(dayOfWeek, timeSlot, isScheduled)` — returns "Next delivery Monday" / "Next delivery Mon Apr 29" (when multiple briefs share the same day) / "Generate anytime · 8 credits" (when `!isScheduled`). Keep `formatScheduledTime` for back-compat if still used elsewhere, but mark for removal after this plan + create-brief-v2 + edit-brief-v2 all land.                                                                                                                                                                                           |
| `computeNextScheduledTime`                  | `src/lib/scheduling/compute-next-scheduled-time.ts` | **Deprecate** — v4 label derives from brief row's `delivery_day_of_week` directly, not a computed timestamp. Callers (currently `src/app/api/briefs/status/route.ts`) migrate to the new label helper.                                                                                                                                                                                                                                                                                                                                                                                           |
| `/api/briefs/status` route                  | `src/app/api/briefs/status/route.ts`                | Add `this_week_briefs` + `archive` to response. New helper `loadThisWeekAndArchive(supabase, userId, tier)`. Drop `computeNextScheduledTime` call site (the label is now client-side from brief row data).                                                                                                                                                                                                                                                                                                                                                                                       |
| `BriefStatus` type                          | `src/app/(app)/briefs/types.ts`                     | Add `delivery_day_of_week`, `delivery_time_slot`, `is_scheduled` to `BriefStatus` (they come from `briefs` row — just expose them).                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

**Deleted / deprecated components:**

| Component               | File                                                          | Status                                                                                                                                                                                                                           |
| ----------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CadenceBadge`          | `src/components/brief-config/CadenceBadge.tsx`                | **DELETED in this plan** if no remaining callers after this PR. Verify: `grep -rn 'CadenceBadge' src/` — should return zero after removing from `BriefConfigCard`. Weekly email + Signal detail plans should already exclude it. |
| `CadenceBadge.test.tsx` | `src/components/brief-config/__tests__/CadenceBadge.test.tsx` | **DELETED** with the component                                                                                                                                                                                                   |

**Reused (no modification):**

| Component            | File                                                 | Source                                                                       |
| -------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------- |
| `BriefConfigSection` | `src/components/brief-config/BriefConfigSection.tsx` | Existing; composed by new `BriefsPipelineSection`                            |
| `BriefConfigGrid`    | `src/components/brief-config/BriefConfigGrid.tsx`    | Existing; used inside `BriefsPipelineSection`                                |
| `GenerateNowButton`  | `src/components/brief-config/GenerateNowButton.tsx`  | Existing; still in card footer for manual-mode briefs                        |
| `ConfirmDialog`      | `src/components/brief-config/ConfirmDialog.tsx`      | Existing; delete/unfollow flows                                              |
| `StatusPill`         | `src/components/watch/StatusPill.tsx`                | **Created by Edit Brief v2 T4** — imported here for card active/paused state |

### State Management

- **Server state** (loaded in `BriefsContent` via fetch to extended endpoint): `user_briefs`, `followed_briefs`, `this_week_briefs`, `archive`, `tier_limits`, `subscription_tier`.
- **Client state**:
  - `activeMobileTab: 'this-week' | 'manage' | 'archive'` — synced with URL hash.
  - `archiveOffset: number` — number of weeks loaded beyond the initial 4; increments on "Load older weeks…" click.
  - `confirmDialog` state (existing).
- **Caching**: none server-side; SWR pattern via existing `fetchBriefs` refetch on mutation.

### Repository & Actor Pattern Compliance

- **New repo methods on `brief-output-repository.ts`** (or new `brief-delivery-repository.ts` if the design prefers separation — verify table naming):
  - `findDeliveredThisWeekByUser(supabase, userId): Promise<DeliveredBriefRow[]>` — returns current ISO week's deliveries joined with brief title
  - `findArchivedDeliveriesByUser(supabase, userId, opts: { offsetWeeks: number; limitWeeks: number; maxAgeDays: number }): Promise<DeliveredBriefRow[]>` — returns paginated older deliveries
  - Both isolate the Supabase query; `/api/briefs/status` and `/api/briefs/archive` call them with actor context
- **Architectural compliance in `/api/briefs/status`**: the endpoint currently uses direct `supabase.from('briefs').select(...)` etc. for multiple tables. This is the third plan to touch this endpoint (Create Brief v2 + Edit Brief v2 + this). Recommend: leave the existing direct queries in place for now, scope the new Zone 1 / Archive logic through repo methods, and flag the full endpoint refactor as a separate cleanup PR. Listed as conditional Gap Task G1.

---

## 3. Code Reuse Analysis

- **Existing components reused:**
  - `BriefConfigCard`, `BriefConfigSection`, `BriefConfigGrid`, `GenerateNowButton`, `ConfirmDialog`
  - shadcn primitives (`Card`, `Button`, `DropdownMenu`, `Badge`, `Alert`)
  - `StatusPill` (from Edit Brief v2 T4)
  - `Intl.DateTimeFormat` for locale-aware week labels
- **Existing patterns followed:**
  - Client-component data-fetch pattern (existing `BriefsContent` approach)
  - Analytics tracking pattern (existing — extend with `trackArchiveWeekExpanded`, `trackThisWeekBriefRead`, `trackExportClicked`)
  - Confirm dialog pattern (delete/unfollow existing)
- **Existing endpoints reused:**
  - DELETE `/api/briefs/[id]` (existing — no changes)
  - DELETE `/api/explore/[id]/follow` (existing — no changes)
  - Generate Now flow (existing server action)
  - Edit/Create link targets (existing `/brief/[id]/edit`, `/brief/create`)
- **Existing repositories reused/extended:**
  - `brief-output-repository.ts` (or delivery equivalent) — **extended** with 2 new methods (T2)
  - `brief-config-repository.ts` (existing) — `findByUserId` reused
  - `profile-repository.ts` (existing) — `getOrCreate` reused
- **Shared infrastructure introduced here, used by others:**
  - `ExportDropdown` reusable for any delivered-brief row (also used on the Brief page v2 addendum and Weekly email plans)
  - `formatNextDeliveryLabel` utility reusable on Briefs page cards, emails, future mobile notifications
- **What's net-new:**
  - 6 small-to-medium components in `src/components/brief-config/`
  - 2 repository methods
  - 1 new API endpoint (archive pagination)
  - `BriefsPageData` schema extensions
  - 1 formatter utility
  - (optional) 1 index migration

---

## 4. Database Performance Assessment

- **New queries introduced** (per page load):
  - Zone 1 query: `SELECT d.id, d.brief_id, d.created_at, d.executive_summary, b.title FROM digests d JOIN briefs b ON b.id = d.brief_id WHERE b.owner_user_id = $userId AND d.created_at >= $currentWeekStart ORDER BY d.created_at DESC` — requires `(brief_id, created_at)` index for efficient join + sort.
  - Archive query: same shape with `d.created_at < $currentWeekStart AND d.created_at >= $currentWeekStart - INTERVAL '4 weeks' * $offsetWeeks` — paginated.
- **Query complexity:** O(deliveries-per-user-per-week) for Zone 1 — small (2-30 rows). O(weeks × avg-deliveries-per-week) for archive — bounded by pagination (4 weeks × ~2 briefs = ~8 rows per page).
- **Index requirement:** `idx_digests_brief_created (brief_id, created_at DESC)` — **T1 verifies and adds if missing**. Without it, archive query degrades to table scan.
- **N+1 risk:** Eliminated by JOIN in single query (no per-row brief-title lookups).
- **Cost estimate:** **Low** per page load (~5-10 ms added on top of existing query budget). Archive pagination amortizes cost across interactions rather than loading all history upfront.

---

## 5. Workstream Breakdown

### Delta Tasks (Implementing v4 Changes)

**Task ID**: T1
**Title**: Verify / add `(brief_id, created_at DESC)` index on `digests` table (Change support for #5 Archive + #1 Zone 1 queries)
**Description**:

- Run `\di digests*` on local Supabase; check if an equivalent index exists.
- If absent, add migration:
  ```sql
  CREATE INDEX IF NOT EXISTS idx_digests_brief_created
    ON digests (brief_id, created_at DESC);
  ```
- Test migration up + down on local.
  **Dependencies**: None (parallel-safe foundation task)
  **Estimated Complexity**: Small
  **Files**:
  - (conditional) `supabase/migrations/{ts}_add_digests_brief_created_index.sql`
    **Verification**: `\d digests` shows the index. Archive query `EXPLAIN ANALYZE` shows Index Scan (not Seq Scan).

---

**Task ID**: T2
**Title**: Add `findDeliveredThisWeekByUser` + `findArchivedDeliveriesByUser` repo methods (Change #1, #5)
**Description**:

- Extend `src/lib/db/repositories/brief-output-repository.ts` (or create `brief-delivery-repository.ts` if the team prefers separation — verify table naming first; the current `brief-output-repository` targets `digest_outputs` which is the V2 pipeline table, not the primary delivery table).
- **Verify delivery table name** — grep for `from("digests")` vs `from("brief_outputs")` etc. in existing queries. Use the canonical table per delivery pipeline.
- `findDeliveredThisWeekByUser(supabase, userId): Promise<DeliveredBriefRow[]>`:
  - Query: all deliveries from current ISO week for user's briefs, joined with brief title.
  - Return shape per `DeliveredBriefRow` type in §2.
  - Extract 1-line summary from delivery `executive_summary.headline` or first-paragraph fallback.
- `findArchivedDeliveriesByUser(supabase, userId, opts: { offsetWeeks: number; limitWeeks: number; maxAgeDays: number })`:
  - Query: deliveries older than current ISO week start, within tier history cap, paginated.
  - `offsetWeeks` skips the first N weeks already loaded; `limitWeeks` caps this call (default 4).
  - Server groups by ISO week (or returns raw + client groups).
- Unit tests with mock Supabase for both methods.
  **Dependencies**: Requires T1 (index) for performance
  **Estimated Complexity**: Medium
  **Files**:
  - `src/lib/db/repositories/brief-output-repository.ts` (extend) or `brief-delivery-repository.ts` (new)
  - `src/lib/db/repositories/__tests__/brief-output-repository.test.ts` (extend)
    **Verification**: Unit tests pass; integration test with seeded deliveries covers pagination boundaries.

---

**Task ID**: T3
**Title**: Extend `GET /api/briefs/status` + add `GET /api/briefs/archive` endpoint (Change #1, #5)
**Description**:

- In `src/app/api/briefs/status/route.ts`:
  - Call `findDeliveredThisWeekByUser(supabase, userId)` and include as `this_week_briefs` in response.
  - Call `findArchivedDeliveriesByUser(supabase, userId, { offsetWeeks: 0, limitWeeks: 4, maxAgeDays: tierHistoryDays })` — include initial 4 weeks as `archive.weeks`. Set `archive.hasMore` based on `limitWeeks` check; include `archive.historyLimitDays` from tier.
  - Drop `computeNextScheduledTime()` call; compute day labels client-side from brief row's `delivery_day_of_week` / `delivery_time_slot`.
  - Include new fields on `BriefStatus`: `delivery_day_of_week`, `delivery_time_slot`, `is_scheduled` (just pass through from brief row).
- Create `src/app/api/briefs/archive/route.ts`:
  - `GET` handler; auth via `auth()`; actor via `getActor()`.
  - Query params: `offsetWeeks` (int), `limitWeeks` (default 4, max 12).
  - Calls `findArchivedDeliveriesByUser` with computed params.
  - Returns `{ success: true, data: { weeks, hasMore, historyLimitDays } }`.
  - 403 if `offsetWeeks * 7 > tierHistoryDays` — return `upgrade_hint: true` instead of empty.
- Integration tests for both endpoints: unauthenticated (401), authenticated with no deliveries (empty arrays), authenticated with 10+ weeks of data (pagination works + tier cap enforced).
  **Dependencies**: Requires T2 (repo methods)
  **Estimated Complexity**: Medium
  **Files**:
  - `src/app/api/briefs/status/route.ts` (extend)
  - `src/app/api/briefs/archive/route.ts` (create)
  - `src/app/(app)/briefs/types.ts` (extend `BriefsPageData` + new types)
  - `src/app/api/briefs/archive/__tests__/route.test.ts` (create)
    **Verification**: Integration tests pass; curl smoke check on all scenarios.

---

**Task ID**: T4
**Title**: Add `formatNextDeliveryLabel` formatter utility (Change #3)
**Description**:

- In `src/lib/utils/formatters.ts`, add:
  ```ts
  export function formatNextDeliveryLabel(
    dayOfWeek: number | null | undefined,
    timeSlot: 'morning' | 'afternoon' | 'evening' | null | undefined,
    isScheduled: boolean,
    opts?: { ambiguous?: boolean }  // if true, append date to disambiguate
  ): string {
    if (!isScheduled || dayOfWeek == null) return 'Generate anytime · 8 credits';
    const dayName = ['Sunday', 'Monday', ..., 'Saturday'][dayOfWeek];
    const prefix = opts?.ambiguous ? `Mon Apr 29` : dayName; // compute date when ambiguous
    return `Next delivery ${prefix}`;
  }
  ```
- Unit tests for all branches (scheduled / unscheduled / ambiguous disambiguation).
- Mark `formatScheduledTime` as `@deprecated` in a comment (do not remove yet — used elsewhere possibly).
  **Dependencies**: None (parallel-safe)
  **Estimated Complexity**: Small
  **Files**:
  - `src/lib/utils/formatters.ts` (extend)
  - `src/lib/utils/__tests__/formatters.test.ts` (extend)
    **Verification**: Unit tests pass.

---

**Task ID**: T5
**Title**: Rename `WatchesHeader` → `BriefsHeader` + softer copy contract (Change #4, #9)
**Description**:

- `mv src/components/brief-config/WatchesHeader.tsx src/components/brief-config/BriefsHeader.tsx`
- Rename the exported function `WatchesHeader` → `BriefsHeader`.
- Rewrite props contract:
  ```ts
  interface BriefsHeaderProps {
    autopilotCount: number; // = weekly_slots_used
    weeklySlotCap: number; // from tier limits
    creditsRemaining: number;
    subscriptionTier: "free" | "starter" | "pro" | "business";
    briefConfigCount: number; // for + Create button disabled state
    briefConfigCap: number; // trackers_max from tier
  }
  ```
- Compute escalation: `isNearCap = autopilotCount / weeklySlotCap >= 0.8`, `isAtCap = autopilotCount >= weeklySlotCap`.
- Copy branches per design §5.1:
  - Default (paid, not near cap): "Your Briefs" + "{n} weekly briefs on autopilot · unlimited configs" + credits right-aligned + [+ Create]
  - Escalated (≥80% or at cap): "{n} of {cap} weekly briefs on autopilot · unlimited configs" + [Upgrade]
  - Free: "Manual generation · 8 credits per brief" + [+ Create] + [Upgrade]
  - At-cap: "{cap} of {cap} weekly briefs on autopilot — ⚠ Cap reached" + [Upgrade]
- **Drop v2 subtitle paragraph** ("Monitors your topics and delivers structured briefs on schedule.") entirely.
- **Drop daily stats line** (`dailyText`, `dailyAutomationCount`) — retired.
- `data-testid="briefs-header-loaded"` (was `watches-header-loaded` — update).
- Update `index.ts` exports to re-export `BriefsHeader`.
- Update `BriefsContent.tsx` import to use new name.
- Update tests in `__tests__/WatchesHeader.test.tsx` — rename file + update assertions.
  **Dependencies**: None (parallel-safe, coordinates with T8)
  **Estimated Complexity**: Medium
  **Files**:
  - `src/components/brief-config/WatchesHeader.tsx` → `BriefsHeader.tsx` (rename + rewrite)
  - `src/components/brief-config/__tests__/WatchesHeader.test.tsx` → `BriefsHeader.test.tsx` (rename + update)
  - `src/components/brief-config/index.ts` (re-export rename)
  - `src/app/(app)/briefs/BriefsContent.tsx` (import update)
    **Verification**: Component unit tests pass all 4 copy variants; `pnpm tsc --noEmit` clean.

---

**Task ID**: T6
**Title**: Create `BriefRow` component + `ExportDropdown` (Change #1)
**Description**:

- Create `src/components/brief-config/BriefRow.tsx`:
  - Props: `{ delivery: DeliveredBriefRow; tier: SubscriptionTier; variant?: 'this-week' | 'archive' }`
  - Layout per design §5.3: title (`text-base font-semibold`), week stamp (`text-sm text-muted-foreground`, absolute format), 1-line summary (`text-sm line-clamp-2`), action row.
  - Wrapping `<Link href={`/brief/${delivery.delivery_id}`}>` for whole-row click.
  - Action row: `Read →` text button + `<ExportDropdown>` dropdown.
  - Click tracking: `trackThisWeekBriefRead(delivery_id)` for Zone 1; `trackArchiveBriefRead(delivery_id, iso_week)` for archive.
  - `data-testid="brief-row"` with `data-variant={variant}`.
- Create `src/components/brief-config/ExportDropdown.tsx`:
  - Props: `{ briefDeliveryId: string; tier: SubscriptionTier }`
  - Dropdown options gated by tier (per design §5.3):
    - Free / Starter: disabled items with tooltip "Export to PDF · Pro feature — from $19.99/mo"
    - Pro: PDF + Markdown enabled
    - Business: PDF + Markdown + CSV enabled
  - On click: navigate to export URL or trigger download. Export endpoint: out-of-scope for this plan — stub as "Coming soon" toast if the export endpoint doesn't exist yet. (Verify: Brief Page v2 addendum plan owns the export endpoint creation; if it lands first, wire through; otherwise stub.)
  - Track: `trackExportClicked(briefDeliveryId, format, tier)`.
- Unit tests for both.
  **Dependencies**: None (parallel-safe — consumes existing data)
  **Estimated Complexity**: Medium
  **Files**:
  - `src/components/brief-config/BriefRow.tsx` (create)
  - `src/components/brief-config/ExportDropdown.tsx` (create)
  - `src/components/brief-config/__tests__/BriefRow.test.tsx` (create)
  - `src/components/brief-config/__tests__/ExportDropdown.test.tsx` (create)
    **Verification**: Unit tests pass; visual review against design §5.3.

---

**Task ID**: T7
**Title**: Create `ThisWeekFeed` component — Zone 1 wrapper (Change #1, #6)
**Description**:

- Create `src/components/brief-config/ThisWeekFeed.tsx`:
  - Props: `{ deliveries: DeliveredBriefRow[]; tier: SubscriptionTier; hasScheduledBrief: boolean; nextDeliveryLabel: string; creditsRemaining: number }`
  - Section header: `<h2>` "This week's briefs" + optional right-side "Sort: latest delivery" (read-only label for now; sort toggle is out-of-scope).
  - Container: vertical stack `space-y-3`, `max-w-3xl`.
  - Map `deliveries` → `<BriefRow variant="this-week" />`.
  - **Sort stability**: deliveries sorted by `delivered_at DESC`, ties broken by `brief_config_id` alphabetical (deterministic across renders).
  - Empty states per design §5.2:
    - Paid + no delivery this week + has scheduled config: "You don't have a brief delivered this week yet. Your next brief arrives {nextDeliveryLabel}." + optional [Generate a brief now (8 credits)] CTA when `creditsRemaining >= 8`
    - Paid + no scheduled config + no delivery: falls back to Free-style empty with Create CTA
    - Free + never generated: "You haven't generated any briefs yet. Configure a brief below, then generate it on demand."
  - `data-testid="this-week-feed-loaded"` + `this-week-feed-empty`.
- Unit tests for all empty-state branches.
  **Dependencies**: Requires T6 (BriefRow exists)
  **Estimated Complexity**: Medium
  **Files**:
  - `src/components/brief-config/ThisWeekFeed.tsx` (create)
  - `src/components/brief-config/__tests__/ThisWeekFeed.test.tsx` (create)
    **Verification**: Unit tests pass for all tier/state permutations; empty-state copy matches design verbatim.

---

**Task ID**: T8
**Title**: Create `BriefsPipelineSection` wrapper — Zone 2 semantic shell (Change #1)
**Description**:

- Create `src/components/brief-config/BriefsPipelineSection.tsx`:
  - Thin wrapper around existing `BriefConfigSection` that sets:
    - Title: "Your briefs pipeline"
    - Subtitle: "Configure, pause, or generate manually."
    - `data-testid="briefs-pipeline-loaded"`
  - Accepts `children` slot for the `BriefConfigGrid` + cards (composed by parent).
  - Passes `action` slot for an optional "+ Create" button for tall layouts.
- Simple presentational component — minimal logic.
- Unit test: renders title + subtitle + children.
  **Dependencies**: None (parallel-safe)
  **Estimated Complexity**: Small
  **Files**:
  - `src/components/brief-config/BriefsPipelineSection.tsx` (create)
  - `src/components/brief-config/__tests__/BriefsPipelineSection.test.tsx` (create)
    **Verification**: Unit test passes; design §5.4 copy matches.

---

**Task ID**: T9
**Title**: Refactor `BriefConfigCard` — drop CadenceBadge, replace timer, collapse metric grid, add StatusPill (Changes #2, #3, #8)
**Description**:

- In `src/components/brief-config/BriefConfigCard.tsx`:
  - **Remove `<CadenceBadge />` render** (lines ~115-118 in current code) and its `import` at top.
  - **Replace timer text**: remove `formatScheduledTime(tracker.next_scheduled_at)` usage. Replace with `formatNextDeliveryLabel(tracker.delivery_day_of_week, tracker.delivery_time_slot, tracker.is_scheduled, { ambiguous: userHasMultipleBriefsOnSameDay })`.
  - **Drop the "Updated daily/weekly" curated-cadence fallback branch** (current code has a `variant === "curated"` fallback rendering "Updated regularly" or "Updated {cadence}"). Replace with "Updated weekly" static (since all curated briefs post-v3.1 are weekly) or omit entirely per design §5.4.
  - **Collapse 2×2 metric grid to 2-row layout** per design §5.4: row 1 = `📄 {n} signals · {m} sources`; row 2 = `📅 {nextDeliveryLabel}`. Drop the "Updated {relative time}" row for lower density.
  - **Add `<StatusPill isActive={tracker.is_active} size="sm" />`** next to title (inline with status dot, before unread badge).
  - **Keep:** unread badge, status dot + color, dropdown menu, footer CTAs (View Brief / Generate Now).
  - Update `BriefStatus` type consumption to read the new fields (`delivery_day_of_week`, `delivery_time_slot`, `is_scheduled`).
- Update tests in `BriefConfigCard.test.tsx` + `BriefConfigCard-edit.test.tsx`:
  - Remove cadence-badge assertions.
  - Assert "Next delivery {Day}" text rendered per `is_scheduled`.
  - Assert StatusPill renders.
  - Remove 2×2 grid structure assertions.
    **Dependencies**: Requires T4 (formatter), StatusPill from Edit Brief v2 T4.
    **Estimated Complexity**: Medium
    **Files**:
  - `src/components/brief-config/BriefConfigCard.tsx` (modify)
  - `src/components/brief-config/__tests__/BriefConfigCard.test.tsx` (update)
  - `src/components/brief-config/__tests__/BriefConfigCard-edit.test.tsx` (update)
    **Verification**: Unit tests pass; no CadenceBadge import; visual review against design §5.4.

---

**Task ID**: T10
**Title**: Create `BriefsArchive` + `ArchiveWeekGroup` components (Change #5)
**Description**:

- Create `src/components/brief-config/ArchiveWeekGroup.tsx`:
  - Props: `{ week: WeekGroup; tier: SubscriptionTier; defaultExpanded?: boolean }`
  - Week header: `text-sm font-semibold text-muted-foreground uppercase tracking-wider` — "Week of {dateStr}"
  - Collapsible via shadcn `Collapsible` (or conditional render with toggle).
  - Body: list of rows — each row = title (linked to `/brief/{delivery_id}`) + `· Read · Export` actions (uses `ExportDropdown`).
  - `data-testid="archive-week-group-loaded"` with `data-expanded={isExpanded}`.
- Create `src/components/brief-config/BriefsArchive.tsx`:
  - Props: `{ initialWeeks: WeekGroup[]; hasMore: boolean; historyLimitDays: number; tier: SubscriptionTier }`
  - Section header: `<h2>` "Archive" + right side "[Show all weeks ▾]" toggle / secondary CTA.
  - Body: map `initialWeeks` → `<ArchiveWeekGroup>`.
  - Last 4 weeks expanded by default; older weeks collapsed after load-more.
  - "Load older weeks…" button at the bottom — fetches `GET /api/briefs/archive?offsetWeeks=N`. On success, appends to local state.
  - When server returns `upgrade_hint` (tier cap reached): render "Older briefs available on Pro and above. [Upgrade]" per design §5.5.
  - **Hide section entirely** when `initialWeeks.length === 0` (no archived briefs exist).
  - `data-testid="briefs-archive-loaded"` / `briefs-archive-empty` / `briefs-archive-load-more-button`.
  - Track `trackArchiveWeekExpanded(iso_week)` + `trackArchiveLoadMoreClicked(offsetWeeks)`.
- Unit tests for both.
  **Dependencies**: Requires T6 (BriefRow / ExportDropdown), T3 (archive endpoint)
  **Estimated Complexity**: Large
  **Files**:
  - `src/components/brief-config/BriefsArchive.tsx` (create)
  - `src/components/brief-config/ArchiveWeekGroup.tsx` (create)
  - `src/components/brief-config/__tests__/BriefsArchive.test.tsx` (create)
  - `src/components/brief-config/__tests__/ArchiveWeekGroup.test.tsx` (create)
    **Verification**: Unit tests pass; pagination flow manually tested with 12-week seed.

---

**Task ID**: T11
**Title**: Create `MobileTabStrip` component (Change #7)
**Description**:

- Create `src/components/brief-config/MobileTabStrip.tsx`:
  - Props: `{ activeTab: 'this-week' | 'manage' | 'archive'; onChange: (tab) => void; counts: { thisWeek: number; manage: number; archive: number } }`
  - Rendered only at `<sm` breakpoint (`sm:hidden`).
  - Tab strip: `[This week (n)] [Manage briefs (n)] [Archive]` — touch targets `h-12`.
  - Keyboard navigation: arrow keys move focus between tabs; Enter/Space activates.
  - `aria-selected` reflects state; `role="tab"` + parent `role="tablist"`.
  - `data-testid="mobile-tab-strip-loaded"` + per-tab `mobile-tab-{name}`.
- Unit tests: tab switching, keyboard nav, aria attributes.
  **Dependencies**: None (parallel-safe)
  **Estimated Complexity**: Medium
  **Files**:
  - `src/components/brief-config/MobileTabStrip.tsx` (create)
  - `src/components/brief-config/__tests__/MobileTabStrip.test.tsx` (create)
    **Verification**: Unit tests pass; keyboard nav verified; touch-target size verified.

---

**Task ID**: T12
**Title**: Compose v4 layout in `BriefsContent` (all changes integrated)
**Description**:

- Rewrite `src/app/(app)/briefs/BriefsContent.tsx`:
  - Import new components: `BriefsHeader` (renamed), `ThisWeekFeed`, `BriefsPipelineSection`, `BriefsArchive`, `MobileTabStrip`.
  - Extend fetched `data` to include `this_week_briefs` + `archive`.
  - Compute `autopilotCount = data.weekly_slots_used` (drop daily).
  - **Desktop layout** (`≥sm`):
    ```
    <BriefsHeader {...} />
    <ThisWeekFeed deliveries={data.this_week_briefs} {...} />
    <BriefsPipelineSection action={<CreateButton />}>
      <BriefConfigGrid>{userBriefs.map(...)}</BriefConfigGrid>
    </BriefsPipelineSection>
    <BriefsArchive initialWeeks={data.archive.weeks} hasMore={data.archive.hasMore} historyLimitDays={data.archive.historyLimitDays} tier={data.subscription_tier} />
    <BriefConfigSection title="Briefs You Follow">
      <BriefConfigGrid>{followedBriefs.map(...)}</BriefConfigGrid>
    </BriefConfigSection>
    ```
  - **Mobile layout** (`<sm`):
    - Read activeTab from URL hash (default: `this-week`).
    - Show `<MobileTabStrip>` below header.
    - Conditionally render: `this-week` → `<ThisWeekFeed>`; `manage` → `<BriefsPipelineSection>`; `archive` → `<BriefsArchive>`.
    - Followed curated section appears below active tab content on all tabs (or gate behind "Manage" tab — decide during impl; design suggests below `Archive`).
  - Update `data-testid="briefs-loaded"` top-level attribute (existing — preserved).
  - Keep existing confirm-dialog flow for delete/unfollow.
- Update existing tests: `BriefsContent.test.tsx` if exists; otherwise add.
  **Dependencies**: Requires T5, T6, T7, T8, T9, T10, T11.
  **Estimated Complexity**: Large
  **Files**:
  - `src/app/(app)/briefs/BriefsContent.tsx` (rewrite)
  - `src/app/(app)/briefs/__tests__/BriefsContent.test.tsx` (extend if exists)
    **Verification**: `pnpm tsc --noEmit`; manual smoke on desktop + mobile across all tier/state permutations.

---

**Task ID**: T13
**Title**: Delete `CadenceBadge.tsx` + tests (Change #2, #8)
**Description**:

- `grep -rn 'CadenceBadge' src/` — verify zero callers after T9.
- Delete `src/components/brief-config/CadenceBadge.tsx`.
- Delete `src/components/brief-config/__tests__/CadenceBadge.test.tsx`.
- Remove re-export from `src/components/brief-config/index.ts`.
- `pnpm tsc --noEmit` + `pnpm build` to verify no remaining imports.
  **Dependencies**: Requires T9 (render path removed)
  **Estimated Complexity**: Small
  **Files**:
  - 2 deletions + 1 index update
    **Verification**: Build passes; grep returns zero hits.

---

**Task ID**: T14
**Title**: Deprecate `computeNextScheduledTime` + remove call site (Change #3 cleanup)
**Description**:

- In `src/app/api/briefs/status/route.ts`: remove the `computeNextScheduledTime(cadence)` call used to populate `next_scheduled_at` on each `BriefStatus`. The day-label is now client-side from `delivery_day_of_week` + `delivery_time_slot`.
- Keep `next_scheduled_at: null` field on `BriefStatus` for now (don't remove from type — let consumers migrate gradually; future cleanup).
- Add `@deprecated` JSDoc to `computeNextScheduledTime` — "Use formatNextDeliveryLabel from src/lib/utils/formatters.ts instead."
- `grep -rn 'computeNextScheduledTime' src/` — verify only 1-2 remaining callers (ideally zero after this task).
  **Dependencies**: Requires T3, T9 (client-side label replaces server-computed timestamp)
  **Estimated Complexity**: Small
  **Files**:
  - `src/app/api/briefs/status/route.ts` (modify)
  - `src/lib/scheduling/compute-next-scheduled-time.ts` (deprecation comment)
    **Verification**: Endpoint response has `next_scheduled_at: null` consistently; no regression in client rendering.

---

**Task ID**: T15
**Title**: Vocabulary sweep across Briefs page surface (Change #9, #10)
**Description**:

- `grep -rn '\bwatch\b\|\btracker\b\|\bdigest\b\|\bdevelopment\b\|\bdaily\b' src/app/\(app\)/briefs src/components/brief-config` (case-insensitive, user-facing strings only).
- Replace per nomenclature:
  - "watch" / "Watch" → "brief" / "Brief" (user copy)
  - "tracker" (count noun) → "brief"
  - "digest" (user copy) → "brief" / "Brief"
  - "development" → "signal"
  - "Daily" (cadence label) → remove / replace with weekly framing
- **Internal identifiers retained** per CLAUDE.md: table names, API paths using `brief_id`, etc.
- **Banned per design §6**: `news`, `daily` (as cadence framing), `tracker`, `watch`, `digest`, `development`, `AI-powered`, `smart`, `intelligent`, `comprehensive`, `dashboard` (for the artifact view).
  **Dependencies**: After T5–T13 (sweep comes last)
  **Estimated Complexity**: Small
  **Files**: All Briefs-page-touching files
  **Verification**: Grep returns zero hits in user-facing strings.

---

**Task ID**: T16
**Title**: E2E tests — Briefs page v4 via `/write-e2e` skill
**Description**:

```
E2E Test Task — invoke /write-e2e skill
Description: Briefs page v4 — two-zone layout, archive pagination, mobile tabs, vocab
Flows to cover (from docs/design/ux/user-flow-map.md):
  - F-briefs-page-this-week-read (paid with scheduled deliveries → Zone 1 shows rows → click Read → navigate to /brief/[id])
  - F-briefs-page-this-week-empty-paid (paid, no delivery yet this week → empty state with "Your next brief arrives Monday")
  - F-briefs-page-this-week-empty-free (Free, never generated → empty state with Create CTA)
  - F-briefs-page-zone2-pause (click ⋯ → Pause on a card → card shows paused StatusPill)
  - F-briefs-page-zone2-generate-now (click Generate Now on manual card → polling → navigate to new /brief/[id])
  - F-briefs-page-archive-initial (4 weeks of past deliveries → render as 4 ArchiveWeekGroups)
  - F-briefs-page-archive-load-more (12 weeks seeded → default shows 4 → Load more fetches 4 more)
  - F-briefs-page-archive-tier-cap (Free user, try to load beyond 14d → upgrade hint surfaces)
  - F-briefs-page-header-escalation (Pro user at 9/10 slots → header shows fraction + Upgrade button)
  - F-briefs-page-mobile-tab-strip (mobile viewport → tab strip visible → tab switch updates URL hash)
  - F-briefs-page-vocab-sweep (grep test: no "daily"/"tracker"/"watch"/"digest"/"development" in rendered DOM)
User types: Free, Pro (with slots), Pro (at cap), Pro (no scheduled briefs)
Gold standard pattern: data-testid + waitForComponentLoad
```

Required `data-testid`:

- `briefs-loading` / `briefs-loaded` / `briefs-error` (existing)
- `briefs-header-loaded`
- `this-week-feed-loaded` / `this-week-feed-empty`
- `brief-row` (with `data-variant`)
- `briefs-pipeline-loaded`
- `brief-card` (existing — preserved)
- `briefs-archive-loaded` / `briefs-archive-empty`
- `archive-week-group-loaded` (with `data-expanded`)
- `briefs-archive-load-more-button`
- `mobile-tab-strip-loaded` / `mobile-tab-this-week` / `mobile-tab-manage` / `mobile-tab-archive`

Test must NOT:

- Reference cadence badges or hour-based timer strings
- Use `networkidle` or `waitForTimeout`

DB verification (via `db` fixture):

- Seed deliveries across weeks (current + 4 past + 8 older) to test archive pagination
- Verify the Pause action sets `briefs.is_active=false`
  **Dependencies**: After T12 (UI complete)
  **Estimated Complexity**: Large
  **Files**:
  - `e2e/briefs-page-v4.spec.ts` (create)
    **Verification**: All 11 flow tests pass in CI.

---

### Gap Tasks (conditional)

**Task ID**: G1 _(conditional — if T3 reviewers want full repo refactor of `/api/briefs/status`)_
**Title**: Route all `/api/briefs/status` queries through repository pattern
**Description**: The endpoint currently has direct `supabase.from('briefs').select(...)`, `supabase.from('user_brief_subscriptions').select(...)`, `supabase.from('automation_slots').select(...)`. Refactor each through repo methods. Scope: separate PR.
**Dependencies**: Cosmetic — runs after v4 ships
**Estimated Complexity**: Medium
**Files**: `src/app/api/briefs/status/route.ts` + repo extensions
**Verification**: No direct `.from()` calls; repo pattern applied uniformly.

---

**Task ID**: G2 _(conditional — if T1 discovers no existing index AND archive query shows Seq Scan in EXPLAIN)_
**Title**: Create `idx_digests_brief_created` migration
**Description**: Ship the migration from T1 as a dedicated change.
**Dependencies**: T1 verification finding
**Estimated Complexity**: Small
**Files**: `supabase/migrations/{ts}_add_digests_brief_created_index.sql`
**Verification**: Archive query `EXPLAIN ANALYZE` shows Index Scan.

---

### Dependency Graph

```
T1 (index check) ──→ T2 (repo methods) ──→ T3 (API endpoints)
T4 (formatter) ──┐
                  ├→ T9 (BriefConfigCard refactor) ─┐
T5 (BriefsHeader rename) ──────────────────────────┤
T6 (BriefRow + ExportDropdown) ──→ T7 (ThisWeekFeed)┤
T8 (BriefsPipelineSection) ──────────────────────── ┤
T10 (BriefsArchive + ArchiveWeekGroup) ─────────────┤
T11 (MobileTabStrip) ───────────────────────────────┤
                                                     ├→ T12 (BriefsContent compose) → T13 (delete CadenceBadge) → T14 (deprecate computeNextScheduledTime) → T15 (vocab sweep) → T16 (E2E)
```

**Critical path:** T1 → T2 → T3 → [parallel T4, T5, T6, T7, T8, T9, T10, T11] → T12 → T13 → T14 → T15 → T16.
**Inheritance:** Onboarding v2 T1 (schema) + Edit Brief v2 T4 (StatusPill) must land before this plan's T9 + T12 can ship.

---

## 6. Testing Strategy

### Unit Tests (Jest)

- Repo methods (T2) — mock Supabase, verify query shape + return types + pagination.
- Formatter (T4) — all branches: scheduled with/without ambiguous, unscheduled, null inputs.
- `BriefsHeader` (T5) — 4 copy variants (default / escalated / free / at-cap).
- `BriefRow` + `ExportDropdown` (T6) — tier gating + click tracking.
- `ThisWeekFeed` (T7) — all empty-state branches.
- `BriefsPipelineSection` (T8) — renders copy + children.
- `BriefConfigCard` (T9) — no CadenceBadge, new timer text, StatusPill, 2-row metric layout.
- `BriefsArchive` + `ArchiveWeekGroup` (T10) — pagination flow, tier cap, empty state hides section.
- `MobileTabStrip` (T11) — tab switching, keyboard nav, aria.

**Coverage target:** >85% on new/modified code.

### Integration Tests

- `/api/briefs/status` (T3) — returns correct this_week + archive shape.
- `/api/briefs/archive` (T3) — pagination, tier cap, 403 when over limit.

### E2E Tests (Playwright) — REQUIRED via `/write-e2e` skill

See T16 — 11 flows across all tier/state permutations.

**Test data needs:**

- Seed helper to create N deliveries spanning multiple weeks per user (for archive testing).
- Fixture extensions for Pro-with-slots / Pro-at-cap / Pro-no-scheduled / Free.

---

## 7. Migration & Rollout Plan

### Database Migrations

- **T1 / G2 migration** (conditional): `idx_digests_brief_created` index — additive, zero-downtime. Roll out before T3 endpoint updates.

### API Backward Compatibility

- **`/api/briefs/status`** extended response — all new fields are **additive**. Existing callers unaffected (ignore unknown fields).
- **`/api/briefs/archive`** is **new** — no breaking impact.
- **`next_scheduled_at`** on `BriefStatus` becomes consistently `null` after T14 — callers that depend on this field (mobile app? browser extension?) break silently (render "Next: —"). **Mitigation:** audit callers via grep during T14; if any external caller exists, keep the computed value for one release cycle.

### Feature Flags

- **Optional `briefs_page_v4_enabled` PostHog flag** for staged rollout (50/50 for first 500 users). Because changes are a full layout restructure, a flag reduces risk. **Recommend: ship with flag, flip to 100% after 48h clean monitoring.**
- Flag lives in `src/app/(app)/briefs/BriefsContent.tsx` — if off, render v2 layout (old WatchesHeader + BriefConfigGrid only). Requires keeping v2 code path intact during rollout.
- Post-flag-flip: remove flag + v2 code path in a cleanup PR.

### Deployment Steps

1. **Hard prerequisites land first**: Onboarding v2 T1 (schema), Edit Brief v2 T4 (StatusPill), Create Brief v2 for shared WatchForm refactor patterns (not directly consumed but share design).
2. **Schema** (T1 / G2 if needed) ships first — zero-downtime.
3. **Repo methods + API endpoint** (T2, T3, T14) — additive, flag-gated readout.
4. **Components** (T4–T11) ship as a stack of small PRs — can land incrementally behind the flag.
5. **Layout compose + sweeps + deletions** (T12, T13, T15) — final composition PR.
6. **E2E** (T16) blocks merge.
7. **Flag flip** to 100% after 48h of monitoring.
8. **Cleanup PR**: remove `briefs_page_v4_enabled` flag, remove `WatchesHeader` stub if any, remove `computeNextScheduledTime` if no callers.

### Rollback Plan

- Flag flip to `false` → v2 layout restored.
- T13 deletion is reversible via git.
- T1 index is safe to keep even on rollback.

---

## 8. Risk Assessment

| Risk                                                                                                 | Severity | Mitigation                                                                                                                                                                          |
| ---------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Onboarding v2 T1 (schema) not yet landed when this plan's T3 ships                                   | High     | Stack PRs; block merge until schema columns exist in `main`.                                                                                                                        |
| Edit Brief v2 T4 (StatusPill) not yet landed when T9 ships                                           | High     | Stack PRs; T9 can import placeholder StatusPill inline if needed for isolated dev.                                                                                                  |
| Archive query without index → page-load slowness for users with 1-year history                       | High     | T1 is upfront verification; G2 ships migration if gap. EXPLAIN ANALYZE required during T3 integration test.                                                                         |
| "1-line summary" extraction from delivery `executive_summary` not reliably present on old deliveries | Medium   | Fallback chain: `executive_summary.headline` → `executive_summary.themes[0]` → first 100 chars of first `development_cards[0].headline` → empty. Verify during T2 across seed data. |
| CadenceBadge deletion breaks an unexpected consumer                                                  | Medium   | T13 grep verification is a hard gate. `pnpm build` also catches.                                                                                                                    |
| Mobile tab URL-hash navigation conflicts with browser back button UX                                 | Medium   | Use `replaceState` on tab-switch (not `pushState`) so back button exits the page. Verify in E2E.                                                                                    |
| Export dropdown renders for Pro but export endpoint doesn't exist yet                                | Low      | T6 stubs with "Coming soon" toast if endpoint missing. Brief Page v2 addendum plan owns the export endpoint; coordinate timing.                                                     |
| Header escalation logic off-by-one at 80% threshold                                                  | Low      | T5 unit test covers exact boundary cases (7/10 → default, 8/10 → escalated, 10/10 → at-cap).                                                                                        |
| Users confused by "Archive" vs "This week" for a brief that also delivered last week                 | Low      | Zone 1 filters by **current ISO week start**; anything delivered before that date is archive. Same delivery never appears in both. Unit test covers week-boundary edge.             |
| `activeMobileTab` state loss on page refresh                                                         | Low      | URL hash persists across refresh; default `#this-week` if hash absent. Verify in E2E.                                                                                               |
| Vocabulary sweep misses a string deep in an untested component                                       | Low      | T15 grep is broad; manual PR review catches residuals.                                                                                                                              |
| Feature flag rollout skews analytics (half of users on v4, half on v2)                               | Low      | PostHog supports flag-variant tagging on events; analytics team informed.                                                                                                           |

---

## 9. Verification Checklist

**Code Quality**

- [ ] `pnpm tsc --noEmit` passes
- [ ] `pnpm build` succeeds
- [ ] `pnpm lint` clean
- [ ] No `any` types in new/modified code
- [ ] Repository pattern used for new data access
- [ ] `getActor()` used in new API route

**Schema & Data**

- [ ] `idx_digests_brief_created` index exists (or created)
- [ ] No new columns (consumes Onboarding v2 T1)
- [ ] `briefs.last_brief_delivery_*` denormalized columns still populated by pipeline
- [ ] Archive query EXPLAIN shows Index Scan

**v4 Design Compliance**

- [ ] Zone 1 "This week's briefs" renders above Zone 2 on desktop
- [ ] Zone 1 empty states match design copy verbatim
- [ ] Zone 1 sorted by `delivered_at DESC` with stable secondary sort
- [ ] Zone 1 row shows title + absolute week stamp + 1-line summary + [Read →] + [Export ⌄]
- [ ] Whole row is a `<Link>` to `/brief/{delivery_id}`
- [ ] Zone 2 "Your briefs pipeline" below Zone 1 with subtitle "Configure, pause, or generate manually."
- [ ] Zone 2 cards: no CadenceBadge, no hour-based timer, 2-row metric layout
- [ ] Zone 2 cards: "Next delivery Monday" (or day abbr) text from new formatter
- [ ] Zone 2 cards: `<StatusPill>` renders for paused state
- [ ] Archive section below Zone 2 — renders only when ≥1 archived brief
- [ ] Archive: last 4 weeks expanded by default, older weeks collapsed after load-more
- [ ] Archive: tier history caps enforced (14/90/365/730 days)
- [ ] Archive: tier-cap upgrade hint shows when past history limit
- [ ] BriefsHeader: "Your Briefs" title + autopilot copy per tier/state
- [ ] Header escalation: soft default, fraction at ≥80%, ⚠ Cap reached at 100%
- [ ] Free user sees manual-generation framing + Upgrade CTA
- [ ] No v2 subtitle paragraph ("Monitors your topics…")

**Rename verification (per user emphasis)**

- [ ] `WatchesHeader.tsx` renamed to `BriefsHeader.tsx` (file + function + test)
- [ ] `BriefConfigCard.tsx` retained (already correctly named)
- [ ] New: `ThisWeekFeed.tsx`, `BriefRow.tsx`, `BriefsPipelineSection.tsx`, `BriefsArchive.tsx`, `ArchiveWeekGroup.tsx`, `MobileTabStrip.tsx`, `ExportDropdown.tsx`
- [ ] `CadenceBadge.tsx` and its test deleted
- [ ] `index.ts` re-exports updated

**API**

- [ ] `GET /api/briefs/status` returns new `this_week_briefs` + `archive` fields
- [ ] `GET /api/briefs/archive` paginates correctly
- [ ] Tier cap enforced on archive queries

**Mobile**

- [ ] At `<sm`: tab strip renders with "This week" default
- [ ] Tab switch updates URL hash without page reload
- [ ] Each tab loads its zone 1-col
- [ ] All touch targets ≥44px

**Vocabulary**

- [ ] No "tracker" / "watch" (count noun) / "digest" / "development" in user-facing strings
- [ ] No "Daily" as cadence framing
- [ ] No "dashboard" referring to the artifact view
- [ ] No banned words per design §6

**E2E**

- [ ] All 11 flow tests pass
- [ ] Tests use `data-testid` + `waitForComponentLoad`
- [ ] Vocab regression test passes (DOM grep for banned words)

**Cross-plan consistency**

- [ ] `StatusPill` imported from `src/components/watch/` (created by Edit Brief v2)
- [ ] `delivery_day_of_week / time_slot / is_scheduled` schema consumed correctly (from Onboarding v2 T1)
- [ ] Tier caps read from `src/lib/tiers.ts` (Pricing page plan source of truth)

**Done-criteria from alignment-tasks §6**

- [ ] Doc references `core-design-philosophy.md` as source
- [ ] Brief/Signal nomenclature throughout user-facing UI
- [ ] Zero "daily" / "real-time" / "live" / "alert" / "dashboard" as primary framing
- [ ] Passes browser review on all 4 tier states + mobile + archive pagination

---

## Summary

**16 Delta Tasks + 2 conditional Gap Tasks** implementing Briefs page v4 (two-zone artifact-first layout + archive + softer header + mobile tabs):

- T1: Verify / add `(brief_id, created_at DESC)` index
- T2: Repo methods for `this_week` + `archive` queries
- T3: Extend `/api/briefs/status` + add `/api/briefs/archive`
- T4: `formatNextDeliveryLabel` utility
- T5: Rename `WatchesHeader` → `BriefsHeader` + rewrite copy contract
- T6: `BriefRow` + `ExportDropdown` components
- T7: `ThisWeekFeed` (Zone 1)
- T8: `BriefsPipelineSection` (Zone 2 wrapper)
- T9: Refactor `BriefConfigCard` — drop CadenceBadge, new timer, StatusPill, 2-row metrics
- T10: `BriefsArchive` + `ArchiveWeekGroup` components
- T11: `MobileTabStrip` component
- T12: Compose v4 layout in `BriefsContent`
- T13: Delete `CadenceBadge.tsx` + tests
- T14: Deprecate `computeNextScheduledTime` + remove call site
- T15: Vocabulary sweep
- T16: E2E tests (11 flows) via `/write-e2e` skill
- G1: (conditional) Full repo-pattern refactor of `/api/briefs/status`
- G2: (conditional) Ship index migration as dedicated change

**Route / path corrections vs design plan:**

- Actual URL: `/briefs` (design said `/trackers`; the rename shipped already)
- Component directory: `src/components/brief-config/` (design said `src/components/tracker/`)
- `BriefConfigCard.tsx` already "Brief"-named (design called it `StatusBriefCard`); just needs behavioral updates
- `BriefConfigSection` + `BriefConfigGrid` exist; wrapped in new `BriefsPipelineSection`

**Key renames / creations captured:**

- `WatchesHeader.tsx` → `BriefsHeader.tsx` (rename + rewrite)
- 7 NEW components in `src/components/brief-config/`
- `CadenceBadge.tsx` + test DELETED
- `BriefConfigCard.tsx` modified (drop CadenceBadge render, new timer, StatusPill)
- `formatNextDeliveryLabel` utility NEW; `computeNextScheduledTime` deprecated

**Inherited product decisions (per memory):**

- No JTBD picker anywhere (never present; verification asserts absence)
- No profile demographic reads (header strips industry/role plumbing)
- No daily cadence (CadenceBadge render path removed; file deleted)

**Critical path:** T1 → T2 → T3 → (parallel component work T4–T11) → T12 → T13/T14/T15 → T16
**Hard prerequisites:** Onboarding v2 T1 (schema), Edit Brief v2 T4 (StatusPill), Create Brief v2 T1/T4 (Zod/WatchForm refactor for shared patterns)

**Coordination:**

- `StatusPill` shared with Edit Brief v2
- `ExportDropdown` reusable by Brief Page v2 addendum + Weekly Email
- `formatNextDeliveryLabel` reusable by Weekly Email + Settings
- `CadenceBadge` cleanup finalized here (other plans flag its deprecation but don't delete)
