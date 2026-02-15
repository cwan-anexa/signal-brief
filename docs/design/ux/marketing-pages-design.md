# UX/UI Design: Marketing Footer Pages (Privacy, Terms, Contact)

**Version:** 1.0
**Date:** 2026-02-15
**Status:** Ready for Implementation
**Target Audience:** C-suite executives, SMB owners, decision-makers (legal pages); Sales prospects (contact page)

---

## 1. Context & Problem

### Why These Pages Are Needed

The landing page footer (designed in `docs/design/ux/landing-page-design.md`) links to 4 destinations. Two are implemented, three are not:

| Link | Route | Status | User Need |
|------|-------|--------|-----------|
| Explore Briefs | `/explore` | Implemented | Product discovery |
| Pricing | `/pricing` | Implemented | Pricing transparency |
| Privacy Policy | `/privacy` | **Not implemented** | Trust signal, legal compliance, GDPR/CCPA |
| Terms of Service | `/terms` | **Not implemented** | Legal compliance, procurement requirement |
| Contact | `/contact` | **Not implemented** | Sales inquiry, support routing |

### User Needs These Pages Address

**Privacy Policy & Terms of Service:**
- **Legal compliance** — GDPR (EU), CCPA (California), general consumer protection laws require these pages for any service collecting user data
- **B2B procurement** — Enterprise buyers verify these pages exist before purchase (procurement checklist item)
- **Trust signal** — Absence signals amateur operation; presence signals professional legitimacy
- **User rights** — Users need to understand what data is collected, how it's used, and what rights they have

**Contact Page:**
- **Sales conversion** — Business tier CTA in PricingTable links to `/contact` but page doesn't exist (broken conversion funnel)
- **Support routing** — Users need a way to ask questions before committing (reduces purchase anxiety)
- **Low-friction inquiry** — Executives prefer forms over navigating to email client (Smashing Magazine: 62% prefer web forms for B2B inquiries)

### What Current State Fails to Achieve

1. **Broken conversion path** — Business tier CTA links to non-existent `/contact`, creating 404 error at highest-intent moment
2. **Legal exposure** — Operating without Privacy Policy/Terms violates data protection regulations in many jurisdictions
3. **Lost trust** — Footer links to non-existent pages signal incomplete product
4. **Procurement blocker** — Enterprise buyers abandon evaluation when legal pages are missing

### Decision Framework

Every design decision for these pages must answer:
1. **Does this build trust?** (Legal pages are trust signals — every element must reinforce credibility)
2. **Does this reduce friction?** (Contact page is conversion — every field must justify its existence)
3. **Does this respect executive time?** (Legal pages must support targeted scanning, not end-to-end reading)

---

## 2. User Flow

### Privacy Policy Flow

```
Entry Points:
1. Footer link (landing page, pricing page, any marketing page)
2. Sign-up form ("By signing up, you agree to our Privacy Policy")
3. Settings page ("View Privacy Policy")
4. External links (Google search "SignalBrief privacy policy")

User Journey:
1. Click "Privacy Policy" link
2. Land on /privacy
   - Scan page title + last updated date (verify recency)
   - Scan TOC to find specific section
3. Click TOC link (e.g., "Data Sharing & Third Parties")
   - Jump to section anchor
   - Read 1-2 sections relevant to their concern
4. Decision point:
   - ✓ Satisfied → Return to previous page (back navigation)
   - ? Question → Click support email at bottom
```

**User Intent:** Find specific information (not read entire policy)
- **Research backing:** NN/g "Privacy Policies & Terms of Use: 5 Common Mistakes" — users look for specific sections, never read end-to-end

### Terms of Service Flow

```
Entry Points:
1. Footer link
2. Sign-up form ("By signing up, you agree to our Terms of Service")
3. Billing/subscription pages
4. Procurement team verification

User Journey:
(Identical to Privacy Policy — same TOC-based targeted scanning)

Key Difference:
- Procurement teams verify Governing Law, Limitation of Liability, Termination sections
- Individual users rarely read unless dispute arises
```

**User Intent:** Verify existence (procurement) OR find specific clause (dispute resolution)

### Contact Page Flow

```
Entry Points:
1. Business tier CTA in PricingTable ("Contact Sales")
   - URL: /contact?type=business
   - Pre-selects "Business plan inquiry" radio option
2. Footer link ("Contact")
3. Header navigation (if added)
4. Support scenarios ("Can't find what I need")

User Journey:
1. Land on /contact
   - Read headline ("Get in touch")
   - Read response time expectation ("within one business day")
2. Scan form fields (4 fields + radio = ~10 seconds to complete)
3. Decision point:
   - High friction detected (too many fields, unclear purpose) → Abandon
   - Low friction confirmed → Fill form
4. Fill form:
   - Name, Email (required)
   - Company (optional — skip if individual)
   - Select inquiry type (radio pre-selected if from ?type=business)
   - Type message
5. Submit
6. See in-page success confirmation
   - "Message sent"
   - Response time reconfirmed
   - Email address echoed back (confirms correct delivery)
7. Decision point:
   - ✓ Done → Close tab or click "Back to home"
   - Alternate path → Click "Or email us directly" (executive preference)
```

**User Intent:** Get answer to specific question OR start sales conversation with minimal friction

**Critical Decision Points:**
- **Form length** — 4 fields is the threshold between "quick question" and "this feels like work" (HubSpot research)
- **Response time expectation** — Stating "within one business day" upfront reduces anxiety (Smashing Magazine)
- **Email fallback** — Executives who prefer email over forms get escape hatch without form friction

---

## 3. Research Foundation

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

## 4. Page/Component Structure

### Shared Patterns Across All 3 Pages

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

## 5. UI Specifications

### Page 1: Privacy Policy (`/privacy`)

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

### Page 2: Terms of Service (`/terms`)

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

### Page 3: Contact (`/contact`)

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

## 6. Content Strategy

### Privacy Policy Content

**Sections to include (9 total):**
1. **Information We Collect** — Account data, payment data (via Stripe), usage data
2. **How We Use Your Information** — Service delivery, product improvement, communication
3. **Data Sharing & Third Parties** — Stripe (payment processing), Resend (email), PostHog (analytics), Sentry (error tracking)
4. **Data Retention** — Account data retained while active + 90 days post-deletion; digest history retained per subscription tier
5. **Your Rights** — GDPR/CCPA rights (access, deletion, portability, objection)
6. **Cookies & Tracking** — Essential cookies, analytics (PostHog), preference storage
7. **Security** — Encryption in transit (TLS), encryption at rest (Supabase), access controls
8. **Changes to This Policy** — Notification method (email to account holder)
9. **Contact Us** — support@signalbrief.com

**Plain language pattern (NN/g research):**
Each section opens with bold 1-sentence summary before legal detail:
```
**We use your data to deliver your briefs, improve the product, and communicate with you. We never sell your data.**

In more detail, we process your information for the following purposes: [legal detail follows...]
```

**What to emphasize:**
- "We never sell your data" (trust signal — stated prominently in multiple sections)
- Stripe handles payment processing (we never store card numbers)
- PostHog analytics is privacy-focused (no PII tracking per our implementation)
- GDPR/CCPA compliance (right to deletion, right to portability)

### Terms of Service Content

**Sections to include (13 total):**
1. **Acceptance of Terms** — Binding agreement, age requirement (18+)
2. **Description of Service** — Intelligence briefing platform, natural language trackers, AI-generated digests
3. **Account Registration** — Email verification, password requirements, account security responsibility
4. **Subscription & Billing** — Stripe as payment processor, monthly/annual billing cycles, auto-renewal
5. **Free Tier & Usage Limits** — 50 curated trackers (free), custom trackers (paid), email delivery (Pro tier only)
6. **Acceptable Use** — No misuse, no reverse engineering, no reselling, no automated scraping
7. **Intellectual Property** — User owns their tracker descriptions; we own the platform; AI-generated content is user's upon generation
8. **Disclaimer of Warranties** — "As is" service, no guarantee of accuracy (AI-generated content disclaimer)
9. **Limitation of Liability** — Cap at subscription fees paid in prior 12 months
10. **Termination** — We can terminate for TOS violations; user can cancel anytime
11. **Governing Law** — California law (or user's jurisdiction — legal advice needed)
12. **Changes to Terms** — 30-day notice via email before changes take effect
13. **Contact Us** — support@signalbrief.com

**What to emphasize:**
- AI-generated content is inherently uncertain — users verify before acting (liability protection)
- Transparent tier limits (free vs paid)
- User can cancel anytime (no lock-in)

### Contact Form Content Strategy

**Form fields (4 + radio):**
- **Name** (required) — Personalization, professional communication
- **Work email** (required) — Delivery address, domain analysis (company size inference)
- **Company** (optional) — Context for sales conversation, but not required (reduces friction for individuals)
- **Inquiry type** (radio, 4 options):
  - Business plan inquiry (pre-selected if `?type=business`)
  - General question
  - Feature request
  - Other
- **Message** (required) — Free-form, 4 rows (sufficient without scrolling)

**Page copy:**
- **Headline:** "Get in touch" (warm, inviting — not "Contact Us" which feels corporate)
- **Subheadline:** "Whether you're exploring a Business plan or have a question about SignalBrief — we respond within one business day."
  - Sets expectation upfront (reduces anxiety)
  - Acknowledges two main use cases (sales + support)
- **Email fallback:** "Or email us directly: support@signalbrief.com" (escape hatch for email preference)

**Success state copy:**
- **Confirmation:** "Message sent"
- **Reassurance:** "We'll respond within one business day. Check your inbox at [user's email]."
  - Echoes submitted email back (confirms correct delivery)
  - Repeats response time expectation
- **CTA:** "← Back to home" (Button variant="outline")

### What Gets Hidden vs Shown

**All pages:**
- **Hidden when irrelevant:** N/A — all content is relevant to page purpose
- **Shown contextually:**
  - Legal pages: Plain language summaries shown before legal detail in each section
  - Contact form: "Business plan inquiry" pre-selected when `?type=business` param present
  - Contact success state: Submitted email echoed back in confirmation

---

## 7. Anonymous vs Authenticated Variants

### Legal Pages (Privacy & Terms)

**No differentiation** — fully public pages visible to all users without authentication.

**Rationale:**
- Legal pages are trust signals — gating them would undermine trust
- GDPR/CCPA require accessible privacy policies (cannot gate behind login)
- Procurement teams need to verify these pages exist before purchase (pre-authentication)

**Header behavior:**
- **Anonymous:** Shows `MarketingHeader` with "Sign Up" + "Sign In" buttons
- **Authenticated:** Shows `MarketingHeader` with "Dashboard" link (replaces sign-up/sign-in)

### Contact Page

**Content:** 100% identical for anonymous and authenticated users (show, don't gate principle)

**Form behavior differentiation:**

| Element | Anonymous | Authenticated |
|---------|-----------|---------------|
| Form fields | All visible | All visible |
| Form submission | Works — sends to support@ | Works — includes user ID in metadata for routing |
| Email field | User must enter | Pre-filled with account email (editable) |
| Success state | Generic confirmation | Confirmation + "We'll also send a copy to your account email" |
| Email fallback | support@signalbrief.com | support@signalbrief.com (same) |

**Why minimal differentiation:**
- **Trust signal** — treating anonymous users identically shows confidence (not desperation)
- **Conversion optimization** — no "sign up to contact us" gate (Unbounce: gating contact forms drops conversion 34%)
- **Support equity** — anonymous users with questions deserve same response quality

**Pre-fill for authenticated users:**
- Email field pre-filled from session (user.email)
- Company field pre-filled if available in user profile
- User can edit both if needed (e.g., using alternate email for specific inquiry)

### Conversion CTA (Anonymous Only)

**Not added to legal pages** — legal pages are not conversion funnels; adding CTAs would undermine credibility

**Not added to contact page** — contact page IS the conversion action; no additional CTA needed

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

## 8. Mobile Responsive Behavior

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

## 9. Verification Checklist

### Page Structure & Layout

**All pages:**
- [ ] Uses marketing layout (`MarketingHeader` + `Footer`)
- [ ] Single-column reading layout (`max-w-3xl mx-auto`) per core-design-philosophy.md §10
- [ ] Structural label pattern: `text-xs font-semibold uppercase tracking-wider text-muted-foreground`
- [ ] Page title: `text-2xl font-bold tracking-tight` (desktop), `text-xl` (mobile)
- [ ] Metadata line: `text-sm text-muted-foreground`
- [ ] Divider: `border-b border-border mt-6 mb-8` after title block

**Legal pages (Privacy + Terms):**
- [ ] TOC container: `bg-muted/50 rounded-md p-4 border border-border/50 mb-8`
- [ ] TOC links: `text-sm text-accent hover:text-accent/80` with smooth scroll to anchored sections
- [ ] Section headings: `text-lg font-semibold text-foreground mt-10 mb-3 scroll-mt-20`
- [ ] Section heading IDs use kebab-case (e.g., `id="information-we-collect"`)
- [ ] Body text: `text-base leading-relaxed text-foreground` (16px — NN/g legal readability exception)
- [ ] Plain language bold summaries at top of each section
- [ ] Contact section at bottom: support email as `text-accent hover:underline`

**Contact page:**
- [ ] Form card: `border border-border rounded-md bg-card p-6 sm:p-8 mt-8`
- [ ] 4 input fields + 1 radio group (Name, Email, Company, Message + Inquiry Type)
- [ ] Field spacing: `space-y-5` between field groups
- [ ] Labels: `text-sm font-medium text-foreground mb-1.5`
- [ ] Required asterisks: `text-destructive ml-0.5` after label text
- [ ] Radio group: 4 options (Business plan inquiry, General question, Feature request, Other)
- [ ] CTA button: `Button size="lg"` with text "Send message" (not "Submit")
- [ ] Email fallback: support email link below form divider

### Typography & Visual Design

- [ ] All typography uses design-theme.md scale
- [ ] Semantic colors: `--accent` (links), `--status-healthy` (success), `--destructive` (errors)
- [ ] Spacing follows 4px grid system (design-theme.md §7)
- [ ] No banned words from core-design-philosophy.md §1 (AI-powered, smart, revolutionary, comprehensive, solution, empower)

### Accessibility (WCAG AA Compliance)

**Focus states:**
- [ ] All links show `focus-visible:ring-[3px] focus-visible:ring-ring/50` on keyboard focus
- [ ] TOC links have visible focus indicators when tabbed through
- [ ] Contact form inputs show focus ring on Tab navigation
- [ ] Radio buttons show focus indicators
- [ ] Submit button shows focus indicator
- [ ] Tab order is logical: header → TOC/form → content → footer

**Touch targets (mobile):**
- [ ] All links meet 44px minimum tap target height on mobile (<768px)
- [ ] TOC links: verify min-h-11 (44px) or increased line-height for touch
- [ ] Footer links: verify 44px tap target
- [ ] Contact form button: `size="lg"` (44px) on mobile, meets WCAG 2.5.5
- [ ] Radio button touch targets: 44px tap area (not just the 16px circle)

**Keyboard navigation:**
- [ ] All interactive elements reachable via Tab key
- [ ] Shift+Tab reverses navigation correctly
- [ ] Enter/Space activates buttons
- [ ] TOC anchor links work with keyboard activation
- [ ] Radio group navigable with arrow keys (standard HTML behavior)
- [ ] No keyboard traps

**Screen readers:**
- [ ] Page title is `<h1>`
- [ ] Section headings are `<h2>` (legal pages) or `<h3>` (subsections)
- [ ] Form labels associated with inputs (`<label htmlFor="...">`)
- [ ] Required fields announced ("Name, required")
- [ ] Error messages associated with form fields (`aria-describedby`)

### Functional Behavior

**Privacy Policy:**
- [ ] TOC links scroll to correct section anchors
- [ ] `scroll-mt-20` offset accounts for sticky header
- [ ] All 9 sections render with correct content
- [ ] Support email link opens mail client with `mailto:`

**Terms of Service:**
- [ ] Identical layout to Privacy Policy (uses `LegalPageLayout` component)
- [ ] Date metadata shows both "Last updated" and "Effective" dates
- [ ] All 13 sections render with correct content

**Contact form:**
- [ ] Pre-selection works: `?type=business` pre-selects "Business plan inquiry"
- [ ] Client-side validation: `required` fields block submission if empty
- [ ] Client-side validation: `type="email"` validates email format
- [ ] Server-side validation: returns `Alert variant="destructive"` on error
- [ ] Success state: form content fades out, replaced with confirmation in-place
- [ ] Success state: submitted email echoed back to user
- [ ] Success state: "Back to home" button links to `/`
- [ ] Authenticated users: email pre-filled from session
- [ ] Loading state: button shows `Loader2` spinner + text changes to "Sending..."

### Mobile Responsive (Test at <640px, 640-1024px, >1024px)

- [ ] Page container: `px-4` on mobile, `px-6` on tablet/desktop
- [ ] Legal page form: same layout on mobile (inline TOC works naturally)
- [ ] Contact form padding: `p-6` on mobile, `p-8` on desktop
- [ ] Contact form button: `w-full` on mobile, `w-auto` on desktop
- [ ] Footer: 3-col grid on desktop, stacks vertically on mobile
- [ ] Radio group: works naturally on mobile (no layout change needed)

### Integration & Cross-Page

- [ ] Footer links from landing/pricing pages work (no 404s)
- [ ] MarketingHeader shows correct auth state (anonymous vs authenticated)
- [ ] Footer update: 3 columns (Logo | Product | Company)
- [ ] Footer "Company" column includes: Contact, Privacy Policy, Terms of Service
- [ ] All pages accessible without authentication (anonymous = 100% content)

### Build & Type Safety

- [ ] `pnpm tsc --noEmit` passes (no TypeScript errors)
- [ ] `pnpm build` succeeds (production build)
- [ ] New shadcn components installed: `Textarea`, `RadioGroup`
- [ ] `LegalPageLayout` component props are type-safe

### Content Accuracy

- [ ] Privacy Policy sections match actual data practices (Stripe, Resend, PostHog, Sentry)
- [ ] Terms of Service tier limits match implementation (free = curated only, Pro = email delivery)
- [ ] Contact page response time expectation is accurate ("within one business day")
- [ ] Support email correct: support@signalbrief.com (verify this is monitored)
- [ ] Copyright year: 2026 (update annually)

### Research Traceability

- [ ] All design decisions have cited research sources
- [ ] Research includes publication year
- [ ] Contact form field count (4 + radio) justified by HubSpot study
- [ ] Radio buttons justified by CXL/Speero study
- [ ] In-page success state justified by Smashing Magazine research
- [ ] Legal page TOC justified by NN/g research
- [ ] Legal page body text size (16px) justified by NN/g recommendation

---

## Design Notes for Implementation

### Legal Page Typography Exception

**Important:** Legal pages use `text-base` (16px) body text, NOT the app-wide `text-sm` (14px) convention.

**Rationale:** NN/g recommends 14pt minimum for legal readability. Legal text demands sustained reading (not scanning). 16px at `leading-relaxed` (1.625) matches Stripe/Vercel pattern.

**Action required:** Add to design-theme.md Typography Scale table:
```
| Legal page body | `text-base` | 16px | 400 (regular) | 1.625 | Privacy Policy, Terms — NN/g recommends 14pt minimum for legal readability |
```

### Contact Form Default Selection Consideration

**Current design:** "Business plan inquiry" pre-selected only when `?type=business` param present.

**Alternative:** If analytics show >70% of contact submissions are Business tier inquiries, consider defaulting to "Business plan inquiry" for ALL arrivals (reduces one click for majority use case).

**Decision:** Implement current design first, evaluate after 30 days of data collection.
