# Daily Brief Email Template — UX Design Plan

**Status:** UX Design Phase
**Target Audience:** C-suite executives, SMB owners, decision-makers (Pro tier only)
**References:** [core-design-philosophy.md](core-design-philosophy.md), [design-theme.md](design-theme.md)

---

## 1. Context & Problem

The daily brief email is the highest-frequency touchpoint between SignalBrief and Pro users. For time-poor executives, the email IS the product most mornings — many never open the app on days when nothing requires attention.

**The current template ([daily-digest.tsx](../../../src/lib/email/templates/daily-digest.tsx)) fails on 7 dimensions:**

1. **Wrong brand identity.** Header says "DAILY BRIEFING." Footer says "News Aggregator." Uses the banned word "news."
2. **Wrong content model.** Renders `fullSummary` bullet lists — raw, un-synthesized facts. The `significance` and `actionHint` fields exist but are unused.
3. **No importance tiers.** All signals receive identical visual weight. The 3-tier importance system (`high`/`medium`/`low`) is ignored.
4. **No executive summary.** No cross-watch synthesis. The executive can't answer "is anything important today?" without scanning every section.
5. **Generic visual palette.** Dark slate header, generic blue accents. No connection to Deep Teal brand, Inter typeface, or amber semantic system.
6. **Wrong terminology.** "Developments," "trackers," "feed" — all internal terms violating nomenclature (Signals, Watches, Brief).
7. **No BLUF.** Shows title then bullet-list body. The Smart Brevity pattern (significance + action hint) is absent.

---

## 2. Research Foundation

| Source | Finding | Application |
|--------|---------|-------------|
| **Bloomberg First Word** | Bold lead sentence stating conclusion, 1-2 supporting sentences. No bullet lists. Amber/orange for market-moving. | Model for HIGH IMPACT signal treatment |
| **Axios Smart Brevity** | Bold leading phrase + 1 sentence "Why it matters" + "Go deeper" link. Under 1,000 words. 2-3 min read. | Core model for our BLUF approach |
| **Morning Brew** | Headline-body chunks with consistent visual hierarchy. Conversational, data-driven subject lines. | Consistent section structure reduces cognitive load |
| **CB Insights** | Chart + 1-paragraph synthesis + "Why it matters" callout. Never uses "news." | Validates nomenclature and synthesized-over-raw in email |
| **NN/g (2020)** | F-pattern scanning in email. 10-20 sec to decide if content is worth attention. Left-aligned bold leads get read. | BLUF with left-aligned structure |
| **Litmus (2024)** | 61% mobile opens. 39% dark mode. 11-second average attention span for B2B. | Mobile-first, dark mode support required |
| **Contentsquare (2024)** | ~50% of content unseen. Top portion must be self-sufficient. | Executive summary at top, not bottom |
| **Campaign Monitor** | Subject lines 50-60 chars optimal for mobile preview. Dynamic > generic. | Dynamic subject line with signal count + headline |

---

## 3. User Flow

```
6 AM — Digest generation cron fires
7 AM — Email bundled and sent to Pro users
7:01 AM — Email arrives in executive's inbox
```

**Executive's 2-minute scan:**

1. **Subject line triage** (2 sec) — "3 signals across 2 watches — EU AI Act timeline accelerated" → open or archive
2. **TOP LINE scan** (5 sec) — Cross-watch summary: "EU AI Act enforcement impacts 2 of your watches" → skim or done
3. **Per-watch scan** (15-30 sec/watch) — HIGH IMPACT: amber border + significance + action hint. UPDATES: title + significance.
4. **Click-through** (optional) — Signal title → `/development/[id]`. Watch title → `/digest/[trackerId]`.
5. **Forward to team** (optional) — Email is self-explanatory for forwarded recipients.

**The email is Level 1.5 triage** — between dashboard and digest page. It answers "is anything important today?" and "what matters most?" simultaneously.

---

## 4. Page/Component Structure

```
EMAIL ROOT
│
├── HEADER
│   ├── "SignalBrief" wordmark (text, Deep Teal #0F4C5C)
│   ├── Date: "Tuesday, February 18, 2026"
│   └── Count: "5 SIGNALS ACROSS 3 WATCHES"
│
├── TOP LINE (conditional — shown when 2+ watches)
│   ├── Label: "TOP LINE" (structural, uppercase)
│   ├── Heuristic summary: significance of highest-importance signal (no AI call)
│   └── "View full brief →" link
│
├── PER-WATCH SECTIONS (repeated)
│   ├── Watch title (linked to digest page)
│   ├── Signal count: "3 signals"
│   │
│   ├── HIGH IMPACT SIGNALS (if any)
│   │   ├── Label: "HIGH IMPACT" (amber)
│   │   └── Signal Card (repeated, max 2)
│   │       ├── Title (linked to signal detail)
│   │       ├── Significance (1-2 sentences)
│   │       ├── → Action hint (1 sentence)
│   │       └── Source count badge
│   │
│   ├── UPDATES SIGNALS (medium importance)
│   │   ├── Label: "UPDATES"
│   │   └── Signal Card (repeated, max 2)
│   │       ├── Title (linked)
│   │       ├── Significance (1-2 sentences)
│   │       └── Source count badge (no action hint)
│   │
│   └── "+ N more signals →" (linked, if additional exist)
│
└── FOOTER
    ├── [View all watches in SignalBrief] button
    ├── "New to SignalBrief? Start with 50+ free watches" (for forwarded recipients)
    ├── Links: "Manage preferences" | "Unsubscribe"
    ├── © 2026 SignalBrief
    └── "You receive this because you're a SignalBrief Pro subscriber"
```

### Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Cross-watch executive summary | YES, when 2+ watches (heuristic: top signal's significance) | No AI call needed — template picks the `significance` of the highest-importance signal across all watches at render time. Hidden for single-watch to avoid redundancy. Can upgrade to AI synthesis later. |
| Signals per watch | Max 2 HIGH IMPACT + 2 UPDATES (4 total) | Axios limits to 5-6 items total. With 3 watches × 4 signals = 12 cards, stays within 2-min scan. |
| LOW importance signals | Excluded from email | Noise reduction. Available in app's full brief. |
| HIGH IMPACT amber border | YES, 4px left | Bloomberg/Reuters urgency markers. Amber = attention (not error). Matches app's semantic system. |
| Images | Excluded | No triage value in BLUF model. Adds 20-50KB per signal, slows mobile load. |
| Subject line | Dynamic: `{count} signals — {top headline}` | "Your Daily Brief" provides zero information. Dynamic subject gives reason to open. 50-60 char target. |

---

## 5. UI Specifications

### Global

| Property | Value |
|----------|-------|
| Font family | `Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif` |
| Max width | 600px |
| Body background | `#F7F8FA` (off-white, not pure white — prevents harsh dark mode inversion) |
| Content background | `#FFFFFF` |
| Dark mode body | `#1A1D21` |
| Dark mode content | `#2A2D32` |

### Header

| Element | Spec |
|---------|------|
| Container | `bg: #FFFFFF`, `padding: 32px 24px 20px`, `border-bottom: 1px solid #E8EAED` |
| "SignalBrief" wordmark | `20px`, weight `700`, color `#0F4C5C` (Deep Teal), `letter-spacing: -0.02em`. Text-only (not image — avoids image-blocked issues). Dark mode: `#5BBFD4` |
| Date | `13px`, weight `400`, color `#6B7280`. Format: "Tuesday, February 18, 2026" |
| Signal count | `12px`, weight `600`, color `#6B7280`, `uppercase`, `letter-spacing: 0.5px`. Format: "5 SIGNALS ACROSS 3 WATCHES" |

### TOP LINE Section

| Element | Spec |
|---------|------|
| Container | `bg: #F0F7F8` (teal-tinted), `padding: 20px 24px`, `border-bottom: 1px solid #E8EAED`. Dark mode: `#1E2D31` |
| "TOP LINE" label | `11px`, weight `700`, color `#0F4C5C`, `uppercase`, `letter-spacing: 1px`. Dark mode: `#5BBFD4` |
| Summary text | `15px`, weight `400`, color `#1F2937`, `line-height: 1.5`. Dark mode: `#E5E7EB` |
| "View full brief →" | `13px`, weight `600`, color `#0F4C5C`, no underline. Dark mode: `#5BBFD4` |

### Watch Section Header

| Element | Spec |
|---------|------|
| Watch title | `18px`, weight `700`, color `#111827`, linked to `/digest/[trackerId]`, no underline. Dark mode: `#F3F4F6` |
| Signal count | `12px`, weight `500`, color `#6B7280` |

### Section Labels

| Label | Color | Spec |
|-------|-------|------|
| "HIGH IMPACT" | `#D97706` (amber-600) | `11px`, weight `700`, `uppercase`, `letter-spacing: 1px`. Dark mode: `#FBBF24` |
| "UPDATES" | `#6B7280` (muted) | Same specs as above |

### Signal Card — HIGH IMPACT

| Element | Spec |
|---------|------|
| Container | `bg: #FFFFFF`, `border: 1px solid #E8EAED`, **`border-left: 4px solid #D97706`** (amber), `border-radius: 6px`, `padding: 16px`, `margin-bottom: 12px`. Dark mode: `bg #2A2D32`, `border #374151`, `border-left #FBBF24` |
| Title | `15px`, weight `600`, color `#111827`, `line-height: 1.4`, linked. Dark mode: `#F3F4F6` |
| Significance | `14px`, weight `400`, color `#374151`, `line-height: 1.55`. Dark mode: `#D1D5DB` |
| Action hint | `13px`, weight `500`, color `#0F4C5C`, prefix `→`. Dark mode: `#5BBFD4` |
| Source badge | `11px`, weight `600`, color `#6B7280`, `bg: #F3F4F6`, `padding: 3px 8px`, `border-radius: 4px` |

### Signal Card — UPDATES

Same as HIGH IMPACT except:
- **No** amber left border (standard `border: 1px solid #E8EAED`)
- **No** action hint row

### Footer

| Element | Spec |
|---------|------|
| CTA button | `bg: #0F4C5C`, `color: #FFFFFF`, `14px`, weight `600`, `padding: 14px 28px`, `border-radius: 6px`, `text-align: center`. Full width on mobile. Dark mode: `bg #5BBFD4`, `color #111827` |
| Footer links | `12px`, color `#6B7280`, underlined. "Manage preferences" \| "Unsubscribe" |
| Copyright | `12px`, color `#9CA3AF`. "© 2026 SignalBrief" |
| Subscription note | `11px`, color `#9CA3AF` |

### Dark Mode

```html
<meta name="color-scheme" content="light dark">
<style>
  :root { color-scheme: light dark; }
  @media (prefers-color-scheme: dark) {
    .email-body { background-color: #1A1D21 !important; }
    .signal-card { background-color: #2A2D32 !important; border-color: #374151 !important; }
    .top-line-bg { background-color: #1E2D31 !important; }
    .brand-color { color: #5BBFD4 !important; }
    .amber-accent { color: #FBBF24 !important; border-color: #FBBF24 !important; }
    .cta-button { background-color: #5BBFD4 !important; color: #111827 !important; }
  }
</style>
```

---

## 6. Content Strategy

### Email vs App

| Content | Email | App | Why |
|---------|-------|-----|-----|
| Signal title | Yes | Yes | Entry point at both levels |
| `significance` (synthesized) | Yes | Expanded into SITUATION/IMPACT | BLUF for triage |
| `actionHint` | HIGH IMPACT only | All signals | Reduces action fatigue |
| `fullSummary` bullets | No | Yes | Raw facts = mental parsing = wrong for scan |
| `whyItMatters` | No | Yes | Detail-level content |
| Source list | Count only | Full links | Credibility signal vs full attribution |
| Images | No | Yes | No triage value, slow mobile load |

### Subject Line Strategy

**Format:** `{signal_count} signals — {top_headline}`
**Target:** 50-60 characters
**Examples:**
- `3 signals — EU AI Act enforcement moves to Q2`
- `1 signal — Tesla supply chain disruption detected`

**Rules:** Always start with count (information scent). Include highest-importance headline. Never "Your Daily Brief" alone. No emoji.

### Preview Text Strategy

**Format:** Cross-watch summary or top significance. 85-100 characters.
**Example:** `EU regulatory changes impact AI and fintech watches. Supply chain stable.`

### Character Targets

| Element | Target | Max |
|---------|--------|-----|
| Subject line | 50 chars | 60 |
| Preview text | 85 chars | 100 |
| Significance | 120 chars | 200 |
| Action hint | 80 chars | 120 |
| Total email | 400-600 words | 1,000 |
| Scan time | 1.5 min | 2.5 min |

---

## 7. Anonymous vs Authenticated Variants

Email is Pro-tier only — no anonymous variant.

### Link Behavior

All links in the email point to **standard protected routes** (`/development/[id]`, `/digest/[trackerId]`):
- **For the Pro user** (email recipient): Clicks land directly on the page (already authenticated via Clerk).
- **For forwarded recipients** (unauthenticated): Clicks redirect to `/sign-in?redirect_url=/development/[id]`. They must create an account to view. This is the simplest approach and creates a natural conversion funnel.

### Forwarding Considerations

**Email content is self-explanatory without clicking links.** Each signal card includes title + significance + action hint — a forwarded recipient understands the intelligence without needing to visit the app. The email functions as a standalone document.

**Footer for forwarded recipients:**
- "You receive this because you're a SignalBrief Pro subscriber" — signals the email's source
- "New to SignalBrief? Start with 50+ free watches" → `/explore` — low-commitment entry point for forwarded recipients who want their own briefs

**Future consideration:** If share-to-team becomes a frequent workflow, we can upgrade email links to use the existing `/share/[shareId]` infrastructure for anonymous access. Not needed for v1.

---

## 8. Mobile Responsive Behavior

| Element | Desktop | Mobile |
|---------|---------|--------|
| Container padding | 24px | 16px |
| Wordmark size | 20px | 18px |
| Signal card padding | 16px | 14px |
| CTA button | Inline, centered | Full width, `width: 100%` |
| Footer links | Inline with "\|" separator | Stacked vertically |
| Touch targets | 32px+ | 44px minimum (CTA padding: 14px top/bottom) |
| Body text | 14px min | 14px min (never reduce) |

```css
@media only screen and (max-width: 600px) {
  .container { padding: 16px !important; }
  .signal-card { padding: 14px !important; }
  .cta-button { padding: 14px 28px !important; width: 100% !important; }
  .footer-links { display: block !important; }
  .footer-link { display: block !important; padding: 12px 0 !important; }
}
```

---

## 9. Verification Checklist

### Brand & Nomenclature
- [ ] "SignalBrief" wordmark in Deep Teal, no emoji, no "News Aggregator"
- [ ] All text uses Watch/Signal/Brief (not Tracker/Development/Digest)
- [ ] No banned words (news, AI-powered, smart, etc.)

### Structure
- [ ] TOP LINE section shown when 2+ watches, hidden when 1
- [ ] Signals grouped by importance (HIGH IMPACT first, UPDATES second)
- [ ] LOW importance excluded from email
- [ ] Max 2 HIGH IMPACT + 2 UPDATES per watch
- [ ] "and N more signals →" appears when extras exist

### Content
- [ ] Shows `significance` field, NOT `fullSummary` bullets
- [ ] HIGH IMPACT shows `actionHint` with → prefix
- [ ] UPDATES do NOT show `actionHint`
- [ ] Source count as badge, not full source list
- [ ] No images (app-only)

### Visual
- [ ] HIGH IMPACT: 4px left amber border (#D97706)
- [ ] Section labels: 11px, 700 weight, uppercase, 1px letter-spacing
- [ ] Body bg off-white (#F7F8FA), not pure white
- [ ] All text meets WCAG AA contrast (4.5:1)
- [ ] CTA button: Deep Teal bg, 44px touch target

### Dark Mode
- [ ] `color-scheme: light dark` meta tag
- [ ] `@media (prefers-color-scheme: dark)` styles
- [ ] Body → #1A1D21, Content → #2A2D32
- [ ] Brand → #5BBFD4, Amber → #FBBF24

### Integration
- [ ] Subject line: dynamic `{count} signals — {headline}` format
- [ ] Preview text: cross-watch summary or top significance
- [ ] Signal titles link to `/development/[id]`
- [ ] Watch titles link to `/digest/[trackerId]`
- [ ] Unsubscribe uses existing HMAC token pattern
- [ ] Graceful fallbacks: missing significance → first fullSummary bullet; missing importance → "medium"

### Email Client Testing
- [ ] Gmail (web, iOS, Android)
- [ ] Apple Mail (macOS, iOS)
- [ ] Outlook (web, Windows desktop)
- [ ] Dark mode in Apple Mail and Gmail

---

## Critical Files

| File | Change |
|------|--------|
| [daily-digest.tsx](../../../src/lib/email/templates/daily-digest.tsx) | **Rewrite**: New brand, BLUF structure, importance tiers, dark mode |
| [send-daily-user-emails.ts](../../../src/inngest/functions/send-daily-user-emails.ts) | Update subject line format, preview text, sort signals by importance |
| [digest.ts](../../../src/contracts/digest.ts) | Verify `significance`, `actionHint`, `importance` fields; may add `crossWatchSummary` type |
| [daily-digest.test.tsx](../../../src/lib/email/templates/__tests__/daily-digest.test.tsx) | Rewrite tests for new structure |
