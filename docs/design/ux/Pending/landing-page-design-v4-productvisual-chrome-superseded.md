# Landing Page Design v4: Product Preview Visual Treatment

**Supersedes:** `landing-page-design-v3.md` (v3)
**Design Mode:** Iteration (user feedback on v3 preview)
**Version:** 4.0
**Date:** 2026-02-19
**Status:** Ready for Implementation

---

## Context

V3 landing page was implemented and reviewed. The hero section's ProductVisual — after adding the watch prompt block in v3 — has become a dense wall of text with 5 labeled sections (WATCHING FOR + BOTTOM LINE + WHY IT MATTERS + ACTION NEEDED + WATCH FOR). Two problems identified:

1. **The ProductVisual reads as page content, not a product sample.** It uses the same card treatment (`shadow-lg border rounded-md bg-card`) as every other element. There's no visual signal that says "this is a preview of what you'll get" — visitors try to _read_ it rather than _glance_ at it.

2. **Too many sections create information overload.** Five labeled text blocks in a hero-zone element violates the core design principle of reducing mental load. The landing page preview needs to show the _structure_ of a brief (labeled sections exist), not reproduce the full brief for reading.

V4 addresses both: add app window chrome to frame it as a product preview, and condense to 3 essential sections.

**Reference:** [Core Design Philosophy](core-design-philosophy.md)

---

## Changes from V3

| #   | Change                                                        | Section             | Why                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --- | ------------------------------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Add app window chrome bar (3 muted dots) to ProductVisual     | §Hero ProductVisual | Without framing, the card reads as inline page content. App window chrome is the industry-standard pattern (Stripe, Linear, Vercel, Notion) to signal "this is a product screenshot." Instantly reframes the block from "text to read" to "product to recognize." [NN/g: Visual Framing in SaaS (2023)](https://www.nngroup.com/articles/visual-framing/)                                                                                                                  |
| 2   | Drop WHY IT MATTERS and WATCH FOR sections from ProductVisual | §Hero ProductVisual | 5 sections → 3 sections. Keep only the "aha" chain: watch prompt (differentiator) → BOTTOM LINE (core output) → ACTION NEEDED (decision catalyst). WHY IT MATTERS and WATCH FOR add density without conversion value — they're valuable in the actual product but redundant for a landing page preview. Per core philosophy: "Does this help an executive make a decision faster?" — for conversion, the decision is "should I sign up?", not "what's the full brief say?" |
| 3   | Update compact mode (mobile) to match condensed structure     | §Hero Mobile        | Compact mode now shows: watch prompt + BOTTOM LINE only (same as v3 intent). ACTION NEEDED omitted in compact since space is extremely limited on mobile.                                                                                                                                                                                                                                                                                                                  |

---

## Section Design (Changed Sections Only)

### Section 1: Hero — ProductVisual Changes

**All other hero elements (headline, subheadline, CTAs, trust line) remain exactly as v3.** Only the ProductVisual component changes.

**New ProductVisual structure (desktop):**

```
+----------------------------------------------+
| ● ● ●                                        |  <- App window chrome bar
|----------------------------------------------|
| AI Disruption in Financial Services           |  <- Watch title
| Tuesday, February 18, 2026 · 6:00 AM         |  <- Date
|----------------------------------------------|
| WATCHING FOR                                  |
| | "Track when major banks or fintechs        |  <- Watch prompt (intelligence recipe)
| |  announce AI products that could            |
| |  replace financial advisors..."             |
|----------------------------------------------|
| BOTTOM LINE                                   |
| Major banks accelerating AI adoption...       |
|                                               |
| ACTION NEEDED                                 |
| Review current AI readiness...                |
+----------------------------------------------+
```

**App window chrome specs:**

- Container: Full-width bar at the very top of the ProductVisual card, above the title/date header
- Background: `bg-muted/70` — subtle differentiation from card white, not heavy
- Height: `h-8` (32px) — thin, proportional
- Padding: `px-3` with dots centered vertically
- Dots: 3 circles, `size-2.5 rounded-full bg-border` (muted, not macOS-colored), `flex items-center gap-1.5`
- Border bottom: `border-b border-border/50` (same as existing header border)
- **No text** in the chrome bar — dots only per user selection

**Why this works:**

- The 3-dot pattern is universally recognized as "application window" (macOS convention adopted across platforms). It doesn't need macOS colors — muted dots in the app's border color are sufficient to trigger the association.
- The chrome bar adds ~32px of visual overhead but completely reframes the 400+ pixels below it. The cost/benefit ratio is extremely favorable.
- Used by: [Stripe landing page](https://stripe.com) (product screenshots), [Linear homepage](https://linear.app) (app previews), [Vercel dashboard preview](https://vercel.com) (deployment screenshots).

**Content condensing specs:**

Sections **kept** (desktop, non-compact):

1. **WATCHING FOR** + watch prompt block — unchanged from v3
2. **BOTTOM LINE** — unchanged from v3
3. **ACTION NEEDED** — unchanged from v3 (amber `text-highlight` label)

Sections **removed**:

- ~~WHY IT MATTERS~~ — business relevance bridge; valuable in product but redundant for landing page conversion
- ~~WATCH FOR~~ — forward-looking anticipation; valuable in product but not needed to demonstrate the "aha"

**Rationale for keeping ACTION NEEDED over WHY IT MATTERS:**

- ACTION NEEDED is the Decision-First Framework's culmination — it answers "what do I do?" which is the executive's primary question
- The amber `text-highlight` label creates visual variety (not all muted-foreground labels), making the preview feel more like a real product with semantic color coding
- "Review current AI readiness. Assess vendor AI capabilities..." reads as actionable and specific — this is what distinguishes SignalBrief from news aggregators

**Compact mode (mobile) changes:**

```
+----------------------------------------------+
| ● ● ●                                        |  <- App window chrome (same)
|----------------------------------------------|
| AI Disruption in Financial Services           |
| Tuesday, February 18, 2026 · 6:00 AM         |
|----------------------------------------------|
| WATCHING FOR                                  |
| | "Track when major banks or fintechs..."    |  <- Watch prompt
|----------------------------------------------|
| BOTTOM LINE                                   |
| Major banks accelerating AI...                |  <- Truncated with fade
|          [gradient fade overlay]              |
|----------------------------------------------|
|            See full brief ↓                   |
+----------------------------------------------+
```

- Shows: chrome + title/date + watch prompt + BOTTOM LINE (with fade)
- Hides: ACTION NEEDED (space constraint)
- `max-h-[120px]` on the executive summary content area (same as v3)
- Fade gradient overlay: `bg-gradient-to-t from-card to-transparent` (same as v3)

**Modified file:** `src/components/marketing/ProductVisual.tsx`

---

## UI Specifications (ProductVisual changes only)

**App window chrome element:**

```
Container:
  - className: "flex items-center gap-1.5 px-3 h-8 bg-muted/70 border-b border-border/50"
  - Position: First child inside the outer card div, above the existing title header

Dots (3x):
  - className: "size-2.5 rounded-full bg-border"
  - Rendered as: 3 <div> elements in a row
  - Accessible: aria-hidden="true" on the container (purely decorative)
```

**Executive summary content (post-condensing):**

```
Desktop (compact=false):
  - BOTTOM LINE row (existing styles, unchanged)
  - ACTION NEEDED row (existing styles, unchanged)
  - WHY IT MATTERS row: REMOVED
  - WATCH FOR row: REMOVED

Mobile (compact=true):
  - BOTTOM LINE row with max-h-[120px] + fade gradient (same as v3)
  - ACTION NEEDED: HIDDEN (same as v3 behavior — compact already hid non-essential rows)
```

**Interactive states:** None changed — ProductVisual is a static display element.

**Accessibility:**

- Chrome bar dots: `aria-hidden="true"` (decorative)
- No new interactive elements introduced
- All existing accessibility requirements maintained

---

## Mobile Responsive Behavior

| Element        | Desktop (lg+)     | Mobile                                             |
| -------------- | ----------------- | -------------------------------------------------- |
| Chrome bar     | Full width, `h-8` | Full width, `h-7` (slightly shorter to save space) |
| Watch prompt   | Full text visible | Full text visible (wraps naturally)                |
| BOTTOM LINE    | Full text         | Truncated with fade gradient                       |
| ACTION NEEDED  | Full text         | Hidden (compact mode)                              |
| WHY IT MATTERS | **Removed**       | **Removed**                                        |
| WATCH FOR      | **Removed**       | **Removed**                                        |

---

## Verification Checklist

### All v3 checks retained (1-30) — see v3 design doc

### V4 new checks:

31. **App window chrome visible:** 3 muted dots bar appears at the top of ProductVisual on both desktop and mobile
32. **Chrome dots styling:** `size-2.5 rounded-full bg-border` — muted, not macOS-colored
33. **Chrome bar background:** `bg-muted/70` — visually distinct from card white but not heavy
34. **Desktop ProductVisual shows exactly 3 sections:** WATCHING FOR + BOTTOM LINE + ACTION NEEDED (no WHY IT MATTERS, no WATCH FOR)
35. **Zero instances of "WHY IT MATTERS" in ProductVisual** — removed from both desktop and mobile
36. **Zero instances of "WATCH FOR" in ProductVisual** (the brief section, not the "WATCHING FOR" prompt label)
37. **ACTION NEEDED label retains amber `text-highlight` color** — semantic color preserved
38. **Mobile compact shows:** Chrome + title/date + watch prompt + BOTTOM LINE with fade (no ACTION NEEDED)
39. **ProductVisual feels like a "product screenshot"** — the chrome bar successfully frames it as an app preview, not inline content
40. **Overall hero section text density reduced** — visual scan should feel lighter than v3

---

## Files Summary

### Modified files (1)

| File                                         | Changes                                                                                                                                                                  |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/components/marketing/ProductVisual.tsx` | Add app window chrome bar (3 muted dots) at top. Remove WHY IT MATTERS and WATCH FOR sections from desktop view. Compact mode unchanged in behavior (already hid these). |

### New files (0)

### Deleted files (0)

---
