# Brief Page V2 + v3.1 Addendum — Engineering Implementation Plan

**Design docs:**

- [`docs/design/ux/brief-page-design-v2.md`](../../design/ux/brief-page-design-v2.md) (base — signal layout restructure)
- [`docs/design/ux/brief-page-design-v2-addendum.md`](../../design/ux/brief-page-design-v2-addendum.md) (v3.1 addendum — title row, timestamp, footer)
  **Supersedes:** legacy digest-page design; current ExecutiveSummary + DevelopmentList implementation
  **Driven by:** v3.1 design sprint — [`docs/design/ux/v3.1-design-plans-index.md`](../../design/ux/v3.1-design-plans-index.md) P1 #5
  **Priority:** v2 base P1 (post-Briefs-page); addendum P1 (follows v2 base)
  **Date:** 2026-04-22

---

## 1. Implementation Overview

**Summary:** Drop the 4-row Executive Summary block on `/brief/[id]`. Strengthen per-signal cards with temporal chip, risk pill, source-diversity badge, optional watch-for line. Unify desktop + mobile with a single accordion interaction model (UPDATES rows tap-to-expand in place; HIGH IMPACT cards stay full). Tighten the brief header title row with right-cluster Share / Export / Ask buttons, absolute Week-of timestamp, and a footer "Next brief arrives [Day]" rhythm cue. Tier-gate Export (Pro+) with upsell tooltip for Free / Starter.

**Scope note:** This plan combines the v2 base (structural restructure) and the v3.1 addendum (title-row + footer polish). The addendum formally depends on v2 base landing first, but engineering is small enough that both land in a single PR stack.

**Inherited product decisions:**

- No JTBD reads anywhere on page (verified absent).
- No profile demographic reads (no industry/role/etc. used in rendering).
- No "Daily" framing — absolute Week-of stamp replaces.

**Dependencies inherited:**

- **Onboarding v2 T1**: schema `briefs.delivery_day_of_week`, `delivery_time_slot`, `is_scheduled` consumed for "Next brief arrives" footer computation.
- **Briefs Page v4 T6**: `ExportDropdown` component introduced — this plan uses the same component (single source of truth).
- **Pricing page plan** (`src/lib/tiers.ts`): tier source of truth — drives Export gating + upgrade CTA tier labels.
- **AI Pipeline work (out of scope)**: emits new schema fields (`topicLabel`, `publishedAt`, `sourceOutlets`, `riskFlag`, `riskReason`, `watchFor`) per v2 §8 — flagged as separate task below.

**Key technical challenges:**

- ExecutiveSummary component removal must not orphan tests; BriefContentBody composition updated in single PR.
- Existing mobile-specific `BriefSignalList` split — unify to single accordion.
- PDF/Markdown export endpoint creation (server-side rendering via Puppeteer or a server-only markdown-to-pdf pipeline) — may be a large task; scope below.
- Risk pill + temporal chip + outlet diversity depend on AI pipeline fields — UI falls back gracefully when absent.

---

## 2. Architecture & Data Model

### Database Changes

**No new columns required for v2 base UI.** Schema additions emitted by AI pipeline (non-blocking for UI fallback):

| Field                    | Table   | Type                  | Purpose                                                                  |
| ------------------------ | ------- | --------------------- | ------------------------------------------------------------------------ |
| `briefs.topic_label`     | briefs  | text nullable         | AI-synthesized 2-6 word topic label (replaces raw user prompt in header) |
| `signals.published_at`   | signals | timestamptz nullable  | Per-signal source publish time — drives temporal chip                    |
| `signals.source_outlets` | signals | text[] nullable       | Unique outlet domains — drives outlet diversity badge                    |
| `signals.risk_flag`      | signals | boolean default false | AI-flagged risk indicator                                                |
| `signals.risk_reason`    | signals | text nullable         | Risk tooltip content                                                     |
| `signals.watch_for`      | signals | text nullable         | Forward-looking cue — HIGH IMPACT cards only                             |

**Optional new column** for mid-week regeneration (per addendum §3.4):

| Field                    | Table   | Purpose                                                  |
| ------------------------ | ------- | -------------------------------------------------------- |
| `digests.regenerated_at` | digests | timestamptz nullable; set when user manually regenerates |

**Migrations:** all nullable additive — zero-downtime. Shipped as separate migration bundled with AI pipeline work OR as T1 here if AI work lags.

### API Changes

**Modified endpoint: `GET /api/brief/[id]`**

- Existing response structure preserved.
- Add new fields to response: `topic_label`, `signal[].published_at`, `signal[].source_outlets`, `signal[].risk_flag`, `signal[].risk_reason`, `signal[].watch_for`, `digest.regenerated_at`.
- UI falls back gracefully when fields absent.

**New endpoints (Export):**

- `GET /api/brief/[id]/export?format=pdf` — Pro+ only. Returns PDF blob.
- `GET /api/brief/[id]/export?format=markdown` — Pro+ only. Returns Markdown text.
- `GET /api/brief/[id]/export?format=csv` — Business only. Returns CSV of signal data.
- Tier enforcement: reads user tier, 403 with `code: EXPORT_TIER_REQUIRED` for insufficient tier.
- PDF generation: server-side via `@sparticuz/chromium` + Puppeteer (already used elsewhere? verify) OR pre-render from React via `react-pdf`. **Decision**: start with `react-pdf` (lightweight, no Chromium dep) for V1 — Markdown-to-PDF only. Revisit if rich formatting needed.

**No changes to `POST /api/briefs/{id}/ask`** (existing Q&A endpoint consumed by Ask button).

### Component Hierarchy

**Renames:**

| Current                                     | v2                               | Reason                                                    |
| ------------------------------------------- | -------------------------------- | --------------------------------------------------------- |
| `src/components/brief/BriefPageHeader.tsx`  | (modify, keep name)              | Add right-cluster buttons + Week-of timestamp             |
| `src/components/brief/BriefSignalCard.tsx`  | (modify, keep name)              | Add temporal chip, risk pill, source diversity, watch-for |
| `src/components/brief/BriefSignalList.tsx`  | (modify, keep name)              | Unify desktop + mobile; add accordion state hook          |
| `src/components/brief/ExecutiveSummary.tsx` | DELETE after render path removed | No longer used                                            |

**New components:**

| Component       | File                                     | Purpose                                                                                                  |
| --------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `BriefFooter`   | `src/components/brief/BriefFooter.tsx`   | "Next brief arrives [Day]" footer with Edit schedule link; variant logic per user state                  |
| `BriefTitleRow` | `src/components/brief/BriefTitleRow.tsx` | Extracted title-row with right-cluster buttons + absolute timestamp (lifted from header for testability) |
| `ExportButton`  | `src/components/brief/ExportButton.tsx`  | Tier-gated Export dropdown wrapping `ExportDropdown` (Briefs Page v4 T6) with upgrade-modal integration  |
| `AskButton`     | `src/components/brief/AskButton.tsx`     | Opens Ask chat panel anchored to this brief                                                              |
| `SignalRow`     | `src/components/brief/SignalRow.tsx`     | Expandable accordion row for UPDATES (replaces mobile-only list item)                                    |
| `TemporalChip`  | `src/components/brief/TemporalChip.tsx`  | "Today"/"Yesterday"/"Nd ago"/"Mon Apr 14" helper chip                                                    |
| `RiskPill`      | `src/components/brief/RiskPill.tsx`      | "⚠ Watch" pill with tooltip                                                                              |
| `SourceBadge`   | `src/components/brief/SourceBadge.tsx`   | "5 sources · 3 outlets" badge                                                                            |

**Modified components:**

| Component          | Changes                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------- | ------- |
| `BriefContent`     | Drop `<ExecutiveSummary>`; compose `<BriefTitleRow>`, signal list, `<BriefFooter>`                            |
| `BriefContentBody` | Drop `<ExecutiveSummary>` render; recompose with new layout                                                   |
| `BriefPageHeader`  | Extract title row into new `BriefTitleRow`; keep container semantics                                          |
| `BriefSignalCard`  | HIGH IMPACT: add header row (temporal + risk + sources), watch-for line, enriched writing guidance assumption |
| `BriefSignalList`  | Remove `md:` split; add single-expansion accordion state (`useState<string                                    | null>`) |

**Reused (from other plans):**

- `ExportDropdown` from Briefs Page v4 T6 — wrapped here in `ExportButton` for upgrade-modal integration.
- `ShareButton` from existing implementation.
- Tier reads from `src/lib/tiers.ts` (Pricing plan).

**Deleted:**

- `ExecutiveSummary.tsx` + test (after T12 verifies no other callers).
- Mobile-specific signal list item (if it exists as a separate file).

### State Management

- **Accordion state**: `const [expandedSignalId, setExpandedSignalId] = useState<string | null>(null)` in `BriefSignalList`; toggle via row click; one-at-a-time.
- **Reduced motion**: read via CSS `prefers-reduced-motion` — disables expand animation.
- **Export loading state**: per-button loading indicator during export fetch.

### Repository & Actor Pattern Compliance

- New export endpoints: use `getActor()` for authorization; route through `brief-config-repository.findById()` + `brief-output-repository` (or delivery equivalent) for data access.
- No direct `supabase.from()` in new code.

---

## 3. Code Reuse Analysis

- **Existing reuse**: shadcn `Card`, `Badge`, `Button`, `DropdownMenu`, `Tooltip`, `Collapsible`.
- **Cross-plan reuse**:
  - `ExportDropdown` component (Briefs Page v4 T6)
  - Tier source of truth `src/lib/tiers.ts` (Pricing plan)
  - Upgrade modal (Pricing plan)
  - `formatBriefTimestamp()` helper — NEW, also usable by Weekly Email, Share page
- **Existing patterns**: server/client component split, SWR-style refetch, analytics event tracking.
- **Net-new**: 8 components, 3 new API endpoints (export × 3 formats), 1 date-format utility, ~6 optional schema fields.

---

## 4. Database Performance Assessment

- **No new reads per page load** beyond existing (single query for brief + signals).
- **Export endpoints**: on-demand, charged per click. PDF generation adds ~500-2000ms server time — acceptable UX with loading state.
- **New columns**: all nullable; no index additions needed.
- **Cost estimate**: **Low** steady state. Export endpoints amortize over tier-paying users.

---

## 5. Workstream Breakdown

### Delta Tasks

**T1**: (Conditional) AI pipeline schema additions — `briefs.topic_label` + 5 signal fields + `digests.regenerated_at`. Migration + updated types. **Small.** Files: `supabase/migrations/{ts}_brief_v2_schema_additions.sql`.

**T2**: Add `formatBriefTimestamp()` + `formatTemporalChip()` helpers to `src/lib/utils/dates.ts`. Unit tests covering Week-of, Delivered, regenerated, relative-chip, absolute-fallback. **Small.**

**T3**: Create `TemporalChip`, `RiskPill`, `SourceBadge` presentational components with unit tests. **Small.**

**T4**: Create `BriefTitleRow` — extract from existing header + add right cluster + absolute timestamp per addendum §3. **Medium.**

**T5**: Create `ExportButton` — wraps `ExportDropdown` (Briefs Page v4 T6) with tier-gated tooltip + upgrade-modal integration. **Small.**

**T6**: Create `AskButton` — opens Ask chat panel anchored to brief. **Small.**

**T7**: Create export endpoints `GET /api/brief/[id]/export?format={pdf|markdown|csv}` — tier enforcement + format-specific generators. **Medium.**

**T8**: Refactor `BriefSignalCard` (HIGH IMPACT) — add TemporalChip, RiskPill, SourceBadge, watch-for line. Drop summary block. **Medium.**

**T9**: Create `SignalRow` (UPDATES collapsed row + expanded state). Accordion pattern with `aria-expanded` + keyboard nav. **Medium.**

**T10**: Refactor `BriefSignalList` — drop mobile-specific path; compose `BriefSignalCard` (HIGH IMPACT) and `SignalRow` (UPDATES) with single-expansion accordion state. **Medium.**

**T11**: Create `BriefFooter` — "Next brief arrives [Day]" with variant logic (scheduled/paused/free/at-cap/anonymous). Reuses formatter from T2. **Small.**

**T12**: Compose new layout in `BriefContent` / `BriefContentBody` — drop `<ExecutiveSummary>` render, integrate `BriefTitleRow` + new signal list + `BriefFooter`. **Medium.**

**T13**: Delete `ExecutiveSummary.tsx` + tests after grep-verify zero callers. **Small.**

**T14**: Vocab sweep — "Last updated" / "as of" / "today's brief" removed per addendum §6. Grep user-facing strings. **Small.**

**T15**: E2E tests via `/write-e2e` skill — flows: paid-scheduled (header + footer + schedule link), Free (export disabled tooltip), Pro (export PDF download), Business (export CSV), accordion expand/collapse/one-at-a-time, mobile unified interaction, anonymous (no back link, no footer edit), risk pill on flagged signal. **Large.**

### Dependency Graph

```
T1 (schema) ──→ T7 (export) ──┐
T2 (formatters) ──→ T4 (TitleRow) ─→ T5 (ExportButton) ─→ T6 (AskButton) ─┤
T3 (primitives) ──→ T8 (SignalCard) ─→ T9 (SignalRow) ─→ T10 (SignalList)┤
T11 (Footer) ────────────────────────────────────────────────────────────┤
                                                                          ├→ T12 (compose) → T13 (delete) → T14 (vocab) → T15 (E2E)
```

Critical path: T1 → T7, T2 → T4 → T5/T6, T3 → T8 → T9 → T10, T11 → T12 → T13 → T14 → T15.

---

## 6. Testing Strategy

**Unit**: formatters (T2), primitives (T3), BriefTitleRow (T4 — variant states), ExportButton (T5 — tier gating), signal components (T8, T9), SignalList accordion state (T10), Footer variants (T11).

**Integration**: export endpoints (T7) — tier enforcement across all 4 tiers × 3 formats.

**E2E** (T15): 8 flow tests covering happy path + edge cases + anonymous variant. Required `data-testid`: `brief-title-row`, `brief-footer`, `signal-row` (with `data-expanded`), `export-button` (with `data-tier-locked`), `ask-button`, `risk-pill`, `temporal-chip`.

Coverage target: >85% on new code.

---

## 7. Migration & Rollout

- **Schema** (T1) ships first when AI pipeline work lands; otherwise ship as a dedicated migration PR. Additive + nullable — zero-downtime.
- **UI** behind optional `brief_page_v2_enabled` PostHog flag for 48h staged rollout. Flag-off path renders existing ExecutiveSummary layout.
- **Export endpoints** ship once the export generators are verified on dev.
- **Rollback**: flag flip to false restores existing UI.

---

## 8. Risk Assessment

| Risk                                                                                  | Severity | Mitigation                                                                                                                             |
| ------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| AI pipeline fields (`topic_label`, `risk_flag`, etc.) not populated for legacy briefs | Medium   | UI falls back gracefully — topic_label absent → render raw prompt; risk_flag absent → no pill; outlets absent → show source count only |
| PDF export generation fails for complex briefs                                        | Medium   | Graceful error → fallback to Markdown download; Sentry logs failures                                                                   |
| Accordion single-expansion UX confuses users used to multi-expansion                  | Low      | Research-backed pattern (NN/g); verify in E2E                                                                                          |
| Mobile accordion tap region too small                                                 | Low      | T9 tests touch-target ≥44px                                                                                                            |
| Executive Summary removal breaks expected screenshots in marketing                    | Low      | Communicate internally; marketing screenshots regenerated post-launch                                                                  |
| Risk pill noise if AI over-flags                                                      | Medium   | Threshold tuning in AI prompt; monitor flag rate; adjust heuristics                                                                    |

---

## 9. Verification Checklist

- [ ] Executive Summary block NOT rendered (verified by grep: zero `<ExecutiveSummary` references on brief page)
- [ ] Title row renders Topic Label (or falls back to tracker title) + absolute Week-of / Delivered timestamp
- [ ] Right cluster: Share / Export / Ask buttons in that order
- [ ] Export tier-gated: Free/Starter disabled with tooltip "Export to PDF · Pro feature — from $19.99/mo"
- [ ] No relative time strings on page (grep: "ago", "last updated", "as of", "today's brief" → zero in user-facing UI)
- [ ] Signal cards show TemporalChip, RiskPill (when flagged), SourceBadge
- [ ] HIGH IMPACT card shows optional watch-for line when present
- [ ] UPDATES accordion: tap expands, one-at-a-time, "Open signal →" navigates preserving scroll
- [ ] Zero-HIGH-IMPACT brief auto-expands first UPDATES row
- [ ] Mobile uses same accordion pattern (no separate mobile list)
- [ ] Footer: "Next brief arrives Monday, [Date]" + Edit delivery schedule link
- [ ] Footer variants correct per user state (paused / Free / at-cap / anonymous)
- [ ] Mid-week regen shows both timestamps (Originally + Regenerated)
- [ ] Anonymous: no back link, no Edit schedule, anonymous CTA instead
- [ ] Export endpoints return 403 for insufficient tier
- [ ] E2E flows pass (8 tests)
- [ ] `pnpm tsc --noEmit`, `pnpm build`, `pnpm lint` clean
- [ ] Vocab sweep verified

---

## Summary

**15 Delta Tasks** implementing Brief Page v2 structural restructure + v3.1 addendum title row / timestamp / footer polish. Drops ExecutiveSummary, strengthens signal cards, unifies mobile/desktop interaction, adds absolute timestamp + artifact-style right cluster + rhythm-cue footer.

Renames: ExecutiveSummary DELETED; BriefTitleRow / BriefFooter / ExportButton / AskButton / SignalRow / TemporalChip / RiskPill / SourceBadge NEW. ExportDropdown reused from Briefs Page v4.

Prerequisites: AI pipeline schema fields (T1 can ship separately); `ExportDropdown` from Briefs Page v4 T6; tier source of truth from Pricing plan.
