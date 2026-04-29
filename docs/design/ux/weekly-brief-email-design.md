# Weekly Brief Email Design v1: Workflow-Anchored Delivery

**Replaces:** [`daily-brief-email-design.md`](./daily-brief-email-design.md) (retired with v3.1 cadence model)
**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.9
**Date:** 2026-04-22
**Priority:** P0 (launch-blocking — daily-cron retirement is engineering-tied)

---

## Context

The previous email doc (`daily-brief-email-design.md`) is structurally tied to a daily cadence: filename, copy, subject lines, frequency framing. Everything about it must change to match the v3.1 weekly artifact model.

This is not a copy edit — it's a rename + rewrite. The underlying engineering (`daily-cron.ts` → `weekly-cron.ts`) ships with this doc.

---

## Why a fresh doc, not an iteration

The daily doc was correct for its cadence. Re-iterating it would force the reader to mentally subtract every "daily" reference. A clean rewrite anchored on the weekly cadence + artifact framing is faster to ship and easier to verify.

---

## 1. Email Anatomy

```
┌─────────────────────────────────────────────────────────────────┐
│ FROM:    SignalBrief <briefs@signalbrief.com>                  │
│ SUBJECT: Your weekly brief: EU Fintech Regulation              │
│           — Week of April 22, 2026                              │
│ PREHEAD: MiCA enforcement update reshapes the licensing land… │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│ [SignalBrief logo / wordmark]                                  │
│                                                                  │
│ Week of April 22, 2026 · Delivered Monday 6:00 AM             │
│ ─────────────────────────────────────────────────────────       │
│                                                                  │
│ # EU Fintech Regulation                                         │
│                                                                  │
│ This week — MiCA enforcement is operational.                   │
│                                                                  │
│ ━━━ HIGH IMPACT ━━━                                             │
│                                                                  │
│ ## Three EU national regulators issue first MiCA licenses     │
│                                                                  │
│ The licensing wave signals MiCA's enforcement framework is     │
│ operational. Compliant firms can now scale across the bloc    │
│ — incumbents should accelerate license-application sequencing.│
│                                                                  │
│ → ACTION: Compliance teams should map exposure across the     │
│ three regulator jurisdictions and prioritize sequencing.      │
│                                                                  │
│ [Read full signal in browser]                                   │
│                                                                  │
│ ─────────────────────────────────────                           │
│                                                                  │
│ ## Klarna files for IPO at $30B valuation                     │
│                                                                  │
│ A Klarna IPO at this size establishes the lower bound for     │
│ public-market BNPL valuations…                                 │
│                                                                  │
│ → ACTION: Late-stage BNPL competitors should prepare          │
│ counter-positioning for the comparable-set narrative.          │
│                                                                  │
│ [Read full signal in browser]                                   │
│                                                                  │
│ ━━━ UPDATES (3) ━━━                                             │
│                                                                  │
│ • ECB stablecoin position paper draft published                │
│ • UK FCA reviews crypto custody framework                      │
│ • Swiss FINMA issues new MiCA-equivalent guidance              │
│                                                                  │
│ [Read full brief in browser →]                                  │
│                                                                  │
│ ─────────────────────────────────────                           │
│                                                                  │
│ Your next brief arrives Monday, April 29.                      │
│                                                                  │
│ [Export as PDF]   [Manage briefs]                              │
│                                                                  │
│ ─────────────────────────────────────                           │
│                                                                  │
│ Sent by SignalBrief · You're receiving this because you set    │
│ up "EU Fintech Regulation" as a weekly brief.                  │
│ [Edit delivery] · [Pause] · [Unsubscribe]                       │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Header Spec

### 2.1 From / Subject / Preheader

| Field     | Pattern                                             | Example                                                                     |
| --------- | --------------------------------------------------- | --------------------------------------------------------------------------- |
| FROM      | `SignalBrief <briefs@signalbrief.com>`              | (constant)                                                                  |
| SUBJECT   | `Your weekly brief: {Brief title} — Week of {Date}` | "Your weekly brief: EU Fintech Regulation — Week of April 22, 2026"         |
| PREHEADER | `{1-line significance from top signal}`             | "MiCA enforcement update reshapes the licensing landscape across the bloc." |

**Subject line discipline:**

- Always "Your weekly brief:" prefix (consistent inbox-stack scanning)
- Brief title verbatim (truncate at 60 chars if needed)
- "Week of {Date}" suffix anchors the artifact
- No "[NEW]" / "🔥" / "important" decorations

**Preheader discipline:**

- Always 1 line, 80-110 char target
- Sourced from top signal's `significance` (the first HIGH IMPACT signal's BLUF)
- No template language ("Here's your brief…") — substantive content only

### 2.2 In-email header block

```
[SignalBrief logo]

Week of April 22, 2026 · Delivered Monday 6:00 AM
─────────────────────────────────────
```

- Logo: 32-40px height SignalBrief wordmark (PNG, light + dark variants)
- Timestamp line: `text-sm text-muted-foreground` equivalent (HTML email: `font-size: 14px; color: #6b7280;`)
- Divider: thin horizontal rule

---

## 3. Body Spec

### 3.1 Brief title

```
# EU Fintech Regulation
```

- Email-rendered as H1: `font-size: 24px; font-weight: 700; line-height: 1.2; color: #111827;`

### 3.2 Top-signal anchor sentence

```
This week — MiCA enforcement is operational.
```

- 1 sentence, sourced from top signal's most-active-voice line
- `font-size: 16px; color: #374151; margin-bottom: 24px;`
- Optional but recommended — gives the email a reading anchor before the section labels

### 3.3 HIGH IMPACT section

```
━━━ HIGH IMPACT ━━━
```

- Section header: ASCII rules for visual emphasis (HTML: amber-bordered block)
- Color: amber-600 (`#d97706`)
- Background: subtle `#fef3c7` (amber-100) tint behind section header
- All HIGH IMPACT signals included in full

**Per-signal block:**

```
## {Signal title}

{Significance — 2-3 sentence synthesized BLUF}

→ ACTION: {Action recommendation}

[Read full signal in browser]
```

- Title: H2 — `font-size: 20px; font-weight: 600;`
- Significance: `font-size: 16px; line-height: 1.6;`
- ACTION line: prefixed with `→`, in `font-weight: 600;` with subtle amber accent
- "Read full signal" link: `color: #2563eb; text-decoration: underline;` deep-link to `/signal/[id]`

### 3.4 UPDATES section

**Critical rule (per alignment-tasks §2.9):** No accordion, no collapse — flat bullet list.

```
━━━ UPDATES (3) ━━━

• ECB stablecoin position paper draft published
• UK FCA reviews crypto custody framework
• Swiss FINMA issues new MiCA-equivalent guidance

[Read full brief in browser →]
```

- Section header: same treatment as HIGH IMPACT but in muted-foreground color
- Each bullet: signal title only, linked to the signal detail page
- "Read full brief" CTA below — drives back to web app for full signal access

**Why no accordion:** Email clients render accordions inconsistently (Outlook breaks them, Gmail collapses oddly on mobile). Flat bullets work everywhere. Updates live in the brief, not the email.

### 3.5 Footer block

```
─────────────────────────────────────

Your next brief arrives Monday, April 29.

[Export as PDF]   [Manage briefs]

─────────────────────────────────────

Sent by SignalBrief · You're receiving this because you set
up "EU Fintech Regulation" as a weekly brief.
[Edit delivery] · [Pause] · [Unsubscribe]
```

**Specs:**

- "Your next brief arrives" line: `font-size: 14px; color: #6b7280; text-align: center;`
- Action button row: 2 buttons, side-by-side, `padding: 12px 24px; border-radius: 6px;`
  - Export as PDF: outline button (Pro+ tier-gated; for Free / Starter, link to upgrade modal)
  - Manage briefs: outline button → /trackers
- Footer attribution: `font-size: 12px; color: #9ca3af; text-align: center; padding-top: 16px;`
- Footer links: separated by `·` middle-dot

---

## 4. Tier Variations

| Tier         | Email delivery? | Subject pattern                               | Export CTA                                                                  |
| ------------ | --------------- | --------------------------------------------- | --------------------------------------------------------------------------- |
| **Free**     | NO              | n/a (no email)                                | n/a                                                                         |
| **Starter**  | YES             | "Your weekly brief: {title} — Week of {Date}" | "Export as PDF (Pro feature — [upgrade])" (gated)                           |
| **Pro**      | YES             | "Your weekly brief: {title} — Week of {Date}" | "Export as PDF" (functional)                                                |
| **Business** | YES             | "Your weekly brief: {title} — Week of {Date}" | "Export as PDF" or "Export as PDF / CSV" (functional + Business CSV option) |

---

## 5. Bundling Logic (engineering decision pending)

**Scenario:** A Pro user has 5 weekly briefs all configured for Monday 6 AM. Do they get 1 email or 5?

**Recommendation (default for v3.1 launch): 1 email per brief.**

Rationale:

- Each brief is a standalone artifact (brand consistency with brief-page-v2 single-artifact framing)
- Subject-line specificity helps inbox-search (one subject per topic)
- Bundling reduces total emails but compromises per-topic recall

**Alternative (defer to v3.2 if user feedback indicates):** Bundle into a single "Your weekly briefs (5)" digest email, with each brief as a section.

This decision is engineering-tied; design supports either pattern. Default ships as per-brief.

---

## 6. Mobile Email Rendering

### 6.1 Email-client coverage

Target rendering parity:

- Gmail (web, iOS, Android)
- Outlook (web, desktop, iOS)
- Apple Mail (macOS, iOS)
- Yahoo Mail
- ProtonMail

### 6.2 Mobile-specific behavior

- Single column layout — no multi-column constructs
- Action buttons stack vertically (Export PDF on top, Manage briefs below)
- All buttons `min-height: 44px` for thumb-tap
- Bullets and section headers honor system font scale (don't fix font-size below 14px)
- No web fonts (use system fonts: -apple-system, Segoe UI, Roboto)

### 6.3 Dark mode

- Test in Apple Mail dark mode + Outlook dark mode
- Use semantic color tokens (`color-scheme: light dark;` meta in HTML)
- Avoid pure-white backgrounds (use `#fafafa` for default, dark mode flips to `#1a1a1a`)

---

## 7. Microcopy

| Surface                     | Copy                                                                                            |
| --------------------------- | ----------------------------------------------------------------------------------------------- |
| FROM                        | "SignalBrief <briefs@signalbrief.com>"                                                          |
| SUBJECT                     | "Your weekly brief: {title} — Week of {Date}"                                                   |
| PREHEADER                   | (substantive 1-line significance, no template language)                                         |
| In-email timestamp          | "Week of {Month} {Day}, {Year} · Delivered {DayName} {Time}"                                    |
| Top-signal anchor           | (1-sentence active-voice from top signal)                                                       |
| HIGH IMPACT section header  | "━━━ HIGH IMPACT ━━━"                                                                           |
| UPDATES section header      | "━━━ UPDATES ({n}) ━━━"                                                                         |
| ACTION line prefix          | "→ ACTION: "                                                                                    |
| "Read full signal" link     | "[Read full signal in browser]"                                                                 |
| "Read full brief" link      | "[Read full brief in browser →]"                                                                |
| Footer rhythm cue           | "Your next brief arrives {DayName}, {Date}."                                                    |
| Export CTA (Pro+)           | "Export as PDF"                                                                                 |
| Export CTA (Starter, gated) | "Export as PDF (Pro feature — upgrade)"                                                         |
| Manage briefs CTA           | "Manage briefs"                                                                                 |
| Footer attribution          | "Sent by SignalBrief · You're receiving this because you set up \"{title}\" as a weekly brief." |
| Footer links                | "[Edit delivery] · [Pause] · [Unsubscribe]"                                                     |

### Banned email copy

- "Today's brief" / "your daily brief" / "morning brief"
- "Don't miss out" / "fresh / live / breaking"
- "Click to read more" (redundant — links are self-explanatory)
- "Hi {Name}" greetings (the brief is the greeting; reduces friction)
- "Unsubscribe at any time" (already implied by Unsubscribe link)

---

## 8. Verification Checklist

### Subject + preheader

- [ ] Subject matches "Your weekly brief: {title} — Week of {Date}" exactly
- [ ] Preheader is substantive 1-line significance from top signal
- [ ] No "Daily" / "Today's" anywhere in subject or preheader

### Body

- [ ] In-email timestamp format matches §3.2
- [ ] HIGH IMPACT section uses amber treatment
- [ ] Each HIGH IMPACT signal has title + significance + ACTION line + Read-in-browser link
- [ ] UPDATES section is flat bullet list (no accordion)
- [ ] No relative time ("2 days ago") anywhere

### Footer

- [ ] "Your next brief arrives {DayName}, {Date}" — date computed from brief's delivery cadence + 7 days
- [ ] Export PDF CTA matches tier (gated for Free/Starter, functional for Pro+)
- [ ] Manage briefs link works
- [ ] Edit delivery / Pause / Unsubscribe links work

### Tier behavior

- [ ] Free users do NOT receive emails (delivery suppressed at cron)
- [ ] Starter sees gated Export CTA with upgrade link
- [ ] Pro / Business see functional Export

### Bundling

- [ ] Default: 1 email per brief (not bundled)
- [ ] Each email subject-line specific to its brief

### Mobile + dark mode

- [ ] Renders cleanly in Gmail iOS/Android, Apple Mail, Outlook
- [ ] All buttons ≥44px touch target
- [ ] Dark mode renders without contrast issues

### Vocabulary

- [ ] No "daily" / "today's" / "morning brief" anywhere
- [ ] No "tracker / watch / digest / development"

### Engineering-tied

- [ ] `daily-cron.ts` → `weekly-cron.ts` rename complete
- [ ] Cron runs once per ISO week per user, on each user's `delivery_day_of_week` + `delivery_time`
- [ ] Email template at `weekly-brief-email` (was `daily-brief-email`)
- [ ] Per-brief delivery (default) — bundling deferred to v3.2

### Done-criteria from alignment-tasks §6

- [ ] Doc references core-design-philosophy.md as source
- [ ] No "daily / real-time / live / alert / dashboard" framing

---

## Implementation Notes

### Engineering rename

| Before                             | After                                                                                                                                           |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `daily-cron.ts`                    | `weekly-cron.ts`                                                                                                                                |
| `daily-brief-email/` template dir  | `weekly-brief-email/` template dir                                                                                                              |
| Cron schedule: `0 6 * * *` (daily) | Cron schedule: `0 6 * * *` (still daily — but the function inside checks each user's `delivery_day_of_week` and only delivers on matching days) |

The cron itself can still tick daily; the **logic inside** filters to users whose configured day matches today.

### Template engine

- React Email (or equivalent — current stack)
- Component: `WeeklyBriefEmail.tsx` (replaces `DailyBriefEmail.tsx`)
- Props:
  ```typescript
  interface WeeklyBriefEmailProps {
    briefTitle: string;
    weekOf: Date;
    deliveredAt: Date;
    topSignalAnchor: string;
    highImpactSignals: Signal[];
    updateSignals: SignalSummary[];
    nextBriefArrival: Date;
    exportEnabled: boolean; // tier-gated
    briefId: string;
    user: { tier: string };
  }
  ```

### Analytics

- `weekly_email_sent` (brief_id, tier, signal_count)
- `weekly_email_opened` (brief_id, tier) — via tracking pixel
- `weekly_email_clicked` (brief_id, link_target: read_brief / read_signal / export / manage / unsubscribe)
- `weekly_email_unsubscribed` (brief_id, tier)
- `weekly_email_export_clicked` (brief_id, tier, gated_or_not)

---

## Out of scope for v1 of this doc

- Bundled multi-brief digest email (v3.2 if data shows demand)
<!-- Personalized email opening line based on user JTBD removed: JTBD picker dropped from product entirely (2026-04-22). Tone tuning happens via brief-recipe context only. -->
- A/B testing subject line variants (v3.2 — focus is on baseline ship first)
- HTML/plain-text dual rendering (HTML only at launch; plain-text fallback is engineering minimum)
- Re-engagement emails ("you haven't opened the last 3 briefs") — v3.2

---

## Open questions

1. **Bundling default**: ship 1-email-per-brief vs single bundled digest? Default per-brief (current); decide post-launch from open-rate data.
2. **Plain text fallback**: How rich? Just the section headers + signal titles + "Read in browser" link? Decide with engineering.
3. **Re-send logic**: If a user opens the brief in-app before the email arrives, suppress the email? Probably not — but a "you've already read this" footer note could help. v3.2.
