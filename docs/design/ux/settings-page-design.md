# Settings Page Design v1: Profile, Preferences, Account

**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.10
**Date:** 2026-04-22
**Priority:** P1 (post-launch polish)
**Scope:** First settings-page design doc. Net-new (no v1 to supersede). Specifies profile / preferences / account sections aligned with v3.1 cadence model.

---

## Context

Settings was not explicitly audited in prior v3 §11 work — it's a known unknown. v3.1 alignment-tasks §2.10 calls out three v3.1-specific concerns:

1. **"Daily delivery time" controls (if any) must retire.** Delivery is per-brief, not global.
2. **Email preferences collapse to on/off.** Tier gates the feature, not frequency.
3. **Add: "Export default format" preference.** PDF / Markdown / both — settings-level expression of the artifact-first value.

This is the first comprehensive settings-page design. It also covers profile editing (industry, role, primary market — same fields as onboarding), Q&A history, billing access, and account-management primitives.

---

## 1. Page Structure

```
/settings                                                    [Sign out]
─────────────────────────────────────────────────────────────────────

  ┌──────────────┐  ┌──────────────────────────────────────────────┐
  │ NAV          │  │ {Active section content}                     │
  │              │  │                                                │
  │ • Profile    │  │                                                │
  │ • Brief prefs│  │                                                │
  │ • Email      │  │                                                │
  │ • Export     │  │                                                │
  │ • Billing    │  │                                                │
  │ • Account    │  │                                                │
  └──────────────┘  └──────────────────────────────────────────────┘
```

- Two-column on desktop: 240px left nav, flex-1 content
- Mobile: collapsed accordion or top tab strip; nav becomes full-width tab list

---

## 2. Section Specifications

### 2.1 Profile

**Purpose:** Display the user's identity. Optional demographic fields are retained from v1 for back-compat but are visually demoted and clearly marked as not used by the brief generation pipeline.

**Fields (in order of prominence):**

- Display name (text input, defaults to Clerk name) — **primary**
- Industry (select) — **optional, demoted**
- Role (select) — **optional, demoted**
- Company size (select) — **optional, demoted**
- Primary market (select) — **optional, demoted**

**No JTBD field.** Per the 2026-04-22 product decision, the JTBD/intent picker is dropped from the product entirely. User intent for outputs is expressed via page-level Share / Export PDF / Export Markdown / Copy citation buttons on the brief and signal pages — see `brief-page-design-v2-addendum.md` and `signal-detail-page-design-v4-addendum.md`.

**Helper text under demographic fields:**

> These fields are optional and not used to generate your briefs. Brief relevance is set per-brief on the brief recipe.

**Save behavior:** Auto-save on blur with a subtle "Saved ✓" indicator next to each field for 2 seconds after change. Display name uses the same pattern.

### 2.2 Brief preferences (NEW for v3.1)

**Purpose:** Defaults applied to new briefs (not retroactive to existing briefs).

**Fields:**

- Default delivery day (select: Mon-Sun) — pre-populates DeliveryDayPicker on Create-Brief form
- Default delivery time (select: morning 6:00 / afternoon 14:00 / evening 18:00) — pre-populates time picker
- Default brief audience (select: yourself / team / clients / leadership) — pre-populates new brief recipe field

**Helper text:**

> These defaults apply to new briefs. Existing briefs keep their own settings. Edit any individual brief to change.

**v3.1-specific:**

- ❌ NO "Daily delivery time" control — daily cadence retired
- ❌ NO "Cadence" or "Frequency" pickers — weekly is the only scheduled cadence
- ✓ Per-brief delivery overrides global default; this section sets the default for new briefs only

### 2.3 Email

**Purpose:** Tier-gated email preferences.

**Layout:**

```
Email delivery
[ ✓ ] Receive briefs by email                             {tier-gated}

  Free:    Email delivery requires Starter or higher.
           [Upgrade for $7.99/mo →]
  Starter+: Toggle on/off (defaults to ON for paid signup)
```

**Specs:**

- Toggle: shadcn `Switch` component
- For Free: toggle disabled with upgrade hint
- For Starter+: toggle on by default; user can opt out

**Removed (per alignment-tasks §2.10):**

- ❌ "Daily summary" / "Weekly summary" frequency toggles — only one cadence (weekly), so frequency choice is moot
- ❌ "Email digest format" (HTML / plain text) — keep HTML, plain-text is fallback only

**Future (out of scope for v1):**

- Per-brief email opt-out (today, on/off is global; per-brief is v3.2)
- Quiet-hours / vacation-mode (skip emails for X weeks) — v3.2

### 2.4 Export (NEW for v3.1)

**Purpose:** Surface the artifact-first value at settings level. Pro+ tier-gated.

**Field:**

```
Default export format
[Dropdown]: PDF / Markdown / Both (PDF + Markdown)
```

**Tier behavior:**

| Tier     | Behavior                                                                |
| -------- | ----------------------------------------------------------------------- |
| Free     | Section visible but locked: "Export is a Pro feature — [Upgrade]"       |
| Starter  | Same as Free                                                            |
| Pro      | Dropdown enabled: PDF / Markdown / Both                                 |
| Business | Dropdown enabled: PDF / Markdown / CSV / All — Business adds CSV option |

**Behavior:**

- Default selection determines what the Export button on Brief / Signal pages does on click (or what's pre-selected in the dropdown menu)
- "Both" downloads both formats in a zip

**Helper text:**

> Sets the default format for [Export] buttons across the app. You can override per export.

### 2.5 Billing

**Purpose:** Tier visibility, plan changes, payment management (delegates to Stripe Customer Portal).

**Layout:**

```
Plan: Pro · $19.99/mo
Renews: May 22, 2026

[Manage billing]   [Change plan]   [Cancel subscription]
```

**Specs:**

- Tier line: `text-base font-medium`
- Renews line: `text-sm text-muted-foreground`
- Action buttons: 3 buttons in a row (stack on mobile)
- All actions delegate to Stripe Customer Portal session (per `docs/technical/PAYMENT.md`)

**Free user variant:**

```
Plan: Free
40 lifetime credits remaining

[Upgrade to Starter ($7.99/mo) →]   [Compare plans]
```

### 2.6 Account

**Purpose:** Identity / auth management (delegates to Clerk where appropriate).

**Fields:**

- Email address (read-only; change via Clerk)
- Connected accounts: Google / Microsoft / etc. (delegates to Clerk OAuth)
- Two-factor authentication (delegates to Clerk)
- Delete account (destructive; opens confirmation modal)

**Delete account modal:**

```
Delete your SignalBrief account?

This permanently deletes:
  • All your briefs and configurations
  • All your past delivered briefs (archive)
  • All your follow-up Q&A history

You'll lose access to any active subscription —
  cancel your subscription first if you want a refund.

Type your email to confirm: [_______________]

[Cancel]   [Delete my account]
```

- Confirm CTA disabled until typed email matches account email
- Backend: hard-delete user + cascade delete dependent records

---

## 3. Microcopy

| Surface                           | Copy                                                                                      |
| --------------------------------- | ----------------------------------------------------------------------------------------- |
| Page title (browser metadata)     | "Settings"                                                                                |
| Profile section heading           | "Profile"                                                                                 |
| Profile demographic helper        | "These fields are optional and not used to generate your briefs."                         |
| Brief preferences section heading | "Brief preferences"                                                                       |
| Brief preferences helper          | "These defaults apply to new briefs. Existing briefs keep their own settings."            |
| Email section heading             | "Email"                                                                                   |
| Email toggle label                | "Receive briefs by email"                                                                 |
| Email free-tier upgrade hint      | "Email delivery requires Starter or higher. [Upgrade for $7.99/mo →]"                     |
| Export section heading            | "Export"                                                                                  |
| Export dropdown label             | "Default export format"                                                                   |
| Export free-tier hint             | "Export is a Pro feature — [Upgrade]"                                                     |
| Export helper                     | "Sets the default format for Export buttons across the app. You can override per export." |
| Billing section heading           | "Billing"                                                                                 |
| Billing manage CTA                | "Manage billing"                                                                          |
| Billing change-plan CTA           | "Change plan"                                                                             |
| Billing cancel CTA                | "Cancel subscription"                                                                     |
| Free billing CTA                  | "Upgrade to Starter ($7.99/mo) →"                                                         |
| Account section heading           | "Account"                                                                                 |
| Delete account CTA                | "Delete account"                                                                          |
| Delete account modal heading      | "Delete your SignalBrief account?"                                                        |
| Delete account body               | (per §2.6)                                                                                |
| Sign out (top-right)              | "Sign out"                                                                                |

### Banned settings copy

- "Daily delivery time" — daily retired
- "Cadence" / "Frequency" — concepts not exposed
- "Tracker" / "Watch" — replaced by "Brief"
- "Notification preferences" — too generic; we use "Email" and per-brief signal alerts (if added in v3.2)

---

## 4. Verification Checklist

### Brief preferences

- [ ] No "Daily delivery time" control exists
- [ ] No cadence / frequency picker exists
- [ ] Default delivery day + time set by user; applies to new briefs only

### Email section

- [ ] Toggle reflects current `email_delivery_enabled` state
- [ ] Free users see disabled toggle with upgrade hint
- [ ] No "Daily summary" / "Weekly summary" options
- [ ] Save toggle change persists immediately (auto-save)

### Export section

- [ ] Dropdown visible for all tiers
- [ ] Free / Starter see locked dropdown with upgrade hint
- [ ] Pro: PDF / Markdown / Both options
- [ ] Business: PDF / Markdown / CSV / All options
- [ ] Default selection persists; Brief page Export button reflects this default

### Billing

- [ ] Tier displayed correctly
- [ ] Renew date displayed for paid tiers
- [ ] All action buttons launch Stripe Customer Portal session
- [ ] Free variant shows upgrade CTA + compare-plans link

### Account

- [ ] Email read-only; change goes through Clerk
- [ ] Connected accounts editable via Clerk widget
- [ ] 2FA setup via Clerk
- [ ] Delete account confirmation requires typed email match
- [ ] Delete cascades to all dependent records

### Vocabulary

- [ ] No "tracker" / "watch" / "digest" / "development" anywhere
- [ ] No "daily" / "real-time" framing

### Build

- [ ] `pnpm tsc --noEmit` — no type errors
- [ ] `pnpm build` — successful

### Done-criteria from alignment-tasks §6

- [ ] Doc references core-design-philosophy.md as source
- [ ] No "daily / real-time / live / alert / dashboard" framing

---

## 5. Implementation Notes

### Component map

| Component (path)                                      | Status  | Notes                                             |
| ----------------------------------------------------- | ------- | ------------------------------------------------- |
| `src/app/(app)/settings/page.tsx`                     | **NEW** | Top-level page composes nav + active section      |
| `src/app/(app)/settings/SettingsContent.tsx`          | **NEW** | Client component for nav state + form state       |
| `src/components/settings/ProfileSection.tsx`          | **NEW** | Profile fields                                    |
| `src/components/settings/BriefPreferencesSection.tsx` | **NEW** | Default delivery day/time/audience for new briefs |
| `src/components/settings/EmailSection.tsx`            | **NEW** | Email toggle with tier gating                     |
| `src/components/settings/ExportSection.tsx`           | **NEW** | Default export format dropdown with tier gating   |
| `src/components/settings/BillingSection.tsx`          | **NEW** | Stripe Customer Portal launcher                   |
| `src/components/settings/AccountSection.tsx`          | **NEW** | Clerk integration + delete account flow           |
| `src/components/settings/DeleteAccountDialog.tsx`     | **NEW** | Email-confirmation destructive flow               |

### Data needs

- `profiles` table additions:
  - `default_delivery_day` (int 0-6)
  - `default_delivery_time` (HH:MM)
  - `default_brief_audience` (string enum)
  - `default_export_format` (string enum: pdf / markdown / csv / all)
  - `email_delivery_enabled` (bool, already exists)
- `profiles.industry / role / company_size / primary_market` columns retained from v1 (back-compat); demoted in UI; not consumed by generation pipeline
- **No `primary_jtbd` column** — JTBD/intent picker dropped from product entirely (2026-04-22)

### Authentication boundaries

- All sections require authenticated session (`/settings` is protected route)
- Stripe Customer Portal session generated server-side via Stripe SDK
- Delete account flow requires re-authentication via Clerk

### Analytics

- `settings_section_viewed` (section: profile / brief-prefs / email / export / billing / account)
- `settings_field_changed` (section, field_name, old_value, new_value)
- `settings_export_default_changed` (old_value, new_value, tier)
- `settings_email_toggle_changed` (new_value, tier)
- `settings_billing_action` (action: manage / change-plan / cancel / upgrade)
- `settings_delete_account_confirmed` (tier)

---

## 6. Mobile Responsive Behavior

### Desktop (`≥md`)

- Two-column: nav left (240px), content right (flex-1)
- Section transitions: client-side, no full page nav

### Mobile (`<md`)

- Single column
- Nav becomes a horizontal tab strip at top OR a top-positioned select dropdown
- Each section header is `text-lg font-semibold`
- Touch targets ≥44px

---

## 7. Anonymous vs Authenticated

Authenticated-only. Anonymous redirect to `/sign-in` with `redirect_url=/settings`.

---

## 8. Out of scope for v1

- Notification preferences for in-app signals (v3.2 if signals get real-time push)
- Per-brief email opt-out (currently global)
- Vacation / quiet-hours mode (skip emails for X weeks)
- Team / shared-account settings (Business tier feature; v3.2)
- Connected integrations (Slack / Notion / Calendar) — separate integrations doc
- API key management (Pro+ feature) — v3.2

---

## 9. Open questions

1. **Auto-save vs explicit Save?** Auto-save is friendlier; explicit Save reduces risk of accidental changes. Recommendation: auto-save on simple toggles; explicit Save on Profile (multiple fields).
2. **Where does "Sign out" live?** Top-right header (current convention) or settings-page bottom-right? Recommendation: keep top-right consistent with other apps.
3. **Stripe pricing display in Billing section**: pull from Stripe API or hardcode tier prices? Hardcode for v1 (sync risk minimal); API-source in v3.2.
