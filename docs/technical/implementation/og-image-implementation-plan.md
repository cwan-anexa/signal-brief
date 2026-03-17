# Engineering Implementation Plan: Dynamic OG Images

**Date:** 2026-03-16
**Status:** Approved
**Design References:**

- [SEO/GEO Audit §Intervention 4](../../design/seo-geo-audit-and-plan.md)
- [OG Image Design](../../design/ux/og-image-design.md)

---

## 1. Implementation Overview

**Summary:** Implement programmatic Open Graph image generation for three page variants (share brief, explore detail, landing page) using Next.js `ImageResponse` API (Satori), along with prerequisite metadata infrastructure (`metadataBase`, page-level metadata, Twitter card upgrades).

**Key Technical Challenges:**

- Satori (the JSX→SVG→PNG renderer) runs server-side outside the browser — Inter font file must be explicitly fetched/bundled for each image generation
- OKLCH colors from the design theme are **not supported by Satori** (SVG spec only supports rgb/hsl/hex) — must convert to hex equivalents
- Share page already has `generateMetadata()` — OG image route must use the same data-fetching path (share-repository) without duplicating queries

**Dependencies on Existing Systems:**

- `share-repository.ts` — data source for share page OG images
- `curated-tracker-repository.ts` — data source for explore detail OG images
- Root layout (`layout.tsx`) — needs `metadataBase` addition
- Inter font — currently loaded via Google Fonts CSS; OG images need raw font file

**New Capabilities:**

- `opengraph-image.tsx` route convention (Next.js `ImageResponse` API) — first usage in project

---

## 2. Architecture & Data Model

### Database Changes

**None.** OG images are generated from existing data (tracker title, digest content, signal count, dates). No schema changes required.

### API Changes

**No new API endpoints.** OG images use Next.js file-convention routes (`opengraph-image.tsx`) which auto-register as `<meta property="og:image">` — they are image endpoints, not JSON APIs.

**Modified metadata:**

- `src/app/layout.tsx` — add `metadataBase: new URL("https://signalbrief.com")` + upgrade Twitter card to `summary_large_image`
- `src/app/share/[token]/page.tsx` — add OG image reference (auto-discovered from `opengraph-image.tsx`)
- `src/app/(marketing)/page.tsx` — add page-level metadata (title, description, OG tags per SEO audit §9.1/§9.2)

### Component Hierarchy

**New files (4):**

| File                                             | Type                  | Purpose                                              |
| ------------------------------------------------ | --------------------- | ---------------------------------------------------- |
| `src/app/share/[token]/opengraph-image.tsx`      | Route handler (Image) | Dynamic OG image for shared briefs                   |
| `src/app/(app)/explore/[id]/opengraph-image.tsx` | Route handler (Image) | ISR OG image for explore detail                      |
| `src/app/(marketing)/opengraph-image.tsx`        | Route handler (Image) | Static OG image for landing page                     |
| `src/lib/og/og-image-layout.tsx`                 | Shared utility        | Reusable JSX layout + font loading + color constants |

**Modified files (2):**

| File                           | Change                                   |
| ------------------------------ | ---------------------------------------- |
| `src/app/layout.tsx`           | Add `metadataBase`, upgrade Twitter card |
| `src/app/(marketing)/page.tsx` | Add page-level metadata export           |

### State Management

**No client state.** OG images are purely server-rendered. Each `opengraph-image.tsx` is a GET handler that returns a PNG.

### Caching Strategy

| Variant                   | Caching                         | Rationale                                                                                                                                       |
| ------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Share (`/share/[token]`)  | Default (no explicit directive) | Image content is immutable after creation. Revocation is enforced by the page, not the image. Platform crawlers cache on their side regardless. |
| Explore (`/explore/[id]`) | Default (no explicit directive) | Content updates when new digests arrive; default caching is sufficient since platforms re-fetch periodically.                                   |
| Landing (`/`)             | Static (build-time)             | Content is hardcoded                                                                                                                            |

**Platform-side caching:** All social platforms (Twitter, LinkedIn, Slack, WhatsApp) cache OG images for hours to days regardless of server caching.

### Repository & Actor Pattern Compliance

**Repositories reused (no new repositories needed):**

- `share-repository.ts` → `findByToken()` for share page OG image data
- `curated-tracker-repository.ts` → `getCuratedTrackerWithDigest()` for explore detail OG image data

**Actor pattern:** Not applicable — OG image endpoints are public, unauthenticated GET requests made by platform crawlers. No actor context needed (same as how share pages work today).

**Provider abstraction:** OG images use Next.js `ImageResponse` (Satori) — this is a framework-level API, not a swappable provider. No abstraction needed.

---

## 3. Code Reuse Analysis

### Existing Code to Reuse

| What                  | Where                                                         | How                                                |
| --------------------- | ------------------------------------------------------------- | -------------------------------------------------- |
| Share data fetching   | `share-repository.ts:findByToken()`                           | Reuse directly in share OG image handler           |
| Explore data fetching | `curated-tracker-repository.ts:getCuratedTrackerWithDigest()` | Reuse directly in explore OG image handler         |
| Supabase client       | `src/lib/db/client.ts`                                        | Standard server client for OG handlers             |
| Inter font variable   | Root layout already loads Inter                               | OG images need raw font file (different mechanism) |

### Existing Patterns to Follow

| Pattern                            | Reference                             | Applied To             |
| ---------------------------------- | ------------------------------------- | ---------------------- |
| `generateMetadata()`               | `src/app/share/[token]/page.tsx`      | Landing page metadata  |
| Repository pattern for data access | All existing repositories             | OG image data fetching |
| ISR with revalidate                | Marketing page (`revalidate = 43200`) | Explore OG image       |

### What's Net-New (and Why)

| New Code                            | Justification                                                                                                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `og-image-layout.tsx` shared module | All 3 variants share identical layout structure (brand bar, accent line, title, badges). Extracting avoids 3x duplication of ~80 lines of JSX + color constants + font loading. |
| 3 `opengraph-image.tsx` files       | Next.js convention — one per route that needs an OG image. Cannot be consolidated.                                                                                              |

---

## 4. Database Performance Assessment

**No new database queries.** OG images reuse existing repository methods:

| Query                           | Repository Method                 | Complexity                           | Existing Index |
| ------------------------------- | --------------------------------- | ------------------------------------ | -------------- |
| Share lookup by token           | `findByToken(token)`              | O(1) — unique index on `share_token` | Yes            |
| Curated tracker + latest digest | `getCuratedTrackerWithDigest(id)` | O(1) — PK lookup + single join       | Yes            |

**No N+1 risks.** Each OG image generates from a single repository call.

**Cost estimate:** Negligible — OG images are requested by platform crawlers (not users), typically once per URL per platform cache cycle (hours to days).

---

## 5. Workstream Breakdown

### Task T1: Shared OG Image Layout Module

**Task ID:** T1
**Title:** Create shared OG image layout utility with font loading and color constants
**Description:**
Create `src/lib/og/og-image-layout.tsx` containing:

- OKLCH → hex color constant map (all 7 colors from OG design spec §5)
- `loadInterFont()` async function — fetches Inter Bold and Inter SemiBold from Google Fonts API (returns `Font[]` for `ImageResponse`)
- `OGImageLayout` JSX component accepting `{ title, brandName, domain, badges, accentColor }` props — renders the full layout per OG design doc §4-§5 (brand bar, accent line, title zone, metadata badges)
- Title truncation logic (max 2 lines, ~70 chars, word-boundary ellipsis)
- All dimensions from spec: 1200×630px canvas, 56px/48px padding, 48px title, 22px brand, etc.
- Export `createOGImageResponse()` helper that wraps `new ImageResponse(jsx, { width: 1200, height: 630, fonts })` to avoid repeating boilerplate in each variant

**Dependencies:** None
**Estimated Complexity:** Medium
**Files:**

- `src/lib/og/og-image-layout.tsx` (create)

**Verification:**

- TypeScript compiles with no errors
- Color constants match hex equivalents of OKLCH values from design spec
- Layout dimensions match spec (1200×630, 56px h-padding, 48px v-padding, etc.)

---

### Task T2: Root Layout Metadata Infrastructure

**Task ID:** T2
**Title:** Add metadataBase and upgrade Twitter card in root layout
**Description:**
Modify `src/app/layout.tsx`:

1. Add `metadataBase: new URL("https://signalbrief.com")` to the metadata export — required for OG image URLs to resolve as absolute URLs
2. Upgrade `twitter.card` from `"summary"` to `"summary_large_image"` — maximizes preview real estate
3. Add `twitter.site` if a Twitter handle exists (optional, can be added later)

Also add page-level metadata to `src/app/(marketing)/page.tsx` per SEO audit §9.1/§9.2:

- Title: `"SignalBrief — Decision-Ready Briefs on What Matters"`
- Description: `"Describe what matters to your business. Get daily structured briefs with cited sources — what changed, why it matters, and what to do next."`
- OpenGraph: title, description, type `"website"`, siteName `"SignalBrief"`
- Twitter: card `"summary_large_image"`, title, description

**Dependencies:** None
**Estimated Complexity:** Small
**Files:**

- `src/app/layout.tsx` (modify)
- `src/app/(marketing)/page.tsx` (modify)

**Verification:**

- `pnpm build` succeeds
- Root metadata includes `metadataBase`
- Landing page has its own title/description (not inheriting root)
- View source on landing page shows `<meta property="og:title">` with correct value

---

### Task T3: Landing Page Static OG Image

**Task ID:** T3
**Title:** Create static OG image for landing page
**Description:**
Create `src/app/(marketing)/opengraph-image.tsx`:

- Uses shared `createOGImageResponse()` from T1
- Static content (no data fetching):
  - Title: `"Decision-ready briefs on what matters to your business"`
  - Badge 1: `"50+ curated briefs"`
  - Badge 2: `"Free to follow"`
- Generated at build time (no `export const dynamic`)
- Image size: 1200×630px, `contentType: "image/png"`
- Alt text: `"SignalBrief — Decision-ready briefs on what matters to your business"`

**Dependencies:** Requires T1 (shared layout module)
**Estimated Complexity:** Small
**Files:**

- `src/app/(marketing)/opengraph-image.tsx` (create)

**Verification:**

- `pnpm build` succeeds
- Access `http://localhost:3000/opengraph-image` returns a PNG
- Image matches design spec: dark background, accent line, title, two badges

---

### Task T4: Share Page OG Image

**Task ID:** T4
**Title:** Create OG image for share pages
**Description:**
Create `src/app/share/[token]/opengraph-image.tsx`:

- Uses shared `createOGImageResponse()` from T1
- Fetches share data using `ShareRepository.findByToken(token)` (existing)
- Extracts from digest content:
  - Title: `content.trackerTitle` (fallback: `"Shared Brief"`)
  - Badge 1: `"{N} signals"` from `content.signals.length`
  - Badge 2: Formatted date from `digest.run_date` (e.g., `"March 16, 2026"`)
- Fallback when no digest: title = `"Shared via SignalBrief"`, no count badge
- **No `force-dynamic` export.** The OG image content is immutable after share creation — title, signal count, and date never change. Revocation is enforced by the page itself, not the image. Platform crawlers (Twitter, Slack, LinkedIn) cache images on their side for hours to days regardless of server caching, so `force-dynamic` would add server load with zero benefit.
- Error handling: if share not found or expired, return a generic branded fallback image
- Image `contentType: "image/png"`, `size: { width: 1200, height: 630 }`

**Dependencies:** Requires T1 (shared layout module)
**Estimated Complexity:** Medium
**Files:**

- `src/app/share/[token]/opengraph-image.tsx` (create)

**Verification:**

- Access `http://localhost:3000/share/{valid-token}/opengraph-image` returns PNG with correct title/badges
- Invalid/expired token returns generic fallback image (not 500 error)
- Image matches design spec layout
- No `force-dynamic` export present

---

### Task T5: Explore Detail OG Image (ISR)

**Task ID:** T5
**Title:** Create ISR OG image for explore detail pages
**Description:**
Create `src/app/(app)/explore/[id]/opengraph-image.tsx`:

- Uses shared `createOGImageResponse()` from T1
- Fetches tracker data using `CuratedTrackerRepository.getCuratedTrackerWithDigest(id)` (existing)
- Extracts:
  - Title: `tracker.title`
  - Badge 1: `"{N} signals"` from latest digest signal count (omit badge if no digest)
  - Badge 2: `tracker.template_category` formatted nicely (e.g., `"Competitive Intel"`, `"Regulation"`)
- Fallback when no digest: show tracker title + category only
- **Note on route group:** The explore page is under `(app)` route group which uses auth layout. The `opengraph-image.tsx` handler must create its own Supabase client (service role or anon) — it cannot rely on authenticated context since platform crawlers are unauthenticated.
- Image `contentType: "image/png"`, `size: { width: 1200, height: 630 }`

**Dependencies:** Requires T1 (shared layout module)
**Estimated Complexity:** Medium
**Files:**

- `src/app/(app)/explore/[id]/opengraph-image.tsx` (create)

**Verification:**

- Access `http://localhost:3000/explore/{valid-id}/opengraph-image` returns PNG
- Tracker title and category badge displayed correctly
- Signal count badge shown when digest exists, omitted when absent

---

### Dependency Graph

```
[T1, T2] → [T3, T4, T5]
```

- **T1** (shared layout) and **T2** (metadata infra) have no dependencies — run in parallel
- **T3** (landing OG), **T4** (share OG), **T5** (explore OG) all depend on T1 — run in parallel after T1

**Total: 5 tasks, 2 parallel phases**

---

## 6. Testing Strategy

### Unit Tests

| Test                                           | Scope                      | What to Verify                                                                   |
| ---------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------- |
| `src/lib/og/__tests__/og-image-layout.test.ts` | Title truncation logic     | Word-boundary truncation at ~70 chars, ellipsis appended, short titles unchanged |
| `src/lib/og/__tests__/og-image-layout.test.ts` | Color constants            | All hex values match expected OKLCH conversions                                  |
| `src/lib/og/__tests__/og-image-layout.test.ts` | Badge rendering edge cases | Empty badges array, single badge, missing data                                   |

**Note:** `ImageResponse` itself cannot be easily unit tested (it renders to PNG). Unit tests focus on the helper functions (truncation, data extraction, formatting). Visual verification is manual (see Verification Checklist §9).

### Integration Tests

Not applicable — OG image generation is a single-layer operation (fetch data → render image). No multi-module integration to test.

### E2E Tests

**Not recommended for OG images.** OG images are consumed by platform crawlers, not by users in browsers. Playwright cannot meaningfully test:

- Whether social platforms display the image correctly
- Image visual correctness (would need screenshot comparison which is brittle)
- Platform-specific rendering (WhatsApp, Slack, LinkedIn all crop differently)

**Instead:** Manual verification via platform-specific validators (see §9 Verification Checklist).

### Test Data

No special test data needed. Tests use:

- Mock data for unit tests (title strings of various lengths)
- Existing seeded data for manual verification (curated trackers, share tokens from dev environment)

---

## 7. Migration & Rollout Plan

### Database Migrations

None required.

### Feature Flags

Not needed. OG images are additive — adding them doesn't change any existing behavior. If an OG image handler errors, platforms simply show the page without a preview image (same as current state).

### Breaking Changes

None. Adding `metadataBase` and `opengraph-image.tsx` files only adds new metadata — doesn't modify existing behavior.

### Deployment Steps

1. **Deploy all code in a single release** — no phased rollout needed
2. **Post-deployment verification:**
   - Test each OG image URL directly in browser (should return PNG)
   - Test with Twitter Card Validator
   - Test with LinkedIn Post Inspector
   - Test by sharing a link in Slack/WhatsApp

### Rollback Plan

Remove the `opengraph-image.tsx` files and revert `metadataBase` addition. Zero risk — these are purely additive.

---

## 8. Risk Assessment

### Technical Risks

| Risk                                            | Severity | Likelihood | Mitigation                                                                                                                                            |
| ----------------------------------------------- | -------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Satori doesn't support OKLCH**                | Medium   | High       | Pre-convert all OKLCH values to hex constants in shared module. Already planned in T1.                                                                |
| **Inter font fetch fails in production**        | Medium   | Low        | Bundle Inter font files in `/public/fonts/` as fallback. Google Fonts API is highly available but worth a fallback.                                   |
| **OG image generation timeout**                 | Low      | Low        | Satori renders in 50-200ms. Well within Vercel's 10s function timeout.                                                                                |
| **Explore OG image blocked by auth middleware** | Medium   | Medium     | `opengraph-image.tsx` is a special Next.js route — verify it's not caught by Clerk middleware. If blocked, add to public routes in middleware config. |

### OKLCH → Hex Color Conversion Reference

| OKLCH Token             | Hex Equivalent | Usage                              |
| ----------------------- | -------------- | ---------------------------------- |
| `oklch(0.12 0.03 285)`  | `#0f0f1a`      | Background                         |
| `oklch(0.90 0.01 285)`  | `#e3e3e8`      | Foreground/title/brand             |
| `oklch(0.60 0.02 285)`  | `#8e8e9a`      | Muted-foreground/domain/badge text |
| `oklch(0.68 0.12 280)`  | `#6e7dd4`      | Primary/accent line                |
| `oklch(0.19 0.02 285)`  | `#27272f`      | Muted/badge background             |
| `oklch(0.24 0.025 285)` | `#34343e`      | Border                             |

---

## 9. Verification Checklist

### Code Quality

- [ ] All 5 tasks completed
- [ ] Shared layout module reused across all 3 variants (no duplication)
- [ ] Repository pattern used for data access (existing repos, no direct Supabase calls)
- [ ] TypeScript strict mode passes (`pnpm tsc --noEmit`)
- [ ] ESLint passes (`pnpm lint`)
- [ ] `pnpm build` succeeds with no errors

### Visual Verification

- [ ] All 3 OG images render at exactly 1200×630px
- [ ] Background uses dark mode color (deep indigo-black)
- [ ] Accent line spans full inner width at 3px in brand primary color
- [ ] Title text is Inter 48px bold, max 2 lines, with ellipsis truncation
- [ ] Badge containers use muted background with muted-foreground text
- [ ] 1px border visible around entire image
- [ ] "SignalBrief" brand name top-left, "signalbrief.com" top-right

### Per-Variant Content

- [ ] **Share variant:** Shows digest title + "{N} signals" badge + date badge
- [ ] **Share fallback:** Shows "Shared via SignalBrief" when no digest
- [ ] **Explore variant:** Shows tracker title + signal count badge (if digest) + category badge
- [ ] **Landing variant:** Shows static tagline + "50+ curated briefs" + "Free to follow"

### Metadata Infrastructure

- [ ] `metadataBase` set in root layout
- [ ] Landing page has page-level metadata (title, description, OG, Twitter)
- [ ] Twitter card is `summary_large_image` (not `summary`)
- [ ] Share page OG image auto-discovered (Next.js file convention)

### Platform Testing

- [ ] OG image URL accessible directly in browser (returns PNG)
- [ ] Twitter Card Validator shows image correctly
- [ ] LinkedIn Post Inspector shows image correctly
- [ ] Slack link preview shows image (paste URL in test channel)
- [ ] WhatsApp link preview shows image (share to self)

### Edge Cases

- [ ] Long titles (50+ chars) truncate cleanly at word boundary with "..."
- [ ] Short titles (< 20 chars) render properly
- [ ] Missing digest data → graceful fallback (no 500 errors)
- [ ] Invalid/expired share token → generic fallback image
- [ ] Auth middleware doesn't block explore OG image endpoint for crawlers

### Truncation Test Cases

- [ ] Title exactly 70 chars — no truncation
- [ ] Title 71+ chars — truncated at last word boundary before limit, "..." appended
- [ ] Title with single very long word — truncated mid-word with "..."
- [ ] Empty title — fallback text rendered
