# Explore Page v2 Addendum — Engineering Implementation Plan

**Design doc:** [`docs/design/ux/explore-page-design-v2-addendum.md`](../../design/ux/explore-page-design-v2-addendum.md)
**Extends:** `explore-page-design.md` (v1 shipped)
**Driven by:** v3.1 design sprint — [`docs/design/ux/v3.1-design-plans-index.md`](../../design/ux/v3.1-design-plans-index.md) P2 #12
**Priority:** P2 (post-launch polish)
**Date:** 2026-04-22

---

## 1. Implementation Overview

**Summary:** Minor additive updates to `/explore`: (1) retire any "Daily" cadence metadata on curated briefs; (2) remove Daily filter chip if present; (3) add workflow-oriented filter chips (content creators / consultants / PMs / founders / policy pros); (4) add per-card usage hint ("Great for your weekly LinkedIn post"). No structural redesign — same grid layout.

**Inherited product decisions:**

- No JTBD picker — workflow filters are a **discovery filter** (browsing taxonomy), not user-identity collection. The distinction: users self-identify at filter click, not at profile-config time.
- No daily cadence anywhere.

**Dependencies:**

- `src/lib/tiers.ts` from Pricing plan (not directly; Explore is tier-neutral).
- Curated brief content schema — needs `workflows: string[]` + `usage_hint: string` fields added.

---

## 2. Architecture & Data Model

### Database Changes

**Modified `briefs` (curated only, where `is_curated=true`):**

| Column       | Type            | Purpose                                                                    |
| ------------ | --------------- | -------------------------------------------------------------------------- |
| `workflows`  | TEXT[] nullable | e.g., ['content_creator', 'consultant']. Controls workflow filter match.   |
| `usage_hint` | TEXT nullable   | e.g., "Great for your weekly LinkedIn post." Renders below recipe on card. |

**Backfill:** PM-curated list to classify ~20 existing curated briefs — add via seed data PR.

**Cleanup:** if any curated brief has daily cadence stored (e.g., `cadence_label: 'daily'`), retire that field / value.

### API Changes

**Modified: `GET /api/explore/curated`** (existing) — response includes `workflows` + `usage_hint`.

### Component Hierarchy

**New:**

| Component        | File                                        | Purpose                                      |
| ---------------- | ------------------------------------------- | -------------------------------------------- |
| `WorkflowFilter` | `src/components/explore/WorkflowFilter.tsx` | Second filter row — 5 workflow chips + "All" |

**Modified:**

| Component                                  | Changes                                                                                     |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `src/app/(app)/explore/ExploreContent.tsx` | Add `WorkflowFilter` below existing CategoryFilter; filter state syncs to URL search params |
| `ExploreCard` (or equivalent curated card) | Add usage hint slot below recipe; drop any cadence label                                    |
| `src/lib/curated-briefs.ts` (data layer)   | Filter logic for workflow tag matching                                                      |

**Deleted / deprecated:**

- Any "Daily / Weekly / All" cadence filter UI (if exists).

### State Management

- Filter state: URL search params (`?workflow=content-creator&category=tech`) — share-able.
- AND logic between category + workflow filters.
- Empty result state: "No briefs match these filters yet. [Clear filters]"

### Repository & Actor Pattern Compliance

- Existing `curated-brief-config-repository.ts` — add `workflows` + `usage_hint` to returned rows.

---

## 3. Code Reuse Analysis

- Reuses existing category filter pattern.
- Reuses shadcn `Badge` for filter chips.
- Net-new: 1 component + 2 schema columns + filter logic + backfill.

---

## 4. Database Performance Assessment

- `workflows` filter: client-side (cards fetched once; filter applied in React state). No new queries.
- `workflows` column could benefit from a GIN index for future server-side filter, but not needed at v3.1 scale (~50 curated briefs).

---

## 5. Workstream Breakdown

**T1**: Migration — add `workflows TEXT[]` + `usage_hint TEXT` to `briefs` table (nullable). **Small.**

**T2**: Backfill curated briefs with at least 1 workflow tag + usage_hint. PM-managed classification. Seed data SQL. **Small-Medium** (content work, mostly manual).

**T3**: Audit existing curated briefs for any "Daily" cadence metadata; strip if present. Grep the seed SQL + migration history. **Small.**

**T4**: Create `WorkflowFilter` component — 5 chips ("All" + 5 workflows), URL-params synced, AND logic with existing CategoryFilter. **Medium.**

**T5**: Modify `ExploreCard` — add usage_hint slot below recipe block; remove any cadence label. **Small.**

**T6**: Update `ExploreContent` to compose `WorkflowFilter` below `CategoryFilter`; update filter logic to AND both filters. **Small.**

**T7**: Extend curated brief API + repository to include new fields. **Small.**

**T8**: Analytics — `explore_workflow_filter_clicked` (workflow_tag), `explore_card_clicked` (card_id, workflow_filter_active, category_filter_active). **Small.**

**T9**: E2E tests — workflow chips render; selecting a chip filters cards; URL params persist; clear filters works; empty result state; per-card usage hint visible. **Medium.**

**T10**: Vocab sweep — no "Daily" / "Updated daily" anywhere on Explore; all labels use "brief" / "signal"; no "watch / tracker / digest / development". **Small.**

### Dependency Graph

```
T1 (schema) ──→ T2 (backfill) ──→ T7 (API)
T3 (audit) ──→ T5 (card changes)
T4 (WorkflowFilter) ──→ T6 (compose) ──→ T8 (analytics) ──→ T9 (E2E) ──→ T10 (vocab)
```

---

## 6. Testing Strategy

Unit: WorkflowFilter (chip selection, URL params); ExploreCard (usage hint rendering).
Integration: filter AND logic; empty-result branch.
E2E (T9): 5 flows.

---

## 7. Migration & Rollout

- Additive schema — zero-downtime.
- Backfill seed data ships with migration.
- UI additive — no flag required.

---

## 8. Risk Assessment

| Risk                                                              | Severity | Mitigation                                         |
| ----------------------------------------------------------------- | -------- | -------------------------------------------------- |
| Curated briefs lack workflow tags → workflow filter empty for all | Medium   | T2 backfill is hard gate before T4 ships           |
| Usage hint copy feels gimmicky per user                           | Low      | Static marketing copy — easy to adjust post-launch |
| Filter state in URL creates long URLs                             | Low      | Acceptable; standard discovery-page pattern        |
| GIN index needed at scale                                         | Low      | Defer to v3.2 — current scale acceptable           |

---

## 9. Verification Checklist

- [ ] `briefs.workflows` + `usage_hint` columns added
- [ ] All curated briefs have at least 1 workflow tag
- [ ] All curated briefs have usage_hint populated
- [ ] No "Daily" cadence metadata on any curated brief
- [ ] Workflow filter row renders below category filter
- [ ] 5 workflow chips + "All" chip (default selected)
- [ ] Workflow + category filters AND together
- [ ] URL search params reflect filter state
- [ ] Empty filter result: clear-filters CTA shown
- [ ] Per-card usage hint renders below recipe block
- [ ] Per-card: no cadence label (no "Daily" / "Weekly" badge)
- [ ] No "watch / tracker / digest / development" in UI
- [ ] Analytics events fire
- [ ] E2E flows pass
- [ ] `pnpm tsc --noEmit`, `pnpm build`, `pnpm lint` clean

---

## Summary

**10 tasks** adding workflow filters + per-card usage hints to Explore + retiring daily cadence metadata.

NEW: `WorkflowFilter` component; 2 schema columns on `briefs` (`workflows`, `usage_hint`). Backfill of ~20 curated briefs.

Prerequisites: none (tier-neutral surface).
