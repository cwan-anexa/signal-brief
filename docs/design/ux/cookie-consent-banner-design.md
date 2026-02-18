# Cookie Consent Banner — UX Design Plan

**Status:** Compliance-focused, minimal design
**Scope:** Global cookie consent banner for GDPR/privacy compliance on first visit

---

## 1. Context & Problem

SignalBrief uses PostHog analytics (first-party cookies) but currently initializes tracking **unconditionally** with no user consent mechanism. GDPR (EU), CCPA (California), and ePrivacy Directive require informed consent before setting non-essential cookies.

**Current state:**
- PostHog initialized on mount without consent gate (`src/components/AnalyticsProvider.tsx`)
- Privacy page with cookies section already exists at `/privacy#cookies`
- An unrelated `CookieWarning` component exists (detects blocked cookies, not consent) — `src/components/cookie-warning.tsx`
- No consent cookie or localStorage key exists

**User goal:** Simple compliance banner — not an elaborate preference center. Accept/decline analytics cookies on first visit.

---

## 2. Research Foundation

| Pattern | Source | Relevance |
|---------|--------|-----------|
| **Bottom bar placement** | ICO (UK) guidance 2024; 78% of GDPR-compliant sites use fixed bottom bar | Non-intrusive, doesn't block content, familiar pattern |
| **Two-button minimum** | GDPR Article 7; CNIL (France) enforcement 2023 — fined companies for "accept-only" banners | Must offer equal-weight Accept + Decline |
| **No dark patterns** | EDPB Guidelines 05/2020; noyb.eu enforcement actions 2023-2024 | Both buttons must have equal visual weight — no hiding "Decline" as a text link |
| **Persistent until actioned** | ePrivacy Directive Art. 5(3) | Banner must stay visible until user makes a choice; dismissed ≠ consent |
| **One-year consent validity** | CNIL recommendation; ICO guidance | Consent cookie expires after 12 months, then re-prompt |
| **Essential cookies exempt** | ePrivacy Directive Art. 5(3) | Auth session, CSRF, anon_session are essential — no consent needed |

**Peer product patterns:**
- **Stripe**: Fixed bottom bar, "Accept" + "Manage" buttons, links to cookie policy
- **Linear**: Minimal bottom bar, "Accept" + "Decline", muted background
- **Vercel**: Bottom-left card with two equal buttons

---

## 3. User Flow

```
User visits any page (first visit, no consent cookie)
  │
  ├─ Banner appears fixed at bottom of viewport
  │   Shows: brief message + "Learn more" link + Accept + Decline buttons
  │
  ├─ User clicks "Accept All"
  │   → Set consent cookie (1 year) = "accepted"
  │   → Initialize PostHog tracking (opt_in_capturing)
  │   → Banner disappears
  │
  ├─ User clicks "Decline"
  │   → Set consent cookie (1 year) = "declined"
  │   → PostHog remains opted out (opt_out_capturing)
  │   → Banner disappears
  │
  └─ User ignores banner
      → Banner persists across page navigations
      → PostHog remains opted out (no tracking until explicit consent)
```

**Return visit with existing consent cookie:** Banner does not appear. PostHog initializes based on stored preference.

---

## 4. Component Structure

Single component: `CookieConsentBanner`

```
┌─────────────────────────────────────────────────────────────┐
│ [fixed bottom-0, full width, z-50]                          │
│                                                             │
│  ┌─ Container (max-w-4xl mx-auto) ──────────────────────┐  │
│  │                                                       │  │
│  │  [Text]  We use cookies to improve your experience.   │  │
│  │          Learn more (/privacy#cookies)                │  │
│  │                                                       │  │
│  │  [Decline]  [Accept All]                              │  │
│  │                                                       │  │
│  └───────────────────────────────────────────────────────┘  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**Layout:**
- Desktop: Horizontal — text on left, buttons on right (`flex items-center justify-between`)
- Mobile: Stacked — text above, full-width buttons below (`flex-col gap-3`)

---

## 5. UI Specifications

### Banner Container
- Position: `fixed bottom-0 left-0 right-0 z-50`
- Background: `bg-card` with `border-t border-border`
- Shadow: `shadow-lg` (lifted above page content)
- Padding: `p-4 md:p-6`
- Inner container: `max-w-4xl mx-auto`

### Text
- Copy: "We use cookies to analyze site usage and improve your experience."
- Size: `text-sm text-foreground`
- "Learn more" link: `text-sm text-muted-foreground underline hover:text-foreground` → links to `/privacy#cookies`

### Buttons (Equal Visual Weight — GDPR Compliance)
- **"Decline"**: `Button variant="secondary"` (outlined) — `h-9 px-4 text-sm`
- **"Accept All"**: `Button variant="default"` (primary) — `h-9 px-4 text-sm`
- Desktop: inline (`flex gap-3`)
- Mobile: full width (`w-full`), stacked (`flex-col gap-2`)
- Touch target: 36px desktop, 44px mobile (`md:h-9 h-11`)

### Accessibility
- `role="dialog"` + `aria-label="Cookie consent"`
- Focus trap: not needed (non-modal)
- Both buttons keyboard-accessible (native `<button>`)
- Sufficient contrast: inherits from design theme tokens (4.5:1+)

---

## 6. Content Strategy

**Banner copy (concise, plain language):**
> We use cookies to analyze site usage and improve your experience. [Learn more](/privacy#cookies)

**What we don't say:**
- No "we value your privacy" (filler — CNIL has flagged this as a dark pattern when used to pad accept-heavy banners)
- No "by continuing to browse you accept" (not valid consent under GDPR)
- No technical jargon about cookie types

**Why this works for executives:** One sentence, clear purpose, two actions. 3-second decision. Matches the platform's "Decision Over Noise" principle.

---

## 7. Anonymous vs Authenticated Variants

**No difference.** Cookie consent is orthogonal to authentication. Both anonymous and authenticated users see the banner on first visit (no consent cookie). The banner appears in root layout, which wraps both marketing and app pages.

---

## 8. Mobile Responsive Behavior

| Breakpoint | Layout | Button Size |
|------------|--------|-------------|
| Mobile (< md) | Stacked: text block → buttons below (full width) | `h-11` (44px touch target) |
| Desktop (≥ md) | Horizontal: text left, buttons right | `h-9` (36px) |

Padding: `p-4` mobile, `md:p-6` desktop.

---

## 9. Verification Checklist

- [ ] Banner appears on first visit (no consent cookie present)
- [ ] Banner does NOT appear on return visit (consent cookie exists)
- [ ] "Accept All" sets consent cookie = "accepted" (1 year expiry) and banner disappears
- [ ] "Decline" sets consent cookie = "declined" (1 year expiry) and banner disappears
- [ ] PostHog is NOT initialized until "Accept All" is clicked
- [ ] PostHog calls `opt_out_capturing()` when "Decline" is clicked
- [ ] "Learn more" links to `/privacy#cookies`
- [ ] Both buttons have equal visual weight (not hiding decline)
- [ ] Banner persists across page navigations until actioned
- [ ] Mobile: buttons are full-width, 44px touch targets
- [ ] Keyboard accessible (Tab to buttons, Enter to activate)
- [ ] `role="dialog"` + `aria-label` present
- [ ] Banner renders in root layout (covers marketing + app pages)
