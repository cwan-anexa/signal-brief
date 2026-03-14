# Analytics Privacy Setting — UX Design Plan

**Status:** UX Design Phase
**Target Audience:** C-suite executives, SMB owners, decision-makers, professionals
**References:** [core-design-philosophy.md](core-design-philosophy.md), [cookie-consent-banner-design.md](cookie-consent-banner-design.md), [design-theme.md](design-theme.md)

---

## 1. Context & Problem

Users who accepted analytics via the cookie consent banner currently have no way to change their mind without clearing localStorage. GDPR Article 7(3) requires that **withdrawing consent must be as easy as giving it** (CNIL enforcement 2023). The cookie banner is a one-time prompt — there's no persistent, discoverable settings control.

**Current state:**
- Cookie consent stored in `localStorage` as `"cookie-consent"` → `"accepted"` | `"declined"`
- `CookieConsentBanner` component handles initial consent on first visit
- PostHog initialized with `opt_out_capturing_by_default: true` — respects consent
- `setAnalyticsConsent()` already handles PostHog opt-in/opt-out
- Settings page has a **Preferences** tab with Theme, Email, and Profile sections
- No way to change analytics consent after the banner is dismissed

**User goal:** A simple toggle in Settings to control whether analytics are active, with clear language about what's tracked and what isn't. Default: on (analytics enabled), changeable at any time.

**Business constraint:** Analytics should be on by default for consented users so we get product usage data. But the user must have an easy, obvious path to disable it.

---

## 2. Research Foundation

| Pattern | Source | Relevance |
|---------|--------|-----------|
| **Settings-based consent withdrawal** | GDPR Art. 7(3); CNIL "right to withdraw" enforcement 2023 | Users must be able to change consent as easily as they gave it — a settings toggle satisfies this |
| **Toggle switch for binary preferences** | NN/g "Toggle Switch Guidelines" 2024 — toggles ideal for instant-effect on/off settings | Analytics on/off is a binary, immediate-effect preference — toggle is the correct control |
| **Grouped privacy settings** | Apple iOS Privacy Settings, Google Account Privacy Checkup, Linear Settings | Privacy/analytics controls grouped under a "Privacy" label, separate from theme/email preferences |
| **Transparency builds trust** | Baymard Institute 2023 — 71% of users trust products more when privacy controls are discoverable | Visible analytics toggle signals "we respect your choice" to privacy-conscious executives |
| **Cookie banner ↔ settings sync** | Stripe, Notion, Vercel — cookie banner sets initial state; settings page provides ongoing control | Two entry points to the same consent state — banner for first-time, settings for ongoing |
| **"Help us improve" framing** | Linear, Raycast, VS Code telemetry settings — frame analytics positively without being manipulative | Honest description of what's collected and why, without guilting users into enabling |

---

## 3. User Flow

```
User navigates to Settings → Preferences tab
  │
  ├─ Sees existing sections: Theme, Email, Profile
  │   + NEW: "Privacy" card between Email and Profile
  │
  ├─ Privacy card shows:
  │   "Usage analytics" toggle (ON by default for consented users)
  │   Description: what's tracked, what's not
  │
  ├─ User toggles OFF
  │   → Immediately calls setAnalyticsConsent("declined")
  │   → PostHog opt_out_capturing()
  │   → localStorage "cookie-consent" → "declined"
  │   → Toggle reflects new state
  │
  └─ User toggles ON
      → Immediately calls setAnalyticsConsent("accepted")
      → PostHog opt_in_capturing()
      → localStorage "cookie-consent" → "accepted"
      → Toggle reflects new state
```

**Cookie banner → Settings sync:**
- If user accepted via cookie banner → toggle shows ON in settings
- If user declined via cookie banner → toggle shows OFF in settings
- If user hasn't seen cookie banner yet (consent = null) → toggle defaults to OFF (matches `opt_out_capturing_by_default`)
- Changing the toggle updates the same `localStorage` key the cookie banner uses — they share state via `getAnalyticsConsent()` / `setAnalyticsConsent()`

**No server round-trip needed.** Unlike email preferences (which require a PATCH to the server), analytics consent is purely client-side (`localStorage` + PostHog SDK). The toggle operates instantly.

---

## 4. Component Structure

Add a new "Privacy" card to the Preferences tab in `SettingsContent.tsx`, positioned between Email Preferences and Profile:

```
Preferences Tab
├── Theme & Appearance (existing)
├── Email Preferences (existing)
├── Privacy (NEW)
│   └── Usage Analytics toggle
│       ├── Label: "Usage analytics"
│       ├── Description: "Help improve SignalBrief by sharing anonymous usage data.
│       │    No personal information is collected."
│       ├── Toggle: Switch (on/off)
│       └── "Learn more" link → /privacy#cookies
└── Profile (existing)
```

**Why "Privacy" as a section, not inline in an existing card:**
- Groups all privacy-related controls in one discoverable location (Apple, Google, Linear pattern)
- Semantically distinct from "Theme" or "Email" — mixing privacy with appearance creates confusion
- Scales if we add more privacy controls later (e.g., session recording, data export)

**Why between Email and Profile:**
- Email preferences are a server-side setting with similar toggle pattern — visual consistency
- Profile is the last section (least changed) — inserting Privacy before it keeps the most critical settings (theme, email, privacy) grouped above the fold

---

## 5. UI Specifications

### Privacy Card

**Card wrapper:** Same `Card` component as other preferences sections.

```
┌──────────────────────────────────────────────────────────────┐
│  Privacy                                                      │  ← CardTitle
├──────────────────────────────────────────────────────────────┤
│                                                               │
│  Usage analytics                                    [═══●]   │  ← Label + Switch
│  Help improve SignalBrief by sharing anonymous                │  ← Description
│  usage data. No personal information is collected.            │
│  Learn more                                                   │  ← Link to /privacy#cookies
│                                                               │
└──────────────────────────────────────────────────────────────┘
```

### Layout
- Same pattern as `EmailPreferencesSection`: `flex items-center justify-between gap-4`
- Label + description on left, toggle on right
- `max-w-3xl` container inherited from settings page

### Typography
- **Card title:** `CardTitle` component (inherits `text-lg font-semibold`)
- **Toggle label:** `text-sm font-medium text-foreground` (matches email preference label)
- **Description:** `text-sm text-muted-foreground`, `mt-0.5` below label (matches email preference description)
- **"Learn more" link:** `text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground transition-colors`, `mt-1` below description

### Toggle (Switch)
- Component: `Switch` from `@/components/ui/switch`
- Default state: ON if `getAnalyticsConsent()` === "accepted", OFF otherwise
- No disabled state — always interactive (no tier gating, unlike email preferences)
- No loading state — instant local operation
- `aria-label="Toggle usage analytics"`

### Accessibility
- `Label` with `htmlFor` linking to Switch `id`
- Toggle has `aria-label` for screen readers
- Keyboard accessible: Tab to switch, Space to toggle
- Touch target: Switch component meets 44px mobile target (shadcn/ui default)
- No contrast concerns — uses standard design tokens

---

## 6. Content Strategy

**Label:** "Usage analytics"
- Not "Telemetry" (too technical for executive audience)
- Not "Cookies" (too broad — we have essential cookies that aren't affected)
- Not "Tracking" (negative connotation — implies surveillance)

**Description:** "Help improve SignalBrief by sharing anonymous usage data. No personal information is collected."
- Positive framing without being manipulative — states the benefit honestly
- Explicitly reassures "no personal information" — addresses the top privacy concern
- Two sentences, plain language, 5th-grade reading level

**"Learn more" link:** Points to `/privacy#cookies` — same destination as the cookie consent banner. Single source of truth for privacy policy.

**No confirmation dialog on toggle-off.** The toggle is immediately reversible — adding friction to disabling analytics would be a dark pattern (CNIL 2023 enforcement precedent). Toggle ON also has no confirmation — symmetric.

---

## 7. Anonymous vs Authenticated Variants

**Settings page is authenticated-only** (redirects to login if not authenticated). No anonymous variant needed.

Anonymous users' analytics consent is handled exclusively by the cookie consent banner.

---

## 8. Mobile Responsive Behavior

| Element | Desktop (≥ md) | Mobile (< md) |
|---------|----------------|---------------|
| Layout | Label/description left, switch right (inline) | Same — `flex items-center justify-between` works at all widths |
| Switch | Standard size | Standard size (meets 44px touch target) |
| Description | Single line or wraps naturally | Wraps naturally |

No breakpoint-specific changes needed. The `EmailPreferencesSection` pattern already handles mobile gracefully, and this component follows the identical layout.

---

## 9. Verification Checklist

**Functionality:**
- [ ] Toggle reads initial state from `getAnalyticsConsent()` on mount
- [ ] Toggle ON calls `setAnalyticsConsent("accepted")` → PostHog `opt_in_capturing()`
- [ ] Toggle OFF calls `setAnalyticsConsent("declined")` → PostHog `opt_out_capturing()`
- [ ] Toggle state syncs with cookie consent banner (same localStorage key)
- [ ] If user declined via banner, toggle shows OFF in settings
- [ ] If user accepted via banner, toggle shows ON in settings
- [ ] If consent is null (never seen banner), toggle shows OFF

**UI:**
- [ ] Privacy card appears in Preferences tab between Email and Profile sections
- [ ] Toggle label: "Usage analytics"
- [ ] Description text present and accurate
- [ ] "Learn more" links to `/privacy#cookies`
- [ ] No loading state needed (client-side only operation)
- [ ] Follows same visual pattern as EmailPreferencesSection

**Accessibility:**
- [ ] `Label` linked to `Switch` via `htmlFor`/`id`
- [ ] `aria-label` on switch
- [ ] Keyboard accessible (Tab + Space)
- [ ] Touch target meets 44px minimum

**Cross-cutting:**
- [ ] `pnpm tsc --noEmit` passes
- [ ] `pnpm build` succeeds
- [ ] No server-side API needed (purely client-side localStorage + PostHog)
