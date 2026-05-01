# v3 Workflow Pivot — Master Design Plan

> **📌 Orchestration index for the v3 pivot redesign pass.**
> This doc lists _what changes_ and in _what order_. It does NOT contain individual surface designs — each affected surface gets its own design doc in this folder, drafted one at a time per the phased decomposition workflow.

**Date:** 2026-04-30
**Status:** Tier architecture locked (Approach A, dual-variable). Launch-data-driven iteration thereafter.
**Strategic source:** [`../app-positioning-v3-workflow-pivot.md`](../app-positioning-v3-workflow-pivot.md)
**Supersedes:** First v3.1 pass (rolled back 2026-04-30 due to plan sprawl)

---

## 0) Locked Decisions

These are no longer up for debate during the redesign pass. If launch data signals miscalibration, revisit _after_ baseline conversion data is in (≥4 weeks post-launch).

### Tier architecture: dual-variable (slots + credits)

|                           | **Free**    | **Starter** | **Pro** ⭐     | **Business**         |
| ------------------------- | ----------- | ----------- | -------------- | -------------------- |
| **Price**                 | $0          | $7.99/mo    | $19.99/mo      | $49.99/mo            |
| **Brief configs (saved)** | Unlimited   | Unlimited   | Unlimited      | Unlimited            |
| **Weekly slots**          | 0           | **2**       | **10**         | **30**               |
| **Credits**               | 40 lifetime | **300/mo**  | **1,500/mo**   | **5,000/mo**         |
| **Email delivery**        | —           | ✓           | ✓              | ✓                    |
| **Exports**               | —           | —           | PDF + Markdown | PDF + Markdown + CSV |
| **Team share**            | —           | —           | —              | Up to 3 recipients   |
| **History**               | 14d         | 90d         | 1y             | 2y                   |
| **Priority queue**        | —           | —           | ✓              | ✓                    |
| **Title-gen rate limit**  | 20/day      | 100/day     | 100/day        | 100/day              |

### Credit-to-action mapping

| Action                            | Credits | COGS                   |
| --------------------------------- | ------- | ---------------------- |
| Ask Q&A (cached evidence)         | **1**   | $0.003                 |
| Ask Q&A (with live web)           | **4**   | $0.013                 |
| Generate brief manually           | **8**   | $0.025                 |
| Generate brief title (new config) | **0**   | $0.0005 (rate-limited) |

### Cadence model

- **Weekly is the only scheduled cadence.** Daily and 2×/week paths are removed entirely.
- **Manual brief regeneration** (8 credits) handles any ad-hoc or sub-weekly need.
- **Brief configs are unlimited** — title generation rate-limited per tier.

### What's NOT changing

- Tier prices ($7.99 / $19.99 / $49.99) — corrected COGS shows healthy margins
- Stripe integration (no price ID changes)
- v2 AI pipeline (Stage A → B1 → B2 → C → Q)
- Brief page v2 + Signal detail v3 designs (already aligned with workflow framing)
- Brand voice, banned words, "Brief / Signal" nomenclature
- Marketing/distribution channel strategy
- Consulting-business synergy rules

---

## 1) Surfaces Affected — Inventory

Grouped by category, with the surface's _role in the pivot_ and the _trigger for change_. Each row will spawn its own design doc in this folder when its phase comes up.

### Foundation (code-only; no UX surface)

| #   | Surface                                           | Role                    | Why it changes                                                     |
| --- | ------------------------------------------------- | ----------------------- | ------------------------------------------------------------------ |
| F1  | `src/lib/tier/limits.ts`                          | Tier source of truth    | Slot counts + credit allowances + drop `trackers_max` enforcement  |
| F2  | `src/inngest/functions/daily-cron.ts`             | Daily generation runner | **Delete.** No daily cadence in v3                                 |
| F3  | DB schema: `slot_type` enum + tracker count limit | Slot tracking           | Drop `'daily'` from enum (or stop using); remove tracker-count cap |
| F4  | Title-gen rate limiter                            | New control             | Add 20/day Free, 100/day paid throttle                             |

### Tier-aware UI primitives (cross-cutting)

| #   | Surface                                             | Role              | Why it changes                                                      |
| --- | --------------------------------------------------- | ----------------- | ------------------------------------------------------------------- |
| U1  | Cadence picker (`CadencePicker.tsx`)                | Brief create/edit | Drop "Daily" option                                                 |
| U2  | Slot assignment dialog (`SlotAssignmentDialog.tsx`) | Slot UX           | Single dimension (weekly only); copy refresh                        |
| U3  | Overview stats (`OverviewStats.tsx`)                | Tier dashboard    | Drop daily slot column; reframe to "weekly briefs on autopilot"     |
| U4  | Credit display / budget meter                       | Credit UI         | Reflects new mapping; low-credit affordance (non-blocking advisory) |

### Top-level pages

| #   | Surface                                | Role                    | Why it changes                                                                                              |
| --- | -------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| P1  | **Pricing page**                       | Tier comparison table   | New 2-axis table (slots + credits + workflow features); category-boundary upgrade copy per §4.6             |
| P2  | **Onboarding flow**                    | First-run setup         | Drop industry/role/company-size questions (relevance lives in brief config); cadence step shows weekly-only |
| P3  | **Briefs list (`/briefs`)**            | Hub                     | Status badges drop daily; show weekly slot usage (X of 10 used)                                             |
| P4  | **Brief create (`/brief/create`)**     | Config setup            | Cadence picker = weekly-only; remove tracker-count limit copy                                               |
| P5  | **Brief edit (`/brief/[id]/edit`)**    | Config update           | Same as P4                                                                                                  |
| P6  | **Settings page**                      | Tier + credit dashboard | New tier visualization; credit usage breakdown by action; downgrade path UX                                 |
| P7  | **Landing page hero + feature blocks** | Marketing top-of-funnel | "Weekly intelligence, decision-ready" hero; drop daily framing; pillar copy refresh                         |

### Out-of-product (email + share)

| #   | Surface                         | Role            | Why it changes                                                                                      |
| --- | ------------------------------- | --------------- | --------------------------------------------------------------------------------------------------- |
| E1  | **Brief email template + cron** | Delivery        | Rename file path (daily → weekly); subject line, intro copy, "your next brief arrives [day]" footer |
| E2  | **Share/OG page**               | Public artifact | No structural change; copy review for daily references                                              |

### Workflow features (Phase 3 of pivot — not blocking launch copy)

| #   | Surface                            | Role                            | Why it changes                              |
| --- | ---------------------------------- | ------------------------------- | ------------------------------------------- |
| W1  | **PDF export** (Pro+)              | "Exports are the point" promise | New feature                                 |
| W2  | **Markdown export** (Pro+)         | Notion/Substack workflow        | New feature                                 |
| W3  | **CSV export** (Business)          | Dashboard feeder                | New feature                                 |
| W4  | **Team share** (Business)          | Up to 3 email recipients        | New feature                                 |
| W5  | **Credit top-up packs** (Starter+) | Bundle-imbalance valve          | New billing object (Stripe one-time prices) |

### Already aligned (verify-and-move-on, no rework)

| Surface                        | Status                           | Action                 |
| ------------------------------ | -------------------------------- | ---------------------- |
| Brief page (`/brief/[id]`)     | ✅ already weekly-framed         | Verify; no plan needed |
| Signal detail (`/signal/[id]`) | ✅ no tier/cadence dependencies  | Verify; no plan needed |
| Explore page                   | ✅ curated briefs already weekly | Verify copy only       |
| Auth pages (sign-in / sign-up) | ✅ positioning-agnostic          | None                   |
| Core design philosophy         | ✅ vocab/voice unchanged         | None                   |

---

## 2) Dependency Graph & Sequencing

Phases proceed strictly in order. **Each phase completes (design plan → eng plan → code → ship) before the next begins.** No parallel design plans.

```
Phase 0 (Foundation)        →  Phase 1 (Tier UI Primitives)  →  Phase 2 (Pricing + Onboarding)
    F1, F2, F3, F4              U1, U2, U3, U4                    P1, P2

                                                                     ↓

Phase 5 (Workflow features)  ←  Phase 4 (Email + Marketing)   ←  Phase 3 (Brief lifecycle)
   W1–W5                          E1, P7                            P3, P4, P5, P6
```

### Why this order

- **Phase 0 first:** the tier constant is upstream of every UI decision. Lock it in code, then UI plans reference one source of truth.
- **Phase 1 next:** shared primitives (cadence picker, slot dialog, credit meter) are reused by 4+ pages. Designing them once prevents drift.
- **Phase 2:** Pricing + Onboarding are the conversion path. Ship these to start the launch-data clock.
- **Phase 3:** Authenticated-product surfaces. Internal users tolerate copy drift better than landing-page visitors.
- **Phase 4:** Email + Landing — once the in-product reality matches v3, marketing copy can ship without inconsistency risk.
- **Phase 5:** Workflow features (exports, team-share, top-ups) are the "Pro deserves $19.99" delivery. Pivot can launch without these; they're the _post-launch retention_ layer.

### Phase-by-phase deliverables

> **Engineering-plan location:** All v3-pivot engineering plans live under `docs/technical/implementation/v3_pivots/`. Keep them out of the top-level `implementation/` folder so they don't mix with pre-pivot plans.

| Phase | UX design plans (this folder)                                                                                | Engineering-only plans (`docs/technical/implementation/v3_pivots/`) | Notes                                                                                                    |
| ----- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **0** | _(none — eng-only)_                                                                                          | `tier-foundation-eng-plan.md` (F1–F4)                               | Pure infrastructure: constants, cron deletion, enum migration, rate-limiter. Use `/eng-design` directly. |
| **1** | `01-tier-ui-primitives-design.md` (U1–U4)                                                                    | derived after design approval                                       | Single doc — shared styling/state patterns                                                               |
| **2** | `02-pricing-page-design.md` (P1), `03-onboarding-flow-design.md` (P2)                                        | derived after design approval                                       | Two docs — different problem shapes                                                                      |
| **3** | `04-briefs-list-design.md` (P3), `05-brief-create-edit-design.md` (P4+P5), `06-settings-page-design.md` (P6) | derived after design approval                                       | Three docs                                                                                               |
| **4** | `07-weekly-email-design.md` (E1), `08-landing-page-design.md` (P7)                                           | derived after design approval                                       | Two docs                                                                                                 |
| **5** | `09-export-features-design.md` (W1–W3), `10-team-share-design.md` (W4), `11-credit-top-up-design.md` (W5)    | derived after design approval                                       | Three docs                                                                                               |

Total: **11 UX design plans across phases 1–5**, plus **1 engineering-only plan in Phase 0**. Each phase is a checkpoint — review before next phase opens.

**Rule of thumb:** if a phase has zero net-new user-facing surface (purely backend / data / infra), skip the UX design doc and go directly to `/eng-design`. Document the decision in this row.

---

## 3) What This Plan Is _Not_

- **Not an engineering plan.** Engineering plans get created per phase, _after_ the design plan for that phase is approved. Same one-at-a-time discipline.
- **Not a copy spec.** Hero copy variants, button labels, microcopy live in individual surface design plans.
- **Not a re-derivation of the strategic decision.** The pivot is decided. Open questions about _strategy_ should re-open `app-positioning-v3-workflow-pivot.md`, not this doc.
- **Not a sprint plan with dates.** Sequence is locked; cadence depends on review/iteration speed.

---

## 4) How to Use This Doc

When opening a new phase:

1. Pick the next undone phase from §2.
2. For each surface in that phase, create the surface's design doc in this folder using the filename listed in §2's deliverables column.
3. Each surface design doc starts with a one-line back-reference to this master plan (`Master plan: ../00-master-design-plan.md, Phase X`).
4. When the phase's design docs are approved, draft the engineering plan(s) in `docs/technical/implementation/v3_pivots/` (one per surface or grouped where engineering coupling justifies).
5. Implement, ship, observe.
6. Tick off the surface in §1 (annotate "✓ shipped" + commit hash).
7. Open the next phase.

If a surface design plan reveals a dependency that should change the order in §2, **update §2 first**, then proceed. Don't let in-flight plans drift the master.

---

## 5) Phase 0 Pre-Decisions (resolved 2026-04-30)

| #   | Question                                               | Decision                                                                               |
| --- | ------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| 1   | Existing paid users — migration path?                  | **No mitigation needed.** No existing users; greenfield migration.                     |
| 2   | `daily-cron.ts` retirement — delete or flag-dark?      | **Hard delete** in Phase 0.                                                            |
| 3   | `slot_type` enum — drop `'daily'` or leave it?         | **Migrate the enum** (drop `'daily'`). DB will be wiped, so no historical-row concern. |
| 4   | Title-gen rate limiter — Upstash or DB counter?        | **Upstash.** Parity with existing limiters.                                            |
| 5   | Credit reset timing — Stripe anchor or calendar month? | **Stripe period anchor** (existing behavior; no change).                               |

Phase 0 is unblocked. Phase 0 is engineering-only — invoke `/eng-design` to draft `tier-foundation-eng-plan.md` directly (no UX design doc needed).
