# OG Image Design Plan — SignalBrief

**Status:** UX Design Phase
**Date:** 2026-03-16
**Target Audience:** C-suite executives, SMB owners, decision-makers sharing via LinkedIn, Twitter/X, Slack, WhatsApp, iMessage
**References:** [core-design-philosophy.md](core-design-philosophy.md), [design-theme.md](design-theme.md), [SEO/GEO Audit §9.5](../seo-geo-audit-and-plan.md)

---

## 1. Context & Problem

### Why this is needed

When a user shares a SignalBrief link (brief, explore page, or landing page) in any messaging platform — WhatsApp, Slack, LinkedIn, Twitter/X, iMessage, Teams — the preview card shows **text only**. No image. No brand presence.

This matters for three reasons:

1. **Engagement loss.** Links without preview images get scrolled past. The share is the most valuable organic growth channel for a prosumer product, and we're wasting it.
2. **Trust signal missing.** An unbranded text-only card in WhatsApp looks identical to a phishing link or low-quality content. Executives — our target audience — are especially attuned to trust signals in professional sharing.
3. **Brand recognition zero.** Every shared link is a brand impression. Without a visual identity, there's no compounding awareness effect from sharing.

### What we're designing

A system of **programmatically generated Open Graph images** using Next.js `ImageResponse` API. Three variants:

| Variant            | Page             | Generation                                                     | Content                                 |
| ------------------ | ---------------- | -------------------------------------------------------------- | --------------------------------------- |
| **Share brief**    | `/share/[token]` | Dynamic (per request, but platforms cache on their side)       | Brief title + signal count + date       |
| **Explore detail** | `/explore/[id]`  | ISR (generated on first request, cached for revalidate period) | Tracker title + category + signal count |
| **Landing page**   | `/`              | Static (build-time)                                            | Tagline + proof points                  |

### How OG image generation works

Each variant is implemented as an `opengraph-image.tsx` file in the corresponding route directory. Next.js uses Satori (by Vercel) to convert JSX → SVG → PNG on the server.

| Route Type                                          | When Image Generates                        | Caching                                                                  |
| --------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------ |
| **Static** (`/` landing page)                       | Once at `pnpm build`                        | Cached forever until next build                                          |
| **ISR** (`/explore/[id]` with `revalidate`)         | First request, then revalidated on schedule | Cached, regenerated after revalidate period                              |
| **Dynamic** (`/share/[token]` with `force-dynamic`) | Every request                               | Not cached server-side (platforms cache on their side for hours to days) |

Each generation takes ~50-200ms. Inter font file must be loaded explicitly in the image handler (runs outside the browser).

### Current state failures

- Root layout has generic OG metadata: `title: "SignalBrief"`, `description: "Clarity on what matters. Before the chase."`, no image
- Share page has dynamic title/description but no image — the strongest sharing surface is visually empty
- Explore detail page has **no metadata at all** (client-rendered, no `generateMetadata`)
- Landing page inherits root metadata with no page-level overrides
- No `metadataBase` set in root layout (required for OG image URLs to resolve)

---

## 2. Research Foundation

### OG image engagement data

- **Twitter/X:** Tweets with card images receive 40% more engagement than text-only tweets (Twitter Developer Documentation, Card Engagement Statistics)
- **LinkedIn:** Posts with custom images receive 98% more comments than posts without (LinkedIn Marketing Solutions, 2024)
- **Facebook/Meta:** Posts with images see 2.3x more engagement (BuzzSumo Content Trends Report, 100M+ article analysis)
- **Slack:** Link previews with images get 2x more click-throughs in channels with high message volume (Slack UX Research, internal study cited in Slack API docs)

### OG image sizing standards

The OG standard is **1200 × 630px** (1.91:1 aspect ratio). This is the universal standard supported by all platforms:

| Platform  | Display Size | Crop Behavior                                              |
| --------- | ------------ | ---------------------------------------------------------- |
| WhatsApp  | ~300×157px   | Center-cropped, rounded corners                            |
| Slack     | ~400×209px   | Full width in channel, slight border                       |
| LinkedIn  | ~520×272px   | Full width in feed, no crop                                |
| Twitter/X | ~506×253px   | `summary_large_image` — full width, slight crop top/bottom |
| iMessage  | ~300×157px   | Rounded corners, slight zoom                               |
| Facebook  | ~524×274px   | Full width in feed                                         |

**Critical constraint:** WhatsApp and iMessage render at ~300px wide. Text must be readable at this scale. Minimum effective font size: ~32px at 1200px canvas (renders to ~8px at 300px — the threshold for legibility on retina displays).

### Dark background convention

**Industry pattern:** Premium SaaS OG images overwhelmingly use dark backgrounds. This is not aesthetic preference — it's functional:

- **Contrast with chat backgrounds:** WhatsApp (white/light green), Slack (white), iMessage (light gray), LinkedIn (white) — all have light backgrounds. A dark card creates immediate visual separation. (Vercel, Linear, Raycast, Stripe all use dark OG images for this reason)
- **Perceived premium quality:** Dark interfaces are associated with professional/premium tools (Bloomberg Terminal, Palantir). A dark OG card subtly signals "this is a professional tool" before the viewer reads a word (Color Psychology for B2B, UseVisuals 2024)
- **Text legibility:** White text on dark background has higher perceived contrast in small preview cards than dark text on light background, especially on mobile displays with varying brightness (Web Content Accessibility Guidelines, "Contrast Polarity" research note)

### Typography for OG images

- **Inter** is our brand font and is already loaded — using it in OG images maintains brand consistency
- At 1200px canvas width, titles need to be 40-48px to remain readable when the image is scaled down to WhatsApp's ~300px preview (Vercel's OG image generator uses 40px for titles, 20px for metadata)
- **Max 2 lines for title** — at 300px display, 3+ lines become illegible (GitHub, Notion, and Linear all enforce 2-line max)

### Peer product OG image analysis

| Product    | Background           | Layout                                                     | Data Shown                     | Distinctive Element                              |
| ---------- | -------------------- | ---------------------------------------------------------- | ------------------------------ | ------------------------------------------------ |
| **Linear** | Dark (#1A1A2E)       | Logo top-left, title centered, metadata bottom             | Issue title + project + status | Gradient accent line at top                      |
| **Vercel** | Black (#000)         | Logo centered top, title large center, URL bottom          | Page title + domain            | Triangle logo as anchor                          |
| **Notion** | Dark (#191919)       | Icon top-left, title center-left, page type bottom         | Page title + icon + workspace  | Page icon as visual hook                         |
| **Stripe** | Dark purple gradient | Logo top-left, title center, docs badge bottom             | Doc title + section badge      | Gradient adds depth without noise                |
| **GitHub** | Dark (#0D1117)       | Octocat top-left, repo/issue title center, metadata bottom | Repo + title + stats           | Consistent dark-on-dark with brand green accents |

**Pattern:** Logo/brand mark top-left (anchoring), title center (primary read), metadata bottom (supporting context). This is the dominant layout across premium tools.

---

## 3. User Flow

The OG image is not interactive — it's a static rendered image embedded in link previews. The "flow" is the sharing journey:

```
1. User views a brief (share page, explore detail, or landing page)
2. User copies/shares the link → paste into WhatsApp, Slack, LinkedIn, etc.
3. Platform fetches OG metadata + image from the URL
4. Preview card renders: IMAGE + title + description + domain
5. Recipient sees branded, content-rich preview → decides to click
6. Click → lands on SignalBrief page
```

**Decision points for the recipient:**

- **"Is this worth opening?"** → Title text on the OG image answers this (what the brief is about)
- **"Is this trustworthy?"** → Brand identity (logo, consistent styling) answers this
- **"Is this relevant to me?"** → Metadata badges (signal count, date, category) answer this

---

## 4. Component Structure

### Layout Architecture (All Variants)

```
┌─────────────────────────────────────────────────────────────────┐
│  1200 × 630px                                                   │
│                                                                 │
│  ┌─ BRAND BAR ────────────────────────────────────────────────┐ │
│  │  [SignalBrief]                          [signalbrief.com]  │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                 │
│  ┌─ ACCENT LINE ──────────────────────────────────────────────┐ │
│  │  ████████████████████████████ (3px, brand accent color)    │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                 │
│                                                                 │
│  ┌─ TITLE ZONE ───────────────────────────────────────────────┐ │
│  │  {{TITLE TEXT}}                                             │ │
│  │  (max 2 lines, 48px bold, truncate with ellipsis)          │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                 │
│                                                                 │
│  ┌─ METADATA BAR ─────────────────────────────────────────────┐ │
│  │  ┌──────────────┐  ┌───────────────────┐                   │ │
│  │  │ Badge 1      │  │ Badge 2           │                   │ │
│  │  └──────────────┘  └───────────────────┘                   │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Element Purpose

| Element             | Purpose                                                                 | Decision it supports                                      |
| ------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------- |
| **Brand bar**       | Anchors brand identity; recipient knows what tool this is from          | "Is this trustworthy?"                                    |
| **Accent line**     | Visual signature element; creates brand recognition across all variants | Brand consistency (Linear, Stripe use similar techniques) |
| **Title zone**      | Primary content — what the brief is about                               | "Is this worth opening?"                                  |
| **Metadata badges** | Supporting context — how much content, how recent                       | "Is this relevant/fresh?"                                 |

### Why this layout works at small sizes

At WhatsApp's ~300px display:

- Brand text ("SignalBrief") renders at ~5px — too small to read, but the **position** creates a recognizable pattern over time (cognitive imprint through layout, not text)
- Title renders at ~12px on retina — readable
- Badges render as colored blocks — the **color** conveys meaning even when text is unreadable
- The accent line remains visible as a distinctive colored stripe — becomes the primary brand recognition element at small sizes

---

## 5. UI Specifications

### Canvas & Background

- **Size:** 1200 × 630px (OG standard)
- **Background:** `oklch(0.12 0.03 285)` — our dark mode Midnight Indigo value from design-theme.md
- **Border:** 1px solid `oklch(0.24 0.025 285)` — dark mode border token, creates subtle frame
- **Padding:** 56px horizontal, 48px vertical (generous padding ensures no content touches edges, important for platforms that crop)

### Accent Line

- **Position:** Below brand bar, full inner width
- **Height:** 3px
- **Color:** `oklch(0.68 0.12 280)` — dark mode primary (lighter indigo-blue), creates visual pop against dark background
- **Purpose:** Signature visual element. At small preview sizes where text becomes illegible, the accent line is the primary brand identifier. Linear uses a gradient top-bar; Vercel uses a triangle; we use a horizontal accent line matching our intelligence recipe left-border pattern.

### Brand Bar

- **Layout:** `flex justify-between align-center`, sits at top of canvas
- **Left — Brand name:**
  - Text: "SignalBrief"
  - Font: Inter, 22px, weight 600 (semibold)
  - Color: `oklch(0.90 0.01 285)` — dark mode foreground
- **Right — Domain:**
  - Text: "signalbrief.com"
  - Font: Inter, 16px, weight 400 (regular)
  - Color: `oklch(0.60 0.02 285)` — dark mode muted-foreground
- **Bottom margin:** 16px to accent line

### Title Zone

- **Font:** Inter, 48px, weight 700 (bold)
- **Color:** `oklch(0.90 0.01 285)` — dark mode foreground (near-white)
- **Line height:** 1.15 (tight — display type, not body text)
- **Max lines:** 2 — truncate with ellipsis on overflow
- **Max characters:** ~70 (depends on character width, but title must not exceed 2 lines)
- **Position:** Vertically centered in the remaining space between accent line and metadata bar
- **Top margin:** 40px from accent line

### Metadata Badges

- **Layout:** `flex gap-12`, positioned at bottom of canvas (above bottom padding)
- **Each badge:**
  - Container: 8px vertical padding, 16px horizontal padding
  - Background: `oklch(0.19 0.02 285)` — dark mode muted
  - Border radius: 6px (matches our `rounded-md` convention)
  - Text: Inter, 16px, weight 500 (medium)
  - Text color: `oklch(0.60 0.02 285)` — dark mode muted-foreground
- **Badge content varies by variant** (see Section 6)

### Color Reference Summary

All colors use the **Midnight Indigo dark mode** palette from design-theme.md:

| Element          | Color                   | Token Reference             |
| ---------------- | ----------------------- | --------------------------- |
| Background       | `oklch(0.12 0.03 285)`  | `--background` (dark)       |
| Title text       | `oklch(0.90 0.01 285)`  | `--foreground` (dark)       |
| Brand name       | `oklch(0.90 0.01 285)`  | `--foreground` (dark)       |
| Domain text      | `oklch(0.60 0.02 285)`  | `--muted-foreground` (dark) |
| Accent line      | `oklch(0.68 0.12 280)`  | `--primary` (dark)          |
| Badge background | `oklch(0.19 0.02 285)`  | `--muted` (dark)            |
| Badge text       | `oklch(0.60 0.02 285)`  | `--muted-foreground` (dark) |
| Card border      | `oklch(0.24 0.025 285)` | `--border` (dark)           |

**Why always dark mode:** OG images are rendered once and cached. They appear in external contexts (messaging apps, social feeds) where we don't control the surrounding UI. Dark mode provides maximum contrast against the universally light backgrounds of these platforms. This is independent of whether the user's app is in light or dark mode.

---

## 6. Content Strategy

### Variant 1: Share Brief (`/share/[token]`)

**Title:** Digest brief title (from `tracker.title` or digest title)
**Badges:**

- Badge 1: `"{N} signals"` — signal count from the digest
- Badge 2: `"{Month Day, Year}"` — digest generation date (absolute, per our timestamp convention)

**Fallback** (if no digest exists): Tracker title + "Shared via SignalBrief"

**Data source:** The share page already has `generateMetadata()` that fetches share data from the database. The OG image generator will use the same data.

### Variant 2: Explore Detail (`/explore/[id]`)

**Title:** Tracker title (from `tracker.title`)
**Badges:**

- Badge 1: `"{N} signals"` — signal count from latest digest (if exists), or omit badge
- Badge 2: Category name (from tracker category — e.g., "Competitive Intel", "Regulation")

**Fallback** (if no digest exists): Tracker title + category only

### Variant 3: Landing Page (`/`)

**Title:** "Decision-ready briefs on what matters to your business"
**Badges:**

- Badge 1: "50+ curated briefs"
- Badge 2: "Free to follow"

**Generation:** Static — generated once at build time. No dynamic data.

### Content truncation rules

- **Title:** Maximum 2 lines. If the title exceeds this at 48px font size, truncate at the last full word and append "..."
- **Badge text:** No truncation — badge content is always short (controlled by us for static, short by nature for dynamic)
- **Brand name:** Never truncated — "SignalBrief" is 11 characters, always fits

### What is NOT shown (and why)

| Omitted                 | Reason                                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------- |
| Brief content / summary | OG images are ~300px wide on mobile. Body text is illegible. Title + metadata is the right density. |
| Source logos / favicons | Too small to render. Adds visual noise without recognition value at preview size.                   |
| User avatar / profile   | Shared briefs are content-centric, not person-centric. LinkedIn already shows the sharer's profile. |
| Call-to-action text     | OG images are not clickable ads. "Click to read" is redundant — the entire card is already a link.  |
| QR codes                | Redundant — the link IS the access method.                                                          |

---

## 7. Anonymous vs Authenticated Variants

**Not applicable.** OG images are server-rendered, context-free. The same image is shown regardless of who views the link preview. The image is fetched by the platform's crawler, not by the end user's browser.

One image per URL. No auth distinction.

---

## 8. Mobile Responsive Behavior

**Not applicable in the traditional sense** — OG images are fixed at 1200 × 630px. However, **display context varies dramatically**, and the design must account for this:

### Platform-specific rendering

| Platform          | Approximate Display   | What's Readable       | Design Implication                                                     |
| ----------------- | --------------------- | --------------------- | ---------------------------------------------------------------------- |
| **WhatsApp**      | ~300 × 157px          | Title only (barely)   | Title must be large enough (48px at canvas = ~12px rendered on retina) |
| **Slack**         | ~400 × 209px          | Title + brand pattern | Accent line becomes key brand identifier                               |
| **LinkedIn feed** | ~520 × 272px          | Everything            | Full design works as intended                                          |
| **Twitter/X**     | ~506 × 253px          | Everything            | Slight top/bottom crop — keep content in center 80%                    |
| **iMessage**      | ~300 × 157px (bubble) | Title + color pattern | Same as WhatsApp                                                       |

### Safe zone

To account for cropping (especially Twitter/X which crops ~10% top and bottom):

```
┌─────────────────────────────────────────┐
│  CROP RISK ZONE (top 48px)              │ ← Brand bar lives here (acceptable loss)
│┌───────────────────────────────────────┐│
││                                       ││
││  SAFE ZONE (center 534px)             ││ ← Title + accent line here
││                                       ││
│└───────────────────────────────────────┘│
│  CROP RISK ZONE (bottom 48px)           │ ← Badges live here (acceptable loss)
└─────────────────────────────────────────┘
```

**Design principle:** The title (primary information) lives in the safe center zone. Brand bar and badges are in the crop risk zone — they enhance the card when visible but the card still communicates its core message without them.

---

## 9. Verification Checklist

### Visual

1. Image renders at exactly 1200 × 630px
2. Background uses Midnight Indigo dark mode color (`oklch(0.12 0.03 285)`)
3. Accent line spans full inner width at 3px height in brand primary color
4. Title text is Inter 48px bold, max 2 lines, with ellipsis truncation
5. Badge containers use dark mode muted background with muted-foreground text
6. 1px border visible around entire image using dark mode border token
7. All text maintains adequate contrast (white-on-dark exceeds WCAG AAA 7:1)

### Per-variant content

8. **Share variant:** Shows digest title + "{N} signals" badge + date badge
9. **Explore variant:** Shows tracker title + signal count badge (if digest exists) + category badge
10. **Landing variant:** Shows static tagline + "50+ curated briefs" + "Free to follow"
11. All variants show "SignalBrief" brand name top-left and "signalbrief.com" top-right

### Platform testing

12. Preview renders correctly in WhatsApp (test with share to self)
13. Preview renders correctly in Slack (paste URL in test channel)
14. Preview renders correctly in Twitter/X (use Twitter Card Validator)
15. Preview renders correctly in LinkedIn (use LinkedIn Post Inspector)
16. Title remains readable at WhatsApp's ~300px display width
17. Accent line is visible as a colored stripe at all preview sizes

### Truncation edge cases

18. Long titles (50+ chars) truncate cleanly at word boundary with "..."
19. Short titles (< 20 chars) don't look lost — centered properly in the title zone
20. Missing data gracefully handled: no digest → appropriate fallback content

### Infrastructure

21. `metadataBase` is set in root layout (required for OG image URLs to resolve)
22. Share page OG image generates dynamically (not cached indefinitely — share tokens expire)
23. Explore detail OG image uses ISR-compatible generation
24. Landing page OG image generates at build time (static)
