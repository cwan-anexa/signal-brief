# Landing Page V4 — Engineering Implementation Plan

**Design doc:** [`docs/design/ux/landing-page-design-v4.md`](../../design/ux/landing-page-design-v4.md)
**Supersedes:** [`landing-page-v3-implementation-plan.md`](./landing-page-v3-implementation-plan.md) (v3, currently shipped)
**Driven by:** v3.1 design sprint — [`docs/design/ux/v3.1-design-plans-index.md`](../../design/ux/v3.1-design-plans-index.md) P0 #1
**Date:** 2026-04-22
**Priority:** P0 (launch-blocking)

---

## 1. Implementation Overview

**Summary:** Restructure the currently-shipped v3 landing page (marketing root `/`) around the v3.1 workflow-pivot positioning — new hero with 3 A/B variants, add a Persona section, add a Sample Brief Teaser that deep-links to a public brief, rewrite ProductVisual to render a real BriefPageV2-style artifact, rewrite the pricing block against the 2-variable tier model, and swap all "watches" → "briefs" vocabulary.

**Key technical challenges:**

- **ProductVisual complete rewrite**: v3 renders a mocked "watch preview" (WATCHING FOR + BOTTOM LINE + ACTION); v4 must render a real BriefPageV2-style layout (Week-of stamp + HIGH IMPACT signal + ACTION + UPDATES count) using actual brief components.
- **New Persona section** slots between Hero and RecipeShowcase — net-new component with 5 cards.
- **Sample Brief Teaser** is a new section embedding a read-only brief preview (deep-links to `/share/[curated-sample-id]`). Engineering choice: embed vs CTA-card fallback.
- **Pricing block rewrite** must read from a single source-of-truth (`src/lib/tiers.ts`, introduced with the Pricing page plan — see §3 Code Reuse).
- **A/B test infrastructure** on hero copy (PostHog feature flag `landing_hero_variant` with 3 variants).
- **Vocabulary + daily-framing sweep**: remove "watches" / "morning meeting" / "daily" everywhere on the page.

**Dependencies:**

- **Blocking:** Must coordinate with the Pricing page eng plan (P0 #7) so `src/lib/tiers.ts` ships first or in the same PR. The landing pricing block reads from that file.
- **Blocking (soft):** Brief Page v2 addendum (P1 #9) — the hero ProductVisual renders a BriefPageV2-style layout. If BriefPageV2 refactor isn't ready, we can hardcode the visual in a standalone component with the target layout baked in (mitigation below).
- **Blocking (soft):** Curated sample brief record (`is_public=true` brief) must exist in the database with a known ID for the "See a sample brief" CTA.
- **PostHog feature flag** `landing_hero_variant` must be created in PostHog before A/B logic ships.

---

## 2. Architecture & Data Model

### Database Changes

Optional 1-row schema bump (`digests.is_curated_sample BOOLEAN`); **prerequisite data seeding is owned by T11 (elevated to blocking)** — see §5 Workstream Breakdown:

- **ONE curated public sample brief** (per cost-control decision — not multiple, not per-persona): a single `digests` row with `is_public=true` + `is_curated_sample=true`, generated **one time** via the production V2 pipeline and then persisted as literal INSERT statements in `supabase/seed.sql` keyed by deterministic UUIDs. Re-seeding any environment reproduces the same brief from SQL without re-calling the AI pipeline → zero ongoing API cost, wipe-resilient.
- **Consumers (both link to the same brief):**
  - Hero "See a sample brief" CTA → `/share/[sample-id]` (T3)
  - Sample Brief Teaser embedded preview (T5)
- **Seed mechanism**: literal INSERTs in `supabase/seed.sql` with `ON CONFLICT (id) DO UPDATE`; resulting `digest_id` exported as `NEXT_PUBLIC_SAMPLE_BRIEF_ID`
- **Sequencing rule:** T11 must complete before T3 and T5 can be functionally verified end-to-end. T2 (SampleBriefVisual) does NOT depend on T11 — it uses hardcoded sample data baked into the component.
- **Persona-tuned sample briefs** (one per persona) explicitly **deferred to v3.2** — not in scope for this rework.

### API Changes

None. All data is fetched server-side during page render via existing repositories (`tracker-repository`, `digest-repository`).

### Component Hierarchy

**Net-new components** (v3.1):

> **Persona section content (per design §4.3, inlined here so reviewers don't need to cross-reference):**
>
> Section heading: **"For people who produce on a cadence:"**
>
> | Persona          | lucide icon  | Workflow descriptor                           |
> | ---------------- | ------------ | --------------------------------------------- |
> | Content creators | `PenLine`    | "For people who post 2-5 times a week"        |
> | Solo consultants | `Users`      | "For client updates that go out every Friday" |
> | Product managers | `BarChart3`  | "For bi-weekly competitor reviews"            |
> | Founders         | `Building2`  | "For Monday-morning team syncs"               |
> | Policy pros      | `ScrollText` | "For weekly regulatory digests"               |
>
> Cards are **identification cues, not navigation** — no CTA, no click handler. Mobile 2-col, tablet 3-col, desktop 5-col.

| Component           | File                                             | Purpose                                                                                               |
| ------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `PersonaSection`    | `src/components/marketing/PersonaSection.tsx`    | 5 cadence-bound persona cards (content creators / consultants / PMs / founders / policy pros)         |
| `PersonaCard`       | `src/components/marketing/PersonaCard.tsx`       | Single persona card primitive (icon + title + workflow descriptor)                                    |
| `SampleBriefTeaser` | `src/components/marketing/SampleBriefTeaser.tsx` | Embedded read-only brief preview + "Read full brief →" link to `/share/[sample-id]`                   |
| `SampleBriefVisual` | `src/components/marketing/SampleBriefVisual.tsx` | BriefPageV2-style ProductVisual replacement (renders real brief structure with hardcoded sample data) |

**Modified components** (v3 → v4):

| Component                      | File                                                        | Changes                                                                                                                                                                                                                                                      |
| ------------------------------ | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `HeroSectionV2`                | `src/components/marketing/preview/HeroSectionV2.tsx`        | Swap to 3 A/B hero variants via PostHog flag; replace subhead with "Clarity before you write, report, or plan."; replace secondary CTA label "Explore Briefs" → "See a sample brief" (links to `/share/[sample-id]`); trust line uses "briefs" not "watches" |
| `ProductVisual`                | `src/components/marketing/ProductVisual.tsx`                | **Full replacement with `SampleBriefVisual`** — v3's watch-preview layout is retired; v4 renders BriefPageV2-style artifact (see §Rename below)                                                                                                              |
| `RecipeShowcaseV2`             | `src/components/marketing/preview/RecipeShowcaseV2.tsx`     | Vocabulary sweep "watches" → "briefs"; update 3 example recipes to weekly-framed examples (EU Fintech Regulation, AI Safety Policy, DTC Brand Performance); update input placeholder; link target updates to `/share/[id]` for anonymous viewing             |
| `CredibilityPricingV2`         | `src/components/marketing/preview/CredibilityPricingV2.tsx` | **Full pricing-section rewrite** — replace 3-metric credibility strip with 4-card 2-variable tier comparison (Free/Starter/Pro⭐/Business); `CredibilityPricingV2` likely renames to `PricingSectionV4.tsx` (see §Rename below)                              |
| `FinalCTA`                     | `src/components/marketing/FinalCTA.tsx`                     | Heading: "Ready to stop researching on Sunday night?"; sub: "Set up your first brief in under 2 minutes."; 2 CTAs match hero (Get Started Free + See a sample brief)                                                                                         |
| `src/app/(marketing)/page.tsx` | Marketing root                                              | Compose new section order: Hero → Persona → SampleBriefTeaser → RecipeShowcase → Pricing → FinalCTA → Footer. Server-side resolve PostHog hero variant from user cookie/bootstrap. Server-side fetch sample brief metadata.                                  |

**Renames (explicit — per user's emphasis):**

| Current name                                                                                      | v4 name                                                                                     | Reason                                                                                                                                             |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/marketing/ProductVisual.tsx`                                                      | `src/components/marketing/WatchPreviewVisual-SUPERSEDED.tsx` (or delete if no other caller) | Retired in v4; replaced by `SampleBriefVisual.tsx`                                                                                                 |
| `src/components/marketing/preview/HeroSectionV2.tsx`                                              | `src/components/marketing/HeroSectionV4.tsx` (promote out of `preview/`)                    | v4 is now production-bound; preview subdirectory is confusing. Keep `V2` reference out of the name.                                                |
| `src/components/marketing/preview/RecipeShowcaseV2.tsx`                                           | `src/components/marketing/RecipeShowcaseV4.tsx`                                             | Same — promote out of `preview/`                                                                                                                   |
| `src/components/marketing/preview/CredibilityPricingV2.tsx`                                       | `src/components/marketing/PricingSectionV4.tsx`                                             | Renames for clarity: this is no longer a "credibility" strip in v4 — it's the primary pricing section. Aligns with `pricing-page-design.md` usage. |
| Legacy `src/components/marketing/HeroSection.tsx`, `RecipeShowcase.tsx`, `CredibilityPricing.tsx` | Delete (no longer referenced)                                                               | Pre-v2 production components; v3 moved to `preview/` variants; v4 promotes those. The legacy files are dead code.                                  |

### State Management

- **Client state:** None on the landing page itself (server-rendered). PostHog feature-flag resolution happens server-side via `/lib/analytics/posthog-server.ts`.
- **Server state:** Curated sample brief data fetched at render time via `DigestRepository.findPublicSampleBrief()` (new repository method — see below).
- **Caching:** Marketing root route can use Next.js `revalidate = 3600` (1h) since content is mostly static. Hero variant must **not** be cached per-variant — resolve at request time via cookies.

### Repository & Actor Pattern Compliance

- **New repository method:** `DigestRepository.findPublicSampleBrief(): Promise<Digest | null>` — fetches the sample brief (or returns null if not seeded). Located in `src/lib/db/repositories/brief-output-repository.ts` (since `brief-output` is the v3.1 successor to digest-repository per existing repositories listing).
- **No new services needed** (read-only page; no user actions beyond analytics events).
- **Actor pattern:** Not applicable (anonymous marketing page). PostHog calls use `anonymous` actor context.
- **Provider abstraction:** PostHog server client already abstracted via `src/lib/analytics/`.

---

## 3. Code Reuse Analysis

- **Existing components to reuse:**
  - `MarketingHeader.tsx` (auth-aware; no changes)
  - `Footer.tsx` (no changes)
  - `RecipeCard.tsx` (kept in RecipeShowcase; styling unchanged)
  - `Button` (shadcn/ui)
  - `Card` (shadcn/ui)
  - `Badge` (shadcn/ui — for Pro "⭐ Most popular" ribbon)
  - Brief page v2 components (for `SampleBriefVisual` rendering — see dependency note below)

- **Existing patterns to follow:**
  - Intelligence recipe styling (`bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm`) — reused in RecipeShowcase
  - Card hover: `hover:shadow-md transition-shadow duration-150 motion-reduce:transition-none`
  - Section spacing: `py-16 lg:py-24`, container `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`

- **Existing helpers to reuse:**
  - `fetchBriefCount` (if still used in CredibilityPricing — deprecated in v4 since we drop the metrics strip)
  - `fetchFeaturedWatches` → rename to `fetchFeaturedBriefs` (see Rename section)

- **Shared v3.1 infrastructure this plan depends on:**
  - `src/lib/tiers.ts` — tier source-of-truth defined in Pricing page eng plan. **This plan must consume it; it must not hardcode tier prices/slots/credits.**
  - `PostHog feature flag` `landing_hero_variant` — defined in analytics infra
  - Public sample brief seed (shared with Share page / Sample Brief Teaser)

- **What's net-new:**
  - `PersonaSection` + `PersonaCard` (no prior analog)
  - `SampleBriefTeaser` (no prior analog)
  - `SampleBriefVisual` (full replacement for `ProductVisual`)
  - A/B hero variant resolution logic
  - 2-variable pricing card renderer (reuses `src/lib/tiers.ts`)

---

## 4. Database Performance Assessment

- **New queries per landing page render:**
  - `DigestRepository.findPublicSampleBrief()` — single row lookup by `is_public=true` + created_at DESC LIMIT 1. **Needs index** on `digests(is_public, created_at DESC)` if not present. Assessment: **Low** DB load; result should be cached at page level (`revalidate = 3600`).
  - Existing `fetchBriefCount` (for trust line) — aggregate `COUNT(*)` on `digests` where `is_public=true`. Already indexed; unchanged.
- **N+1 risk:** None (single row lookup, no joins).
- **Caching:** Next.js route-level `revalidate = 3600` is sufficient; PostHog variant resolution is per-request but cheap (cookie-read, no DB).
- **Cost estimate:** **Low** — landing page continues to be one of the lightest routes in the app.

---

## 5. Workstream Breakdown

### Delta Tasks (v3 → v4)

**Task ID**: T1
**Title**: Rename + promote preview components to production paths (prep work)
**Description**:

- Move `src/components/marketing/preview/HeroSectionV2.tsx` → `src/components/marketing/HeroSectionV4.tsx` (rename symbol too)
- Move `src/components/marketing/preview/RecipeShowcaseV2.tsx` → `src/components/marketing/RecipeShowcaseV4.tsx`
- Move `src/components/marketing/preview/CredibilityPricingV2.tsx` → `src/components/marketing/PricingSectionV4.tsx` (symbol rename too — reflects expanded scope)
- Delete `src/components/marketing/HeroSection.tsx`, `RecipeShowcase.tsx`, `CredibilityPricing.tsx` (legacy pre-v2; confirm no callers via Grep first)
- Delete `src/components/marketing/preview/` directory if empty after moves
- Update all imports in `src/app/(marketing)/page.tsx`
  **Dependencies**: None (first task — unblocks the rest)
  **Estimated Complexity**: Small
  **Files**:
  - `src/components/marketing/preview/HeroSectionV2.tsx` → `HeroSectionV4.tsx` (moved)
  - `src/components/marketing/preview/RecipeShowcaseV2.tsx` → `RecipeShowcaseV4.tsx` (moved)
  - `src/components/marketing/preview/CredibilityPricingV2.tsx` → `PricingSectionV4.tsx` (moved)
  - `src/components/marketing/HeroSection.tsx` (delete)
  - `src/components/marketing/RecipeShowcase.tsx` (delete)
  - `src/components/marketing/CredibilityPricing.tsx` (delete)
  - `src/app/(marketing)/page.tsx` (update imports)
    **Verification**: `pnpm tsc --noEmit` passes; no references to old paths remain; existing landing still renders.

---

**Task ID**: T2
**Title**: Create `SampleBriefVisual` component (Change #3 — ProductVisual rewrite)
**Description**:

- Create `src/components/marketing/SampleBriefVisual.tsx`
- Render BriefPageV2-style layout:
  - Header: brief title ("EU Fintech Regulation") + Week-of stamp ("Week of April 22, 2026 · Delivered Monday 6:00 AM")
  - HIGH IMPACT section label (amber `text-amber-600 text-xs font-semibold uppercase tracking-wider`)
  - One sample signal: title + 1-line significance + ACTION callout
  - UPDATES section: show "(2)" count hint without expanded content
- Wrapper: `shadow-lg border border-border rounded-md overflow-hidden bg-card`
- Mini brief header: `px-4 pt-3 pb-2 border-b border-border/50`
- No fake browser chrome; no ProductVisual-style mocked layout
- Export hardcoded sample data as a constant (not fetched from DB) — this is a marketing visual, not user-specific
- Replace `ProductVisual` usage in `HeroSectionV4`: import SampleBriefVisual
- Delete `src/components/marketing/ProductVisual.tsx` (or rename to `WatchPreviewVisual-SUPERSEDED.tsx` if referenced elsewhere — Grep first)
  **Dependencies**: Requires T1
  **Estimated Complexity**: Medium
  **Files**:
  - `src/components/marketing/SampleBriefVisual.tsx` (create)
  - `src/components/marketing/HeroSectionV4.tsx` (swap import)
  - `src/components/marketing/ProductVisual.tsx` (delete or rename-superseded)
    **Verification**: Landing hero renders brief-style visual with Week-of stamp, HIGH IMPACT label, sample signal. No "WATCHING FOR" label remains. Visual structurally matches brief-page-design-v2 layout.

---

**Task ID**: T3
**Title**: Rewrite `HeroSectionV4` with 3 A/B hero variants (Change #1, #2, #4, #8)
**Description**:

- Replace single headline with PostHog-variant-driven 3-way:
  - Variant A (default): "Stop researching on Sunday night. SignalBrief delivers the brief you were about to make yourself."
  - Variant B: "Weekly intelligence, decision-ready — before you need it."
  - Variant C: "The weekly intelligence stack for people who write, report, and plan."
- Subhead (all variants): "Clarity before you write, report, or plan."
- Primary CTA: "Get Started Free →" → `/sign-up`
- Secondary CTA: **"See a sample brief"** → `/share/[SAMPLE_BRIEF_ID]` (replaces v3's "Explore Briefs")
- Trust line: "50+ curated briefs · Free to follow · No credit card" (replaces "watches")
- PostHog resolution: server-side read of `landing_hero_variant` feature flag via `posthog-node`; falls back to `A` if flag not set
- Fire `landing_hero_variant_viewed` event on page load with resolved variant
- Remove any "morning meeting" / "daily" copy
  **Dependencies**: Requires T1; non-blocking to T2 (can run in parallel)
  **Estimated Complexity**: Medium
  **Files**:
  - `src/components/marketing/HeroSectionV4.tsx` (modify)
  - `src/lib/analytics/posthog-server.ts` (or equivalent — add `resolveHeroVariant()` helper if not present)
  - `src/lib/analytics/events.ts` (add `landing_hero_variant_viewed` event type)
    **Verification**: Three hero variants render across repeated visits (cookie-based); PostHog flag resolution works; event fires; no "morning meeting" text anywhere; secondary CTA label reads "See a sample brief" and routes to `/share/[id]`.

---

**Task ID**: T4
**Title**: Create `PersonaSection` + `PersonaCard` components (Change #5)
**Description**:

- Create `src/components/marketing/PersonaCard.tsx`:
  - Props: `{ icon: LucideIcon; title: string; descriptor: string }`
  - Layout: icon top + title + 2-line workflow descriptor
  - Container: `rounded-md border border-border bg-card p-5 hover:border-foreground/20 transition-colors`
  - No CTA (cards are identification cues, not nav)
- Create `src/components/marketing/PersonaSection.tsx`:
  - Heading: "For people who produce on a cadence:"
  - Renders 5 PersonaCards: Content creators (PenLine), Solo consultants (Users), PMs (BarChart3), Founders (Building2), Policy pros (ScrollText) with workflow descriptors per design §4.3
  - Grid: `grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mt-10`
  - Section: `py-16 lg:py-20 bg-muted/20 border-y border-border/30`
- Insert into `src/app/(marketing)/page.tsx` between Hero and (new) SampleBriefTeaser
  **Dependencies**: Requires T1
  **Estimated Complexity**: Medium
  **Files**:
  - `src/components/marketing/PersonaCard.tsx` (create)
  - `src/components/marketing/PersonaSection.tsx` (create)
  - `src/app/(marketing)/page.tsx` (insert section)
    **Verification**: 5 persona cards render on desktop (5-col), tablet (3-col), mobile (2-col); heading + workflow descriptors match design §4.3.

---

**Task ID**: T5
**Title**: Create `SampleBriefTeaser` component (Change — new section per design §5)
**Description**:

- Create `src/components/marketing/SampleBriefTeaser.tsx`:
  - Heading: "What a brief actually looks like"
  - Subhead: "Read a real weekly brief — no signup required."
  - Embed: read-only first 2-3 signals from curated sample brief; reuse Brief page v2 signal components (`SignalCard` or equivalent) in "preview-only" mode (disable interactive elements)
  - "Read full brief →" link to `/share/[SAMPLE_BRIEF_ID]`
  - Section: `py-16 lg:py-20`, container `max-w-3xl mx-auto`
- **Fallback (if embed is engineering-complex):** Render Option B (CTA card with "See what a weekly brief looks like" button) — document the decision in this task's PR.
- Fetch sample brief via `DigestRepository.findPublicSampleBrief()` in marketing `page.tsx` server-side; pass as props
  **Dependencies**: Requires T1; soft-dependency on Brief page v2 components (if embedding). If Brief v2 not ready, use Option B fallback.
  **Estimated Complexity**: Medium (embed) / Small (CTA-card fallback)
  **Files**:
  - `src/components/marketing/SampleBriefTeaser.tsx` (create)
  - `src/lib/db/repositories/brief-output-repository.ts` (add `findPublicSampleBrief()` method)
  - `src/app/(marketing)/page.tsx` (fetch + pass data)
    **Verification**: Section renders with embedded brief preview (or fallback CTA); "Read full brief →" link navigates to `/share/[id]`; handles null sample brief gracefully (hide section or show fallback).

---

**Task ID**: T6
**Title**: Update `RecipeShowcaseV4` vocabulary + example briefs (Change #7)
**Description**:

- Vocabulary sweep: "watches" → "briefs" everywhere in component; "Create Your Watch" → "Create Your Brief"; "or describe your own" placeholder uses "brief" language
- Update 3 example brief cards with v3.1-framed topics:
  1. "EU Fintech Regulation" — recipe: "Track regulatory developments in EU fintech licensing, MiCA enforcement, and ECB stablecoin positions, weekly."
  2. "AI Safety Policy" — recipe: "Surface new AI safety frameworks, US/EU regulatory drafts, and notable lab safety publications, weekly."
  3. "DTC Brand Performance" — recipe: "Monitor weekly performance of mid-cap DTC brands — funding, distribution moves, and category share shifts."
- Card click: link to `/share/[brief-id]` (was `/explore/[id]` in v3)
- Input placeholder: "Describe a brief you'd like to receive…"
- Input submit button: "Get Started" → `/sign-up?prefill={query}`
  **Dependencies**: Requires T1
  **Estimated Complexity**: Small
  **Files**:
  - `src/components/marketing/RecipeShowcaseV4.tsx` (modify)
    **Verification**: Zero instances of "watch"/"watches" in section; 3 example recipes match design; cards link to `/share/[id]`; input prefill works on submit.

---

**Task ID**: T7
**Title**: Rewrite `PricingSectionV4` against 2-variable tier model (Change #6) ⚠️ consumes `src/lib/tiers.ts`
**Description**:

- Delete v3's 3-metric credibility strip (icons + labels)
- Render 4 pricing cards in a grid (Free / Starter / Pro⭐ / Business)
- Read tier data from `src/lib/tiers.ts` (do NOT hardcode prices/slots/credits here — that's the pricing page plan's source of truth)
- Pro card: highlighted with `border-primary border-2 shadow-lg` + "⭐ Most popular" ribbon
- Each card shows: price, cadence, weekly slots, monthly credits, **unlimited brief configs (highlighted)**, email delivery, export formats, history window, CTA
- Differentiator row ("Unlimited brief configs") must use `text-foreground font-medium` vs other rows `text-muted-foreground`
- CTAs: `/sign-up?tier=[tier]` for anonymous; `/billing/change-plan?tier=[tier]` for authenticated
- Add "What's a weekly slot?" explanation strip below cards (weekly slot / credits / unlimited configs definitions)
  **Dependencies**: **Requires `src/lib/tiers.ts` to exist** (from Pricing page eng plan). If coordinating with that plan, both can ship together. If landing ships first, T7 must temporarily hardcode tier data with a TODO comment; backfill to read from `src/lib/tiers.ts` when pricing page lands.
  **Estimated Complexity**: Large
  **Files**:
  - `src/components/marketing/PricingSectionV4.tsx` (rewrite)
  - `src/lib/tiers.ts` (consume — created by pricing page plan)
  - `src/app/(marketing)/page.tsx` (no change if already composed from T1)
    **Verification**: 4 tier cards render correctly; Pro is highlighted; "Unlimited configs" appears on all paid tiers with heavier weight; CTAs route per auth state; no hardcoded tier values (reads from `src/lib/tiers.ts`); explainer strip renders below.

---

**Task ID**: T8
**Title**: Rewrite `FinalCTA` copy (Change #7)
**Description**:

- Heading: "Ready to stop researching on Sunday night?"
- Sub: "Set up your first brief in under 2 minutes."
- Primary CTA: "Get Started Free →" → `/sign-up`
- Secondary CTA: "See a sample brief" → `/share/[SAMPLE_BRIEF_ID]` (mirrors hero)
- Section: `py-16 lg:py-24 text-center`, CTA row `flex flex-col sm:flex-row gap-3 justify-center mt-8`
  **Dependencies**: Requires T1
  **Estimated Complexity**: Small
  **Files**:
  - `src/components/marketing/FinalCTA.tsx` (modify)
    **Verification**: Heading/sub/CTAs match design §8; CTAs behave identically to hero CTAs.

---

**Task ID**: T9
**Title**: Compose marketing root page — new section order (Change #9)
**Description**:

- Update `src/app/(marketing)/page.tsx` to render sections in order: MarketingHeader → HeroSectionV4 → PersonaSection → SampleBriefTeaser → RecipeShowcaseV4 → PricingSectionV4 → FinalCTA → Footer
- Server-side fetch: sample brief, resolved hero variant (PostHog), featured briefs (for RecipeShowcase)
- Page-level `export const revalidate = 3600` (1h ISR)
- Pass data as props to all sections
- Verify PostHog event `landing_hero_variant_viewed` fires on render
  **Dependencies**: Requires T1–T8 (all section components must exist)
  **Estimated Complexity**: Medium
  **Files**:
  - `src/app/(marketing)/page.tsx` (rewrite composition)
    **Verification**: All 7 sections render in order; fetch calls run server-side; revalidate timer works; analytics event fires once per page load.

---

**Task ID**: T10
**Title**: Add PostHog feature flag + A/B variant resolution helper
**Description**:

- Create PostHog feature flag `landing_hero_variant` with 3 variants (A/B/C, 33/33/33 split) — done in PostHog dashboard, not code
- Add server-side helper `src/lib/analytics/posthog-server.ts::resolveHeroVariant(request)` — reads cookie `ph_landing_hero_variant`, calls `posthog-node` `getFeatureFlag()`, persists variant to cookie for sticky assignment
- Add client-side tracking: `trackLandingHeroVariantViewed(variant)` in `src/lib/analytics/events.ts`
- Tests: unit test `resolveHeroVariant()` with mock PostHog responses + fallback behavior
  **Dependencies**: None (can run in parallel with T2–T8); must complete before T9
  **Estimated Complexity**: Medium
  **Files**:
  - `src/lib/analytics/posthog-server.ts` (add helper)
  - `src/lib/analytics/events.ts` (add event type)
  - `src/lib/analytics/__tests__/posthog-server.test.ts` (add test)
    **Verification**: Unit test passes; cookie persists across page loads; fallback to variant A when flag absent.

---

**Task ID**: T11
**Title**: Generate ONE curated public sample brief — **PREREQUISITE for T3 + T5**
**Description**:

> **Scope constraint (per cost-control decision):** Generate exactly **1** curated sample brief for this rework. Not 5 (one per persona — deferred to v3.2), not multiple A/B variants. Both the Hero "See a sample brief" CTA (T3) and the Sample Brief Teaser (T5) link to the **same** brief record. Rationale: minimize OpenAI API cost during this iteration and avoid sunk cost if the dev/staging DB needs to be wiped during v3.1 rollout.

- **One-time generation flow:**
  1. Pick a single high-quality, evergreen-ish topic that resonates across personas (recommended: "EU Fintech Regulation — Sample" or similar broadly-applicable regulatory/policy topic; avoid dated news references)
  2. Run the **production V2 pipeline once** against that topic in dev to produce a real signal-quality brief — do not hand-author, since the brief should be representative of actual product output
  3. Capture the resulting `tracker_id` + `digest_id` and the full payload (signals, action callouts, etc.)
  4. Persist the captured rows into `supabase/seed.sql` as **literal INSERT statements** keyed by deterministic UUIDs — this means re-seeding any environment reproduces the brief without re-running the AI pipeline (zero API cost on subsequent seeds, immune to DB wipes)
  5. Mark `digests.is_public = true` and `digests.is_curated_sample = true` on the seeded row (add the boolean column if not present — single-row impact, not a v3.1 schema concern)
- Export the deterministic `digest_id` as `NEXT_PUBLIC_SAMPLE_BRIEF_ID` and document in `.env.local.example` — preferred over dynamic lookup since landing page is statically rendered
- Add `DigestRepository.findPublicSampleBrief()` as a fallback lookup path (selects `WHERE is_curated_sample = true LIMIT 1`) for the Sample Brief Teaser server-fetch when env var unavailable
- Idempotency: seed must use `INSERT ... ON CONFLICT (id) DO UPDATE` so re-running `supabase db reset` reproduces the exact same brief
- **Run order:** T11 lands **before or with T1**, as the first or second commit in the landing-v4 sequence. Generate-once happens during this task; subsequent environments (staging/prod) seed from the SQL, never re-call the AI pipeline.
- Verify record renders correctly on `/share/[id]` in dev environment before declaring complete
  **Dependencies**: None — but **blocks T3 (hero CTA) and T5 (teaser embed) functional verification**. Does not block T2 (SampleBriefVisual uses hardcoded data).
  **Estimated Complexity**: Small (one pipeline run + commit the SQL fixture). **Content quality is high-leverage** — this single brief is every prospect's first product impression. Allocate review time before committing the SQL.
  **AI cost budget**: ~1 V2 pipeline run (~$0.10–$0.50). Re-seeds are free.
  **Files**:
  - `supabase/seed.sql` (add literal INSERT block with deterministic UUIDs for the tracker + digest + signals)
  - `src/lib/db/repositories/brief-output-repository.ts` (add `findPublicSampleBrief` method)
  - `.env.local.example` (document `NEXT_PUBLIC_SAMPLE_BRIEF_ID`)
  - (Optional) migration adding `digests.is_curated_sample BOOLEAN DEFAULT FALSE` if no equivalent flag exists
    **Verification**: Seed runs idempotently against a freshly reset DB and reproduces the same `digest_id` without any AI pipeline call; `/share/[sample-id]` renders the sample brief; `NEXT_PUBLIC_SAMPLE_BRIEF_ID` resolved in landing build; landing hero CTA + Sample Brief Teaser both round-trip end-to-end against the seeded record.

---

**Task ID**: T12
**Title**: Vocabulary sweep + daily-framing audit (Change — alignment-tasks §1)
**Description**:

- Grep the landing page component files for banned terms: "watch" (count noun), "watches", "tracker", "digest", "development", "morning meeting", "daily" (as cadence framing), "5 daily briefings"
- Replace per word-level audit table in `docs/design/ux/v3.1-design-alignment-tasks.md` §1
- Include test file copy in the grep
  **Dependencies**: After T2–T8 components settle (so the sweep covers final copy)
  **Estimated Complexity**: Small
  **Files**: All landing-page-touching files
  **Verification**: `grep -rn "watches" src/components/marketing src/app/\(marketing\)/page.tsx` returns zero hits; `grep -rn "morning meeting" …` returns zero hits.

---

### Gap Tasks (from v3 implementation)

None expected at plan-write time (v3 was shipped per `landing-page-v3-implementation-plan.md`). If verification after T1 surfaces regressions, append Gx tasks here.

---

### Dependency Graph

```
T11 (sample brief seed)  ──┐  PREREQUISITE — must land first or with T1
T1 (rename/promote)        ──┤
                             ↓
[T2 SampleBriefVisual, T4 Persona, T6 Recipe, T8 FinalCTA] — parallel after T1
[T3 Hero A/B, T5 Teaser]                                    — parallel after T1 + T11
                             ↓
                T7 PricingSectionV4 (requires src/lib/tiers.ts from Pricing plan)
                             ↓
                T10 PostHog helper (parallel)
                             ↓
                T9 page.tsx composition (requires T1–T8, T10, T11)
                             ↓
                T12 Vocabulary sweep (final pass)
```

**Critical path:** T11 → T1 → T7 (pricing) → T9 → T12
**Parallel lanes after T1:** T2/T4/T6/T8 (no DB dependency); T3/T5 (require T11 done); T10 any time.

---

## 6. Testing Strategy

### Unit Tests (Jest)

- `resolveHeroVariant()` — cookie read, PostHog fallback, sticky assignment behavior (T10)
- `findPublicSampleBrief()` repository method — mock Supabase, verify query shape + null handling (T5)
- `PersonaCard` rendering — snapshot-free behavioral test: renders title + descriptor + icon (T4)

**No unit tests for pure-copy components** (HeroSection variant strings, FinalCTA). Visual verification covers those.

### E2E Tests (Playwright) — REQUIRED per shared reference

**All E2E tests MUST be written via the `/write-e2e` skill.**

Coverage for landing v4 (anonymous user type only — landing is pre-auth):

```
E2E Test Task — invoke /write-e2e skill
Description: Landing page v4 anonymous flow — hero variant renders, persona section visible,
             sample brief CTA navigates to /share/[id], pricing cards tier-read correctly,
             CTA signup flows preserve hero variant in UTM.
Flows to cover (from docs/design/ux/user-flow-map.md):
  - Anonymous-landing-conversion flow
  - Anonymous-sample-brief-view flow (cross-reference share-page plan)
User types: anonymous (only)
Gold standard pattern: data-testid + waitForComponentLoad
```

**Required `data-testid` additions** (Loading / Loaded / Error states for each tested component):

- `hero-section-loaded` on HeroSectionV4
- `persona-section-loaded` on PersonaSection
- `sample-brief-teaser-loaded` / `sample-brief-teaser-fallback` on SampleBriefTeaser
- `pricing-section-loaded` on PricingSectionV4
- `pricing-tier-card-{free|starter|pro|business}` on each TierCard
- `hero-cta-primary` / `hero-cta-secondary`
- `final-cta-primary` / `final-cta-secondary`

### Test Data

- Sample brief record seeded via T11 (shared fixture across share-page + landing tests)
- PostHog test project (real integration per anti-mocking principle) — feature flag `landing_hero_variant` must exist in test project
- Anonymous user state (no Clerk session)

---

## 7. Migration & Rollout Plan

### Database Migrations

None (no schema changes). Sample brief seed is data-only; idempotent upsert.

### Feature Flags

- **`landing_hero_variant` (PostHog):** 3 variants A/B/C, 33/33/33 split. Kill switch: set 100% to A if underperformance detected.
- **No kill switch for the v4 page itself** — v4 is a direct replacement for v3.

### Breaking Changes

- Component paths change (T1 rename). External documentation or Storybook references (if any) need updates.
- Any tests importing from `src/components/marketing/preview/*` must update paths.

### Deployment Steps

1. **T1 rename** ships first (prep PR — low-risk mechanical move)
2. **T10 PostHog helper + T11 sample brief seed** ship next (infra; no user-visible change until T9 lands)
3. **T2–T8 component work** ship as individual PRs (each with updated `page.tsx` scaffolding)
4. **T9 page composition** ships last as the cutover PR — v3 → v4
5. **T12 vocabulary sweep** ships immediately after as a final polish PR

**Verification post-deploy:**

- Smoke test: all 3 hero variants resolve via `?ph_landing_hero_variant=A|B|C` cookie override
- `/share/[SAMPLE_BRIEF_ID]` loads cleanly (coordinates with share-page plan)
- PostHog events visible in dashboard within 5 min

**Rollback plan:** Revert the T9 cutover PR. T1–T8 changes are no-ops without T9 composing them.

---

## 8. Risk Assessment

| Risk                                                                        | Severity | Mitigation                                                                                                                                                |
| --------------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/tiers.ts` not ready when landing ships (Pricing page plan delayed) | **High** | T7 temporarily hardcodes tier data with a `// TODO: swap to src/lib/tiers.ts` comment; landing ships anyway; backfill later. Do NOT block launch on this. |
| Brief page v2 components not stable for SampleBriefTeaser embed             | Medium   | Use Option B fallback (CTA card) from T5. Embed can land post-launch when brief v2 settles.                                                               |
| PostHog flag misconfiguration (wrong splits, missing variants)              | Medium   | `resolveHeroVariant()` falls back to variant A on any error. Monitor flag coverage in PostHog dashboard for first 24h.                                    |
| Sample brief quality unsatisfactory for conversion                          | Medium   | Content reviewed by PM before seeding; updateable via seed script without code change.                                                                    |
| Vocabulary regression (missed "watches" / "daily" instance)                 | Low      | T12 grep sweep catches remaining hits; PR template includes vocab checklist.                                                                              |
| Layout regression on intermediate breakpoints (between `md` and `lg`)       | Low      | Visual QA with Playwright viewport snapshots; manual check at 768/900/1024/1280.                                                                          |
| Caching staleness from 1h revalidate vs PostHog variant changes             | Low      | Per-request cookie read overrides cache; fresh users always get flag-evaluated variant.                                                                   |

---

## 9. Verification Checklist

**Code Quality**

- [ ] `pnpm tsc --noEmit` passes
- [ ] `pnpm build` succeeds
- [ ] `pnpm lint` clean
- [ ] No hardcoded tier data in `PricingSectionV4.tsx` (reads from `src/lib/tiers.ts`)
- [ ] All component files have `data-testid` states (loading/loaded/error)

**v4 Design Compliance**

- [ ] Hero renders one of 3 A/B variants (cookie sticky)
- [ ] Subhead: "Clarity before you write, report, or plan."
- [ ] Hero secondary CTA: "See a sample brief"
- [ ] Trust line uses "briefs" not "watches"
- [ ] ProductVisual retired — SampleBriefVisual renders Week-of stamp + HIGH IMPACT + UPDATES count
- [ ] PersonaSection renders 5 cards (Content creators / Consultants / PMs / Founders / Policy pros)
- [ ] SampleBriefTeaser renders embedded preview (or Option B CTA fallback)
- [ ] RecipeShowcase uses "briefs" vocabulary; 3 v3.1 example recipes
- [ ] PricingSectionV4 renders 4 cards with Pro highlighted + ⭐ ribbon
- [ ] "Unlimited brief configs" visible on all paid tiers with heavier weight
- [ ] FinalCTA: "Ready to stop researching on Sunday night?" + Sunday/first-brief sub
- [ ] Zero instances of "morning meeting" / "watches" / "tracker" / "digest" / "development" / "5 daily briefings" on page

**Rename verification** (per user emphasis)

- [ ] `src/components/marketing/preview/` directory deleted
- [ ] `HeroSection.tsx` / `RecipeShowcase.tsx` / `CredibilityPricing.tsx` (legacy pre-v2) deleted
- [ ] `ProductVisual.tsx` deleted or renamed `-SUPERSEDED`
- [ ] `HeroSectionV4.tsx`, `RecipeShowcaseV4.tsx`, `PricingSectionV4.tsx` exist at `src/components/marketing/`
- [ ] `src/app/(marketing)/page.tsx` imports reflect renamed paths

**A/B + Analytics**

- [ ] PostHog flag `landing_hero_variant` resolves 3 variants
- [ ] `landing_hero_variant_viewed` event fires on render with variant_id
- [ ] `landing_cta_clicked` fires with cta_id + variant_id on hero/final CTA clicks
- [ ] `signup_started` carries variant attribution through UTM

**E2E Tests**

- [ ] All tested components have data-testid loading/loaded/error states
- [ ] E2E test suite covers anonymous landing → sample brief → back → signup flow
- [ ] Tests use gold standard `waitForComponentLoad` pattern
- [ ] PostHog analytics verified via `posthog` fixture

**Performance**

- [ ] Landing page Lighthouse score ≥ 90 (Performance)
- [ ] No layout shift on hero variant swap
- [ ] `revalidate = 3600` caching verified

**Responsive**

- [ ] Mobile viewport stacks correctly: hero text → visual → CTAs stacked full-width
- [ ] PersonaSection: 2-col on mobile, 5-col on desktop
- [ ] Pricing tiers: 1-col stack on mobile with Pro at top
- [ ] Dark mode renders cleanly

**Documentation**

- [ ] `docs/design/ux/v3.1-design-plans-index.md` updated: landing plan shows ✅ merged status after PR lands
- [ ] `landing-page-v3-implementation-plan.md` flagged as superseded (add header note)

---

## Summary

**12 Delta Tasks** implementing v3.1 positioning rewrite:

- T1: Rename/promote preview components to prod paths (renames captured explicitly)
- T2: SampleBriefVisual replaces ProductVisual (render BriefPageV2 layout)
- T3: HeroSectionV4 with 3 A/B hero variants + new subhead/CTAs
- T4: PersonaSection + PersonaCard (5 cadence-bound personas)
- T5: SampleBriefTeaser (embedded brief preview / CTA-card fallback)
- T6: RecipeShowcaseV4 vocabulary + examples
- T7: PricingSectionV4 (2-variable tier model, reads `src/lib/tiers.ts`)
- T8: FinalCTA copy rewrite
- T9: `page.tsx` composition (Hero → Persona → Teaser → Recipe → Pricing → Final)
- T10: PostHog A/B variant resolver
- T11: Curated sample brief seed
- T12: Final vocabulary + daily-framing sweep

**No Gap Tasks** (v3 shipped cleanly per existing implementation plan; gap tasks append only if T1 rename reveals regressions).

**Key rename captures:**

- `src/components/marketing/preview/*V2.tsx` → `src/components/marketing/*V4.tsx` (promote out of preview)
- `ProductVisual.tsx` → deleted/SUPERSEDED (replaced by `SampleBriefVisual.tsx`)
- `CredibilityPricingV2.tsx` → `PricingSectionV4.tsx` (scope expanded from credibility strip to full tier table)
- Legacy pre-v2 `HeroSection/RecipeShowcase/CredibilityPricing.tsx` → deleted

**Critical path:** T1 → T7 (requires `src/lib/tiers.ts`) → T9 → T12. Can parallelize T2/T3/T4/T5/T6/T8/T10/T11 after T1.

**External dependencies:** Pricing page eng plan (`src/lib/tiers.ts`) ships first or same-PR; Brief page v2 components for optional Teaser embed; PostHog feature flag provisioned; sample brief seeded.
