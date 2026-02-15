# Design Theme: Intelligence Briefing Platform

**Version:** 1.0
**Date:** 2026-02-13
**Status:** Ready for Implementation
**Target Audience:** C-suite executives, SMB owners, decision-makers, professional owner-operators

---

## Purpose & Philosophy

This intelligence gathering platform must convey **authority, trust, and signal clarity** through every visual element. The design reinforces our core promise: *"Cut through noise, surface what matters."*

### Design Principles

1. **Signal over noise** — Every pixel earns its place. No decorative elements.
2. **Weight over size** — Use font weight (400 vs 600 vs 700) more than size contrast for hierarchy
3. **Subtle brand permeation** — Brand color subtly tints all neutrals, creating cohesion without loudness
4. **Content is king** — UI recedes; intelligence comes forward
5. **Bloomberg precision** — Data-dense without cluttered. Professional without cold.

### Technical Foundation

- **UI Framework:** shadcn/ui (New York style)
- **Styling:** Tailwind CSS 4
- **Color Space:** OKLCH (perceptually uniform)
- **Design System:** Class Variance Authority (CVA) for component variants
- **Responsive:** Mobile-first, 3 breakpoints (sm/md/lg)

---

## 1. Typography

### Font Stack

**Primary:** Inter (Google Fonts)
**Monospace:** Geist Mono (current, retained)

### Why Inter?

- Designed for computer screens with optimized legibility at small sizes
- Industry standard for enterprise SaaS (Linear, Vercel, Raycast)
- Variable font: 9 weights + italic, no additional loads
- **Tabular numbers** (`font-variant-numeric: tabular-nums`) — metrics align perfectly in tables
- Optimized for reading comprehension at scale (vs Geist's developer-tool focus)

Source: [Inter typeface by Rasmus Andersson](https://rsms.me/inter/)

### Typographic Scale

Mobile-first sizing with Tailwind classes:

| Role | Tailwind Class | Size | Weight | Line Height | Usage Example |
|------|---------------|------|--------|-------------|---------------|
| Page title | `text-2xl` | 24px | 700 (bold) | 1.2 | "Explore Intelligence Briefs" |
| Section heading | `text-lg` | 18px | 600 (semibold) | 1.3 | "My Custom Trackers" |
| Card title | `text-base` | 16px | 600 (semibold) | 1.4 | Tracker/digest titles |
| Body / description | `text-sm` | 14px | 400 (regular) | 1.5 | Intelligence recipe, card descriptions |
| Metrics / labels | `text-xs` | 12px | 500 (medium) | 1.4 | "Updated 2h ago", "12 developments" |
| Mono / technical | `text-xs font-mono` | 12px | 400 (regular) | 1.4 | IDs, timestamps, code snippets |

### Implementation Code

```tsx
// src/app/layout.tsx
import { Inter } from "next/font/google";
import { Geist_Mono } from "next/font/google";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Apply to <html> or <body>
<html className={`${inter.variable} ${geistMono.variable}`}>
```

```css
/* src/app/globals.css - @theme inline block */
@theme inline {
  --font-sans: var(--font-inter);
  --font-mono: var(--font-geist-mono);
}
```

---

## 2. Color Palettes

All three palettes follow the **60/30/10 rule**:
- **60%** Tinted neutrals (backgrounds, cards, text)
- **30%** Brand primary (buttons, headings, key anchors)
- **10%** Semantic accents (status, alerts, featured badges)

Every "gray" carries a subtle brand hue — never pure neutral. This technique (used by Linear, Stripe, Bloomberg) creates cohesion without loudness.

Source: [Best Color Palettes for Financial Dashboards — Phoenix Strategy](https://www.phoenixstrategy.group/blog/best-color-palettes-for-financial-dashboards)

---

### Option A: Deep Teal — "Analytical Clarity"

**Brand Color:** Deep Teal `#0F4C5C` / `oklch(0.33 0.06 200)`
**Personality:** Calm authority. The analyst who speaks last but says the most. Strategic, measured, precise.
**Complementary Accent:** Warm Amber (hue 70)
**Best For:** Premium Bloomberg/Palantir-tier intelligence tools. Data-first, considered.

**Why Teal:** Blue's trust + green's analytical intelligence. Unique in the SaaS/fintech space where navy dominates.

Source: [Psychology of Color in Financial App Design — Windmill Digital](https://windmill.digital/psychology-of-color-in-financial-app-design/)

#### Light Mode Tokens

```css
:root {
  /* BRAND */
  --primary:            oklch(0.33 0.06 200);     /* Deep Teal — authority, primary buttons */
  --primary-foreground: oklch(0.98 0 0);          /* White text on teal */

  /* SURFACES (teal-tinted neutrals) */
  --background:         oklch(0.985 0.005 200);   /* Off-white with teal tint */
  --foreground:         oklch(0.15 0.02 200);     /* Near-black with teal undertone */
  --card:               oklch(1 0 0);             /* Pure white cards */
  --card-foreground:    oklch(0.15 0.02 200);

  /* SECONDARY / MUTED */
  --secondary:          oklch(0.95 0.01 200);     /* Light teal-gray for secondary buttons */
  --secondary-foreground: oklch(0.25 0.03 200);   /* Dark teal text */
  --muted:              oklch(0.96 0.008 200);    /* Subtle teal-gray bg (intelligence recipe) */
  --muted-foreground:   oklch(0.55 0.02 200);     /* De-emphasized text (labels, timestamps) */

  /* INTERACTIVE */
  --accent:             oklch(0.50 0.12 200);     /* Medium teal — links, active states */
  --accent-foreground:  oklch(0.98 0 0);          /* White on accent */
  --ring:               oklch(0.50 0.12 200 / 40%); /* Focus ring — teal with transparency */

  /* BORDERS */
  --border:             oklch(0.90 0.01 200);     /* Subtle teal-gray border */
  --input:              oklch(0.90 0.01 200);     /* Input borders match */

  /* SEMANTIC */
  --destructive:        oklch(0.55 0.22 25);      /* Red — delete, errors */
  --destructive-foreground: oklch(0.98 0 0);
  --status-healthy:     oklch(0.60 0.17 155);     /* Green — healthy */
  --status-warning:     oklch(0.75 0.15 70);      /* Amber — stale */
  --status-pending:     oklch(0.70 0.01 200);     /* Gray — pending */
  --status-info:        oklch(0.50 0.12 200);     /* Teal — informational */
  --highlight:          oklch(0.80 0.15 70);      /* Warm amber — featured, unread */
}
```

#### Dark Mode Tokens

```css
.dark {
  --primary:            oklch(0.70 0.10 200);     /* Lighter teal */
  --primary-foreground: oklch(0.10 0.02 200);
  --background:         oklch(0.13 0.02 200);     /* Deep teal-black */
  --foreground:         oklch(0.90 0.01 200);
  --card:               oklch(0.17 0.02 200);
  --card-foreground:    oklch(0.90 0.01 200);
  --secondary:          oklch(0.22 0.02 200);
  --secondary-foreground: oklch(0.90 0.01 200);
  --muted:              oklch(0.20 0.015 200);
  --muted-foreground:   oklch(0.60 0.02 200);
  --accent:             oklch(0.60 0.12 200);     /* Brighter teal for dark bg */
  --border:             oklch(0.25 0.02 200);
  --input:              oklch(0.25 0.02 200);
  --destructive:        oklch(0.65 0.20 25);
  --highlight:          oklch(0.85 0.13 70);
}
```

---

### Option B: Midnight Indigo — "Strategic Authority"

**Brand Color:** Midnight Indigo `#2E1F5E` / `oklch(0.25 0.10 285)`
**Personality:** Executive boardroom at midnight. Confident, premium, slightly bold. Serious decisions.
**Complementary Accent:** Warm Gold (hue 85)
**Best For:** Premium, exclusive intelligence services. Bold brand identity that's immediately recognizable.

**Why Indigo:** Deep blue-violet between navy and purple. More sophisticated than generic navy, more authoritative than bright purple. Purple signals luxury + exclusivity; darkened to indigo, it gains dark blue's gravitas.

Source: [Color Psychology for B2B — UseVisuals](https://usevisuals.com/blog/color-psychology-for-b2b)

#### Light Mode Tokens

```css
:root {
  /* BRAND */
  --primary:            oklch(0.25 0.10 285);     /* Midnight Indigo — premium authority */
  --primary-foreground: oklch(0.98 0 0);          /* White text on indigo */

  /* SURFACES (violet-tinted neutrals) */
  --background:         oklch(0.985 0.004 285);   /* Off-white with faint violet warmth */
  --foreground:         oklch(0.15 0.02 285);     /* Near-black with violet undertone */
  --card:               oklch(1 0 0);             /* Pure white cards */
  --card-foreground:    oklch(0.15 0.02 285);

  /* SECONDARY / MUTED */
  --secondary:          oklch(0.95 0.008 285);    /* Light violet-gray */
  --secondary-foreground: oklch(0.25 0.04 285);   /* Dark indigo text */
  --muted:              oklch(0.96 0.006 285);    /* Subtle violet-gray bg */
  --muted-foreground:   oklch(0.55 0.02 285);

  /* INTERACTIVE */
  --accent:             oklch(0.48 0.14 280);     /* Medium indigo-blue — links, active */
  --accent-foreground:  oklch(0.98 0 0);
  --ring:               oklch(0.48 0.14 280 / 40%);

  /* BORDERS */
  --border:             oklch(0.90 0.008 285);
  --input:              oklch(0.90 0.008 285);

  /* SEMANTIC */
  --destructive:        oklch(0.55 0.22 25);
  --destructive-foreground: oklch(0.98 0 0);
  --status-healthy:     oklch(0.60 0.17 155);
  --status-warning:     oklch(0.75 0.15 70);
  --status-pending:     oklch(0.70 0.01 285);     /* Gray-violet */
  --status-info:        oklch(0.48 0.14 280);     /* Indigo */
  --highlight:          oklch(0.78 0.12 85);      /* Warm gold — featured, unread */
}
```

#### Dark Mode Tokens

```css
.dark {
  --primary:            oklch(0.68 0.12 280);     /* Lighter indigo-blue */
  --primary-foreground: oklch(0.10 0.02 285);
  --background:         oklch(0.12 0.03 285);     /* Deep indigo-black */
  --foreground:         oklch(0.90 0.01 285);
  --card:               oklch(0.16 0.03 285);
  --card-foreground:    oklch(0.90 0.01 285);
  --secondary:          oklch(0.21 0.025 285);
  --secondary-foreground: oklch(0.90 0.01 285);
  --muted:              oklch(0.19 0.02 285);
  --muted-foreground:   oklch(0.60 0.02 285);
  --accent:             oklch(0.60 0.14 280);
  --border:             oklch(0.24 0.025 285);
  --input:              oklch(0.24 0.025 285);
  --destructive:        oklch(0.65 0.20 25);
  --highlight:          oklch(0.83 0.11 85);
}
```

---

### Option C: Obsidian Slate — "Quiet Power"

**Brand Color:** Obsidian Slate `#1C2B33` / `oklch(0.22 0.02 220)`
**Personality:** The most trusted advisor in the room. Doesn't need to be loud. Every element deliberate.
**Complementary Accent:** Copper (hue 50)
**Best For:** Content-first platforms where UI should be invisible. Maximum "intelligence terminal" feel.

**Why Obsidian Slate:** Ultra-dark cool gray with steel-blue undertone. Not navy, not black. The "quiet confidence" approach: brand doesn't shout, earns trust through restraint. Financial terminals (Bloomberg, Refinitiv) use this — interface recedes, data speaks.

Source: [Bloomberg Terminal UX Design](https://www.bloomberg.com/company/stories/how-bloomberg-terminal-ux-designers-conceal-complexity/)

#### Light Mode Tokens

```css
:root {
  /* BRAND */
  --primary:            oklch(0.22 0.02 220);     /* Obsidian Slate — quiet authority */
  --primary-foreground: oklch(0.98 0 0);

  /* SURFACES (steel-tinted neutrals) */
  --background:         oklch(0.985 0.003 220);   /* Off-white with cool steel tint */
  --foreground:         oklch(0.15 0.015 220);    /* Near-black with steel undertone */
  --card:               oklch(1 0 0);
  --card-foreground:    oklch(0.15 0.015 220);

  /* SECONDARY / MUTED */
  --secondary:          oklch(0.95 0.007 220);    /* Light steel-gray */
  --secondary-foreground: oklch(0.25 0.02 220);   /* Dark slate text */
  --muted:              oklch(0.96 0.005 220);
  --muted-foreground:   oklch(0.55 0.015 220);

  /* INTERACTIVE */
  --accent:             oklch(0.50 0.08 220);     /* Steel blue — links, active */
  --accent-foreground:  oklch(0.98 0 0);
  --ring:               oklch(0.50 0.08 220 / 40%);

  /* BORDERS */
  --border:             oklch(0.90 0.007 220);
  --input:              oklch(0.90 0.007 220);

  /* SEMANTIC */
  --destructive:        oklch(0.55 0.22 25);
  --destructive-foreground: oklch(0.98 0 0);
  --status-healthy:     oklch(0.60 0.17 155);
  --status-warning:     oklch(0.75 0.15 55);      /* Copper-amber */
  --status-pending:     oklch(0.70 0.01 220);     /* Steel gray */
  --status-info:        oklch(0.50 0.08 220);
  --highlight:          oklch(0.72 0.11 50);      /* Copper — featured, unread */
}
```

#### Dark Mode Tokens

```css
.dark {
  --primary:            oklch(0.75 0.04 220);     /* Lighter slate-silver */
  --primary-foreground: oklch(0.10 0.015 220);
  --background:         oklch(0.12 0.015 220);    /* Deep obsidian */
  --foreground:         oklch(0.90 0.008 220);
  --card:               oklch(0.16 0.015 220);
  --card-foreground:    oklch(0.90 0.008 220);
  --secondary:          oklch(0.21 0.015 220);
  --secondary-foreground: oklch(0.90 0.008 220);
  --muted:              oklch(0.19 0.012 220);
  --muted-foreground:   oklch(0.60 0.015 220);
  --accent:             oklch(0.60 0.08 220);
  --border:             oklch(0.24 0.015 220);
  --input:              oklch(0.24 0.015 220);
  --destructive:        oklch(0.65 0.20 25);
  --highlight:          oklch(0.78 0.10 50);
}
```

---

### Palette Comparison

| Dimension | A: Deep Teal | B: Midnight Indigo | C: Obsidian Slate |
|-----------|-------------|-------------------|------------------|
| **Brand hue** | 200 (blue-green) | 285 (blue-violet) | 220 (steel-blue) |
| **Warm accent** | Amber (hue 70) | Gold (hue 85) | Copper (hue 50) |
| **Personality** | Analytical, measured | Premium, bold | Quiet, authoritative |
| **Closest peers** | Palantir, McKinsey | Notion, Stripe | Bloomberg, Refinitiv |
| **Brand visibility** | Medium — distinctive teal | High — indigo stands out | Low — UI recedes |
| **Risk** | Could read "healthcare" if too saturated | Could read "creative tool" if too bright | Could read "generic" if undertones too subtle |
| **Best moment** | Intelligence recipe block glows in teal | Featured badges pop in gold | Digest content commands attention |

---

## 3. Button System

Research-backed conventions from Nielsen Norman Group and Carbon Design System.

Sources:
- [Button States — Nielsen Norman Group](https://www.nngroup.com/articles/button-states-communicate-interaction/)
- [Button Accessibility — Carbon Design System](https://carbondesignsystem.com/components/button/accessibility/)

### Variants (Primary + Secondary + Tertiary + Destructive)

Enterprise SaaS conventions rely on a predictable action hierarchy. To reduce user hesitation (and internal design churn), keep **semantic variants** even when they share the same visual treatment.

**Implementation note (recommended):** Keep `secondary` as a **visual alias** of `outline` (same classes) for consistency and backwards compatibility. Prefer using `secondary` as the product’s “main alternative” action in new UI.

| Variant | Background | Text | Border | Use Case |
|---------|-----------|------|--------|----------|
| **default** (primary) | `bg-primary` | `text-primary-foreground` | None | Main CTA: "Generate Brief", "Create Tracker" |
| **secondary** (alias of `outline`) | `bg-transparent` | `text-foreground` | `border border-input` | Main alternative: "View Brief", "Clone", "Cancel" |
| **ghost** | `bg-transparent` | `text-muted-foreground` | None | Tertiary: nav items, icon buttons, dropdown triggers |
| **destructive** | `bg-destructive` | `text-destructive-foreground` | None | Delete, Unfollow (in confirmation dialogs only) |

### Link Variant (Use Sparingly)

Keep `link` for **textual, low-risk navigation** where a button treatment would add noise (e.g., "View all", "Learn more"). Do **not** use `link` for primary or commitment actions.

**Note:** Sources are **not inline links** in this product; sources are presented as **clickable blocks** (see "Source Blocks" spec below).

### States (all variants)

| State | Visual Treatment | Transition | CSS Example |
|-------|-----------------|------------|-------------|
| **Default** | Base colors | — | — |
| **Hover** | Lighten 8% + slight shadow lift | `150ms ease` | `hover:brightness-[1.08] hover:shadow-md` |
| **Active/Pressed** | Darken 5% + scale down | `50ms ease` | `active:brightness-[0.95] active:scale-[0.98]` |
| **Focus-visible** | 3px ring in `--ring` color (40% opacity) | Instant | `focus-visible:ring-[3px] focus-visible:ring-ring/50` |
| **Disabled** | 50% opacity + no pointer | — | `disabled:opacity-50 disabled:pointer-events-none` |
| **Loading** | Spinner icon (left) + text → gerund ("Generating...") | `150ms ease` | Custom component logic |

### Sizing

| Size | Height | Horizontal Padding | Font Size | Touch Target | Use |
|------|--------|-------------------|-----------|-------------|-----|
| `sm` | 32px (`h-8`) | `px-3` | `text-xs` | 32px | Compact: badges, card actions |
| `default` | 36px (`h-9`) | `px-4` | `text-sm` | 36px | Standard: most buttons |
| `lg` | 44px (`h-11`) | `px-6` | `text-sm` | 44px (WCAG AAA) | Primary CTAs, mobile |

**Mobile Rule:** All primary CTA buttons use `lg` size on mobile viewports to meet 44px touch target minimum.

Source: [WCAG 2.5.5 Target Size](https://www.w3.org/WAI/WCAG21/Understanding/target-size.html)

### Border Radius

**All buttons:** `rounded-lg` (8px)

Slightly softer than shadcn/ui's New York default (`rounded-md` = 6px). Rounder corners signal approachability while maintaining professionalism. Research shows rounded rectangles are perceived as more trustworthy than sharp corners in B2B contexts.

Source: [UXPin Button States](https://www.uxpin.com/studio/blog/button-states/)

**Cards and inputs:** Keep `rounded-md` (New York style default)

### Loading State Implementation

```tsx
// Button with loading state
<Button disabled={isLoading}>
  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
  {isLoading ? "Generating..." : "Generate Brief"}
</Button>
```

---

## 4. Loading States

Strategy based on Nielsen Norman Group research.

Sources:
- [Skeleton Screens 101 — NN/G](https://www.nngroup.com/articles/skeleton-screens/)
- [Loading Pattern — Carbon Design System](https://carbondesignsystem.com/patterns/loading-pattern/)

### Strategy by Duration

| Duration | Pattern | Example Use Case |
|----------|---------|------------------|
| **< 1s** | No indicator | Category filter switching (client-side) |
| **1-3s** | Skeleton screen | Page load, digest list fetch |
| **3-10s** | Skeleton + subtle pulse | Digest detail loading |
| **10-60s** | Progress indicator + status text | AI digest generation |
| **> 60s** | Progress bar + elapsed time + cancel | Batch operations |

### Skeleton Screen Design

**Visual Treatment:**
- Background: `bg-muted` with pulse animation
- Border radius: Match element being replaced (`rounded-lg` for cards, `rounded-md` for inputs)
- Animation: OKLCH-based pulse between `muted` and `muted/70%`
- Duration: `1.5s ease-in-out infinite`
- **Keep it subtle** — executives don't want flashy loading states

**Card Skeleton Example:**

```tsx
<Card>
  <CardHeader className="gap-2">
    <div className="flex items-center justify-between">
      <Skeleton className="h-5 w-16" /> {/* Badge */}
      <Skeleton className="h-5 w-24" /> {/* Action */}
    </div>
    <Skeleton className="h-6 w-3/4" /> {/* Title */}
  </CardHeader>
  <CardContent className="space-y-2">
    <Skeleton className="h-4 w-full" />  {/* Description line 1 */}
    <Skeleton className="h-4 w-2/3" />  {/* Description line 2 */}
  </CardContent>
  <CardFooter className="gap-4">
    <Skeleton className="h-4 w-20" /> {/* Metric 1 */}
    <Skeleton className="h-4 w-20" /> {/* Metric 2 */}
  </CardFooter>
</Card>
```

### AI Generation Loading (10-60s)

Use a **stepped progress indicator** to reduce anxiety:

```
┌─────────────────────────────────────┐
│  ◉ Searching sources...             │  ← Step 1 (active)
│  ○ Analyzing developments...        │  ← Step 2 (pending)
│  ○ Generating brief...              │  ← Step 3 (pending)
│                                     │
│  ████████░░░░░░░░░░  ~30s remaining │
└─────────────────────────────────────┘
```

Shows **what the AI is doing**, not just that it's working. Users tolerate longer waits when they understand the process.

Source: [NN/G: Skeleton vs Progress vs Spinners](https://www.nngroup.com/videos/skeleton-screens-vs-progress-bars-vs-spinners/)

---

## 5. Card Design System

### Elevation & Shadow

Cards use subtle shadow to create hierarchy without visual noise:

| Level | Shadow | Tailwind Class | Use |
|-------|--------|---------------|-----|
| **Flat** | None | `shadow-none` | Background sections, muted containers |
| **Raised** (default) | Subtle | `shadow-sm` | Cards at rest |
| **Hover** | Medium | `shadow-md` | Card hover state (150ms transition) |
| **Modal** | Large | `shadow-lg` | Dialogs, dropdowns, popovers |

### Card Border

- Default: `border border-border`
- Hover: Border transitions to higher opacity (not a color change — subtle)
- Avoid "glowing card" anti-pattern

### Border Radius

**Cards:** `rounded-md` (6px) — New York style default
**Buttons:** `rounded-lg` (8px) — hybrid approach for touchable elements

This hybrid (used by Linear, Stripe) keeps data containers sharp while making interactive elements feel approachable.

### Intelligence Recipe Block (Signature Element)

The tracker description gets special visual treatment — it's the product's unique element that differentiates us from news apps.

**Visual Treatment:**

```css
.intelligence-recipe {
  background: var(--muted);               /* Subtle distinction from card bg */
  border-left: 3px solid var(--accent);   /* Brand color left accent bar */
  border-radius: var(--radius);           /* Match card radius */
  padding: 12px 16px;
  font-style: italic;                     /* Signals "instruction/quote" */
  font-size: var(--text-sm);
  color: var(--foreground);               /* Full contrast, not muted */
}
```

**Why this works:**
- Left accent bar signals "quote/instruction" (familiar from email, Notion, legal docs)
- Italic text reinforces "this is what the AI is instructed to do"
- Muted background distinguishes from card without being loud
- Brand color accent bar subtly reinforces brand

**Tailwind Implementation:**

```tsx
<div className="bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm text-foreground">
  Track when major banks or fintechs announce AI products that could replace
  financial advisors, loan officers, or compliance teams. Focus on deployment
  timelines, customer impact, and regulatory response.
</div>
```

### Source Blocks (External Links)

Sources are rendered as **clickable blocks** (not inline links). The goal is **quiet but unmistakable** affordance: executives should recognize clickability without loud color or underlines in dense layouts.

**Visual spec:**
- Entire block is a real `<a>` element (not a `div` with `onClick`) for accessibility and expected browser behaviors.
- Default: `bg-card` with subtle border (`border-border/60`), no underline.
- Hover: surface change (e.g., `bg-muted/40`) + border strengthens + title underlines on hover only.
- External icon (`↗`) on the right; it can tint to `text-accent` on hover for a secondary cue (not the primary cue).
- Focus-visible: prominent ring on the block (2–3px using `--ring`) and keep the title-underline behavior when focused.
- Visited: optional subtle de-emphasis (e.g., slightly reduced title emphasis) without introducing purple link styling.

**Tailwind example:**

```tsx
<a
  href={url}
  target="_blank"
  rel="noreferrer"
  className={cn(
    "group block rounded-md border border-border/60 bg-card p-3 transition-colors",
    "hover:bg-muted/40 hover:border-border",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
  )}
  aria-label={`Open source: ${title} (opens in a new tab)`}
>
  <div className="flex items-start justify-between gap-3">
    <div className="min-w-0">
      <div className="text-xs text-muted-foreground">{domain}</div>
      <div className="mt-1 line-clamp-2 text-sm font-medium text-foreground group-hover:underline">
        {title}
      </div>
      {meta && <div className="mt-1 text-xs text-muted-foreground">{meta}</div>}
    </div>
    <ExternalLink className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-accent" aria-hidden="true" />
  </div>
</a>
```

---

## 6. Status & Badge System

### Status Dots (Tracker Health)

Used on tracker cards to signal at-a-glance health.

| Status | Color Token | Visual | Meaning |
|--------|------------|--------|---------|
| Healthy | `--status-healthy` (green) | `bg-status-healthy` | Recent digest within cadence window |
| Stale | `--status-warning` (amber) | `bg-status-warning` | Digest overdue (daily >36h, weekly >10d) |
| Pending | `--status-pending` (gray) | `bg-status-pending` | No digest generated yet |

**Visual Treatment:**
- Size: `size-2` (8px circle)
- Ring glow: `ring-2 ring-{color}/20` (subtle 20% opacity ring)
- Accessibility: `aria-label="Status: healthy"`

**Example:**

```tsx
<div className="flex items-center gap-2">
  <div
    className="size-2 rounded-full bg-status-healthy ring-2 ring-status-healthy/20"
    aria-label="Status: healthy"
  />
  <span className="text-sm font-semibold">AI Disruption Tracker</span>
</div>
```

### Badges

| Type | Style | Tailwind Classes | Use |
|------|-------|-----------------|-----|
| Category | Secondary | `bg-secondary text-secondary-foreground text-xs px-2 py-1 rounded-md` | "Technology", "Market Intel" |
| Featured | Amber (highlight color) | `bg-highlight/10 text-highlight text-xs px-2 py-1 rounded-md` | Featured trackers |
| Cadence | Accent | `bg-accent/10 text-accent text-xs px-2 py-1 rounded-md` | "Daily", "Weekly", "Manual" |
| Status | Matches dot color | `bg-status-healthy/10 text-status-healthy text-xs px-2 py-1 rounded-md` | "Healthy", "Stale" |
| Count (unread) | Primary | `bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full` | Unread count (e.g., "3") |

**Count badges use `rounded-full` for circular "pill" shape.**

---

## 7. Spacing & Layout

Following the **4px grid system** (industry standard for enterprise dashboards).

### Spacing Scale

| Token | Value | Tailwind | Use |
|-------|-------|---------|-----|
| `gap-1` | 4px | `gap-1` | Inline icon-to-text spacing |
| `gap-2` | 8px | `gap-2` | Between related elements (badge + badge) |
| `gap-3` | 12px | `gap-3` | Card internal padding (compact) |
| `gap-4` | 16px | `gap-4` | Card sections, form field spacing |
| `gap-6` | 24px | `gap-6` | Between cards in grid (desktop) |
| `gap-8` | 32px | `gap-8` | Between page sections |

### Layout Patterns

**Card Grid:**
- Mobile: `grid-cols-1 gap-4`
- Tablet: `md:grid-cols-2 md:gap-6`
- Desktop: `lg:grid-cols-3 lg:gap-6`

**Page Padding:**
- Mobile: `px-4`
- Tablet: `md:px-6`
- Desktop: `lg:px-8`

---

## 8. Micro-interactions & Transitions

Keep interactions **fast and subtle** — executives perceive slow animations as wasted time.

| Interaction | Duration | Easing | What Animates | Tailwind Classes |
|-------------|----------|--------|---------------|-----------------|
| Button hover | 150ms | ease | `background-color`, `box-shadow` | `transition-all duration-150` |
| Button press | 50ms | ease | `transform` (scale 0.98) | `transition-transform duration-50` |
| Card hover | 150ms | ease | `box-shadow` | `transition-shadow duration-150` |
| Dropdown open | 150ms | ease-out | `opacity`, `transform` (translateY -2px) | `transition-all duration-150 ease-out` |
| Dialog open | 200ms | ease-out | `opacity`, `transform` (scale 0.95 → 1) | `transition-all duration-200 ease-out` |
| Toast appear | 200ms | ease-out | `opacity`, `transform` (translateY) | `transition-all duration-200 ease-out` |
| Skeleton pulse | 1500ms | ease-in-out | `opacity` (infinite) | `animate-pulse` (custom: 1.5s) |

**Rule:** No animation > 200ms for interactive elements. Content transitions (page loads) can be up to 300ms.

**Reduced Motion:** Respect `prefers-reduced-motion` — disable pulse animations, reduce transitions to instant.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 9. Accessibility Requirements

Non-negotiable for enterprise procurement.

Source: [Carbon Design System Accessibility](https://carbondesignsystem.com/components/button/accessibility/)

### Contrast Ratios (WCAG AA)

- **Normal text (< 18px):** 4.5:1 minimum
- **Large text (≥ 18px):** 3:1 minimum
- **UI components:** 3:1 minimum

Our primary/white pairing: **7:1** (exceeds AA, meets AAA)

Verify all color pairs at: [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)

### Focus Indicators

- **Ring:** 3px solid in `--ring` color (40% opacity)
- **Never remove `outline` globally**
- Visible on all interactive elements
- Class: `focus-visible:ring-[3px] focus-visible:ring-ring/50`

### Touch Targets (WCAG AAA 2.5.5)

- **Mobile minimum:** 44px × 44px
- **Desktop minimum:** 32px × 32px
- Primary CTA buttons use `h-11` (44px) on mobile

### Screen Reader Support

- Icon-only buttons: `aria-label="Close dialog"`
- Status dots: `aria-label="Status: healthy"`
- Decorative icons: `aria-hidden="true"`
- Form inputs: Associated `<label>` elements

### Keyboard Navigation

- All interactive elements: `Tab`, `Enter`, `Escape`
- Dropdowns: Arrow keys for navigation
- Dialogs: `Escape` to close, focus trap within dialog
- Skip links for screen readers

---

## 10. Implementation Guide

### Approach: Dev Theme Switcher (All 3 Palettes)

Implement all three palettes as switchable CSS themes for visual A/B testing in the browser.

### Files to Create

| File | Description |
|------|-------------|
| `src/lib/theme/palettes.ts` | Palette metadata exports (name, description, data-attribute value) |
| `src/components/dev/ThemeSwitcher.tsx` | Dev-only palette picker (integrate with existing PreviewToolbar) |

### Files to Modify

| File | Changes |
|------|---------|
| `src/app/globals.css` | (1) Replace `:root` neutrals with Option A (Deep Teal) as default<br>(2) Add `[data-palette="indigo"]` and `[data-palette="slate"]` blocks<br>(3) Add `--status-*` and `--highlight` tokens to all three<br>(4) Map new tokens in `@theme inline` |
| `src/app/layout.tsx` | (1) Replace Geist Sans with Inter; keep Geist Mono<br>(2) Add `data-palette` attribute to `<html>` (persisted from localStorage) |
| `src/components/ui/button.tsx` | (1) Update border-radius to `rounded-lg`<br>(2) Refine hover/active/loading state transitions |

### Theme Switching Mechanism

Use `data-palette` attribute on `<html>`:

```css
/* globals.css structure */
:root {
  /* Option A: Deep Teal (default) */
  --primary: oklch(0.33 0.06 200);
  /* ... all tokens ... */
}

[data-palette="indigo"] {
  /* Option B: Midnight Indigo — overrides */
  --primary: oklch(0.25 0.10 285);
  /* ... all tokens ... */
}

[data-palette="slate"] {
  /* Option C: Obsidian Slate — overrides */
  --primary: oklch(0.22 0.02 220);
  /* ... all tokens ... */
}

/* Dark mode: each palette has its own .dark overrides */
.dark { /* teal dark */ }
.dark[data-palette="indigo"] { /* indigo dark */ }
.dark[data-palette="slate"] { /* slate dark */ }
```

**ThemeSwitcher Component:**
- Reads/writes `data-palette` on `document.documentElement`
- Persists to `localStorage` key: `"theme-palette"`
- Dev-only: `process.env.NODE_ENV === "development"`
- Integrates with existing PreviewToolbar (bottom-left)

### Tailwind Theme Mapping

Add to `@theme inline` block in `globals.css`:

```css
@theme inline {
  --font-sans: var(--font-inter);
  --font-mono: var(--font-geist-mono);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-status-healthy: var(--status-healthy);
  --color-status-warning: var(--status-warning);
  --color-status-pending: var(--status-pending);
  --color-status-info: var(--status-info);
  --color-highlight: var(--highlight);
}
```

### Cleanup After Picking Winner

1. Remove two unused `[data-palette="..."]` blocks from `globals.css`
2. Delete `src/components/dev/ThemeSwitcher.tsx`
3. Delete `src/lib/theme/palettes.ts`
4. Remove `data-palette` logic from `layout.tsx`

---

## 11. Verification Checklist

Before deployment:

1. **Contrast Check**
   - Run all color pairs through [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
   - Verify 4.5:1+ for all text (AA compliance)

2. **Visual Audit**
   - Apply palette to 3 key pages: `/trackers`, `/explore`, `/digest/[id]`
   - Verify cohesion across light/dark modes
   - Test intelligence recipe block styling

3. **Type Check**
   - Run: `pnpm tsc --noEmit`
   - No errors after font swap

4. **Build**
   - Run: `pnpm build`
   - Successful production build

5. **Reduced Motion**
   - Test with DevTools: `Rendering > Emulate prefers-reduced-motion: reduce`
   - Verify animations disable or reduce to instant

6. **Touch Targets (Mobile)**
   - Verify primary CTAs are 44px height on mobile viewports
   - Test with mobile emulation or physical device

7. **Keyboard Navigation**
   - Tab through all interactive elements
   - Verify focus indicators visible
   - Test `Escape` to close dialogs/dropdowns

---

## 12. Design Research Sources

### Typography & Enterprise Design
- [Inter typeface — Rasmus Andersson](https://rsms.me/inter/)
- [Bloomberg Terminal UX — Bloomberg](https://www.bloomberg.com/company/stories/how-bloomberg-terminal-ux-designers-conceal-complexity/)

### Color Psychology & Financial Dashboards
- [Color Psychology for B2B — UseVisuals](https://usevisuals.com/blog/color-psychology-for-b2b)
- [Psychology of Color in Financial App Design — Windmill Digital](https://windmill.digital/psychology-of-color-in-financial-app-design/)
- [Best Color Palettes for Financial Dashboards — Phoenix Strategy](https://www.phoenixstrategy.group/blog/best-color-palettes-for-financial-dashboards)

### Button Design & States
- [Button States — Nielsen Norman Group](https://www.nngroup.com/articles/button-states-communicate-interaction/)
- [UXPin: Button States Explained](https://www.uxpin.com/studio/blog/button-states/)

### Loading States & Skeleton Screens
- [Skeleton Screens 101 — Nielsen Norman Group](https://www.nngroup.com/articles/skeleton-screens/)
- [NN/G: Skeleton vs Progress vs Spinners](https://www.nngroup.com/videos/skeleton-screens-vs-progress-bars-vs-spinners/)
- [Loading Pattern — Carbon Design System](https://carbondesignsystem.com/patterns/loading-pattern/)

### Enterprise Frameworks & Accessibility
- [Carbon Design System Accessibility](https://carbondesignsystem.com/components/button/accessibility/)
- [Stripe Design Documentation](https://docs.stripe.com/stripe-apps/design)
- [WCAG 2.5.5 Target Size](https://www.w3.org/WAI/WCAG21/Understanding/target-size.html)

### Dashboard Design & Information Density
- [Dashboard Design — DataCamp](https://www.datacamp.com/tutorial/dashboard-design-tutorial)
- [Data Density UX — Fresh Consulting](https://www.freshconsulting.com/insights/blog/ui-ux-principle-52-manage-data-density-high-level-to-low-level/)

---

## Appendix: Quick Reference Tables

### Color Token Usage

| Token | Light Mode Use | Dark Mode Use |
|-------|---------------|--------------|
| `--primary` | Primary buttons, headings | Lighter for contrast |
| `--accent` | Links, active states, intelligence recipe left bar | Brighter for visibility |
| `--muted` | Intelligence recipe bg, subtle containers | Darker than card |
| `--border` | Card borders, input borders | Subtle, higher contrast |
| `--highlight` | Featured badges, unread counts | Warm accent (amber/gold/copper) |
| `--status-healthy` | Healthy tracker dot | Green (unchanged) |
| `--status-warning` | Stale tracker dot, warnings | Amber/copper |
| `--status-pending` | Pending tracker dot | Brand-tinted gray |
| `--destructive` | Delete buttons, error states | Lighter red for dark bg |

### Typography Usage Matrix

| Element | Class | Weight | Color |
|---------|-------|--------|-------|
| Page title | `text-2xl font-bold` | 700 | `text-foreground` |
| Section heading | `text-lg font-semibold` | 600 | `text-foreground` |
| Card title | `text-base font-semibold` | 600 | `text-foreground` |
| Intelligence recipe | `text-sm italic` | 400 | `text-foreground` |
| Body text | `text-sm` | 400 | `text-foreground` |
| De-emphasized text | `text-xs` | 500 | `text-muted-foreground` |
| Metric labels | `text-xs font-medium` | 500 | `text-muted-foreground` |

### Component Border Radius

| Component | Border Radius | Tailwind Class |
|-----------|--------------|---------------|
| Buttons | 8px | `rounded-lg` |
| Cards | 6px | `rounded-md` |
| Inputs | 6px | `rounded-md` |
| Badges (rectangular) | 6px | `rounded-md` |
| Badges (count) | Full | `rounded-full` |
| Dialogs | 8px | `rounded-lg` |
| Intelligence recipe | 6px | `rounded-md` |
| Status dots | Full | `rounded-full` |
