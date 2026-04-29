# Share Page — Engineering Implementation Plan

**Design doc:** [`docs/design/ux/share-page-design.md`](../../design/ux/share-page-design.md)
**Supersedes:** current `/share/[token]` implementation (vocabulary + footer alignment)
**Driven by:** v3.1 design sprint — [`docs/design/ux/v3.1-design-plans-index.md`](../../design/ux/v3.1-design-plans-index.md) P2 #13
**Priority:** P2 (post-launch polish)
**Date:** 2026-04-22

---

## 1. Implementation Overview

**Summary:** Align `/share/[token]` with v3.1 artifact-first framing. Reuse Brief Page v2 signal rendering; gate Export + Ask to sign-up funnel; replace rhythm-cue footer with anonymous-conversion CTA ("Get your own brief on {topic} — Free"); update OG image to show week-stamp prominently + topic + top signal title; strip any relative timestamps. Add "Shared by {Name} · {Date}" attribution line above brief title.

**Inherited product decisions:**

- No daily cadence in conversion CTA ("every Monday at 6 AM" → weekly artifact framing)
- No JTBD picker / demographic collection on signup from share link
- Topic-tied conversion CTA preferred when brief topic label available

**Dependencies:**

- Brief Page v2 components — reused for body rendering (`BriefSignalCard`, `SignalRow`, etc.)
- Brief Page addendum `formatBriefTimestamp()` — reused for Week-of stamp
- Pricing plan's `UpgradeModal` / sign-up modal (or existing signup flow)
- OG image generation via Next.js `ImageResponse` (existing pattern — `src/app/share/[token]/opengraph-image.tsx`)
- Existing share token infrastructure (`share-repository.ts`)

---

## 2. Architecture & Data Model

### Database Changes

None. Existing `shares` table has: id, token, brief_id, shared_by_user_id, created_at (or equivalent — verify). All share-page metadata derivable from these + joined brief.

### API Changes

**Modified: existing share resolution endpoint** (`src/app/share/[token]/page.tsx` fetches brief via token) — extend response to include `shared_by_display_name` + `shared_at` for attribution line.

**No new endpoints.**

### Component Hierarchy

**New components:**

| Component                | File                                              | Purpose                                                        |
| ------------------------ | ------------------------------------------------- | -------------------------------------------------------------- |
| `ShareHeader`            | `src/components/share/ShareHeader.tsx`            | Sticky top-bar with logo + Sign In / Sign Up Free buttons      |
| `SharedByAttribution`    | `src/components/share/SharedByAttribution.tsx`    | "Shared by {Name} · {Date}" line above brief title             |
| `AnonymousConversionCTA` | `src/components/share/AnonymousConversionCTA.tsx` | Topic-tied footer CTA ("Get your own brief on {topic} — Free") |
| `GatedAffordanceTooltip` | (possibly reuse from Pricing `TierGatedTooltip`)  | "Sign up to export" / "Sign up to ask"                         |

**Modified:**

| Component                                   | Changes                                                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/share/[token]/page.tsx`            | Compose ShareHeader + SharedByAttribution + BriefContent (reused) + AnonymousConversionCTA. Strip any relative timestamp usage. |
| `src/app/share/[token]/opengraph-image.tsx` | Update OG image: show topic label + "Week of [Date]" prominently + top signal title snippet. 1200×630 (standard).               |
| `BriefContent` or equivalent                | Pass `mode="anonymous"` prop so Export + Ask buttons render in gated state                                                      |

**Reused:**

- All Brief Page v2 signal-rendering components.
- `formatBriefTimestamp()` utility.
- Clerk sign-up modal (existing).

### State Management

- Server-rendered page with client-side hydration for gated-affordance modals.
- No complex state — share view is read-only.

### Repository & Actor Pattern Compliance

- Existing `share-repository.ts` — add `getShareByTokenWithBrief(token)` method returning share + joined brief + sharer profile if not already present.
- Actor: anonymous context acceptable; no authenticated data reads.

---

## 3. Code Reuse Analysis

- Reuses Brief Page v2 components (huge reuse — entire body rendering).
- Reuses signup/auth flow.
- Reuses OG image pattern.
- Net-new: 3-4 components + OG image rewrite.

---

## 4. Database Performance Assessment

- Single share-token lookup + brief join. O(1) on indexed token column.
- Sharer profile join adds one column read. **Low** cost.

---

## 5. Workstream Breakdown

**T1**: Extend `share-repository.ts` with `getShareByTokenWithBrief(token)` joining share → brief → sharer profile (display_name). **Small.**

**T2**: Create `ShareHeader` component — sticky top-bar. **Small.**

**T3**: Create `SharedByAttribution` — "Shared by {Name} · {Date}" with absolute date formatting. **Small.**

**T4**: Create `AnonymousConversionCTA` — topic-tied copy, 2 CTAs (Sign up with brief prefill + Browse more). Analytics on click. **Small.**

**T5**: Modify `BriefContent` or equivalent to accept `mode="anonymous"` prop; gate Export + Ask buttons to sign-up modal (using existing sign-up modal or new `GatedAffordanceTooltip`). **Medium.** Coordinate with Brief page v2 T5 + T6 — anonymous branch is new here.

**T6**: Rewrite `src/app/share/[token]/page.tsx` composition per v3.1 design — no relative timestamps, strip "last updated" / "freshness" copy. **Medium.**

**T7**: Rewrite `src/app/share/[token]/opengraph-image.tsx` — OG image showing topic label + Week-of stamp + top signal title. 1200×630. **Medium.**

**T8**: Analytics — `share_page_viewed` (with referrer), `share_page_signup_cta_clicked` (with topic), `share_page_browse_cta_clicked`, `share_page_gated_action_clicked` (action: export|ask). **Small.**

**T9**: E2E tests — anonymous lands on share page; attribution line renders; brief body visible with gated Export/Ask; topic-tied CTA copy correct; sign-up flow from CTA preserves brief-topic prefill; OG image renders with correct metadata. **Medium.**

**T10**: Vocab sweep — no relative timestamps ("2h ago") on share page; no "last updated" / "freshness"; no "daily" anywhere in conversion CTA; artifact-first framing in CTA. **Small.**

### Dependency Graph

```
T1 (repo) ──→ T6 (page compose)
T2, T3, T4 (new components) ──→ T6
T5 (BriefContent anon mode) ──→ T6
T6 ──→ T7 (OG image) ──→ T8 (analytics) ──→ T9 (E2E) ──→ T10 (vocab)
```

---

## 6. Testing Strategy

Unit: each new component + anonymous-mode branches of BriefContent.
Integration: T9 E2E covers full share-view flow.

Coverage: >85%.

---

## 7. Migration & Rollout

- Pure additive vocab + component work.
- No schema or flag needed.
- Ships post-Brief Page v2 (hard dependency).

---

## 8. Risk Assessment

| Risk                                                          | Severity | Mitigation                                                                                                        |
| ------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------- |
| Brief page v2 `mode="anonymous"` not yet scoped in that plan  | High     | Coordinate with Brief Page v2 plan; either add to that plan's T5/T6 or implement here with clear integration test |
| OG image generation fails for briefs with very long titles    | Low      | Text truncation + fallback to generic brand image                                                                 |
| Topic-tied CTA prefill loses info during sign-up funnel       | Medium   | Pass brief topic through `/sign-up?prefill={topic}` query param; honored by onboarding v2                         |
| Shared briefs where sharer has been deleted                   | Low      | Fallback to "Shared via SignalBrief" when sharer profile missing                                                  |
| Anonymous visitor hits Ask → credit-exhaustion flow confusing | Low      | Gated message routes to sign-up, not credit-exhaustion                                                            |

---

## 9. Verification Checklist

- [ ] Top-bar: logo + Sign In / Sign Up Free buttons; sticky
- [ ] "Shared by {Name} · {Date}" line above brief title (absolute date)
- [ ] Brief title + "Week of [Date]" stamp — absolute, never relative
- [ ] Brief body renders via reused Brief page v2 components
- [ ] Export button disabled with "Sign up to export" tooltip
- [ ] Ask button disabled with "Sign up to ask" tooltip
- [ ] Click on gated button opens sign-up modal with redirect_url back to share page
- [ ] Footer: anonymous-conversion CTA — no "Next brief arrives" rhythm cue
- [ ] Footer heading: "Like this brief?"
- [ ] Footer body: topic-tied ("Get your own brief on {Topic} — Free")
- [ ] 2 CTAs: Get brief (prefills topic in signup) + Browse more (→ /explore)
- [ ] OG image: 1200×630; shows topic + Week-of stamp + top signal title
- [ ] No relative timestamps ("2h ago") anywhere on page
- [ ] No "last updated" / "freshness" copy
- [ ] No "daily" framing in conversion CTA
- [ ] Analytics events fire
- [ ] E2E flows pass
- [ ] `pnpm tsc --noEmit`, `pnpm build`, `pnpm lint` clean

---

## Summary

**10 tasks** aligning `/share/[token]` with v3.1 artifact-first framing.

NEW: `ShareHeader`, `SharedByAttribution`, `AnonymousConversionCTA` components; OG image rewrite. `BriefContent` extended with `mode="anonymous"` prop.

Prerequisites: Brief Page v2 (body rendering + formatBriefTimestamp); Pricing plan for optional `TierGatedTooltip` reuse.
