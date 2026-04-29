# Explore Page Design v2 Addendum: Workflow Filters & Usage Hints

**Extends:** [`explore-page-design.md`](./explore-page-design.md) (v1)
**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.7
**Date:** 2026-04-22
**Priority:** P2 (post-launch polish)
**Scope:** Minor inline updates — filter cleanup + workflow hint per card. No structural redesign.

---

## Context

Explore page v1 already aligns with v3.1 framing in most respects (discovery framing is OK; browsing is grid-suited; v3 §11 status: ✅).

Three v3.1 tightening points remain:

1. **Daily cadence metadata may exist on legacy curated briefs** — needs audit + cleanup
2. **Daily filter option may exist** — must be removed
3. **No persona/workflow filters** — discovery is currently topic-only; workflow filters help ICP self-identification (mirror landing-page-v2 personas)

This addendum specifies the cleanup + new filters + per-card usage hints. Existing layout, grid, and card structure preserved.

---

## Changes from v1

| #   | Change                                                                                                 | Section | Why                                                                                                                              |
| --- | ------------------------------------------------------------------------------------------------------ | ------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Audit all curated briefs for cadence metadata**; ensure none surface "daily" anywhere                | §3      | v3.1 is weekly-only; legacy curated briefs may carry stale metadata.                                                             |
| 2   | **Remove any Daily filter** option from filter UI                                                      | §3      | Per word-level audit §1.                                                                                                         |
| 3   | **Add workflow-oriented filters**: "For content creators / consultants / PMs / founders / policy pros" | §3      | Mirrors landing-page-v2 personas. ICP self-identification at discovery surface.                                                  |
| 4   | **Add per-card usage hint**: "Great for your weekly LinkedIn post" / "Great for Monday team syncs"     | §4      | Grounds discovery in artifact destination — answers "what do I produce with this?" before the user has to imagine it themselves. |
| 5   | **Vocabulary sweep**: any remaining "watch" / "tracker" / "digest" references → "brief" / "signal"     | All     | Per nomenclature §2.                                                                                                             |

---

## 1. Filter Section — Updated

### 1.1 Filter chips (top of page)

**v1 filter chips (kept):**

- Categories: Markets / Tech / Policy / etc.

**Removed:**

- Any "Daily / Weekly / All" cadence filter

**New: Workflow filters as a second row**

```
[All]  [For content creators]  [For consultants]  [For PMs]  [For founders]  [For policy pros]
```

**Specs:**

- Container: `flex flex-wrap gap-2 mt-3`
- Each chip: shadcn `Badge` with click handler; `variant="secondary"` default, `variant="default"` when selected
- "All" is default; selecting a workflow chip filters cards to those tagged with that workflow
- Selecting "All" clears workflow filter
- Independent of category chips — both filter types AND together

### 1.2 Filter behavior

- Filter state persists in URL search params (`?workflow=content-creator&category=tech`) — share-able
- Filter applies client-side (no extra API call); cards have a `workflows: string[]` metadata field
- Empty filter result: "No briefs match these filters yet. [Clear filters]"

### 1.3 Workflow tags taxonomy

| Workflow filter              | Tag value         | Curated brief examples                                                 |
| ---------------------------- | ----------------- | ---------------------------------------------------------------------- |
| For content creators         | `content_creator` | Trending AI tools, social media platform updates, creator-economy news |
| For consultants              | `consultant`      | Industry weekly digests, client-facing market summaries                |
| For PMs                      | `pm`              | Competitor product launches, category share shifts                     |
| For founders                 | `founder`         | Startup funding, founder operations, leadership trends                 |
| For policy / regulatory pros | `policy`          | Regulatory developments, compliance updates                            |

Curated briefs can carry multiple tags.

---

## 2. Card Updates

### 2.1 Per-card usage hint

**Location:** Below the intelligence recipe block, above the "View latest brief" CTA

**Spec:**

```
Great for your weekly LinkedIn post.
```

- Class: `text-xs text-muted-foreground italic`
- Always 1 line, always "Great for {context}." pattern
- Sourced from curated brief metadata field `usage_hint: string` (or composed from primary `workflows` tag)

**Examples per workflow tag:**

| Workflow        | Usage hint examples                       |
| --------------- | ----------------------------------------- |
| content_creator | "Great for your weekly LinkedIn post."    |
| consultant      | "Great for Friday client updates."        |
| pm              | "Great for bi-weekly competitor reviews." |
| founder         | "Great for Monday team syncs."            |
| policy          | "Great for weekly regulatory digests."    |

If a brief carries multiple workflow tags, default to the primary one (most-tagged or first-listed).

### 2.2 Cadence display on cards

**Removed:** Any "Daily" / "Updated daily" badge or label

**Replaced with:** Implicit weekly framing — cards show "Updated weekly" only if the user explicitly asks (e.g., on hover for full metadata) or omitted entirely (since all curated briefs are weekly).

Recommended default: omit cadence label entirely. Discovery cards focus on topic + workflow fit; cadence is implied.

### 2.3 CTA copy

- v1 "View latest brief" → kept (already correct nomenclature)
- "Follow this brief" → kept (already correct)

---

## 3. Microcopy

| Surface                          | Copy                                                                                           |
| -------------------------------- | ---------------------------------------------------------------------------------------------- |
| Workflow filter row label (a11y) | "Filter by workflow"                                                                           |
| Workflow filter chips            | "All", "For content creators", "For consultants", "For PMs", "For founders", "For policy pros" |
| Card usage hint                  | "Great for {context}."                                                                         |
| Empty filter result              | "No briefs match these filters yet. [Clear filters]"                                           |

---

## 4. Verification Checklist

### Cadence cleanup

- [ ] No "Daily" filter chip rendered
- [ ] No "Updated daily" / "Daily cadence" label on any curated card
- [ ] All curated briefs in CMS verified weekly-only

### Workflow filters

- [ ] 5 workflow chips render below category chips
- [ ] "All" is default selected
- [ ] Workflow filter ANDs with category filter
- [ ] URL params persist filter state
- [ ] Empty result shows clear-filters CTA

### Per-card usage hints

- [ ] Every curated brief card shows 1-line usage hint below recipe
- [ ] Hint text matches "Great for {context}." pattern
- [ ] Hint sourced from card's `usage_hint` field (or composed from primary workflow tag)

### Vocabulary

- [ ] No "watch / tracker / digest / development" anywhere
- [ ] All labels use "brief" / "signal"

### Done-criteria from alignment-tasks §6

- [ ] Doc references core-design-philosophy.md as source
- [ ] No "daily / real-time / live / alert / dashboard" framing

---

## Implementation Notes

### Data changes

- Curated brief schema gains `workflows: string[]` array and `usage_hint: string`
- Migration: backfill existing curated briefs with at least 1 workflow tag (PM-team to manually classify) and a usage hint
- New curated briefs require these fields at submission time

### Component changes

| Component (path)                                     | Status        | Notes                                                        |
| ---------------------------------------------------- | ------------- | ------------------------------------------------------------ |
| `src/app/(app)/explore/page.tsx`                     | **MODIFIED**  | Render workflow filter row                                   |
| `src/components/explore/CategoryFilter.tsx`          | **UNCHANGED** | Existing category chips                                      |
| `src/components/explore/WorkflowFilter.tsx`          | **NEW**       | Second filter row                                            |
| `src/components/explore/ExploreCard.tsx` (or equiv.) | **MODIFIED**  | Add usage hint slot below recipe block; remove cadence label |
| `src/lib/curated-briefs.ts` (data layer)             | **MODIFIED**  | Schema additions; filter logic                               |

### Analytics

- `explore_workflow_filter_clicked` (workflow tag)
- `explore_card_clicked` (card_id, workflow_filter_active, category_filter_active)

---

## Out of scope

<!-- Personalized "For you" filter removed: relied on a profile JTBD field that no longer exists per 2026-04-22 product decision. If a future personalization feature returns, it should derive from the user's existing brief recipes (not from a separate intent question). -->

- Sort options (popularity / recency) — v1 already has, unchanged
- Curated brief preview embed on hover — v3.2
