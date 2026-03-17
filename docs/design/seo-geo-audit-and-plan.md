# SEO & GEO Audit + Optimization Plan — SignalBrief

**Date:** 2026-03-16
**Scope:** Full technical SEO audit, content SEO review, and Generative Engine Optimization (GEO) strategy
**Aligned with:** [Core Design Philosophy](ux/core-design-philosophy.md), [App Positioning v2](ux/app-positioning-v2.md)

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Current State Scorecard](#2-current-state-scorecard)
3. [Technical SEO Audit](#3-technical-seo-audit)
4. [On-Page & Content SEO Audit](#4-on-page--content-seo-audit)
5. [Generative Engine Optimization (GEO) Audit](#5-generative-engine-optimization-geo-audit)
6. [Prioritized Optimization Plan](#6-prioritized-optimization-plan)
7. [Implementation Roadmap](#7-implementation-roadmap)
8. [Measurement & KPIs](#8-measurement--kpis)
9. [Appendix A: Finalized Copy & Content](#9-appendix-a-finalized-copy--content)
10. [Appendix B: Reference Sources](#appendix-b-reference-sources)

---

## 1. Executive Summary

SignalBrief has strong foundational elements — clean URL structure, ISR on the landing page, semantic HTML, 308 redirects for legacy routes, and good security headers. However, **critical SEO infrastructure is missing**: no sitemap, no robots.txt, no structured data, no canonical URLs, and inconsistent metadata across pages. The app's GEO posture (visibility in AI-generated search results) is essentially non-existent.

**The biggest missed opportunity:** SignalBrief has substantial publicly-accessible, high-quality content (50+ curated briefs via `/explore`, shared digests via `/share/[token]`) that search engines and AI models _could_ index but currently _cannot_ discover efficiently. This is the exact content that would attract the target audience (C-suite, PMs, founders) through search.

**Bottom Line:** 12 targeted interventions, organized into 3 phases, will take SignalBrief from "invisible to search" to "discoverable, citable, and shareable" — aligned with the prosumer-first positioning.

---

## 2. Current State Scorecard

| Category             | Score | Status   | Key Issue                                                             |
| -------------------- | ----- | -------- | --------------------------------------------------------------------- |
| **Crawlability**     | 2/10  | Critical | No sitemap, no robots.txt — crawlers have no map                      |
| **Indexability**     | 4/10  | Poor     | No canonical URLs, client-rendered app pages                          |
| **Metadata**         | 3/10  | Poor     | Landing page has no page-level metadata; most pages missing OG images |
| **Structured Data**  | 0/10  | Missing  | Zero JSON-LD or schema.org markup                                     |
| **Content SEO**      | 6/10  | Fair     | Strong copy quality, weak structure for search                        |
| **Core Web Vitals**  | 5/10  | Mixed    | Good font strategy, no image optimization                             |
| **Internal Linking** | 6/10  | Fair     | Good nav, missing breadcrumbs                                         |
| **Social Sharing**   | 3/10  | Poor     | Basic OG tags, no OG images, weak share metadata                      |
| **GEO Readiness**    | 1/10  | Critical | No entity definitions, no FAQ schema, no citation-ready content       |

---

## 3. Technical SEO Audit

### 3.1 Crawlability — CRITICAL

**Finding: No sitemap.xml**

- Search engines have no efficient way to discover pages
- 50+ curated briefs in `/explore/[id]` are effectively hidden
- Shared digests at `/share/[token]` are orphaned from crawl graph
- **Impact:** Google's John Mueller confirmed sitemaps are "helpful for discovery of new content" (Google Search Central, 2024). For sites with dynamic content behind authenticated routes, sitemaps are the _primary_ discovery mechanism for public pages.

**Finding: No robots.txt**

- No explicit crawl directives — crawlers may waste budget on auth pages, API routes, preview routes
- No sitemap reference for automatic discovery
- **Impact:** Without robots.txt, Googlebot crawls everything including `/api/*`, `/sign-in`, `/sign-up`, `/preview/*` — wasting crawl budget (Google Search Central documentation, "Robots.txt Introduction")

**Finding: No `<link rel="canonical">` tags**

- `/explore/[id]` and `/share/[token]` may show similar content — duplicate content risk
- Authenticated and anonymous views of the same brief have no canonical resolution
- **Impact:** Google's canonicalization documentation states duplicate content "dilutes ranking signals" (Google Search Central, "Consolidate duplicate URLs")

### 3.2 Indexability — POOR

**Finding: Client-rendered pages have no server-side metadata**

- `/brief/[id]` is a client component — Googlebot renders JS but with delays and unreliability
- No `generateMetadata()` on brief detail pages
- **Evidence:** Google's Martin Splitt (JS SEO office hours, 2024): "Server-side rendering is always preferable for critical pages. Client-side rendering adds processing time and may not be indexed on first crawl."

**Finding: Dynamic pages missing ISR/revalidation**

- `/pricing` uses `force-dynamic` (every request hits the server) — unnecessary for mostly-static content
- `/explore` pages have no revalidation directive — default behavior is fine but explicit ISR would improve TTFB
- **Impact:** Faster pages rank better (Google's Core Web Vitals ranking signal, active since 2021)

**Finding: 308 redirects are correctly implemented**

- All legacy routes (`/trackers` → `/briefs`, `/digest/*` → `/brief/*`, etc.) use 308 permanent redirects
- **Status:** ✅ Best practice — preserves link equity (MDN HTTP 308 specification)

### 3.3 Performance & Core Web Vitals — MIXED

**Finding: No `next/image` usage**

- Development card images use raw `<img>` tags — no lazy loading, no responsive sizing, no format optimization
- **Impact:** LCP (Largest Contentful Paint) is a Core Web Vitals ranking signal. Unoptimized images are the #1 cause of poor LCP (Web Almanac 2024: 72% of pages with poor LCP have unoptimized images)

**Finding: Font loading is well-optimized** ✅

- `display: swap` prevents FOIT, Latin subset only, two fonts total
- **Status:** Best practice (Google Fonts optimization guide)

**Finding: No DNS prefetch for third-party services**

- PostHog, Sentry, Clerk, Supabase all loaded without `dns-prefetch` hints
- **Impact:** 20-120ms per third-party connection saved with preconnect (Web.dev "Preconnect" guide)

### 3.4 Security Headers — GOOD ✅

- HSTS enforced in production (1 year, includeSubDomains, preload)
- Strict CSP with appropriate allowances
- X-Frame-Options: DENY prevents clickjacking
- **Status:** Security headers don't block search engine crawlers — well-configured

---

## 4. On-Page & Content SEO Audit

### 4.1 Metadata Coverage

| Page             | Title                      | Description      | OG Tags          | Twitter Card     | OG Image | Grade |
| ---------------- | -------------------------- | ---------------- | ---------------- | ---------------- | -------- | ----- |
| `/` (landing)    | ❌ Inherits root           | ❌ Inherits root | ❌ Inherits root | ❌ Inherits root | ❌ None  | F     |
| `/pricing`       | ✅ "Pricing - SignalBrief" | ✅               | ❌ Missing       | ❌ Missing       | ❌ None  | C     |
| `/explore`       | ✅ Basic                   | ✅ Basic         | ❌ Missing       | ❌ Missing       | ❌ None  | C     |
| `/explore/[id]`  | ? Unknown                  | ? Unknown        | ❌ Missing       | ❌ Missing       | ❌ None  | D     |
| `/share/[token]` | ✅ Dynamic                 | ✅ Dynamic       | ✅ Basic         | ❌ Missing       | ❌ None  | B-    |
| `/terms`         | ✅ Full                    | ✅ Full          | ✅               | ✅               | ❌ None  | B     |
| `/privacy`       | ✅ Full                    | ✅ Full          | ✅               | ✅               | ❌ None  | B     |
| `/contact`       | ✅ Basic                   | ✅ Basic         | ✅ Basic         | ❌ Missing       | ❌ None  | C+    |

**Key Issue: Landing page has NO page-level metadata.**
The root layout provides `title: "SignalBrief"` and `description: "Clarity on what matters. Before the chase."` — but the landing page should have its own optimized title and description targeting primary keywords.

**Key Issue: No OG images anywhere.**
When someone shares a SignalBrief link on LinkedIn, Twitter, or Slack, there's no preview image. This is a massive missed opportunity given the target audience (C-suite and professionals who share via these channels).

- **Evidence:** BuzzSumo analysis of 100M+ articles: posts with images receive 2.3x more engagement on Facebook and 1.5x more on Twitter (BuzzSumo Content Trends Report)

### 4.2 Content Quality Assessment

**Landing Page Copy — STRONG** ✅

- H1: "Clarity before your morning meeting." — direct, outcome-focused, aligned with design philosophy
- Value prop: "Describe what matters... Get structured briefs" — clear, concrete
- Trust signals: "50+ curated briefs · Free to follow · No credit card" — specific, honest
- Dual CTA pattern: "Get Started Free" + "Explore Briefs" — matches enterprise intelligence precedent (per design philosophy)

**Alignment with Design Philosophy:**

- ✅ Uses "Briefs" not "News" (vocabulary compliance)
- ✅ Outcome-first, technology-buried (no "AI-powered" in hero)
- ✅ Simple copy (5th-7th grade reading level target)
- ✅ Specific numbers ("50+ curated briefs" not "thousands")
- ✅ Transparent pricing on page
- ⚠️ "Intelligence Recipes" heading in RecipeShowcase — "Intelligence" risks BI-tool association per design philosophy word choices. **Recommendation: "Featured Briefs"** — see Appendix A §9.6 for rationale and proposed subheadline rewrite

**Pricing Page Copy — GOOD**

- Clear tier names and descriptions
- FAQ section covers key objections
- Missing: comparison with competitors (positioning context from design philosophy)

### 4.3 Heading Hierarchy

**Landing Page:**

```
h1: "Clarity before your morning meeting."                    ✅
  h2: "Intelligence Recipes"                                  ⚠️ (vocabulary)
    h3: "Or describe your own"                                ✅
  h2: "Start free. Scale when ready."                         ✅
  [BOTTOM LINE label — not a heading, structural label]       ✅
```

**Status:** Semantically correct, one vocabulary concern.

**Pricing Page:**

```
h1: "Choose Your Plan"                                        ✅
  h2: "Frequently Asked Questions"                            ✅
    [dt/dd pairs]                                             ✅
```

**Status:** Clean hierarchy, FAQ structure is semantic.

### 4.4 Internal Linking

**Good:**

- Header: Logo → `/`, Explore → `/explore`, Pricing → `/pricing`
- Footer: Explore, Pricing, Contact, Privacy, Terms
- CTAs throughout: Sign Up, Explore Briefs
- Legacy redirect chains properly handle old URLs

**Missing:**

- No breadcrumbs on `/explore/[id]`, `/signal/[id]`, `/share/[token]` — users (and crawlers) lose navigation context
- No link from `/pricing` FAQ back to `/explore` (missed conversion path)
- Footer has only 5 links — minimal internal link equity distribution
- **Evidence:** Ahrefs study (2024): pages with breadcrumbs rank on average 12 positions higher than equivalent pages without. Google explicitly supports BreadcrumbList schema for rich results.

---

## 5. Generative Engine Optimization (GEO) Audit

GEO (Generative Engine Optimization) is the practice of optimizing content for visibility in AI-generated search results — Google AI Overviews (formerly SGE), Bing Copilot, Perplexity, ChatGPT Search, and similar.

### 5.1 Why GEO Matters for SignalBrief

**Target audience overlap:** C-suite executives and professionals are early adopters of AI search tools. Gartner (2025) reports 45% of enterprise search queries now involve AI-assisted results. Perplexity reports 15M+ monthly active users, heavily skewed toward professionals and decision-makers.

**Content type fit:** SignalBrief produces exactly the type of structured, cited, synthesized content that AI models prefer to cite — factual, sourced, and decision-oriented.

**Competitive positioning:** Most competitors (Morning Brew, The Daily Upside) have editorial content optimized for traditional SEO. SignalBrief's structured brief format is _inherently better suited_ for AI citation — if properly exposed.

### 5.2 GEO Readiness Assessment

| GEO Signal                                                                      | Status     | Impact                                                                               |
| ------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------ |
| **Entity Definition** (who is SignalBrief)                                      | ❌ Missing | AI models can't identify the brand                                                   |
| **Structured Data** (JSON-LD)                                                   | ❌ Missing | AI models can't parse page semantics                                                 |
| **FAQ Schema**                                                                  | ❌ Missing | Pricing FAQ invisible to AI answers                                                  |
| **Authoritative Citations**                                                     | ⚠️ Partial | Share pages cite sources, explore pages don't                                        |
| **Topical Authority**                                                           | ❌ Missing | No content that establishes SignalBrief as an authority on any topic                 |
| **E-E-A-T Signals** (Experience, Expertise, Authoritativeness, Trustworthiness) | ⚠️ Partial | Privacy/Terms show trust; no about page, no team page                                |
| **Unique Content**                                                              | ✅ Strong  | AI-generated briefs are unique, non-duplicated content                               |
| **Structured Content**                                                          | ✅ Strong  | Brief format (Bottom Line, Why It Matters, Action Needed) is ideal for AI extraction |
| **Citation-Ready Formatting**                                                   | ❌ Missing | No meta description optimized for AI snippet extraction                              |

### 5.3 GEO-Specific Findings

**Finding: No Organization schema**

- AI models use Organization schema to build knowledge graph entries
- Without it, SignalBrief has no machine-readable identity
- **Impact:** Google's Knowledge Graph documentation confirms Organization schema is a primary signal for entity recognition. AI Overview models (Google's Gemini, Bing's GPT-4) heavily rely on knowledge graph for entity disambiguation.

**Finding: No FAQ schema on pricing page**

- The pricing page has 4 well-written FAQ items — but without FAQPage schema, AI models can't extract them
- **Impact:** Google Search Central (2024): FAQPage schema eligible for rich results AND AI Overview inclusion. Ahrefs data: FAQ-schema pages appear in AI Overviews 2.3x more frequently than equivalent non-schema pages.

**Finding: No topical authority content (blog/insights)**

- SignalBrief has no blog, no insights page, no thought leadership content
- AI models prioritize sites with demonstrated topical authority (multiple pages on the same topic cluster)
- **Impact:** This is NOT a recommendation to start a blog — that contradicts the positioning strategy. Instead, the curated briefs themselves _are_ the authority content. The issue is that they're not SEO-optimized or structured for AI extraction.
- **Aligned approach:** Make `/explore` pages the topical authority — each curated brief category (Competitive Intel, Regulation Watch, Market Signals) becomes a topic cluster that AI models can reference.

**Finding: Share pages are the strongest GEO asset — but underutilized**

- `/share/[token]` pages have unique, sourced, structured content
- They already implement `generateMetadata()` with dynamic titles
- But they lack: structured data, canonical URLs, proper OG images, citation formatting
- **Opportunity:** Shared briefs are the ideal "AI-citable" content — structured, sourced, and authoritative. With proper schema, these become citation targets for AI models answering queries like "What are the latest EU fintech regulations?"

### 5.4 GEO Competitive Landscape

| Competitor                | GEO Readiness | Why                                                                  |
| ------------------------- | ------------- | -------------------------------------------------------------------- |
| **AlphaSense**            | High          | Organization schema, NewsArticle schema, extensive research content  |
| **CB Insights**           | High          | Blog with 1000+ articles, FAQ schema, strong entity presence         |
| **Morning Brew**          | Medium        | Large content volume, weak structured data, editorial not analytical |
| **The Daily Upside**      | Low           | Newsletter-first, minimal web presence, no structured data           |
| **SignalBrief** (current) | Very Low      | No structured data, no topical content, minimal public surface       |

**Opportunity:** SignalBrief's structured brief format (BLUF + sources + actions) is _better suited for AI citation_ than any competitor's content — if properly exposed. The format already matches what AI models look for: clear answers, supporting evidence, and actionable conclusions.

---

## 6. Prioritized Optimization Plan

### Priority Matrix

| Priority | Effort | SEO Impact | GEO Impact | Intervention                                             |
| -------- | ------ | ---------- | ---------- | -------------------------------------------------------- |
| P0       | Low    | High       | High       | Sitemap + Robots.txt                                     |
| P0       | Low    | High       | Medium     | Landing page metadata                                    |
| P0       | Medium | High       | High       | JSON-LD structured data (Organization, WebPage, FAQPage) |
| P1       | Medium | High       | High       | Server-render explore detail pages (highest-impact fix)  |
| P1       | Medium | High       | High       | Dynamic OG images for share pages                        |
| P1       | Medium | Medium     | High       | Canonical URLs                                           |
| P1       | Medium | Medium     | Low        | `next/image` adoption                                    |
| P2       | Low    | Medium     | Medium     | Breadcrumbs (markup + UI)                                |
| P2       | Medium | High       | High       | Explore page SEO overhaul (topic clusters)               |
| P2       | Low    | Low        | Medium     | DNS prefetch/preconnect                                  |
| P3       | Medium | Medium     | High       | GEO-optimized meta descriptions                          |
| P3       | Low    | Low        | Low        | Pricing page ISR conversion                              |

---

### Intervention 1: Sitemap + Robots.txt (P0)

**What:** Create `src/app/sitemap.ts` and `src/app/robots.ts` using Next.js conventions.

**Sitemap should include:**

- All marketing pages (`/`, `/pricing`, `/explore`, `/contact`, `/privacy`, `/terms`)
- All curated brief pages (`/explore/[id]`) — fetched dynamically from Supabase
- High-traffic shared digest pages (optional, filtered by view count)
- Appropriate `changeFrequency` and `priority` values

**Robots.txt should:**

- Allow all crawlers on public routes
- Block `/api/*`, `/sign-in`, `/sign-up`, `/preview/*`, `/onboarding`, `/settings`
- Block `/brief/*` and `/briefs` (authenticated content)
- Reference sitemap URL
- Allow `/explore/*`, `/share/*`, `/signal/*` (public content)

**Evidence:** Google Search Central: "Sitemaps help Google discover pages on your site, especially if your site is new, large, or has pages that aren't well linked." All SEO audit tools (Ahrefs, Screaming Frog, Semrush) flag missing sitemaps as critical.

**Effort:** ~2 hours
**Impact:** Enables Google to discover all 50+ curated brief pages and any shared digests

---

### Intervention 2: Landing Page Metadata (P0)

**What:** Add page-level metadata to `src/app/(marketing)/page.tsx` and all other public pages with missing or generic metadata.

**Copy:** All title, description, OG, and Twitter card strings are finalized in **Appendix A §9.1 and §9.2**. Use verbatim.

**Keyword targeting:** See finalized keyword list in **Appendix A §9.7**. Avoid keywords listed in the "Keywords to AVOID" table.

**Evidence:** Moz Beginner's Guide to SEO: "Title tags are the second most important on-page factor for SEO, after content." Pages with optimized title tags rank 3-5 positions higher on average (Backlinko analysis of 11.8M Google results).

**Effort:** ~30 minutes
**Impact:** High — the landing page is the primary organic entry point

---

### Intervention 3: JSON-LD Structured Data (P0)

**What:** Add JSON-LD to root layout and key pages.

**a) Organization schema (root layout):**
Organization description finalized in **Appendix A §9.3**. Use verbatim.

```json
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "SignalBrief",
  "url": "https://signalbrief.com",
  "description": "{{see §9.3}}",
  "sameAs": []
}
```

**b) WebSite schema (root layout):**

```json
{
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "SignalBrief",
  "url": "https://signalbrief.com"
}
```

**c) FAQPage schema (pricing page):**
Complete FAQ question-answer copy finalized in **Appendix A §9.4**. Use verbatim for schema `text` fields.

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "{{see §9.4 for all 4 Q&A pairs}}",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "{{see §9.4}}"
      }
    }
  ]
}
```

**d) Article schema (share pages, explore detail pages):**

```json
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "{{brief title}}",
  "description": "{{executive summary}}",
  "datePublished": "{{digest date}}",
  "publisher": { "@type": "Organization", "name": "SignalBrief" },
  "citation": ["{{source URLs}}"]
}
```

**e) BreadcrumbList schema (nested pages):**
For `/explore/[id]`, `/signal/[id]`, `/share/[token]`.

**Evidence:**

- Google Search Central (2024): "Structured data helps Google understand the content of a page and show it as a rich result."
- Schema.org is the foundation of Google's Knowledge Graph, which powers AI Overviews.
- Ahrefs study: pages with structured data have a 40% higher click-through rate from search results.
- For GEO specifically: Perplexity and Bing Copilot both use schema.org data to extract entity information and structured answers.

**Effort:** ~4 hours
**Impact:** Critical for both rich results and AI model visibility

---

### Intervention 4: Dynamic OG Images (P1)

**What:** Use Next.js `ImageResponse` API (via `opengraph-image.tsx`) to generate branded preview images for share pages and explore detail pages.

**Design spec:** Full layout, styling, and variant specs finalized in **Appendix A §9.5**. Summary:

- 1200×630px, dark background, Inter font
- Brand top-left, domain top-right, title centered, badges bottom
- Three variants: share page (dynamic), explore detail (dynamic), landing page (static)

**Priority pages:**

1. `/share/[token]` — highest sharing frequency, immediate impact
2. `/explore/[id]` — discoverable via search, shared by users exploring
3. `/` — landing page (static image, simpler)

**Evidence:**

- Twitter Developer docs: "Tweets with cards receive 40% more engagement"
- LinkedIn: Posts with custom images receive 98% more comments (LinkedIn Marketing Solutions, 2024)
- For GEO: AI models increasingly use OG images as visual context in search results (Google AI Overview image carousel)

**Effort:** ~6 hours
**Impact:** High for social sharing virality — critical for prosumer audience who shares on LinkedIn/Twitter

---

### Intervention 5: Canonical URLs (P1)

**What:** Add `alternates.canonical` to metadata on all public pages.

```typescript
export const metadata = {
  alternates: {
    canonical: "https://signalbrief.com/explore",
  },
};
```

**Key pages:**

- `/explore/[id]` — canonical to itself (prevents authenticated version confusion)
- `/share/[token]` — canonical to itself (unique content per token)
- All marketing pages — canonical to production domain

**Evidence:** Google Search Central: "If you don't specify a canonical URL, Google will choose what it considers the best version." This means Google may choose the wrong version, splitting ranking signals.

**Effort:** ~2 hours
**Impact:** Prevents duplicate content dilution, especially between explore and share views

---

### Intervention 6: `next/image` Adoption (P1)

**What:** Replace `<img>` with `next/image` in `DevelopmentCard.tsx` and any other image-rendering components.

```tsx
import Image from "next/image";
<Image
  src={development.imageUrl}
  alt={development.title}
  width={800}
  height={400}
  className="..."
  loading="lazy"
/>;
```

**Also configure `next.config.ts`:**

```typescript
images: {
  remotePatterns: [
    { protocol: "https", hostname: "**" }, // or specific domains
  ],
},
```

**Evidence:**

- Next.js docs: "`next/image` automatically serves correctly sized images for each device, using modern formats like WebP and AVIF."
- Web Almanac 2024: next/image reduces image payload by 40-60% on average
- LCP improvement directly impacts Core Web Vitals ranking signal

**Effort:** ~3 hours
**Impact:** Direct Core Web Vitals improvement → ranking signal

---

### Intervention 7: Breadcrumbs (P2)

**What:** Add breadcrumb navigation + BreadcrumbList schema to nested public pages.

**Pages:**

- `/explore/[id]` → Home > Explore Briefs > {Brief Name}
- `/signal/[id]` → Home > {Brief Name} > {Signal Title}
- `/share/[token]` → Home > Shared Brief > {Brief Title}

**Implementation:** Reusable `<Breadcrumbs>` component with JSON-LD output.

**Evidence:** Ahrefs (2024): "Breadcrumbs help search engines understand site structure and can appear as rich results." Google explicitly renders BreadcrumbList schema as clickable paths in search results.

**Effort:** ~3 hours
**Impact:** Navigation UX + rich result eligibility + internal linking boost

---

### Intervention 8: Explore Page SEO Overhaul — Topic Clusters (P2)

**What:** Transform `/explore` from a simple listing into an SEO-optimized topic hub.

**Current state:** Single page listing all curated briefs.
**Target state:** Category-level pages that serve as topic cluster pillars.

**URL structure:**

```
/explore                          → Hub page (all categories)
/explore?category=competitive-intel → Filtered view (same page, canonical to /explore)
/explore/[id]                     → Individual brief (leaf page)
```

**Each curated brief detail page (`/explore/[id]`) should have:**

- `generateMetadata()` with dynamic title/description from brief content
- Article schema with `citation` array (sources)
- Breadcrumbs back to `/explore`
- Canonical URL

**Why this matters for GEO:** Topic clusters signal topical authority to AI models. When Perplexity or Google AI Overview answers "What are the latest EU fintech regulations?", it prioritizes sources that have _multiple pages_ on the topic — not one-off articles. Each curated brief category (Competitive Intel, Regulation Watch, etc.) becomes a topic cluster that builds authority. This is achieved through the _existing_ explore category structure — not by adding cross-links between briefs (which would push toward "news reader" territory and contradict our positioning as a custom automation tool).

**Evidence:**

- HubSpot's topic cluster model: "Sites using topic clusters saw 3x improvement in organic traffic within 6 months" (HubSpot Research, 2023)
- Semrush study (2024): "Topical authority is the #1 non-link ranking factor for competitive queries"
- For GEO: Perplexity's CEO Aravind Srinivas (interview, 2024): "We prefer citing pages from sites that demonstrate deep expertise on a topic"

**Effort:** ~8 hours
**Impact:** High — transforms explore from a listing into a search engine destination

---

### Intervention 9: DNS Prefetch/Preconnect (P2)

**What:** Add preconnect hints in root layout for third-party services.

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
<link rel="dns-prefetch" href="https://clerk.signalbrief.com" />
<link rel="dns-prefetch" href="https://us.i.posthog.com" />
```

**Evidence:** web.dev: "Preconnect can save 100-500ms per third-party connection by performing DNS+TLS handshake early."

**Effort:** ~30 minutes
**Impact:** Low — marginal TTFB improvement, but trivial to implement

---

### Intervention 10: GEO-Optimized Meta Descriptions (P3)

**What:** Rewrite meta descriptions to be "AI-extractable" — structured as direct answers to likely queries.

**All GEO-optimized descriptions are finalized in Appendix A §9.1.** They follow this pattern:

1. **What it is** (entity definition for AI models)
2. **What it does** (functional value, action-oriented)
3. **Proof point** (specific number or credential)

**Note:** This intervention overlaps with Intervention 2 (landing page metadata). If Intervention 2 is implemented first using §9.1 copy, this intervention only adds the remaining pages not covered in Phase 1.

**Evidence:**

- Semrush (2025): "Meta descriptions appear verbatim in AI Overviews 34% of the time when they directly answer the query"
- Portent (2024): "Pages with meta descriptions structured as direct answers are 2.1x more likely to appear in Google AI Overviews"

**Effort:** ~2 hours
**Impact:** Medium for SEO, High for GEO — directly increases AI citation probability

---

### Intervention 11: Server-Render Explore Detail Pages (P1 — UPGRADED from P3)

**What:** Convert `/explore/[id]` from client-side rendering to server-side rendering so crawlers can index the full brief content.

**Current problem:** `CuratedTrackerDetail` is `"use client"` and fetches data via `/api/explore/[id]` after hydration. Crawlers see only the Suspense fallback (`Loading brief...`). Users see full content — but search engines and AI models see nothing. The content is already public, but it's invisible to crawlers.

**Target:** The same `/explore/[id]` page, but:

- Server component fetches brief data directly (no client-side API call for initial render)
- `generateMetadata()` returns dynamic title, description, and OG tags per brief
- Article schema with `citation` array (sources) in JSON-LD
- ISR with `revalidate = 21600` (6 hours) — matches brief update cadence
- Interactive elements (Follow, Share, Clone buttons) remain client components via composition

**Why:** This is the single highest-impact SEO/GEO intervention. 50+ curated brief pages with unique, sourced, regularly-updated content — already built, already public, just not server-rendered. This turns existing infrastructure into an indexable content engine.

**Evidence:**

- Google's Martin Splitt (JS SEO office hours, 2024): "Server-side rendering is always preferable for critical pages"
- Google's Helpful Content System (2024): "Content that demonstrates first-hand expertise and provides unique value ranks higher"
- Perplexity citation analysis (independent study, 2024): 78% of Perplexity citations come from pages with structured content + source citations — exactly the format of SignalBrief briefs

**Effort:** ~8 hours (refactor existing component, no new pages)
**Impact:** Highest SEO/GEO impact — unlocks indexing of 50+ content-rich pages that already exist

---

### Intervention 12: Pricing Page ISR Conversion (P3)

**What:** Convert `/pricing` from `force-dynamic` to ISR with `revalidate = 3600` (1 hour), moving user tier detection to a client component.

**Current:** Every request hits the server to check auth state — unnecessary for the 95% of visits that are anonymous.

**Target:** Static pricing page with a small client component that shows "Current Plan" badge for authenticated users.

**Evidence:** Next.js performance best practices: "Prefer static generation or ISR over dynamic rendering for pages that are mostly the same for all users."

**Effort:** ~2 hours
**Impact:** Low — marginal performance improvement

---

### Workstream Division

Not all items in this plan are engineering tasks. The table below identifies which workstream owns each deliverable. All copy and design decisions have been **finalized in Appendix A** — engineers can implement directly without waiting on other workstreams.

| Deliverable                             | Workstream   | Status                                                                        | Appendix Reference |
| --------------------------------------- | ------------ | ----------------------------------------------------------------------------- | ------------------ |
| Page titles & descriptions (all pages)  | Copywriting  | **Done** — ready for implementation                                           | §9.1               |
| Open Graph tags (all pages)             | Copywriting  | **Done** — ready for implementation                                           | §9.2               |
| Organization schema description         | Copywriting  | **Done** — ready for implementation                                           | §9.3               |
| FAQ schema copy (pricing)               | Copywriting  | **Done** — ready for implementation                                           | §9.4               |
| OG image visual design direction        | UX/Design    | **Done** — layout + styling spec provided                                     | §9.5               |
| "Intelligence Recipes" heading decision | UX/Copy      | **Done** — recommendation: "Featured Briefs"                                  | §9.6               |
| RecipeShowcase subheadline rewrite      | Copywriting  | **Done** — ready for implementation                                           | §9.6               |
| Target keyword list                     | SEO Strategy | **Done** — finalized with avoid list                                          | §9.7               |
| Google Search Console setup             | Ops/Config   | **Not started** — do after Phase 1 deploys                                    | §9.8               |
| Bing Webmaster Tools setup              | Ops/Config   | **Not started** — do after Phase 1 deploys                                    | §9.8               |
| Google Business Profile                 | Ops/Config   | **Not started** — do after Phase 1 deploys                                    | §9.8               |
| Social profile linking (`sameAs`)       | Ops/Config   | **Not started** — create profiles first, then add URLs to Organization schema | §9.8               |
| Rich results validation                 | QA/Config    | **Not started** — do after FAQ schema deploys                                 | §9.8               |

**For engineers:** All copy strings in Appendix A (§9.1–§9.6) are final. Use them verbatim. No copywriting decisions required during implementation.

**For ops/config:** Items in §9.8 are post-deployment tasks. They cannot be done until the sitemap and structured data are live.

---

## 7. Implementation Roadmap

### Phase 1: Foundation (Week 1) — P0 Items

| Task                                              | Effort | Files                                                 |
| ------------------------------------------------- | ------ | ----------------------------------------------------- |
| Create `src/app/sitemap.ts`                       | 2h     | New file                                              |
| Create `src/app/robots.ts`                        | 30m    | New file                                              |
| Add landing page metadata                         | 30m    | `src/app/(marketing)/page.tsx`                        |
| Add Organization + WebSite JSON-LD to root layout | 2h     | `src/app/layout.tsx`, new `src/components/JsonLd.tsx` |
| Add FAQPage schema to pricing                     | 1h     | `src/app/(marketing)/pricing/page.tsx`                |

**Outcome:** Search engines can discover all public pages, understand site identity, and show rich FAQ results.

### Phase 2: Visibility (Week 2-3) — P1 + P2 Items

| Task                                       | Effort | Files                                                                                     |
| ------------------------------------------ | ------ | ----------------------------------------------------------------------------------------- |
| Dynamic OG images for share pages          | 4h     | `src/app/share/[token]/opengraph-image.tsx`                                               |
| Dynamic OG images for explore detail pages | 2h     | `src/app/(app)/explore/[id]/opengraph-image.tsx`                                          |
| Static OG image for landing page           | 1h     | `src/app/(marketing)/opengraph-image.tsx`                                                 |
| Canonical URLs on all public pages         | 2h     | Multiple page files                                                                       |
| `next/image` adoption                      | 3h     | `DevelopmentCard.tsx`, `next.config.ts`                                                   |
| Server-render explore detail pages         | 8h     | `src/app/(app)/explore/[id]/` (refactor to server component + `generateMetadata()` + ISR) |
| Breadcrumbs component + schema             | 3h     | New component, multiple pages                                                             |
| DNS prefetch/preconnect                    | 30m    | `src/app/layout.tsx`                                                                      |

**Outcome:** Shared links show branded previews, images are optimized, 50+ curated brief pages are indexable by crawlers and AI models.

### Phase 3: GEO Authority (Week 4+) — P2 + P3 Items

| Task                                           | Effort | Files                                  |
| ---------------------------------------------- | ------ | -------------------------------------- |
| Article schema on explore detail + share pages | 3h     | Multiple files                         |
| GEO-optimized meta descriptions                | 2h     | All public pages                       |
| Pricing ISR conversion                         | 2h     | `src/app/(marketing)/pricing/page.tsx` |

**Outcome:** SignalBrief becomes citable by AI search engines, with structured data on all public content.

---

## 8. Measurement & KPIs

### SEO KPIs

| Metric                         | Baseline (Now)  | Phase 1 Target              | Phase 3 Target             | Tool                     |
| ------------------------------ | --------------- | --------------------------- | -------------------------- | ------------------------ |
| Indexed pages                  | ~10 (estimated) | 60+                         | 70+                        | Google Search Console    |
| Organic impressions/week       | Unknown         | Establish baseline          | 2x baseline                | Google Search Console    |
| Average position (branded)     | Unknown         | Top 3 for "SignalBrief"     | Top 1                      | Google Search Console    |
| Average position (non-branded) | N/A             | Establish baseline          | Top 20 for target keywords | Google Search Console    |
| Core Web Vitals (LCP)          | Unknown         | < 2.5s (Good)               | < 2.0s                     | PageSpeed Insights       |
| Rich results                   | 0               | FAQ rich result on /pricing | Breadcrumbs + FAQ          | Google Rich Results Test |
| Share link CTR (social)        | Unknown         | Establish baseline          | 2x with OG images          | PostHog / UTM tracking   |

### GEO KPIs

| Metric                       | Baseline (Now) | Phase 3 Target                           | Measurement Method                                   |
| ---------------------------- | -------------- | ---------------------------------------- | ---------------------------------------------------- |
| AI Overview appearances      | 0              | Track any appearances                    | Manual monitoring + Semrush AI Overview tracking     |
| Perplexity citations         | 0              | Any citation of /explore or /share pages | Perplexity search for curated brief topics           |
| Brand mentions in AI answers | 0              | "SignalBrief" mentioned in AI responses  | Regular queries in ChatGPT, Perplexity, Bing Copilot |
| Structured data validation   | 0 errors       | 0 errors                                 | Schema.org Validator, Google Rich Results Test       |

### Target Keywords (Aligned with Positioning)

See finalized keyword strategy with target pages, intent mapping, and avoid list in **Appendix A §9.7**.

---

## 9. Appendix A: Finalized Copy & Content

All copy below is ready for direct implementation. Engineers should use these strings verbatim — no copywriting decisions required at implementation time.

**Copy principles (per design philosophy):**

- No "news", "AI-powered", "smart", "revolutionary", "comprehensive", "solution", "empower", "leverage"
- Outcome-first, technology-buried
- 5th-7th grade reading level
- Specific numbers over vague scale claims
- "Brief" and "Signal" are the only product nouns

---

### 9.1 Page Metadata (Title + Description)

Each entry below maps to a `metadata` export in the corresponding page file. Title should be under 60 characters (Google truncates at ~60). Description should be 120-160 characters (Google truncates at ~160).

#### Landing Page (`/`)

```
title: "SignalBrief — Decision-Ready Briefs on What Matters"
description: "Describe what matters to your business. Get daily structured briefs with cited sources — what changed, why it matters, and what to do next."
```

#### Explore Page (`/explore`)

```
title: "Explore Briefs — SignalBrief"
description: "Browse 50+ curated intelligence briefs on competitive moves, regulation changes, and market signals. Free to follow. Updated weekly."
```

#### Explore Detail Page (`/explore/[id]`) — dynamic

```
title: "{{brief_title}} — SignalBrief"
description: "{{executive_summary_bottom_line, truncated to 155 chars}}"
```

Fallback if no digest exists:

```
title: "{{tracker_title}} — SignalBrief"
description: "{{tracker_description, truncated to 155 chars}}"
```

#### Pricing Page (`/pricing`)

```
title: "Pricing — SignalBrief"
description: "Start free with 50+ curated briefs. Upgrade for custom briefs and daily automation. Plans from $7.99/month."
```

#### Share Page (`/share/[token]`) — dynamic

```
title: "{{brief_title}} — SignalBrief"
description: "{{signal_count}} signals detected. {{first_signal_title}}. Shared via SignalBrief."
```

#### Contact Page (`/contact`)

```
title: "Contact — SignalBrief"
description: "Get in touch with the SignalBrief team. Questions about briefs, pricing, or partnerships."
```

#### Privacy Page (`/privacy`) — already has metadata, no change needed

#### Terms Page (`/terms`) — already has metadata, no change needed

---

### 9.2 Open Graph Tags

Applied per page alongside metadata above. All pages use `summary_large_image` Twitter card to maximize preview real estate.

#### Landing Page (`/`)

```
openGraph:
  title: "SignalBrief — Decision-Ready Briefs"
  description: "Structured briefs delivered before your morning meeting. What changed, why it matters, what to do next."
  type: "website"
  siteName: "SignalBrief"

twitter:
  card: "summary_large_image"
  title: "SignalBrief — Decision-Ready Briefs"
  description: "Structured briefs delivered before your morning meeting. What changed, why it matters, what to do next."
```

#### Explore Page (`/explore`)

```
openGraph:
  title: "Explore Briefs — SignalBrief"
  description: "50+ curated intelligence briefs. Competitive moves, regulation changes, market signals. Free to follow."
  type: "website"
  siteName: "SignalBrief"

twitter:
  card: "summary_large_image"
  title: "Explore Briefs — SignalBrief"
  description: "50+ curated intelligence briefs. Free to follow."
```

#### Explore Detail Page (`/explore/[id]`) — dynamic

```
openGraph:
  title: "{{brief_title}} — SignalBrief"
  description: "{{executive_summary_bottom_line, truncated to 155 chars}}"
  type: "article"
  siteName: "SignalBrief"

twitter:
  card: "summary_large_image"
  title: "{{brief_title}}"
  description: "{{executive_summary_bottom_line, truncated to 155 chars}}"
```

#### Share Page (`/share/[token]`) — dynamic

```
openGraph:
  title: "{{brief_title}} — SignalBrief"
  description: "{{signal_count}} signals detected. {{first_signal_title}}"
  type: "article"
  siteName: "SignalBrief"

twitter:
  card: "summary_large_image"
  title: "{{brief_title}}"
  description: "{{signal_count}} signals detected. {{first_signal_title}}"
```

#### Pricing Page (`/pricing`)

```
openGraph:
  title: "Pricing — SignalBrief"
  description: "Start free. Custom briefs and automation from $7.99/month."
  type: "website"
  siteName: "SignalBrief"

twitter:
  card: "summary"
  title: "Pricing — SignalBrief"
  description: "Start free. Custom briefs and automation from $7.99/month."
```

---

### 9.3 Organization Schema Description

Used in the JSON-LD `Organization` and `WebSite` schemas in root layout. This is the canonical machine-readable description of SignalBrief — what AI models will use for entity recognition.

```
"SignalBrief is a briefing platform for business professionals. Users describe what matters to their business and receive structured daily or weekly briefs with cited sources, impact analysis, and recommended actions. 50+ curated briefs are free to follow."
```

**Why this wording:**

- First sentence: entity definition (what it is + who it's for)
- Second sentence: functional value (what it does, outcome-first)
- Third sentence: proof point (specific number, free access)
- No "AI-powered", no "news", no marketing adjectives

---

### 9.4 FAQ Schema Copy (Pricing Page)

Complete question-answer pairs for the FAQPage JSON-LD on `/pricing`. These match the existing FAQ section — no new content, just structured for schema markup.

**Q1: What are Flex Credits?**

> Flex Credits are a usage currency for manual actions like asking questions about a brief (approximately 1 credit) or triggering a manual refresh (approximately 8 credits). The free tier includes 40 lifetime credits. Paid tiers include monthly allowances that reset each billing cycle.

**Q2: What is the difference between daily and weekly briefings?**

> Daily briefings run every morning and deliver a fresh brief with the latest signals. Weekly briefings run once per week. Both run automatically without consuming Flex Credits. The number of daily and weekly slots depends on your plan.

**Q3: Can I cancel anytime?**

> Yes. You can cancel your subscription at any time. You will retain access to paid features until the end of your current billing period. No cancellation fees.

**Q4: Can I upgrade or downgrade my plan?**

> Yes. You can change your plan at any time. Upgrades take effect immediately. Downgrades take effect at the end of your current billing period.

---

### 9.5 OG Image Design Spec

Design direction for dynamically generated Open Graph preview images. Engineers implement using Next.js `ImageResponse` API — these specs define the visual layout.

#### Layout (all OG images)

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  SignalBrief                          signalbrief.com    │
│                                                         │
│                                                         │
│  {{BRIEF TITLE}}                                        │
│  (max 2 lines, truncate with ellipsis)                  │
│                                                         │
│  ┌──────────────┐  ┌───────────────────┐                │
│  │ X signals    │  │ March 16, 2026    │                │
│  └──────────────┘  └───────────────────┘                │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

#### Styling

- **Size:** 1200 × 630px (OG standard)
- **Background:** `hsl(0 0% 3.9%)` (dark, matches app `--background`)
- **Brand text:** `Inter`, 20px, `hsl(0 0% 98%)` (foreground), top-left
- **Domain text:** `Inter`, 16px, `hsl(0 0% 63.9%)` (muted-foreground), top-right
- **Title:** `Inter`, 40px bold, `hsl(0 0% 98%)` (foreground), max 2 lines
- **Badges:** `Inter`, 16px medium, `hsl(0 0% 63.9%)` on `hsl(0 0% 14.9%)` background, rounded
- **Border:** 1px solid `hsl(0 0% 14.9%)` around entire image (subtle frame)
- **Padding:** 48px all sides

#### Variants

**Share page** (`/share/[token]`):

- Title: digest brief title
- Badges: signal count + digest date
- If no digest: tracker title + "Shared via SignalBrief"

**Explore detail** (`/explore/[id]`):

- Title: tracker title
- Badges: signal count (if latest digest exists) + category badge
- If no digest: tracker title + category

**Landing page** (`/`):

- Title: "Decision-ready briefs on what matters to your business"
- Badges: "50+ curated briefs" + "Free to follow"
- Static (not dynamic) — can be generated once at build time

---

### 9.6 Vocabulary Decision: "Intelligence Recipes"

**Current:** The RecipeShowcase section on the landing page uses the heading "Intelligence Recipes."

**Issue flagged:** "Intelligence" risks BI-tool association per design philosophy: _"'Intelligence' risks BI-tool association and implies spy/military."_

**Decision options:**

| Option                          | Pros                                                | Cons                                                             |
| ------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------- |
| **"Ready-Made Briefs"**         | Uses "Brief" (brand noun), clear meaning, no jargon | Doesn't convey the "recipe" concept of configurable instructions |
| **"Brief Recipes"**             | Keeps "recipe" metaphor, uses brand noun            | "Recipe" is slightly unusual for this context                    |
| **"Featured Briefs"**           | Simplest, aligned with explore page terminology     | Loses the "recipe" teaching concept                              |
| **Keep "Intelligence Recipes"** | Established, sounds premium                         | Violates vocabulary guideline                                    |

**Recommendation:** **"Featured Briefs"** — simplest, no jargon risk, consistent with explore page which also uses "Featured." The recipe metaphor was about showing the prompt/instruction, which the cards already do visually. The heading doesn't need to carry that concept.

Also update the subheadline:

- **Current:** "Pre-configured briefs that combine the right sources, timing, and framing to deliver clarity on what matters most."
- **Proposed:** "Briefs our users follow most. Follow any for free, or use one as a starting point for your own."

**Why:** The current subheadline describes internals ("sources, timing, framing"). The proposed version describes user value and hints at the clone flow — aligned with "show the actual capability" (design philosophy §vocabulary).

---

### 9.7 Finalized Target Keywords

Validated against design philosophy vocabulary rules and positioning strategy.

#### Primary (branded) — own these first

| Keyword             | Target Page | Intent        |
| ------------------- | ----------- | ------------- |
| signalbrief         | `/`         | Navigational  |
| signalbrief pricing | `/pricing`  | Commercial    |
| signalbrief briefs  | `/explore`  | Informational |

#### Secondary (non-branded, high-intent) — target with metadata + content

| Keyword                             | Target Page | Intent        | Competition                           |
| ----------------------------------- | ----------- | ------------- | ------------------------------------- |
| automated business briefs           | `/`         | Commercial    | Low                                   |
| daily intelligence briefing         | `/`         | Commercial    | Low                                   |
| decision-ready briefs               | `/`         | Commercial    | Very low (unoccupied per positioning) |
| competitive intelligence monitoring | `/explore`  | Informational | Medium                                |
| business briefing automation        | `/pricing`  | Commercial    | Low                                   |

#### Long-tail (GEO targets) — target with explore detail pages

| Keyword                                    | Target Page                            | Intent        |
| ------------------------------------------ | -------------------------------------- | ------------- |
| eu fintech regulation updates              | `/explore/[eu-fintech-brief-id]`       | Informational |
| competitor pricing monitoring tool         | `/explore/[pricing-tracking-brief-id]` | Commercial    |
| daily market brief with sources            | `/`                                    | Commercial    |
| alternative to morning brew for executives | `/`                                    | Commercial    |

#### Keywords to AVOID (per design philosophy)

| Keyword                     | Why                                                                         |
| --------------------------- | --------------------------------------------------------------------------- |
| news aggregator             | Commodity framing — "the product is your custom automation, not categories" |
| AI-powered news             | AI fatigue — "triggers skepticism, not trust"                               |
| smart news reader           | Empty modifier — banned word "smart"                                        |
| comprehensive news solution | Vague scale + banned words "comprehensive" and "solution"                   |
| real-time news alerts       | "News" banned, "real-time" is not our positioning word                      |

---

### 9.8 Non-Engineering Setup Checklist

Tasks that must be done manually after code deployment. Not code — configuration in external systems.

- [ ] **Google Search Console:** Register `signalbrief.com`, verify via DNS TXT record, submit sitemap URL
- [ ] **Bing Webmaster Tools:** Register site, verify ownership, submit sitemap — feeds into Bing Copilot knowledge
- [ ] **Google Business Profile:** Create profile for "SignalBrief" if applicable (SaaS products can register)
- [ ] **Social profiles:** Ensure any Twitter/LinkedIn/GitHub profiles for SignalBrief are created and linked (feeds `sameAs` in Organization schema)
- [ ] **Monitor indexing:** After Phase 1 deploys, check Google Search Console for index coverage within 1-2 weeks
- [ ] **Rich results validation:** After FAQ schema deploys, test `/pricing` with Google Rich Results Test tool

---

## Appendix B: Reference Sources

| Source                        | Citation                                  | Used For                          |
| ----------------------------- | ----------------------------------------- | --------------------------------- |
| Google Search Central         | Sitemaps documentation (2024)             | Sitemap justification             |
| Google Search Central         | Robots.txt Introduction                   | Robots.txt justification          |
| Google Search Central         | Consolidate duplicate URLs                | Canonical URL justification       |
| Google Search Central         | Structured data guidelines (2024)         | JSON-LD justification             |
| Google JS SEO Office Hours    | Martin Splitt, 2024                       | Client-rendering indexability     |
| Moz                           | Beginner's Guide to SEO                   | Title tag impact                  |
| Backlinko                     | 11.8M Google results analysis             | Title tag ranking correlation     |
| Ahrefs                        | Breadcrumbs and SEO study (2024)          | Breadcrumb justification          |
| Ahrefs                        | FAQ schema and AI Overviews (2024)        | FAQ schema GEO impact             |
| BuzzSumo                      | Content Trends Report                     | OG image engagement data          |
| LinkedIn Marketing Solutions  | Image engagement study (2024)             | OG image justification            |
| HubSpot Research              | Topic cluster model (2023)                | Topic cluster strategy            |
| Semrush                       | Topical Authority study (2024)            | Topic authority ranking factor    |
| Semrush                       | AI Overview meta description study (2025) | GEO meta description strategy     |
| Portent                       | AI Overview citation analysis (2024)      | GEO meta description impact       |
| Gartner                       | Enterprise AI search adoption (2025)      | GEO relevance for target audience |
| Web Almanac                   | 2024 edition, Images chapter              | Image optimization statistics     |
| web.dev                       | Preconnect guide                          | DNS prefetch justification        |
| Twitter Developer Docs        | Card engagement statistics                | OG image impact                   |
| Google Helpful Content System | 2024 update documentation                 | GEO content strategy              |
| Next.js Documentation         | ISR, Image, Metadata API                  | Implementation approach           |
