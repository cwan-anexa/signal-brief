# Engineering Implementation Plan: SEO, GEO & Social Sharing Optimization

**Date:** 2026-03-16
**Status:** Approved
**Design References:**

- [SEO/GEO Audit & Plan](../../design/seo-geo-audit-and-plan.md)
- [OG Image Design](../../design/ux/og-image-design.md)

---

## 1. Implementation Overview

**Summary:** Implement the full SEO & GEO optimization plan from the audit — sitemap/robots.txt, JSON-LD structured data, canonical URLs, server-rendering explore detail pages, dynamic OG images for social sharing, `next/image` adoption, breadcrumbs, pricing page ISR conversion, DNS prefetch, page metadata updates, and a vocabulary correction. This is a single unified plan covering all 12 audit interventions.

**Key Technical Challenges:**

- Satori (the JSX→SVG→PNG renderer in `ImageResponse`) runs server-side outside the browser — Inter font file must be explicitly fetched/bundled for each image generation. OKLCH colors from the design theme are **not supported** — must convert to hex.
- Server-rendering `/explore/[id]` — currently a `"use client"` component that fetches data via `useEffect`. Must refactor to server component while preserving interactive elements (Follow, Share, Clone) as client component islands.
- Pricing page ISR conversion — currently uses `force-dynamic` for auth state. Must extract auth-dependent UI to a client component.

**Dependencies on Existing Systems:**

- `share-repository.ts` — data source for share page OG images and metadata
- `curated-tracker-repository.ts` — data source for explore detail OG images, SSR, and sitemap
- Root layout (`layout.tsx`) — needs multiple additions (metadataBase, JSON-LD, DNS prefetch)
- Inter font — currently loaded via Google Fonts CSS; OG images need raw font file

**New Capabilities:**

- `opengraph-image.tsx` route convention (Next.js `ImageResponse` API) — first usage in project
- `src/app/sitemap.ts` + `src/app/robots.ts` — Next.js file-convention routes (first usage)
- `src/components/seo/JsonLd.tsx` — reusable JSON-LD component (first usage)
- `src/components/seo/Breadcrumbs.tsx` — reusable breadcrumb navigation + schema (first usage)

---

## 2. Architecture & Data Model

### Database Changes

**None.** All data needed already exists in `briefs` (trackers), `brief_deliveries` (digests), and `shares` tables.

### API Changes

**No new API endpoints.** OG images use Next.js file-convention routes (`opengraph-image.tsx`) which auto-register as `<meta property="og:image">`. The explore detail API endpoint continues to exist for client-side needs, but the primary data path shifts to server-side repository calls.

### Component Hierarchy

**New files (8):**

| File                                             | Type                  | Purpose                                                 |
| ------------------------------------------------ | --------------------- | ------------------------------------------------------- |
| `src/app/sitemap.ts`                             | Route handler         | Dynamic XML sitemap                                     |
| `src/app/robots.ts`                              | Route handler         | Crawl directives                                        |
| `src/components/seo/JsonLd.tsx`                  | Shared component      | Reusable `<script type="application/ld+json">` renderer |
| `src/components/seo/Breadcrumbs.tsx`             | Shared component      | Breadcrumb navigation + BreadcrumbList JSON-LD          |
| `src/lib/og/og-image-layout.tsx`                 | Shared utility        | OG image JSX layout + font loading + color constants    |
| `src/app/(marketing)/opengraph-image.tsx`        | Route handler (Image) | Static OG image for landing page                        |
| `src/app/share/[token]/opengraph-image.tsx`      | Route handler (Image) | Dynamic OG image for shared briefs                      |
| `src/app/(app)/explore/[id]/opengraph-image.tsx` | Route handler (Image) | ISR OG image for explore detail                         |

**Major refactored file (1):**

| File                                                               | Change                                                                         |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| `src/app/(app)/explore/[id]/page.tsx` + `CuratedTrackerDetail.tsx` | Refactor from client-rendered to server-rendered with client component islands |

**Modified files (9):**

| File                                          | Change                                                                               |
| --------------------------------------------- | ------------------------------------------------------------------------------------ |
| `src/app/layout.tsx`                          | Add metadataBase, upgrade Twitter card, Organization + WebSite JSON-LD, DNS prefetch |
| `src/app/(marketing)/page.tsx`                | Add page-level metadata (title, description, OG, Twitter)                            |
| `src/app/(marketing)/pricing/page.tsx`        | FAQPage JSON-LD, updated metadata, ISR conversion                                    |
| `src/app/(app)/explore/page.tsx`              | Updated metadata + canonical                                                         |
| `src/app/(marketing)/contact/page.tsx`        | Updated metadata + canonical                                                         |
| `src/app/share/[token]/page.tsx`              | Add Twitter card, canonical, breadcrumbs                                             |
| `src/components/DevelopmentCard.tsx`          | Replace `<img>` with `next/image`                                                    |
| `next.config.ts`                              | Add `images.remotePatterns`                                                          |
| `src/components/marketing/RecipeShowcase.tsx` | Vocabulary: "Intelligence Recipes" → "Featured Briefs"                               |

### State Management

**No new client state.** All additions are server-rendered. The explore detail SSR refactor _removes_ client state (useState/useEffect) and replaces it with server-side data loading.

### Caching Strategy

| Variant              | Caching                         | Rationale                                               |
| -------------------- | ------------------------------- | ------------------------------------------------------- |
| `/explore/[id]` page | ISR `revalidate = 21600` (6h)   | Matches digest update cadence                           |
| `/pricing` page      | ISR `revalidate = 86400` (24h)  | Pricing rarely changes                                  |
| `/sitemap.xml`       | ISR `revalidate = 3600` (1h)    | New trackers surface within an hour                     |
| Share OG image       | Default (no explicit directive) | Immutable after creation; platforms cache on their side |
| Explore OG image     | Default (no explicit directive) | Updates with new digests; default caching sufficient    |
| Landing OG image     | Static (build-time)             | Content is hardcoded                                    |

### Repository & Actor Pattern Compliance

**Repositories reused (no new repositories needed):**

- `curated-tracker-repository.ts` → `getCuratedTrackerWithDigest()` for explore detail SSR + OG image; `getCuratedTrackers()` + `getTemplateCategories()` for sitemap
- `share-repository.ts` → `findByToken()` for share page OG image + metadata

**Actor pattern:** Not applicable — all endpoints are public, unauthenticated GET requests. No actor context needed.

**Provider abstraction:** OG images use Next.js `ImageResponse` (Satori) — framework-level API, not a swappable provider. No abstraction needed.

---

## 3. Code Reuse Analysis

### Existing Code to Reuse

| What                                               | Where                           | How                                                |
| -------------------------------------------------- | ------------------------------- | -------------------------------------------------- |
| Curated tracker data                               | `curated-tracker-repository.ts` | Sitemap, explore SSR, explore OG image             |
| Share data fetching                                | `share-repository.ts`           | Share page OG image + metadata                     |
| Supabase server client                             | `src/lib/db/client.ts`          | All server-side data fetching                      |
| `DigestContentBody`                                | `src/components/brief-delivery` | Reuse in server-rendered explore detail            |
| `FollowButton`, `ShareButton`, `CloneTrackerModal` | Existing components             | Keep as client islands in explore detail           |
| Inter font variable                                | Root layout loads Inter         | OG images need raw font file (different mechanism) |

### Existing Patterns to Follow

| Pattern                            | Reference                        | Applied To                            |
| ---------------------------------- | -------------------------------- | ------------------------------------- |
| `generateMetadata()`               | `src/app/share/[token]/page.tsx` | Explore detail, landing page metadata |
| ISR with revalidate                | `src/app/(marketing)/page.tsx`   | Explore detail, pricing, sitemap      |
| Repository pattern for data access | All existing repositories        | OG image data fetching, explore SSR   |

### What's Net-New (and Why)

| New Code                            | Justification                                                                                                                                                                      |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `og-image-layout.tsx` shared module | All 3 OG variants share identical layout structure (brand bar, accent line, title, badges). Extracting avoids 3x duplication of ~80 lines of JSX + color constants + font loading. |
| `JsonLd.tsx`                        | Reusable across 4+ pages. Avoids duplicating `<script>` rendering + JSON serialization.                                                                                            |
| `Breadcrumbs.tsx`                   | Reusable across explore detail + share pages. Renders both visible nav AND BreadcrumbList JSON-LD.                                                                                 |
| 3 `opengraph-image.tsx` files       | Next.js convention — one per route. Cannot be consolidated.                                                                                                                        |
| `sitemap.ts` + `robots.ts`          | Next.js convention — required files.                                                                                                                                               |

---

## 4. Database Performance Assessment

**No new database queries.** OG images and SSR reuse existing repository methods:

| Query                          | Repository Method                 | Complexity        | Existing Index   |
| ------------------------------ | --------------------------------- | ----------------- | ---------------- |
| All curated trackers (sitemap) | `getCuratedTrackers()`            | O(n), n ≈ 50      | Yes (is_curated) |
| Single tracker + digest        | `getCuratedTrackerWithDigest(id)` | O(1) PK + join    | Yes              |
| Share lookup by token          | `findByToken(token)`              | O(1) unique index | Yes              |

**No N+1 risks.** Each OG image/page generates from a single repository call.

**Cost estimate:** Negligible — OG images are requested by platform crawlers (hours-to-days cache cycles). SSR pages are ISR-cached.

---

## 5. Workstream Breakdown

### Task T1: Sitemap + Robots.txt

**Task ID:** T1
**Title:** Create dynamic sitemap and robots.txt
**Description:**

Create `src/app/sitemap.ts`:

- Export async `sitemap()` function returning `MetadataRoute.Sitemap`
- Static pages: `/`, `/pricing`, `/explore`, `/contact`, `/privacy`, `/terms`
- Dynamic pages: fetch all curated trackers via `getCuratedTrackers()`, include `/explore/[id]` URLs
- Set `changeFrequency` and `priority`:
  - `/`: weekly, 1.0 · `/explore`: weekly, 0.9 · `/pricing`: monthly, 0.8
  - `/explore/[id]`: weekly, 0.7 · Legal/contact: monthly, 0.3

Create `src/app/robots.ts`:

- Allow all crawlers on public routes
- Disallow: `/api/*`, `/sign-in`, `/sign-up`, `/preview/*`, `/onboarding`, `/settings`, `/feed`, `/briefs`, `/brief/*`, `/watch/*`
- Reference sitemap: `https://signalbrief.com/sitemap.xml`

**Dependencies:** None
**Estimated Complexity:** Small
**Files:**

- `src/app/sitemap.ts` (create)
- `src/app/robots.ts` (create)

**Verification:**

- `pnpm build` succeeds
- `GET /sitemap.xml` returns valid XML with all expected URLs
- `GET /robots.txt` returns correct directives + sitemap reference

---

### Task T2: Root Layout + Landing Page SEO Infrastructure

**Task ID:** T2
**Title:** Add metadataBase, JSON-LD, DNS prefetch to root layout + landing page metadata
**Description:**

Create `src/components/seo/JsonLd.tsx`:

- Reusable component accepting `data: Record<string, unknown>` prop
- Renders `<script type="application/ld+json" dangerouslySetInnerHTML={...} />`

Modify `src/app/layout.tsx`:

1. Add `metadataBase: new URL("https://signalbrief.com")` to metadata export
2. Upgrade `twitter.card` from `"summary"` to `"summary_large_image"`
3. Add Organization JSON-LD (§9.3 copy verbatim):
   ```json
   {
     "@context": "https://schema.org",
     "@type": "Organization",
     "name": "SignalBrief",
     "url": "https://signalbrief.com",
     "description": "SignalBrief is a briefing platform for business professionals. Users describe what matters to their business and receive structured daily or weekly briefs with cited sources, impact analysis, and recommended actions. 50+ curated briefs are free to follow."
   }
   ```
4. Add WebSite JSON-LD: `{ "@context": "https://schema.org", "@type": "WebSite", "name": "SignalBrief", "url": "https://signalbrief.com" }`
5. Add DNS prefetch/preconnect:
   ```html
   <link rel="preconnect" href="https://fonts.googleapis.com" />
   <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
   <link rel="dns-prefetch" href="https://us.i.posthog.com" />
   ```

Modify `src/app/(marketing)/page.tsx` — add page-level metadata (§9.1/§9.2 verbatim):

- Title: `"SignalBrief — Decision-Ready Briefs on What Matters"`
- Description: `"Describe what matters to your business. Get daily structured briefs with cited sources — what changed, why it matters, and what to do next."`
- OpenGraph: title `"SignalBrief — Decision-Ready Briefs"`, description `"Structured briefs delivered before your morning meeting. What changed, why it matters, what to do next."`, type `"website"`, siteName `"SignalBrief"`
- Twitter: card `"summary_large_image"`, title, description

**Dependencies:** None
**Estimated Complexity:** Medium
**Files:**

- `src/components/seo/JsonLd.tsx` (create)
- `src/app/layout.tsx` (modify)
- `src/app/(marketing)/page.tsx` (modify)

**Verification:**

- `pnpm build` succeeds
- Root metadata includes `metadataBase`
- Landing page has own title/description (not inheriting root)
- View source shows JSON-LD scripts and DNS prefetch links

---

### Task T3: Shared OG Image Layout Module

**Task ID:** T3
**Title:** Create shared OG image layout utility with font loading and color constants
**Description:**

Create `src/lib/og/og-image-layout.tsx` containing:

- OKLCH → hex color constant map (all 6 colors from OG design spec §5):

  | OKLCH Token             | Hex       | Usage                              |
  | ----------------------- | --------- | ---------------------------------- |
  | `oklch(0.12 0.03 285)`  | `#0f0f1a` | Background                         |
  | `oklch(0.90 0.01 285)`  | `#e3e3e8` | Foreground/title/brand             |
  | `oklch(0.60 0.02 285)`  | `#8e8e9a` | Muted-foreground/domain/badge text |
  | `oklch(0.68 0.12 280)`  | `#6e7dd4` | Primary/accent line                |
  | `oklch(0.19 0.02 285)`  | `#27272f` | Muted/badge background             |
  | `oklch(0.24 0.025 285)` | `#34343e` | Border                             |

- `loadInterFont()` async function — fetches Inter Bold and Inter SemiBold from Google Fonts API (returns `Font[]` for `ImageResponse`)
- `OGImageLayout` JSX component accepting `{ title, brandName, domain, badges, accentColor }` props — renders the full layout per OG design spec (brand bar, accent line, title zone, metadata badges)
- Title truncation logic (max 2 lines, ~70 chars, word-boundary ellipsis)
- All dimensions: 1200×630px canvas, 48px padding, 48px title size, 20px brand, 16px domain/badges
- Export `createOGImageResponse()` helper wrapping `new ImageResponse(jsx, { width: 1200, height: 630, fonts })`

**Dependencies:** None
**Estimated Complexity:** Medium
**Files:**

- `src/lib/og/og-image-layout.tsx` (create)

**Verification:**

- TypeScript compiles with no errors
- Color constants match hex equivalents from design spec
- Layout dimensions match spec

---

### Task T4: Page Metadata & Canonical URLs

**Task ID:** T4
**Title:** Update metadata and add canonical URLs on explore list, contact, and share pages
**Description:**

**Explore list page** (`src/app/(app)/explore/page.tsx`) — §9.1 copy:

- Title: `"Explore Briefs — SignalBrief"`
- Description: `"Browse 50+ curated intelligence briefs on competitive moves, regulation changes, and market signals. Free to follow. Updated weekly."`
- OpenGraph per §9.2, Twitter: card `"summary_large_image"`
- Canonical: `"https://signalbrief.com/explore"`

**Contact page** (`src/app/(marketing)/contact/page.tsx`) — §9.1 copy:

- Title: `"Contact — SignalBrief"`
- Description: `"Get in touch with the SignalBrief team. Questions about briefs, pricing, or partnerships."`
- Canonical: `"https://signalbrief.com/contact"`

**Share page** (`src/app/share/[token]/page.tsx`):

- Add Twitter card metadata to existing `generateMetadata()`: card `"summary_large_image"`, title, description
- Add canonical: `https://signalbrief.com/share/${token}`

**Dependencies:** None
**Estimated Complexity:** Small
**Files:**

- `src/app/(app)/explore/page.tsx` (modify)
- `src/app/(marketing)/contact/page.tsx` (modify)
- `src/app/share/[token]/page.tsx` (modify)

**Verification:**

- View source on each page shows correct title, description, OG tags, Twitter tags, canonical

---

### Task T5: Server-Render Explore Detail Pages

**Task ID:** T5
**Title:** Refactor explore detail page from client-rendered to server-rendered with ISR
**Description:**

This is the highest-impact SEO intervention. Currently crawlers see only "Loading brief...".

Refactor `src/app/(app)/explore/[id]/page.tsx`:

1. **Add `generateMetadata()`** — fetch tracker via `getCuratedTrackerWithDigest()`:
   - Title: `"${tracker.title} — SignalBrief"` (fallback: `"Brief — SignalBrief"`)
   - Description: truncate digest executive summary to 155 chars (fallback: tracker description)
   - OpenGraph: type `"article"`, title, description, siteName
   - Twitter: card `"summary_large_image"`, title, description
   - Canonical: `"https://signalbrief.com/explore/${id}"`

2. **Add Article JSON-LD** (use `JsonLd` component from T2):

   ```json
   {
     "@type": "Article",
     "headline": "...",
     "description": "...",
     "datePublished": "...",
     "publisher": { "@type": "Organization", "name": "SignalBrief" },
     "citation": ["..."]
   }
   ```

3. **Add ISR:** `export const revalidate = 21600` (6 hours)

4. **Server-render content:** Fetch tracker + digest server-side, render `DigestContentBody` server-side, handle not-found with `notFound()`

5. **Extract interactive elements** to `ExploreDetailActions.tsx` (`"use client"`) — contains `FollowButton`, `ShareButton`, `CloneTrackerModal`, analytics tracking. Uses `useAuth()`.

**Dependencies:** T2 (needs `JsonLd` component)
**Estimated Complexity:** Large
**Files:**

- `src/app/(app)/explore/[id]/page.tsx` (major refactor)
- `src/app/(app)/explore/[id]/ExploreDetailActions.tsx` (create — client component island)
- `src/app/(app)/explore/[id]/CuratedTrackerDetail.tsx` (refactor or replace)

**Verification:**

- `curl /explore/{valid-id}` returns full HTML with tracker title + digest content
- View source shows `<title>`, OG tags, Article JSON-LD
- Follow/Share/Clone buttons still work for authenticated users
- Anonymous users see full content
- ISR revalidation works

---

### Task T6: Pricing Page SEO Overhaul

**Task ID:** T6
**Title:** Add FAQPage JSON-LD, update metadata, and convert pricing to ISR
**Description:**

Modify `src/app/(marketing)/pricing/page.tsx`:

1. **Update metadata** (§9.1 verbatim):
   - Title: `"Pricing — SignalBrief"`
   - Description: `"Start free with 50+ curated briefs. Upgrade for custom briefs and daily automation. Plans from $7.99/month."`
   - OpenGraph + Twitter per §9.2
   - Canonical: `"https://signalbrief.com/pricing"`

2. **Add FAQPage JSON-LD** (§9.4 — all 4 Q&A pairs verbatim) using `JsonLd` component

3. **Convert to ISR:**
   - Remove `export const dynamic = "force-dynamic"`
   - Add `export const revalidate = 86400` (24h)
   - Extract auth-dependent "Current Plan" badge to a small `PricingCurrentPlanBadge.tsx` client component

**Dependencies:** T2 (needs `JsonLd` component)
**Estimated Complexity:** Medium
**Files:**

- `src/app/(marketing)/pricing/page.tsx` (modify)
- `src/app/(marketing)/pricing/PricingCurrentPlanBadge.tsx` (create)

**Verification:**

- FAQPage JSON-LD validates at Google Rich Results Test
- `force-dynamic` removed, page is ISR-cached
- "Current Plan" badge still works for logged-in users

---

### Task T7: `next/image` Adoption

**Task ID:** T7
**Title:** Replace raw `<img>` tags with `next/image`
**Description:**

Modify `next.config.ts`:

- Add `images: { remotePatterns: [{ protocol: "https", hostname: "**" }] }`

Modify `src/components/DevelopmentCard.tsx`:

- Replace `<img>` with `next/image` (`width={800}`, `height={400}`, `loading="lazy"`)
- Add fallback for missing `imageUrl`

**Dependencies:** None
**Estimated Complexity:** Small
**Files:**

- `next.config.ts` (modify)
- `src/components/DevelopmentCard.tsx` (modify)

**Verification:**

- Images render with `srcset` and `loading="lazy"` in HTML

---

### Task T8: Vocabulary Change — "Featured Briefs"

**Task ID:** T8
**Title:** Update RecipeShowcase heading from "Intelligence Recipes" to "Featured Briefs"
**Description:**

Modify `src/components/marketing/RecipeShowcase.tsx` (§9.6 verbatim):

- Heading: `"Intelligence Recipes"` → `"Featured Briefs"`
- Subheadline: → `"Briefs our users follow most. Follow any for free, or use one as a starting point for your own."`
- Empty state: `"Featured intelligence recipes are being prepared."` → `"Featured briefs are being prepared."`

**Dependencies:** None
**Estimated Complexity:** Small
**Files:**

- `src/components/marketing/RecipeShowcase.tsx` (modify)

**Verification:**

- Landing page shows "Featured Briefs" with updated copy

---

### Task T9: Landing Page Static OG Image

**Task ID:** T9
**Title:** Create static OG image for landing page
**Description:**

Create `src/app/(marketing)/opengraph-image.tsx`:

- Uses `createOGImageResponse()` from T3
- Static content:
  - Title: `"Decision-ready briefs on what matters to your business"`
  - Badge 1: `"50+ curated briefs"`
  - Badge 2: `"Free to follow"`
- Generated at build time (no `export const dynamic`)
- `contentType: "image/png"`, `size: { width: 1200, height: 630 }`
- Alt text: `"SignalBrief — Decision-ready briefs on what matters to your business"`

**Dependencies:** T3 (shared layout module)
**Estimated Complexity:** Small
**Files:**

- `src/app/(marketing)/opengraph-image.tsx` (create)

**Verification:**

- `GET /opengraph-image` returns a PNG
- Image matches design spec: dark background, accent line, title, two badges

---

### Task T10: Share Page OG Image

**Task ID:** T10
**Title:** Create dynamic OG image for share pages
**Description:**

Create `src/app/share/[token]/opengraph-image.tsx`:

- Uses `createOGImageResponse()` from T3
- Fetches share data via `ShareRepository.findByToken(token)`
- Extracts:
  - Title: `content.trackerTitle` (fallback: `"Shared Brief"`)
  - Badge 1: `"{N} signals"` from `content.signals.length`
  - Badge 2: Formatted date from `digest.run_date`
- Fallback when no digest: title = `"Shared via SignalBrief"`, no count badge
- Error handling: invalid/expired token → generic branded fallback image (not 500)
- No `force-dynamic` — content is immutable after share creation
- `contentType: "image/png"`, `size: { width: 1200, height: 630 }`

**Dependencies:** T3 (shared layout module)
**Estimated Complexity:** Medium
**Files:**

- `src/app/share/[token]/opengraph-image.tsx` (create)

**Verification:**

- Valid token → PNG with correct title/badges
- Invalid token → generic fallback image (not 500)

---

### Task T11: Explore Detail OG Image

**Task ID:** T11
**Title:** Create ISR OG image for explore detail pages
**Description:**

Create `src/app/(app)/explore/[id]/opengraph-image.tsx`:

- Uses `createOGImageResponse()` from T3
- Fetches via `CuratedTrackerRepository.getCuratedTrackerWithDigest(id)`
- Extracts:
  - Title: `tracker.title`
  - Badge 1: `"{N} signals"` from latest digest signal count (omit if no digest)
  - Badge 2: `tracker.template_category` formatted (e.g., `"Competitive Intel"`)
- Fallback when no digest: tracker title + category only
- **Note:** Must create its own Supabase client — platform crawlers are unauthenticated
- `contentType: "image/png"`, `size: { width: 1200, height: 630 }`

**Dependencies:** T3 (shared layout module)
**Estimated Complexity:** Medium
**Files:**

- `src/app/(app)/explore/[id]/opengraph-image.tsx` (create)

**Verification:**

- Valid tracker → PNG with title + badges
- Signal count badge shown when digest exists, omitted when absent

---

### Task T12: Breadcrumbs Component + Integration

**Task ID:** T12
**Title:** Create reusable breadcrumbs with BreadcrumbList JSON-LD and integrate on detail pages
**Description:**

Create `src/components/seo/Breadcrumbs.tsx`:

- Props: `items: Array<{ name: string; href?: string }>` — last item has no href
- Renders visible navigation: `Home › Explore Briefs › {Brief Name}`
- Renders BreadcrumbList JSON-LD alongside (using `JsonLd` from T2)
- Typography: `text-sm text-muted-foreground`, separator `›`, `hover:text-foreground`, `mb-6`

Integrate on **explore detail** (`src/app/(app)/explore/[id]/page.tsx`):

- `Home > Explore Briefs > {tracker.title}`

Integrate on **share page** (`src/app/share/[token]/page.tsx`):

- `Home > Shared Brief > {digest title}`

**Dependencies:** T2 (JsonLd component), T5 (explore detail must be SSR)
**Estimated Complexity:** Medium
**Files:**

- `src/components/seo/Breadcrumbs.tsx` (create)
- `src/app/(app)/explore/[id]/page.tsx` (modify)
- `src/app/share/[token]/page.tsx` (modify)

**Verification:**

- Visible breadcrumbs on explore detail + share pages
- BreadcrumbList JSON-LD validates at Google Rich Results Test
- Last item is plain text (not a link)

---

### Dependency Graph

```
Phase 1:  [T1, T2, T3, T4, T7, T8]         (6 tasks, all parallel)
Phase 2:  [T5, T6, T9, T10, T11]            (5 tasks — T5/T6 need T2; T9/T10/T11 need T3)
Phase 3:  [T12]                              (1 task — needs T2 + T5)
```

**Total: 12 tasks, 3 parallel phases**

---

## 6. Testing Strategy

### Unit Tests

| Test                                                | Scope                 | What to Verify                                                          |
| --------------------------------------------------- | --------------------- | ----------------------------------------------------------------------- |
| `src/components/seo/__tests__/JsonLd.test.tsx`      | JsonLd component      | Renders valid `<script type="application/ld+json">`                     |
| `src/components/seo/__tests__/Breadcrumbs.test.tsx` | Breadcrumbs component | Correct hierarchy, last item not linked, JSON-LD output                 |
| `src/lib/og/__tests__/og-image-layout.test.ts`      | Title truncation      | Word-boundary truncation at ~70 chars, ellipsis, short titles unchanged |
| `src/lib/og/__tests__/og-image-layout.test.ts`      | Color constants       | All hex values match expected OKLCH conversions                         |
| `src/app/__tests__/sitemap.test.ts`                 | Sitemap generation    | Correct URL structure, dynamic tracker URLs, priorities                 |
| `src/app/__tests__/robots.test.ts`                  | Robots rules          | Correct allow/disallow, sitemap reference                               |

**Note:** `ImageResponse` cannot be easily unit tested (renders to PNG). Visual verification is manual. Unit tests focus on helper functions and reusable components.

### Integration Tests

Not applicable — these are rendering and configuration changes with no multi-module business logic flows.

### E2E Tests

**Not recommended for SEO/OG infrastructure.** These are consumed by crawlers and platform previews, not by users in browsers. Verification via:

- `pnpm build` (type errors, broken imports)
- Manual HTML inspection
- Google Rich Results Test for JSON-LD
- Platform validators (Twitter Card Validator, LinkedIn Post Inspector)

### Test Data

No special test data. Sitemap tests mock Supabase. OG image tests use mock data for title strings.

---

## 7. Migration & Rollout Plan

### Database Migrations

None required.

### Feature Flags

Not needed. All changes are additive — adding them doesn't change existing behavior. If an OG image handler errors, platforms show the page without a preview (same as current state).

### Breaking Changes

**Potential concern: Explore detail SSR refactor.** Changes data fetching from client to server. Mitigated: `getCuratedTrackerWithDigest()` queries public curated trackers — no RLS restrictions. Same pattern as share page.

### Deployment Steps

1. Deploy all code in a single release
2. Post-deployment verification:
   - `/sitemap.xml` — all URLs present
   - `/robots.txt` — correct directives
   - `/explore/{id}` — view source shows server-rendered content
   - `/opengraph-image`, `/share/{token}/opengraph-image`, `/explore/{id}/opengraph-image` — return PNGs
   - `/pricing` — Google Rich Results Test passes (FAQ)
   - Share a link on Slack/Twitter — preview image appears
3. Post-deployment ops (SEO audit §9.8):
   - Submit sitemap to Google Search Console + Bing Webmaster Tools
   - Validate rich results

### Rollback Plan

Remove added files and revert modifications. Zero risk — purely additive.

---

## 8. Risk Assessment

### Technical Risks

| Risk                                               | Severity | Likelihood | Mitigation                                                                                                                |
| -------------------------------------------------- | -------- | ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Satori doesn't support OKLCH**                   | Medium   | High       | Pre-convert all OKLCH to hex constants in T3. Already planned.                                                            |
| **Inter font fetch fails in production**           | Medium   | Low        | Bundle Inter font files in `/public/fonts/` as fallback.                                                                  |
| **Explore detail SSR breaks interactive features** | Medium   | Medium     | Extract Follow/Share/Clone to dedicated client component island. Test both auth and anon.                                 |
| **Explore OG image blocked by auth middleware**    | Medium   | Medium     | `opengraph-image.tsx` is a special Next.js route — verify not caught by Clerk middleware. Add to public routes if needed. |
| **Pricing ISR serves stale "Current Plan" badge**  | Low      | Low        | Badge is a client component using `useAuth()` — not cached.                                                               |
| **`next/image` breaks external images**            | Low      | Medium     | Wildcard `remotePatterns` allows all HTTPS. Test with actual URLs.                                                        |
| **OG image generation timeout**                    | Low      | Low        | Satori renders in 50-200ms. Well within Vercel's 10s function timeout.                                                    |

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

- [ ] All 12 tasks completed
- [ ] `JsonLd`, `Breadcrumbs`, `og-image-layout` shared modules reused across variants
- [ ] Repository pattern used for all data access
- [ ] TypeScript strict mode passes (`pnpm tsc --noEmit`)
- [ ] ESLint passes (`pnpm lint`)
- [ ] `pnpm build` succeeds with no errors

### Crawlability

- [ ] `/sitemap.xml` returns valid XML with all public URLs
- [ ] `/robots.txt` blocks auth routes, allows public routes, references sitemap
- [ ] `curl /explore/{id}` returns full HTML (not "Loading brief...")

### Structured Data

- [ ] Organization + WebSite JSON-LD in root layout
- [ ] FAQPage JSON-LD on pricing page — validates
- [ ] Article JSON-LD on explore detail pages — validates
- [ ] BreadcrumbList JSON-LD on explore detail + share pages — validates

### Metadata

- [ ] `metadataBase` set in root layout
- [ ] Landing page has page-level metadata (title, description, OG, Twitter)
- [ ] Twitter card is `summary_large_image` (not `summary`) in root layout
- [ ] All public pages have page-level title + description
- [ ] All public pages have canonical URL
- [ ] Share page has Twitter card metadata

### OG Images

- [ ] All 3 OG images render at 1200×630px
- [ ] Dark background, accent line, title, badges per design spec
- [ ] Title truncation at ~70 chars with word-boundary ellipsis
- [ ] Share variant: digest title + signal count + date
- [ ] Share fallback: "Shared via SignalBrief" when no digest
- [ ] Explore variant: tracker title + signal count (if digest) + category
- [ ] Landing variant: static tagline + "50+ curated briefs" + "Free to follow"
- [ ] "SignalBrief" brand top-left, "signalbrief.com" top-right

### Server-Side Rendering

- [ ] `/explore/[id]` server-rendered with ISR (revalidate = 21600)
- [ ] `generateMetadata()` returns dynamic title/description
- [ ] Follow/Share/Clone buttons work for authenticated users
- [ ] Anonymous users see full content

### Performance

- [ ] `DevelopmentCard` uses `next/image` with lazy loading
- [ ] DNS prefetch/preconnect links in root layout
- [ ] Pricing page ISR-cached (no `force-dynamic`)

### Content

- [ ] "Intelligence Recipes" → "Featured Briefs" on landing page
- [ ] Updated subheadline per §9.6
- [ ] Breadcrumbs visible on explore detail + share pages

### Platform Testing (Post-Deployment)

- [ ] OG image URLs return PNGs in browser
- [ ] Twitter Card Validator shows images correctly
- [ ] LinkedIn Post Inspector shows images correctly
- [ ] Slack/WhatsApp link previews show images
- [ ] Google Rich Results Test passes for FAQ + Article + Breadcrumbs

### Truncation Test Cases

- [ ] Title exactly 70 chars — no truncation
- [ ] Title 71+ chars — truncated at last word boundary before limit, "..." appended
- [ ] Title with single very long word — truncated mid-word with "..."
- [ ] Empty title — fallback text rendered

### Edge Cases

- [ ] Missing digest data → graceful fallback (no 500 errors)
- [ ] Invalid/expired share token → generic fallback OG image
- [ ] Auth middleware doesn't block explore OG image endpoint for crawlers
- [ ] Long titles truncate cleanly at word boundary
- [ ] Short titles render properly
