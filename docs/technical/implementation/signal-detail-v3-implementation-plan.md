# Signal Detail Page V3 + v3.1 Addendum — Engineering Implementation Plan

**Design docs:**

- [`docs/design/ux/signal-detail-page-design-v3.md`](../../design/ux/signal-detail-page-design-v3.md) (base — rescope + action elevation + risk chips)
- [`docs/design/ux/signal-detail-page-design-v4-addendum.md`](../../design/ux/signal-detail-page-design-v4-addendum.md) (v3.1 addendum — Copy citation + Markdown export)
  **Supersedes:** signal-detail-page-design-v2.md
  **Driven by:** v3.1 design sprint — [`docs/design/ux/v3.1-design-plans-index.md`](../../design/ux/v3.1-design-plans-index.md) P2 #11
  **Priority:** v3 base P1 (risk chips + action elevation); addendum P2 (citation + export)
  **Date:** 2026-04-22

---

## 1. Implementation Overview

**Summary:** Rescope significance to strict "implication only" (no title restatement); elevate ACTION above the fold with graceful-empty state; surface risk valence inline via left-border on significance + amber "⚠ Watch" pill in metadata; scope-label IMPACT when personalized ("IMPACT · For {scope}"); enrich metadata row with temporal chip + reading time; show `watchFor` one-line cue on HIGH IMPACT signals. Addendum layers: add Copy citation primary CTA + Export Markdown secondary + Share signal URL + formatted citation / markdown utilities.

**Inherited product decisions:**

- No profile demographic reads — personalization scope is explicit via `personalizationScope` field (emitted by AI pipeline when personalization runs); shared-link viewers see the scope label for context.
- No JTBD-conditional CTA logic.

**Dependencies:**

- AI pipeline work (out-of-scope): emits new fields `sentimentValence`, `riskFlag`, `riskReason`, `watchFor`, `personalizationScope`, stricter `significance` prompt. Many are new fields — schema additions live here.
- `src/lib/tiers.ts` from Pricing plan — gates Export Markdown for Pro+.
- `TierGatedTooltip`, `UpgradeModal` from Pricing plan.
- Existing `/api/signal/[id]/detail` endpoint already returns the signal record; extend response with new fields.

**Key technical challenges:**

- Many AI-emitted fields are schema additions coordinated with the AI pipeline team. UI falls back gracefully when absent (no-op sections).
- "Graceful empty" ACTION / OUTLOOK requires UI to always render the section header, with muted "No action required — informational signal" copy when empty — to avoid silent-missing failure mode.
- Citation formatting + Markdown export are pure client-side utilities; no new endpoints.

---

## 2. Architecture & Data Model

### Database Changes

**New `signals` columns (coordinate with AI pipeline work):**

| Column                  | Type                                               | Purpose                                      |
| ----------------------- | -------------------------------------------------- | -------------------------------------------- |
| `sentiment_valence`     | TEXT enum('risk','opportunity','neutral') nullable | Drives significance left-border              |
| `risk_flag`             | BOOLEAN default false                              | Shows "⚠ Watch" pill                         |
| `risk_reason`           | TEXT nullable                                      | Tooltip content                              |
| `watch_for`             | TEXT nullable                                      | 1-line forward-looking cue, HIGH IMPACT only |
| `personalization_scope` | TEXT nullable                                      | e.g., "education sector" — labeled on IMPACT |
| `published_at`          | TIMESTAMPTZ nullable                               | Temporal chip calculation                    |

Some of these may already be added by Brief page v2 T1 — deduplicate. Coordinate.

### API Changes

**Modified: `GET /api/signal/[id]/detail`** — response includes new fields. UI falls back to existing v2 behavior when absent.

### Component Hierarchy

**New components (v3 base):**

| Component             | File                                            | Purpose                                           |
| --------------------- | ----------------------------------------------- | ------------------------------------------------- |
| `SignalActionBlock`   | `src/components/signal/SignalActionBlock.tsx`   | Elevated ACTION section with graceful-empty state |
| `SignalValenceBorder` | `src/components/signal/SignalValenceBorder.tsx` | Left-border treatment on significance block       |
| `SignalScopeLabel`    | `src/components/signal/SignalScopeLabel.tsx`    | "IMPACT · For {scope}" label helper               |
| `SignalTemporalChip`  | (reuse `TemporalChip` from Brief page v2 T3)    | Date chip                                         |
| `SignalReadingTime`   | `src/components/signal/SignalReadingTime.tsx`   | "N min read" calculator                           |

**New components (addendum):**

| Component              | File                                             | Purpose                                    |
| ---------------------- | ------------------------------------------------ | ------------------------------------------ |
| `CopyCitationButton`   | `src/components/signal/CopyCitationButton.tsx`   | Primary CTA with clipboard + copy feedback |
| `ShareSignalButton`    | `src/components/signal/ShareSignalButton.tsx`    | Copies signal URL                          |
| `ExportMarkdownButton` | `src/components/signal/ExportMarkdownButton.tsx` | Tier-gated Markdown download               |
| `SignalAskButton`      | `src/components/signal/SignalAskButton.tsx`      | Opens Ask chat scoped to signal            |

**New utilities:**

| Utility                | File                         | Purpose                                              |
| ---------------------- | ---------------------------- | ---------------------------------------------------- |
| `formatCitation`       | `src/lib/citation.ts`        | Returns plain-text citation string per addendum §4.1 |
| `formatSignalMarkdown` | `src/lib/signal-markdown.ts` | Returns Markdown payload per addendum §4.3           |

**Modified:**

| Component                                                                   | Changes                                                                                                                                                                                                                                               |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SignalDetailContent` (`src/app/(app)/signal/[id]/SignalDetailContent.tsx`) | Compose new sections: title row with right cluster (Copy / Export / Share / Ask), valence border on significance, elevated ACTION block, scope label on IMPACT, always-render ACTION + OUTLOOK with graceful-empty, back-link shows source brief name |
| `SignalTitle` (or equivalent)                                               | Add right-cluster buttons per addendum                                                                                                                                                                                                                |

### State Management

- Clipboard copy feedback: local useState timer 2s.
- aria-live announcements for accessibility.

### Repository & Actor Pattern Compliance

- Citation + Markdown utilities are pure functions (no data access).
- Signal data already loaded via existing repo methods.

---

## 3. Code Reuse Analysis

- Reuses `TemporalChip` from Brief page v2 T3.
- Reuses `ExportDropdown` pattern — but simplified to single Markdown option for signals.
- Reuses `TierGatedTooltip` + `UpgradeModal` from Pricing plan.
- Net-new: 8 components, 2 utilities, 6 schema columns.

---

## 4. Database Performance Assessment

- No new queries. New columns all nullable.
- **Low** cost.

---

## 5. Workstream Breakdown

### v3 Base

**T1**: Migration — add `sentiment_valence`, `risk_flag`, `risk_reason`, `watch_for`, `personalization_scope`, `published_at` to `signals`. Coordinate with Brief page v2 T1 to avoid duplicate migrations. **Small.**

**T2**: Extend `GET /api/signal/[id]/detail` response to include new fields. **Small.**

**T3**: Create `SignalActionBlock` with graceful-empty state ("No action required — informational signal"). **Small.**

**T4**: Create `SignalValenceBorder` + `SignalScopeLabel` presentational components. **Small.**

**T5**: Reuse `TemporalChip` from Brief page v2 T3; create `SignalReadingTime` (compute from content length). **Small.**

**T6**: Refactor `SignalDetailContent` to compose new sections:

- Title row with metadata (temporal + reading time + risk pill)
- Breadcrumb with source brief title (fallback: "Back to Brief")
- Elevated ACTION block at top (teaser + full render)
- Significance with valence border
- SITUATION / IMPACT (with scope label) / OUTLOOK
- Always-render ACTION + OUTLOOK with graceful-empty
- Sources + Intelligence Assist (existing — unchanged)
  **Large.**

### Addendum

**T7**: Create `formatCitation()` + `formatSignalMarkdown()` utilities. Unit tests on various signals including edge cases (missing significance, multiple sources, no actions). **Small.**

**T8**: Create `CopyCitationButton` with clipboard + 2s feedback + aria-live. **Small.**

**T9**: Create `ShareSignalButton` (copies `/signal/{id}` URL). **Small.**

**T10**: Create `ExportMarkdownButton` with tier gating (Pro+); disabled state with tooltip + upgrade modal on click. Download via `Blob` + anchor link. **Small.**

**T11**: Create `SignalAskButton` — opens Ask chat panel scoped to signal (reuses existing Ask chat component). **Small.**

**T12**: Wire all 4 buttons into `SignalTitle` right cluster per addendum §3. Mobile layout: Copy citation full-width primary, others in row below. **Medium.**

### Cross-cutting

**T13**: Feature flag `signal_page_v3_enabled` for staged rollout. **Small.**

**T14**: Analytics — `signal_citation_copied`, `signal_markdown_exported`, `signal_link_shared`, `signal_ask_clicked`, `signal_action_rendered_empty` (to monitor AI pipeline reliability). **Small.**

**T15**: Vocab sweep — no "reference"/"quote"/"snippet" on signal page; "citation" only; no "daily" framing. **Small.**

**T16**: E2E tests — elevated ACTION visible above fold; risk pill shows when flagged; scope label renders when personalized; Copy citation yields expected format; Markdown export downloads file; tier gating correct; graceful-empty ACTION renders readable message. **Large.**

### Dependency Graph

```
T1 (schema) ──→ T2 (API) ──→ [T3, T4, T5] (v3 components) ──→ T6 (compose v3) ──→ T13 (flag) ──→ T16 (E2E) ──→ T15 (vocab)
T7 (utilities) ──→ [T8, T9, T10, T11] (addendum buttons) ──→ T12 (compose addendum title row) ──→ T14 (analytics)
T12 depends on T6 (signal layout must exist)
```

---

## 6. Testing Strategy

Unit: each v3 component + addendum utility/button.
Integration: API response shape; Ask chat panel integration.
E2E (T16): 10 flows covering v3 rescope behaviors + addendum features + graceful-empty.

Coverage: >85%.

---

## 7. Migration & Rollout

- Schema migration (T1) coordinated with Brief page v2 T1 (shared fields).
- UI behind `signal_page_v3_enabled` flag; 48h staged rollout.
- Addendum ships as follow-up PR after v3 base lands.

---

## 8. Risk Assessment

| Risk                                                         | Severity | Mitigation                                                                          |
| ------------------------------------------------------------ | -------- | ----------------------------------------------------------------------------------- |
| AI pipeline doesn't populate `sentiment_valence` reliably    | Medium   | UI shows no border when null — graceful fallback; monitor emission rate post-launch |
| Citation format looks bad in destination apps                | Medium   | T7 tests cover edge cases; preview via screenshots in PR                            |
| Markdown export produces broken syntax for edge-case signals | Low      | T7 tests ensure Markdown validity                                                   |
| Graceful-empty ACTION section confuses users                 | Low      | Copy is tested; backup: suppress section entirely if empty for N% of signals        |
| Duplicate migration with Brief page v2 T1                    | Medium   | Coordinate — same PR or sequential merge with explicit column check                 |

---

## 9. Verification Checklist

### v3 base

- [ ] Significance block has valence left-border when `sentiment_valence` set (red/green/none)
- [ ] IMPACT shows "· For {scope}" label when `personalization_scope` set
- [ ] ACTION elevated above fold (teaser below significance + full render)
- [ ] ACTION graceful-empty copy when absent
- [ ] OUTLOOK always renders (graceful-empty when absent)
- [ ] Metadata row: temporal chip + reading time + share button + optional risk pill
- [ ] Back-link: "← Back to {brief topic label}" (fallback "Back to Brief")
- [ ] HIGH IMPACT signals show `watch_for` 1-line cue below ACTION

### Addendum

- [ ] Right cluster: Copy citation (primary) / Export / Share / Ask
- [ ] Copy citation format matches §4.1 exactly (plain text, no markdown)
- [ ] Copy feedback "Copied ✓" visible 2s + aria-live
- [ ] Export Markdown disabled on Free/Starter with tooltip; click opens Upgrade modal
- [ ] Export format matches §4.3 Markdown structure
- [ ] Share copies `/signal/{id}` URL (not brief URL)
- [ ] Ask opens chat panel scoped to signal
- [ ] Mobile: Copy citation full-width primary on its own row

### Cross-cutting

- [ ] No "snippet"/"quote"/"reference" in UI
- [ ] No "daily" framing
- [ ] E2E flows pass
- [ ] `pnpm tsc --noEmit`, `pnpm build`, `pnpm lint` clean

---

## Summary

**16 tasks** implementing Signal Detail v3 rescope + v3.1 addendum citation / Markdown export.

v3 base rescopes: significance = implication only, ACTION elevated, graceful-empty, risk chips, scope label, enriched metadata. Addendum adds: Copy citation (primary), Markdown export (Pro+), share signal URL.

NEW components: SignalActionBlock, SignalValenceBorder, SignalScopeLabel, SignalReadingTime, CopyCitationButton, ShareSignalButton, ExportMarkdownButton, SignalAskButton. NEW utilities: formatCitation, formatSignalMarkdown. 6 schema columns on signals.

Prerequisites: AI pipeline work for field emission; Pricing plan for tier gating; Brief page v2 T1/T3 coordination for shared schema + TemporalChip.
