# UX/UI Design: Unimplemented Footer Link Pages

## Context

The landing page footer (designed in `docs/design/ux/landing-page-design.md`) links to 4 destinations. Two are implemented, three are not:

| Link | Route | Status |
|------|-------|--------|
| Explore Briefs | `/explore` | Implemented |
| Pricing | `/pricing` | Implemented |
| Privacy Policy | `/privacy` | **Not implemented — no page, no design doc** |
| Terms of Service | `/terms` | **Not implemented — no page, no design doc** |
| Contact | `/contact` | **Not implemented — referenced by Business tier CTA in PricingTable but no page** |

This document provides research-backed UX/UI visual design for all 3 missing pages.

---

## Research Foundation

All design decisions below are grounded in specific research. Key sources:

| Source | Finding | Applied To |
|--------|---------|------------|
| NN/g "Privacy Policies & Terms of Use: 5 Common Mistakes" | Lack of functional TOC with internal links is a top-5 legal page mistake; users look for specific sections, not reading end-to-end | Legal page TOC navigation |
| NN/g "Legibility, Readability, and Comprehension" | Content beyond ~600px to the right is rarely viewed in eye-tracking studies | Content max-width constraint |
| Baymard Institute + NN/g | 50–75 characters per line (580–720px at 16px) is optimal for reading comprehension | `max-w-prose` (~65ch) for legal body text |
| NN/g "Accordions on Desktop" | Flat sections + TOC outperform accordions for reference documents — accordions compromise discoverability | Flat sections, not collapsible |
| HubSpot (40,000 customers) | 3 fields → ~25% conversion; each additional field → -4.1% average | Contact form field count |
| CXL/Speero (354 participants) | Radio buttons completed 2.5s faster than dropdowns; wrong format → 15% conversion difference | Inquiry type as radio group |
| Unbounce 2025 | Phone number field causes ~5% conversion dip; specific CTA text ("Send message") converts 28% better than generic "Submit" | No phone field; specific CTA copy |
| Smashing Magazine + Pencil & Paper | In-page confirmation preferred over redirect — maintains context, feels faster, provides mental closure | Success state pattern |
| Stripe, Vercel, Intercom | Industry leaders use single-column + sidebar/inline TOC for legal pages | Layout pattern |

---

## Shared Patterns Across All 3 Pages

### Page Shell
All pages use the marketing layout (`MarketingHeader` + `Footer`), same as landing and pricing. They are public pages under `src/app/(marketing)/`.

### Structural Label Pattern
Every page opens with the same hierarchy (from `design-theme.md` §1, `core-design-philosophy.md` §7):

```
STRUCTURAL LABEL          ← text-xs font-semibold uppercase tracking-wider text-muted-foreground
Page Title                ← text-2xl font-bold tracking-tight text-foreground (desktop)
                            text-xl on mobile
Metadata line             ← text-sm text-muted-foreground
────────────────────────  ← border-b border-border mt-6 mb-8
```

### Container
```
max-w-3xl mx-auto px-4 py-12 sm:px-6
```
**Why `max-w-3xl` (768px):** Optimal line length of 50–75 characters at 16px body text. Matches digest page reading layout per `core-design-philosophy.md` §10: "Content width for reading: `max-w-3xl` (768px) for text-heavy pages."

### Anonymous Access
All pages fully visible without authentication per `core-design-philosophy.md` §8: "Anonymous users see 100% of content."

---

## Page 1: Privacy Policy (`/privacy`)

### Purpose
Legal compliance + trust signal. NN/g research confirms users look for specific information in legal docs, not reading end-to-end — navigation must support targeted scanning.

### Layout: Single-Column + Inline TOC

**Why inline TOC at top (not sidebar):**
- Stripe uses this pattern — proven at scale
- Sidebar TOC requires responsive collapse logic (Intercom converts to dropdown on mobile) — added complexity for a page with <10 sections
- Inline TOC at top works naturally on mobile without adaptation
- Our legal content is short enough (~8 sections) that an inline TOC provides sufficient navigation

```
┌──────────────────────────────────────────────────────────┐
│  [MarketingHeader]                                       │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  max-w-3xl mx-auto px-4 py-12 sm:px-6                   │
│                                                          │
│  PRIVACY POLICY                                          │
│  ↳ text-xs font-semibold uppercase tracking-wider        │
│    text-muted-foreground mb-2                            │
│                                                          │
│  Privacy Policy                                          │
│  ↳ text-2xl font-bold tracking-tight                     │
│                                                          │
│  Last updated: February 14, 2026                         │
│  ↳ text-sm text-muted-foreground mt-2                    │
│                                                          │
│  ───────────────────────────────────── border-b mt-6     │
│                                                          │
│  ┌────────────────────────────────────────────────┐      │
│  │  ON THIS PAGE                                  │      │
│  │  ↳ structural label                            │      │
│  │                                                │      │
│  │  1. Information We Collect                     │      │
│  │  2. How We Use Your Information                │      │
│  │  3. Data Sharing & Third Parties               │      │
│  │  4. Data Retention                             │      │
│  │  5. Your Rights                                │      │
│  │  6. Cookies & Tracking                         │      │
│  │  7. Security                                   │      │
│  │  8. Changes to This Policy                     │      │
│  │  9. Contact Us                                 │      │
│  │                                                │      │
│  │  ↳ bg-muted/50 rounded-md p-4 border           │      │
│  │    border-border/50                            │      │
│  │  ↳ links: text-sm text-accent                  │      │
│  │    hover:text-accent/80 leading-relaxed        │      │
│  │  ↳ numbered list: space-y-1.5                  │      │
│  └────────────────────────────────────────────────┘      │
│                                                          │
│  ── Section ──────────────────────────────────────       │
│                                                          │
│  1. Information We Collect                               │
│  ↳ text-lg font-semibold mt-10 mb-3 scroll-mt-20        │
│    (scroll-mt for anchor offset under sticky header)     │
│                                                          │
│  We collect information you provide directly...          │
│  ↳ text-base leading-relaxed text-foreground             │
│                                                          │
│  • Account data (email, name, password hash)             │
│  • Payment data (processed by Stripe — we never          │
│    store card numbers)                                   │
│  • Usage data (pages visited, features used)             │
│  ↳ ul list-disc pl-5 space-y-1 text-base                │
│    leading-relaxed                                       │
│                                                          │
│  [... remaining sections follow identical pattern ...]   │
│                                                          │
│  ───────────────────────────────────── border-b mt-10    │
│                                                          │
│  Questions about this policy?                            │
│  ↳ text-sm text-muted-foreground                         │
│  support@signalbrief.com                                 │
│  ↳ text-sm text-accent hover:underline                   │
│                                                          │
├──────────────────────────────────────────────────────────┤
│  [Footer]                                                │
└──────────────────────────────────────────────────────────┘
```

### Visual Specifications

| Element | Tailwind Classes | Rationale |
|---------|-----------------|-----------|
| Structural label | `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2` | From design-theme.md §1 — signals "this is a structural label, not content" (Tufte) |
| Page title | `text-2xl font-bold tracking-tight text-foreground` | design-theme.md typography scale — Page title role |
| Date | `text-sm text-muted-foreground mt-2` | design-theme.md — Metrics/labels role. Absolute date per core-design-philosophy.md §11 |
| Divider | `border-b border-border mt-6 mb-8` | Visual section break. `border-border` uses teal-tinted neutral |
| TOC container | `bg-muted/50 rounded-md p-4 border border-border/50 mb-8` | Matches "contained AI-generated insight block" pattern from core-design-philosophy.md §12 |
| TOC label | `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3` | Same structural label pattern — consistency |
| TOC links | `text-sm text-accent hover:text-accent/80 transition-colors` | `--accent` is the interactive/clickable color (design-theme.md §2) |
| Section heading | `text-lg font-semibold text-foreground mt-10 mb-3 scroll-mt-20` | design-theme.md — Section heading role. `scroll-mt-20` offsets for sticky header |
| Section heading `id` | `id="information-we-collect"` (kebab-case) | Enables anchor linking from TOC and external deep links |
| Body text | `text-base leading-relaxed text-foreground` | 16px base — NN/g recommends 14pt minimum for legal text. `leading-relaxed` (1.625) for long-form readability |
| Bullet lists | `ul list-disc pl-5 space-y-1 text-base leading-relaxed mt-3` | Standard list formatting. `space-y-1` provides breathing room between items |
| Inline emphasis | `font-semibold` (no color change) | Bold key terms for scannable anchors. No color — legal content should feel neutral |
| Contact section | `text-sm text-muted-foreground` with email as `text-accent hover:underline` | The "so what?" of legal pages — if someone read this far, they have a question |

### Body Text: Why `text-base` (16px) Not `text-sm` (14px)

Legal pages are the exception to our app-wide `text-sm` convention. NN/g recommends 14pt minimum for legal readability, and legal text demands sustained reading (not scanning). 16px at `leading-relaxed` (1.625 line-height) matches the Stripe/Vercel pattern for legal content. All other pages in the app continue using `text-sm` for body text.

### Plain Language Pattern

Per NN/g research, users felt policies with complex language were "hiding important information." Each section should open with a one-sentence plain-language summary in bold before the detailed legal text:

```
2. How We Use Your Information

**We use your data to deliver your briefs, improve the product,
and communicate with you. We never sell your data.**

In more detail, we process your information for the following
purposes: [legal detail follows...]
```

**Visual treatment:** The summary sentence uses `font-semibold` inline — not a separate styled block. This is how Stripe handles it: bold lead sentence, then regular-weight detail.

---

## Page 2: Terms of Service (`/terms`)

### Purpose
Legal compliance. Required for any SaaS with user accounts. Procurement teams verify this exists.

### Layout

**Identical structure to Privacy Policy.** Both pages share a single `LegalPageLayout` component (see Shared Component below). The only differences:

| Difference | Privacy Policy | Terms of Service |
|-----------|---------------|------------------|
| Structural label | `PRIVACY POLICY` | `TERMS OF SERVICE` |
| Page title | `Privacy Policy` | `Terms of Service` |
| Date metadata | `Last updated: [date]` | `Last updated: [date]` + `Effective date: [date]` |
| Sections | 9 sections (see above) | 11 sections (see below) |

**Why "Effective date" added:** Terms of Service have legal effective dates that may differ from when the page was last edited. This is standard legal convention (Stripe, Notion, Intercom all show effective dates on Terms).

### Terms-Specific Sections

```
ON THIS PAGE

1. Acceptance of Terms
2. Description of Service
3. Account Registration
4. Subscription & Billing
5. Free Tier & Usage Limits
6. Acceptable Use
7. Intellectual Property
8. Disclaimer of Warranties
9. Limitation of Liability
10. Termination
11. Governing Law
12. Changes to Terms
13. Contact Us
```

### Visual Specifications

All visual specs are identical to Privacy Policy — same TOC container, same section heading style, same body text, same spacing. This is intentional: **legal pages should feel like a cohesive set, not individually designed.** Stripe, Vercel, and Notion all use identical styling across their legal pages.

### Date Metadata

```
Last updated: February 14, 2026 · Effective: February 14, 2026
↳ text-sm text-muted-foreground mt-2
↳ dates separated by · (middle dot) on single line
```

### Shared Component: `LegalPageLayout`

Both pages use one wrapper component that handles:

```
Props:
  - structuralLabel: string       ("PRIVACY POLICY" | "TERMS OF SERVICE")
  - title: string                 ("Privacy Policy" | "Terms of Service")
  - lastUpdated: string           ("February 14, 2026")
  - effectiveDate?: string        (optional — only Terms uses this)
  - sections: { id, title }[]     (for TOC generation)
  - contactEmail: string          ("support@signalbrief.com")
  - children: ReactNode           (section content)
```

**Why a shared component:**
- Eliminates maintenance drift between legal pages
- NN/g: consistent styling across related pages builds trust
- Single place to update typography, spacing, or TOC behavior

---

## Page 3: Contact (`/contact`)

### Purpose
Sales inquiry + support routing. Referenced from Business tier CTA ("Contact Sales"). Unlike legal pages, this is a **conversion page** — it should feel warm and low-friction while maintaining executive-grade professionalism.

### Layout

```
┌──────────────────────────────────────────────────────────┐
│  [MarketingHeader]                                       │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  max-w-3xl mx-auto px-4 py-12 sm:px-6                   │
│                                                          │
│  CONTACT                                                 │
│  ↳ structural label                                      │
│                                                          │
│  Get in touch                                            │
│  ↳ text-2xl font-bold tracking-tight                     │
│                                                          │
│  Whether you're exploring a Business plan or have a      │
│  question about SignalBrief — we respond within one      │
│  business day.                                           │
│  ↳ text-sm text-muted-foreground leading-relaxed mt-2    │
│    max-w-lg                                              │
│                                                          │
│  ───────────────────────────────────── border-b mt-6     │
│                                                          │
│  ┌────────────────────────────────────────────────┐      │
│  │  Contact Form Card                             │      │
│  │  ↳ border border-border rounded-md bg-card     │      │
│  │    p-6 sm:p-8 mt-8                             │      │
│  │                                                │      │
│  │  Name *                                        │      │
│  │  ┌──────────────────────────────────────┐      │      │
│  │  │                                      │      │      │
│  │  └──────────────────────────────────────┘      │      │
│  │  ↳ Input, w-full                               │      │
│  │  ↳ gap between fields: space-y-5               │      │
│  │                                                │      │
│  │  Work email *                                  │      │
│  │  ┌──────────────────────────────────────┐      │      │
│  │  │                                      │      │      │
│  │  └──────────────────────────────────────┘      │      │
│  │  ↳ Input type="email", w-full                  │      │
│  │                                                │      │
│  │  Company                                       │      │
│  │  ┌──────────────────────────────────────┐      │      │
│  │  │                                      │      │      │
│  │  └──────────────────────────────────────┘      │      │
│  │  ↳ Input, w-full, optional (no asterisk)       │      │
│  │                                                │      │
│  │  INQUIRY TYPE                                  │      │
│  │  ↳ structural label, mt-6 mb-3                 │      │
│  │                                                │      │
│  │  ◉ Business plan inquiry                       │      │
│  │  ○ General question                            │      │
│  │  ○ Feature request                             │      │
│  │  ○ Other                                       │      │
│  │  ↳ RadioGroup, space-y-2.5                     │      │
│  │  ↳ each: flex items-center gap-2.5             │      │
│  │    label text-sm text-foreground                │      │
│  │                                                │      │
│  │  Message *                                     │      │
│  │  ┌──────────────────────────────────────┐      │      │
│  │  │                                      │      │      │
│  │  │                                      │      │      │
│  │  │                                      │      │      │
│  │  └──────────────────────────────────────┘      │      │
│  │  ↳ Textarea, w-full, rows={4}                  │      │
│  │    resize-none                                 │      │
│  │                                                │      │
│  │  ┌──────────────────────────────────────┐      │      │
│  │  │        Send message                  │      │      │
│  │  └──────────────────────────────────────┘      │      │
│  │  ↳ Button size="lg"                            │      │
│  │    w-full sm:w-auto                            │      │
│  │    mt-6                                        │      │
│  │                                                │      │
│  └────────────────────────────────────────────────┘      │
│                                                          │
│  ───────────────────────────────────── border-b mt-10    │
│                                                          │
│  Or email us directly                                    │
│  ↳ text-sm text-muted-foreground mt-6                    │
│  support@signalbrief.com                                 │
│  ↳ text-sm text-accent hover:underline                   │
│                                                          │
├──────────────────────────────────────────────────────────┤
│  [Footer]                                                │
└──────────────────────────────────────────────────────────┘
```

### Visual Specifications

| Element | Tailwind Classes | Rationale |
|---------|-----------------|-----------|
| Page subtitle | `text-sm text-muted-foreground leading-relaxed mt-2 max-w-lg` | Sets response-time expectation upfront — reduces anxiety (Smashing Magazine UX research) |
| Form card | `border border-border rounded-md bg-card p-6 sm:p-8 mt-8` | Card container creates clear "action zone" — matches shadcn/ui Card conventions from design-theme.md §5 |
| Field spacing | `space-y-5` between field groups | 20px vertical rhythm — enough breathing room without feeling sparse (design-theme.md §7: `gap-4` to `gap-6` range) |
| Labels | `text-sm font-medium text-foreground mb-1.5` | Matches existing form pattern from `ProfileSection.tsx`. Required fields marked with `*` after label text |
| Required indicator | `text-destructive ml-0.5` on `*` | Standard convention — red asterisk. Placed after label, not before (Baymard) |
| Inputs | Existing `Input` component, `w-full` | Reuse `src/components/ui/input.tsx`. Full width within card — HubSpot research shows full-width inputs reduce friction |
| Inquiry structural label | `text-xs font-semibold uppercase tracking-wider text-muted-foreground mt-6 mb-3` | Same structural label as page headers — internal consistency |
| Radio items | `flex items-center gap-2.5`, label: `text-sm text-foreground cursor-pointer` | CXL research: radio buttons 2.5s faster than dropdowns. 4 options is within the ≤5 threshold for visible radio buttons |
| Radio dot | `size-4 rounded-full border-2 border-input` checked: `border-accent` with inner fill | Standard radio visual. `border-input` matches form borders |
| Textarea | `w-full rows={4} resize-none` | 4 rows provides sufficient space without scrolling. `resize-none` prevents layout shift |
| CTA button | `Button size="lg" w-full sm:w-auto mt-6` | `size="lg"` = 44px height → meets WCAG 2.5.5 touch target. Full width on mobile, auto on desktop (design-theme.md §3). "Send message" not "Submit" — Unbounce: specific CTA text converts 28% better |
| Loading state | `Button disabled` with `Loader2 animate-spin mr-2` + text changes to "Sending..." | design-theme.md §3 loading state pattern |
| Direct email fallback | `text-sm text-muted-foreground` + `text-accent hover:underline` | Escape hatch for executives who prefer email over forms. Below a divider to separate from primary path |

### Form Design Decisions

**4 fields + radio group (not more, not fewer):**
- HubSpot's 40,000-customer study: 3 fields → ~25% conversion, each additional → -4.1%
- But Venture Harbour found removing too many fields can drop conversion by 14.23% — some fields signal seriousness
- 4 fields + radio group is the B2B sweet spot (Forrester 2024): Name, Email, Company (optional), Message + Inquiry Type
- **No phone number** — Unbounce: phone field causes ~5% conversion dip

**Radio buttons for inquiry type (not dropdown):**
- CXL/Speero original research (354 participants): radio buttons completed 2.5s faster
- MECLABS: wrong format → 15% conversion difference
- 4 options is well within the ≤5 threshold where radio buttons outperform dropdowns
- All options visible at once → lower cognitive load

**"Company" field optional (no asterisk):**
- Reduces friction for individuals/SMB owners who may not have a company name
- Can be inferred from work email domain later
- Signals "we're not qualifying you before talking to you" — trust signal for executives

### Pre-Selection from URL Parameters

When arriving from Business tier CTA, the URL includes `?type=business`:
- "Business plan inquiry" radio option is pre-selected
- Follows Fogg Behavior Model: reducing user effort increases completion
- Stripe and Intercom use URL routing to pre-fill inquiry context

No other URL params are supported — keep it simple.

### Success State

On successful submission, the form card content fades out and is replaced in-place:

```
┌────────────────────────────────────────────────┐
│                                                │
│        ✓                                       │
│        ↳ size-10 rounded-full bg-status-       │
│          healthy/10 flex items-center           │
│          justify-center mx-auto                │
│          inner icon: Check, size-5,            │
│          text-status-healthy                   │
│                                                │
│        Message sent                            │
│        ↳ text-lg font-semibold text-center     │
│          mt-4                                  │
│                                                │
│        We'll respond within one business day.  │
│        Check your inbox at jane@acme.com.      │
│        ↳ text-sm text-muted-foreground         │
│          text-center mt-2 leading-relaxed      │
│                                                │
│        [← Back to home]                        │
│        ↳ Button variant="outline" mt-6         │
│          mx-auto                               │
│                                                │
└────────────────────────────────────────────────┘
```

**Why in-page confirmation (not redirect):**
- Smashing Magazine + Pencil & Paper research: in-page confirmation maintains context, feels faster, provides mental closure
- Redirects are appropriate only when the next step is a separate flow
- Shows the submitted email back to the user → confirms correct address
- `text-status-healthy` (green) for the checkmark — semantic color for success per design-theme.md §6

**Transition:** Card content crossfades with `transition-opacity duration-200 ease-out` per design-theme.md §8: no animation >200ms for interactive elements.

### Validation

- Client-side HTML5 validation: `required`, `type="email"`
- No custom validation UI beyond browser defaults for MVP — avoids over-engineering
- Server-side validation returns errors as `Alert variant="destructive"` above the form card

### Error State

If submission fails, an alert appears above the form (form content remains intact so user doesn't lose their input):

```
┌────────────────────────────────────────────────┐
│  ⚠ Something went wrong                       │
│  Please try again or email us directly at      │
│  support@signalbrief.com.                      │
│  ↳ Alert variant="destructive" mb-4            │
└────────────────────────────────────────────────┘
```

---

## Footer Update

Add Contact to the footer. Updated structure from 2 columns to 3:

```
[Logo]          [Product]          [Company]
SignalBrief     Explore Briefs     Contact
                Pricing            Privacy Policy
                                   Terms of Service

© 2026 SignalBrief. All rights reserved.
```

**Column rename:** "Legal" → "Company" — groups Contact with legal pages. This is standard B2B SaaS convention (Stripe, Linear, Vercel all use "Company" or "About" as the column header for legal + contact links).

### Footer Visual Specs

| Element | Tailwind Classes |
|---------|-----------------|
| Container | `border-t border-border py-12` |
| Inner | `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8` |
| Grid | `grid grid-cols-1 sm:grid-cols-3 gap-8` |
| Column headers | `text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3` |
| Links | `text-sm text-muted-foreground hover:text-foreground transition-colors` |
| Link spacing | `space-y-2` within each column |
| Logo/brand | `text-base font-semibold text-foreground` |
| Copyright | `text-xs text-muted-foreground mt-8 pt-8 border-t border-border/50` |

---

## Mobile Responsiveness

| Element | Desktop (≥640px) | Mobile (<640px) |
|---------|-----------------|-----------------|
| Page container | `max-w-3xl mx-auto px-6` | `px-4` full width |
| Form card padding | `p-8` | `p-6` |
| CTA button | `w-auto` (intrinsic width) | `w-full` (full width) |
| Footer columns | 3-col grid | Stack vertically |
| TOC container | Same | Same (inline TOC works naturally on mobile — Stripe pattern) |
| Radio group | Same | Same (radio buttons are inherently mobile-friendly) |

---

## New shadcn/ui Components Needed

The codebase is missing two components used by the Contact form:

| Component | Source | Used For |
|-----------|--------|----------|
| `Textarea` | `npx shadcn@latest add textarea` | Message field |
| `RadioGroup` | `npx shadcn@latest add radio-group` | Inquiry type selector |

Both are standard shadcn/ui components — no custom styling needed beyond what ships with them.

---

## Files Summary

### New files

| File | Purpose |
|------|---------|
| `src/components/marketing/LegalPageLayout.tsx` | Shared layout for Privacy + Terms (structural label, title, dates, TOC, contact footer) |
| `src/components/marketing/Footer.tsx` | Marketing site footer (3-column grid) |
| `src/app/(marketing)/privacy/page.tsx` | Privacy Policy content |
| `src/app/(marketing)/terms/page.tsx` | Terms of Service content |
| `src/app/(marketing)/contact/page.tsx` | Contact form page |
| `src/components/ui/textarea.tsx` | shadcn/ui Textarea component |
| `src/components/ui/radio-group.tsx` | shadcn/ui RadioGroup component |

### Design doc to create

| File | Purpose |
|------|---------|
| `docs/design/ux/marketing-pages-design.md` | This design, persisted as a design doc alongside the existing page designs |

---

## Verification

- All 3 pages follow single-column reading layout (`max-w-3xl`) per core-design-philosophy.md §5 and §10
- Typography uses design-theme.md scale: structural labels, section headings, body text, metadata
- Semantic colors from design-theme.md: `--accent` for links, `--status-healthy` for success, `--destructive` for errors
- Anonymous access: all pages fully visible without authentication
- Mobile responsive: form stacks naturally, TOC works inline, footer columns collapse
- Legal pages use `text-base` (16px) body text per NN/g recommendation; rest of app stays `text-sm`
- Contact form: 4 fields + radio group within HubSpot's optimal 3-5 range
- All design decisions traced to specific research sources
