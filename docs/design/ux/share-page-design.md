# Share Page Design v1: Public Brief Artifact + Conversion

**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.11
**Date:** 2026-04-22
**Priority:** P2 (post-launch polish)
**Scope:** First share-page design doc. Net-new (no v1 to supersede). Specifies anonymous brief view + OG image + conversion CTA aligned with v3.1 artifact framing.

---

## Context

Anonymous users land on `/share/[id]` when someone shares a brief with them. v3.1 alignment-tasks §2.11 calls out:

1. **Relative timestamps** ("2h ago") fail when a link is opened days/weeks later
2. **Conversion messaging** may push "sign up for daily briefs" — daily is retired
3. **OG image** doesn't surface week-stamp prominently

This first design doc specifies how the share page renders the brief, how the OG image looks, and how the anonymous-conversion CTA aligns with v3.1.

The brief content rendering reuses Brief Page v2 layout (no parallel implementation). The differences are in:

- Header treatment (shared-by attribution + absolute timestamp)
- Footer (anonymous-conversion CTA, not the "Next brief arrives" rhythm cue)
- OG image
- Tier-gated affordances (Export / Ask are gated to "Sign up to…")

---

## 1. Page Structure

```
/share/[id]                                    [Sign In]  [Sign Up Free]
─────────────────────────────────────────────────────────────────────────

  ┌──────────────────────────────────────────────────────────────────┐
  │ Shared by Sarah K. · April 22, 2026                              │
  │                                                                    │
  │ EU Fintech Regulation                                             │
  │ Week of April 22, 2026                                            │
  │                                                                    │
  │ ─────────────────────────────────────                             │
  │                                                                    │
  │ {Brief content — same layout as Brief Page v2}                    │
  │  - HIGH IMPACT signals                                            │
  │  - UPDATES section                                                │
  │  - Per-signal Read in detail (links to /signal/[id], also public) │
  │                                                                    │
  │ ─────────────────────────────────────                             │
  │                                                                    │
  │ Like this brief? Get your own weekly brief on                    │
  │ EU Fintech Regulation — every Monday at 6 AM.                    │
  │                                                                    │
  │ [Get a brief like this — Free]   [Browse more briefs]             │
  └──────────────────────────────────────────────────────────────────┘
```

---

## 2. Header Spec

### 2.1 Top-bar (sticky)

- Logo: `text-base font-semibold` — links to `/`
- Right side: `[Sign In]` (ghost) + `[Sign Up Free]` (default) — both `Button size="sm"`
- Background: `bg-background/95 backdrop-blur sticky top-0 z-50`

### 2.2 Brief title block

```
Shared by Sarah K. · April 22, 2026

# EU Fintech Regulation
Week of April 22, 2026
```

**Specs:**

- "Shared by" line: `text-xs text-muted-foreground` — name comes from sharer's profile (display_name or first name)
- "Shared by" date: when the share link was created (absolute, format "Month Day, Year")
- Title: `text-2xl font-bold tracking-tight text-foreground`
- Week-of stamp: `text-sm text-muted-foreground` immediately below title — **always absolute, never relative**
- Divider: `border-b border-border/50 mt-4 mb-6`

### 2.3 No "last updated" / "freshness" copy

- Per alignment-tasks §2.11: never show stale-content warnings on share page
- The brief is what it was — a snapshot. Freshness is irrelevant when reading historically.

---

## 3. Brief Body Spec

Content rendering reuses **Brief Page v2** components (single source of truth).

**Key differences from authenticated /brief/[id]:**

| Element                    | Authenticated `/brief/[id]`            | Share `/share/[id]`                                         |
| -------------------------- | -------------------------------------- | ----------------------------------------------------------- |
| Title row right-cluster    | Share + Export + Ask (all functional)  | Share (functional) + Export (gated) + Ask (gated)           |
| HIGH IMPACT signals        | Full cards, link to /signal/[id]       | Full cards, link to /signal/[id] (also publicly accessible) |
| UPDATES accordion          | Same                                   | Same                                                        |
| Per-signal Copy citation   | Functional                             | Functional (anonymous can also copy)                        |
| Per-signal Export Markdown | Functional (Pro+)                      | Gated — "Sign up to export"                                 |
| Per-signal Ask             | Functional (1 credit)                  | Gated — "Sign up to ask follow-up questions"                |
| Footer                     | "Next brief arrives Monday" rhythm cue | Anonymous conversion CTA (see §4)                           |

**Gated affordance pattern:**

```
[Export ⌄] (disabled, cursor-help)
  Tooltip: "Sign up to export"
  Click: opens sign-up modal with redirect_url=/share/[id]
```

---

## 4. Footer / Conversion CTA

### 4.1 Layout

```
─────────────────────────────────────

Like this brief? Get your own weekly brief on
EU Fintech Regulation — every Monday at 6 AM.

[Get a brief like this — Free]   [Browse more briefs]
```

### 4.2 Specs

- Container: `mt-12 pt-8 border-t border-border/50 text-center`
- Heading: `text-xl font-semibold text-foreground` — "Like this brief?"
- Body: `text-base text-muted-foreground mt-2`
- CTA row: `flex flex-col sm:flex-row gap-3 justify-center mt-6`
  - "Get a brief like this — Free": `Button size="lg" variant="default"` → /sign-up?prefill={brief_topic}
  - "Browse more briefs": `Button size="lg" variant="outline"` → /explore

### 4.3 Topic-tied conversion

If we know the brief's topic (always do — it's the title), tie the CTA copy to it:

- Default: "Get a brief like this — Free"
- Topic-tied (preferred): "Get your own brief on **EU Fintech Regulation** — Free"

Topic-tied lifts conversion (Unbounce 2024: contextual CTAs convert 1.4× generic).

### 4.4 Variant for known users (returning anonymous, has session)

If we detect via cookie that a previously-anonymous user has already viewed several share pages, escalate the conversion language:

- Default copy + add: "Free plan: 40 credits — no credit card required."

(Implementation: cookie counter, but no PII tracking.)

---

## 5. OG Image Spec

### 5.1 Dimensions + format

- Standard OG: 1200 × 630 px
- PNG, optimized (<200KB)
- Generated server-side via `@vercel/og` or equivalent at request time (cached)

### 5.2 Layout

```
┌──────────────────────────────────────────────────────────────────────┐
│                                                                        │
│  [SignalBrief logo]                                                  │
│                                                                        │
│                                                                        │
│  EU Fintech Regulation                                                │
│                                                                        │
│  Week of April 22, 2026                                               │
│                                                                        │
│  ─── HIGH IMPACT ──────────────────────                              │
│                                                                        │
│  Three EU national regulators issue first MiCA licenses              │
│  to crypto firms.                                                    │
│                                                                        │
│                                                                        │
│  signalbrief.com                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

### 5.3 Visual specs

- Background: `#fafafa` light / `#1a1a1a` for dark variant (cardholder dark mode)
- Logo top-left, 48px height
- Title: 56px font-bold, color `#111827`
- Week-of stamp: 28px font-medium, color `#6b7280`
- HIGH IMPACT label: 20px uppercase tracking-wider, color `#d97706` (amber)
- Top-signal title: 36px font-semibold, color `#111827`, 2-line max with ellipsis
- Domain footer: 20px font-medium, color `#6b7280`

### 5.4 Why this design

- Week-of stamp prominent (per alignment-tasks §2.11) — anchors archival framing in the preview
- HIGH IMPACT label primes the click — proves the brief has substance
- Top-signal title acts as the "hook" — content-first, not platform-first
- Logo + domain frame the sender as a credible source

---

## 6. Microcopy

| Surface                          | Copy                                                    |
| -------------------------------- | ------------------------------------------------------- |
| Top-bar Sign In                  | "Sign In"                                               |
| Top-bar Sign Up                  | "Sign Up Free"                                          |
| Shared-by line                   | "Shared by {Name} · {Date}"                             |
| Title timestamp                  | "Week of {Month} {Day}, {Year}"                         |
| Export gated tooltip             | "Sign up to export"                                     |
| Ask gated tooltip                | "Sign up to ask follow-up questions"                    |
| Footer heading                   | "Like this brief?"                                      |
| Footer body (topic-tied)         | "Get your own brief on {topic} — every Monday at 6 AM." |
| Footer CTA primary               | "Get a brief like this — Free"                          |
| Footer CTA secondary             | "Browse more briefs"                                    |
| Returning-anonymous augmentation | "Free plan: 40 credits — no credit card required."      |

### Banned share-page copy

- "Sign up for daily briefs" — daily retired
- "Don't miss out" / "fresh / breaking / live" — alarmist tone
- "Trial" — we have a Free tier, not a trial
- "Last updated" / "stale" — never on share page
- "2h ago" / "yesterday" / any relative time — always absolute

---

## 7. Verification Checklist

### Header

- [ ] Top-bar shows Sign In + Sign Up Free
- [ ] Shared-by line includes sharer name + share-creation date (absolute)
- [ ] Title is the brief title verbatim
- [ ] Week-of stamp absolute, never relative
- [ ] No "last updated" / "stale" copy anywhere

### Body

- [ ] Brief content reuses Brief Page v2 components
- [ ] HIGH IMPACT and UPDATES sections render correctly
- [ ] Signal links go to public `/signal/[id]` URLs
- [ ] Export and Ask buttons disabled with sign-up tooltips
- [ ] Copy citation works for anonymous viewers
- [ ] Share button works (lets viewer re-share)

### Footer

- [ ] Heading: "Like this brief?"
- [ ] Body: topic-tied if topic known
- [ ] Two CTAs: "Get a brief like this — Free" + "Browse more briefs"
- [ ] Primary CTA links to /sign-up with `prefill={brief_topic}` query param
- [ ] No "no credit card" augmentation unless cookie indicates returning anonymous

### OG image

- [ ] 1200 × 630 PNG, <200KB
- [ ] Includes: logo, title, Week-of stamp, HIGH IMPACT label, top-signal title, domain
- [ ] Generated at request time, cached
- [ ] Dark mode variant exists (color-scheme matched)

### Vocabulary

- [ ] No "daily" / "today's brief" / "morning brief" anywhere
- [ ] No relative time ("2h ago", "today")
- [ ] No "tracker" / "watch" / "digest" / "development"

### Build

- [ ] `pnpm tsc --noEmit` — no type errors
- [ ] `pnpm build` — successful

### Done-criteria from alignment-tasks §6

- [ ] Doc references core-design-philosophy.md as source
- [ ] No "daily / real-time / live / alert / dashboard" framing

---

## 8. Implementation Notes

### Component changes

| Component (path)                             | Status                  | Notes                                                    |
| -------------------------------------------- | ----------------------- | -------------------------------------------------------- |
| `src/app/(app)/share/[id]/page.tsx`          | **NEW** or **MODIFIED** | Composes header + brief body + conversion footer         |
| `src/components/share/SharedBriefHeader.tsx` | **NEW**                 | Shared-by line + title + Week-of stamp                   |
| `src/components/share/SharedBriefBody.tsx`   | **NEW**                 | Wraps Brief Page v2 components with anonymous-mode props |
| `src/components/share/ConversionFooter.tsx`  | **NEW**                 | Topic-tied CTA + cookie-augmented variant                |
| `src/app/api/og/[id]/route.tsx`              | **NEW** or **MODIFIED** | OG image generation via @vercel/og                       |

### Data needs

- Brief is fetched server-side via the share token / id
- Sharer name fetched from `users` table
- Share-creation date from `shares` table
- Cookie-based augmentation: read `anonymous_share_views` cookie (counter)

### Analytics

- `share_page_viewed` (brief_id, sharer_id, anonymous_view_count)
- `share_signup_clicked` (brief_id, source: 'footer' / 'header')
- `share_browse_clicked` (brief_id)
- `share_export_blocked_signup_shown` (brief_id)
- `share_ask_blocked_signup_shown` (brief_id)

---

## 9. Mobile Responsive Behavior

- Top-bar: logo left, sign-up CTA right; sign-in collapses to overflow menu on `<sm`
- Shared-by line + title: stack vertically
- CTAs in footer stack with `gap-3`, full-width buttons

---

## 10. Out of scope for v1

- Embedding share page as an iframe in third-party sites — v3.2
- Comments / reactions on shared briefs — v3.2 (out of v3.1 scope)
- Read tracking ("Sarah K. read this brief") — privacy concerns; v3.2 if explicitly opt-in
- Clone-this-brief CTA (for authenticated viewers) — exists in app navigation but not a share-page primary

---

## 11. Open questions

1. **OG image generation cost**: Generating fresh per-request adds latency. Cache aggressively (CDN) — invalidation only on content edit, which doesn't happen for delivered briefs.
2. **Sharer attribution privacy**: Always show "Shared by {Name}"? Some sharers may prefer anonymity. Sharer-controlled toggle in share-creation flow — v3.2.
3. **Topic-tied prefill on signup**: If brief topic is "EU Fintech Regulation", do we pre-fill the new user's first brief recipe with the same topic? Lifts activation, but may be unwanted (some sharers share for 1-time read, not permanent subscription).
