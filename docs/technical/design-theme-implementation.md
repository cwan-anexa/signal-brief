# Implementation Plan: Apply Centralized Design Theme

**Version:** 1.0
**Date:** 2026-02-13
**Reference:** [Design Theme Specification](../design/ux/design-theme.md)

---

## Context

The design theme spec at `docs/design/ux/design-theme.md` defines a comprehensive visual system (typography, 3 color palettes, buttons, loading states, cards, badges, spacing, accessibility). This plan applies that spec to the codebase, layer by layer — starting from globals.css and radiating outward to components and pages.

**Current state:** The app uses shadcn/ui defaults — pure neutral OKLCH colors (no hue), Geist Sans font, `rounded-md` buttons, and hardcoded amber/purple/blue/green colors scattered across ~15 components.

**Goal:** Replace all styling with the centralized theme tokens so the entire UI is driven by CSS variables, enabling instant palette switching (Teal/Indigo/Slate) via a dev toolbar.

---

## Layer 1: Global Foundation — `src/app/globals.css`

**What changes:** Replace all `:root` and `.dark` CSS variables with Deep Teal (Option A) as default, add palette override blocks, add new semantic tokens, update `@theme inline` mapping.

### 1a. Update `@theme inline` block (lines 6-47)

Add new token mappings for the design system:

```css
@theme inline {
  /* EXISTING — keep all current mappings */

  /* NEW — add these semantic tokens */
  --color-status-healthy: var(--status-healthy);
  --color-status-warning: var(--status-warning);
  --color-status-pending: var(--status-pending);
  --color-status-info: var(--status-info);
  --color-highlight: var(--highlight);
  --color-destructive-foreground: var(--destructive-foreground);

  /* FONT CHANGE */
  --font-sans: var(--font-inter);          /* was: var(--font-geist-sans) */
  --font-mono: var(--font-geist-mono);     /* unchanged */
}
```

### 1b. Replace `:root` block (lines 49-82) — Deep Teal light mode

Replace all pure-neutral OKLCH values with teal-tinted values from design-theme.md Section 2, Option A light mode tokens. Key changes:
- `--primary`: `oklch(0.205 0 0)` → `oklch(0.33 0.06 200)` (deep teal)
- `--background`: white → `oklch(0.985 0.005 200)` (teal-tinted off-white)
- `--foreground`: `oklch(0.145 0 0)` → `oklch(0.15 0.02 200)` (teal-undertone black)
- `--accent`: was same as `--secondary` → now `oklch(0.50 0.12 200)` (medium teal for links/interactive)
- Add: `--status-healthy`, `--status-warning`, `--status-pending`, `--status-info`, `--highlight`, `--destructive-foreground`
- Add: `--popover` and `--popover-foreground` matching card values

### 1c. Replace `.dark` block (lines 84-116) — Deep Teal dark mode

Replace with teal-tinted dark values from design-theme.md Section 2, Option A dark mode tokens.

### 1d. Add palette override blocks (NEW sections after `.dark`)

```css
/* Option B: Midnight Indigo */
[data-palette="indigo"] { /* all light mode overrides */ }
.dark[data-palette="indigo"] { /* all dark mode overrides */ }

/* Option C: Obsidian Slate */
[data-palette="slate"] { /* all light mode overrides */ }
.dark[data-palette="slate"] { /* all dark mode overrides */ }
```

### 1e. Add reduced-motion media query (NEW, after `@layer base`)

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

**File:** [src/app/globals.css](../../src/app/globals.css)

---

## Layer 2: Font Swap — `src/app/layout.tsx`

**What changes:** Replace Geist Sans with Inter; keep Geist Mono; add `data-palette` hydration.

```tsx
// BEFORE
import { Geist, Geist_Mono } from "next/font/google";
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

// AFTER
import { Inter, Geist_Mono } from "next/font/google";
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
```

Add a small client script or component to hydrate `data-palette` from localStorage on `<html>` to avoid flash. The `<html>` tag gets the `data-palette` attribute.

**File:** [src/app/layout.tsx](../../src/app/layout.tsx)

---

## Layer 3: UI Primitives — shadcn/ui components

### 3a. Button — `src/components/ui/button.tsx`

Changes per design-theme.md Section 3:

1. **Border radius:** `rounded-md` → `rounded-lg` in base CVA class
2. **Remove variants:** `secondary` and `link` — confirmed zero usage on Button components (all `variant="secondary"` in codebase are on Badge, not Button; `variant="link"` has zero usage)
3. **Refine hover/active transitions:**
   - Add `transition-all duration-150` to base
   - `hover:shadow-sm` on default variant
   - `active:scale-[0.98] active:duration-50` on all variants
4. **Size `lg`:** Change `h-10` → `h-11` (44px for WCAG AAA touch targets)

**Impact check:** Search for `variant="secondary"` and `variant="link"` usage — need to migrate those to `outline` and `ghost` respectively before removing.

**File:** [src/components/ui/button.tsx](../../src/components/ui/button.tsx)

### 3b. Badge — `src/components/ui/badge.tsx`

Currently `rounded-full` for all badges. Design spec says:
- Category/cadence/status badges: `rounded-md`
- Count badges only: `rounded-full`

Add a `shape` variant to CVA or keep `rounded-full` as default and let consumers override. **Decision: Keep current `rounded-full` default** — most badge usage in the app already looks correct. Components that need `rounded-md` can pass `className="rounded-md"`.

No changes needed to badge.tsx itself.

### 3c. Card — `src/components/ui/card.tsx`

Current: `rounded-xl`. Design spec says `rounded-md` (6px) for cards.

Change: `rounded-xl` → `rounded-md` in Card base class.

**File:** [src/components/ui/card.tsx](../../src/components/ui/card.tsx)

---

## Layer 4: Theme Infrastructure — NEW files

### 4a. Palette metadata — `src/lib/theme/palettes.ts`

```ts
export const PALETTES = [
  { id: "teal", label: "Deep Teal", dataAttr: undefined },
  { id: "indigo", label: "Midnight Indigo", dataAttr: "indigo" },
  { id: "slate", label: "Obsidian Slate", dataAttr: "slate" },
] as const;

export type PaletteId = (typeof PALETTES)[number]["id"];
```

**File:** `src/lib/theme/palettes.ts` (NEW)

### 4b. Theme switcher integration into PreviewToolbar

Instead of creating a separate ThemeSwitcher component, **add a "Palette" section to the existing PreviewToolbar** (`src/components/preview/PreviewToolbar.tsx`). This keeps dev tools in one place.

Add:
- Radio buttons for 3 palettes (Teal / Indigo / Slate)
- Reads/writes `data-palette` on `document.documentElement`
- Persists to `localStorage` key `"theme-palette"`
- On change: sets attribute + dispatches custom event

**File:** [src/components/preview/PreviewToolbar.tsx](../../src/components/preview/PreviewToolbar.tsx)

---

## Layer 5: Hardcoded Color Migration — App Components

Replace all hardcoded Tailwind color classes with theme tokens. This is the largest layer.

### 5a. Amber → `--highlight` / `--status-warning` token

These files use hardcoded `amber-*` classes:

| File | Current | Replace With |
|------|---------|-------------|
| [DigestDevelopmentCard.tsx](../../src/components/digest/DigestDevelopmentCard.tsx) | `border-amber-500` (high impact) | `border-highlight` |
| [DigestDevelopmentCard.tsx](../../src/components/digest/DigestDevelopmentCard.tsx) | `text-amber-600 dark:text-amber-400` | `text-highlight` |
| [DigestDevelopmentList.tsx](../../src/components/digest/DigestDevelopmentList.tsx) | `border-amber-500`, `text-amber-600 dark:text-amber-400` | `border-highlight`, `text-highlight` |
| [ExecutiveSummary.tsx](../../src/components/digest/ExecutiveSummary.tsx) | `text-amber-600 dark:text-amber-400` | `text-highlight` |
| [SectionLabel.tsx](../../src/components/development/SectionLabel.tsx) | `text-amber-600 dark:text-amber-400` | `text-highlight` |
| [TitleMetadata.tsx](../../src/components/development/TitleMetadata.tsx) | `border-amber-500`, `bg-amber-500/10 text-amber-600 dark:text-amber-400` | `border-highlight`, `bg-highlight/10 text-highlight` |
| [ExploreTrackerCard.tsx](../../src/components/explore/ExploreTrackerCard.tsx) | `bg-amber-500/15 text-amber-700 border-amber-200 dark:*` | `bg-highlight/15 text-highlight border-highlight/30` |
| [StatusTrackerCard.tsx](../../src/components/tracker/StatusTrackerCard.tsx) | `bg-amber-500` (stale status) | `bg-status-warning` |
| [OverviewStats.tsx](../../src/components/tracker/OverviewStats.tsx) | `text-amber-500` | `text-status-warning` |

### 5b. Green → `--status-healthy` token

| File | Current | Replace With |
|------|---------|-------------|
| [StatusTrackerCard.tsx](../../src/components/tracker/StatusTrackerCard.tsx) | `bg-green-500` (healthy) | `bg-status-healthy` |
| [CadenceBadge.tsx](../../src/components/tracker/CadenceBadge.tsx) | `border-green-200 bg-green-50 text-green-700 dark:*` | `border-status-healthy/30 bg-status-healthy/10 text-status-healthy` |

### 5c. Blue → `--accent` or `--status-info` token

| File | Current | Replace With |
|------|---------|-------------|
| [PricingTable.tsx](../../src/components/PricingTable.tsx) | `border-blue-600`, `bg-blue-600`, `hover:bg-blue-700` | `border-primary`, `bg-primary`, `hover:bg-primary/90` |
| [CadenceBadge.tsx](../../src/components/tracker/CadenceBadge.tsx) | `border-blue-200 bg-blue-50 text-blue-700 dark:*` | `border-accent/30 bg-accent/10 text-accent` |

### 5d. Purple → theme tokens (PreviewToolbar only)

| File | Current | Replace With |
|------|---------|-------------|
| [PreviewToolbar.tsx](../../src/components/preview/PreviewToolbar.tsx) | `bg-purple-600`, `text-purple-700`, etc. | `bg-primary`, `text-primary-foreground`, etc. |

Note: PreviewToolbar is dev-only. Purple → primary tokens is cosmetic but keeps things consistent.

### 5e. CadenceBadge — `border-purple-*` (manual cadence)

| File | Current | Replace With |
|------|---------|-------------|
| [CadenceBadge.tsx](../../src/components/tracker/CadenceBadge.tsx) | `border-purple-200 bg-purple-50 text-purple-700 dark:*` | `border-muted-foreground/30 bg-muted text-muted-foreground` |

---

## Layer 6: Test Updates

Tests that assert on hardcoded color classes need updating:

| Test File | Assertion to Update |
|-----------|-------------------|
| [DigestDevelopmentCard.test.tsx](../../src/components/digest/__tests__/DigestDevelopmentCard.test.tsx) | `.text-amber-600` → `.text-highlight`, `border-amber-500` → `border-highlight` |
| [ExecutiveSummary.test.tsx](../../src/components/digest/__tests__/ExecutiveSummary.test.tsx) | `.text-amber-600` → `.text-highlight` |
| [SectionLabel.test.tsx](../../src/components/development/__tests__/SectionLabel.test.tsx) | `text-amber-600`, `dark:text-amber-400` → `text-highlight` |
| [TitleMetadata.test.tsx](../../src/components/development/__tests__/TitleMetadata.test.tsx) | `border-amber-500` → `border-highlight` |
| [DevelopmentDetailContent.test.tsx](../../src/app/(app)/development/[id]/__tests__/DevelopmentDetailContent.test.tsx) | `border-amber-500` → `border-highlight` |

---

## Layer 7: Intelligence Recipe Block Styling

Add the "intelligence recipe" pattern to components that display tracker descriptions. Per design-theme.md Section 5:

```tsx
<div className="bg-muted border-l-3 border-accent rounded-md px-4 py-3 italic text-sm text-foreground">
  {trackerDescription}
</div>
```

Apply to:
- [ExploreTrackerCard.tsx](../../src/components/explore/ExploreTrackerCard.tsx) — currently uses `bg-muted/50 rounded-md px-3 py-2`
- Any other component displaying "intelligence recipe" text

---

## Execution Order

| Step | Layer | Description | Files |
|------|-------|-------------|-------|
| 1 | L1 | globals.css — tokens, palettes, reduced-motion | `globals.css` |
| 2 | L2 | layout.tsx — Inter font, data-palette hydration | `layout.tsx` |
| 3 | L4a | palettes.ts — palette metadata | `lib/theme/palettes.ts` (new) |
| 4 | L3 | UI primitives — button radius/variants, card radius | `button.tsx`, `card.tsx` |
| 5 | L5 | Hardcoded colors → tokens (all ~10 component files) | See Layer 5 tables |
| 6 | L6 | Test assertions — update color class checks | See Layer 6 table |
| 7 | L7 | Intelligence recipe block styling | `ExploreTrackerCard.tsx` |
| 8 | L4b | PreviewToolbar — add palette switcher section | `PreviewToolbar.tsx` |
| 9 | — | Verify: `pnpm tsc --noEmit && pnpm build` | — |

---

## Verification

1. **Type check:** `pnpm tsc --noEmit` — no errors after font swap and component changes
2. **Build:** `pnpm build` — successful production build
3. **Unit tests:** `pnpm test` — all existing tests pass (with updated assertions)
4. **Visual:** Run `pnpm dev`, open the app, toggle between 3 palettes in PreviewToolbar
5. **Dark mode:** Toggle dark mode across all 3 palettes — verify all tokens apply correctly
6. **Reduced motion:** DevTools → Rendering → Emulate `prefers-reduced-motion: reduce` — verify animations halt

---

## Files Summary

### New Files (1)
- `src/lib/theme/palettes.ts`

### Modified Files (~18)
- `src/app/globals.css` — Core theme tokens + palette overrides
- `src/app/layout.tsx` — Font swap + data-palette
- `src/components/ui/button.tsx` — Radius, variants, transitions
- `src/components/ui/card.tsx` — Radius change
- `src/components/preview/PreviewToolbar.tsx` — Palette switcher section
- `src/components/digest/DigestDevelopmentCard.tsx` — amber → highlight
- `src/components/digest/DigestDevelopmentList.tsx` — amber → highlight
- `src/components/digest/ExecutiveSummary.tsx` — amber → highlight
- `src/components/development/SectionLabel.tsx` — amber → highlight
- `src/components/development/TitleMetadata.tsx` — amber → highlight
- `src/components/explore/ExploreTrackerCard.tsx` — amber → highlight + recipe block
- `src/components/tracker/StatusTrackerCard.tsx` — green/amber → status tokens
- `src/components/tracker/CadenceBadge.tsx` — green/blue/purple → theme tokens
- `src/components/tracker/OverviewStats.tsx` — amber → status-warning
- `src/components/PricingTable.tsx` — blue → primary
- `src/components/digest/__tests__/DigestDevelopmentCard.test.tsx` — assertion updates
- `src/components/digest/__tests__/ExecutiveSummary.test.tsx` — assertion updates
- `src/components/development/__tests__/SectionLabel.test.tsx` — assertion updates
- `src/components/development/__tests__/TitleMetadata.test.tsx` — assertion updates
- `src/app/(app)/development/[id]/__tests__/DevelopmentDetailContent.test.tsx` — assertion updates
