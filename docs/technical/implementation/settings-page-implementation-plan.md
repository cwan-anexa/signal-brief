# Settings Page — Engineering Implementation Plan

**Design doc:** [`docs/design/ux/settings-page-design.md`](../../design/ux/settings-page-design.md)
**Driven by:** v3.1 design sprint — [`docs/design/ux/v3.1-design-plans-index.md`](../../design/ux/v3.1-design-plans-index.md) P1 #9
**Priority:** P1 (post-launch polish — critical bits are Email opt-in/out and Cancel/Delete flows)
**Date:** 2026-04-22

---

## 1. Implementation Overview

**Summary:** Ship the first comprehensive Settings page with 6 sections: Profile (demographic fields retained as optional/demoted), Brief preferences (new-brief defaults), Email (on/off toggle, tier-gated), Export (default format, Pro+ tier-gated), Billing (Stripe Customer Portal delegate), Account (Clerk delegate + delete account). v3.1-specific removals: daily delivery time control, email frequency toggles. v3.1-specific additions: Export default format, Brief preferences section.

**Inherited product decisions:**

- Demographic fields (industry/role/company_size/primary_market) are retained in DB for back-compat but **demoted visually** and explicitly marked as "not used to generate your briefs"
- No JTBD / "Primary JTBD" field
- Email preferences collapse to on/off — no daily/weekly frequency picker

**Dependencies:**

- `src/lib/tiers.ts` from Pricing plan — export format availability per tier, email delivery gating
- `UpgradeModal` + `TierGatedTooltip` from Pricing plan
- `CancellationDowngradeBanner` from Pricing plan T9
- Clerk for email/2FA/connected accounts (existing)
- Stripe Customer Portal session (existing `/api/stripe/create-portal-session`)

---

## 2. Architecture & Data Model

### Database Changes

**New `profiles` columns:**

| Column                       | Type                                                | Purpose                                         |
| ---------------------------- | --------------------------------------------------- | ----------------------------------------------- |
| `default_delivery_day`       | SMALLINT (0-6) nullable                             | Pre-populates DeliveryDayPicker on Create Brief |
| `default_delivery_time_slot` | TEXT (morning/afternoon/evening) nullable           | Pre-populates time picker                       |
| `default_brief_audience`     | TEXT nullable                                       | Pre-populates Create Brief audience select      |
| `default_export_format`      | TEXT (pdf/markdown/csv/all) nullable, default 'pdf' | Drives Export button default                    |

`email_delivery_enabled` already exists; verified during T1.

**Retained (no changes):** `profiles.industry`, `role`, `company_size`, `primary_market` — demoted in UI but not removed from DB.

**No `primary_jtbd` column** — intentional (dropped from product).

### API Changes

**New endpoint: `PATCH /api/profile`** (likely exists — verify) extended with new columns. Zod schema adds: `default_delivery_day`, `default_delivery_time_slot`, `default_brief_audience`, `default_export_format`.

**New endpoint: `DELETE /api/account`** — hard-deletes user + cascades. Guarded by Clerk re-auth.

**Reuses existing:**

- `POST /api/stripe/create-portal-session` for billing actions
- `POST /api/settings/email-preferences` (existing) for email toggle

### Component Hierarchy

**New files:**

| Component                 | File                                                  | Purpose                                              |
| ------------------------- | ----------------------------------------------------- | ---------------------------------------------------- |
| `SettingsContent`         | `src/app/(app)/settings/SettingsContent.tsx`          | Client component with nav state + section switching  |
| `SettingsNav`             | `src/components/settings/SettingsNav.tsx`             | Left nav (desktop) / tab strip (mobile)              |
| `ProfileSection`          | `src/components/settings/ProfileSection.tsx`          | Display name + optional demographic fields (demoted) |
| `BriefPreferencesSection` | `src/components/settings/BriefPreferencesSection.tsx` | Default delivery day/time/audience                   |
| `EmailSection`            | `src/components/settings/EmailSection.tsx`            | on/off toggle with tier gating                       |
| `ExportSection`           | `src/components/settings/ExportSection.tsx`           | Default export format with tier gating               |
| `BillingSection`          | `src/components/settings/BillingSection.tsx`          | Tier display + Stripe portal launcher                |
| `AccountSection`          | `src/components/settings/AccountSection.tsx`          | Clerk integration + delete flow                      |
| `DeleteAccountDialog`     | `src/components/settings/DeleteAccountDialog.tsx`     | Email-confirmation destructive modal                 |

**Modified:**

| Component                         | Changes                                           |
| --------------------------------- | ------------------------------------------------- |
| `src/app/(app)/settings/page.tsx` | Rewrite to render `SettingsContent`; add metadata |
| Profile repo or API               | Add new columns to accepted fields                |

**Reused:**

- `Switch`, `Select`, `Button`, `Dialog` (shadcn)
- `UpgradeModal`, `TierGatedTooltip`, `CancellationDowngradeBanner` (Pricing plan)
- `DeliveryDayPicker` (Onboarding v2 T3) — reused in BriefPreferencesSection for day + time pickers
- Clerk `<UserProfile>` or equivalent for email/2FA/OAuth connections

### State Management

- Server-side fetch of profile on page load; client-side section switching (URL hash: `#profile`, `#email`, etc.).
- Auto-save on blur via existing PATCH endpoint with optimistic UI.
- Delete flow: modal state + typed-email-match validation.

### Repository & Actor Pattern Compliance

- Profile reads/writes through `profile-repository.ts` (existing).
- New delete flow uses `actor` context from `getActor()`.

---

## 3. Code Reuse Analysis

- Reuses Clerk for identity management (email/2FA/OAuth).
- Reuses Stripe Customer Portal for billing.
- Reuses Pricing plan's Upgrade modal + Tier-gated tooltip.
- Reuses Onboarding v2's DeliveryDayPicker.
- Net-new: 9 components + `DELETE /api/account` endpoint + 4 schema columns.

---

## 4. Database Performance Assessment

- New columns all nullable; no index additions.
- Profile query: existing `getProfile(userId)` — no change in shape.
- Cost: **Low**.

---

## 5. Workstream Breakdown

**T1**: Migration — add 4 new `profiles` columns; verify `email_delivery_enabled` exists. **Small.**

**T2**: Extend `profile-repository.ts` + `PATCH /api/profile` schema to accept new columns. Unit + integration tests. **Small.**

**T3**: Create `DELETE /api/account` endpoint with Clerk re-auth guard + cascade-delete logic. **Medium.**

**T4**: Create `SettingsContent` + `SettingsNav` (composition shell with URL-hash section switching). **Medium.**

**T5**: Create `ProfileSection` — display name (Clerk-backed) + demoted demographic selects + helper text "not used to generate your briefs". Auto-save on blur. **Medium.**

**T6**: Create `BriefPreferencesSection` — reuses DeliveryDayPicker for default day + time; default audience select. Helper text clarifies "applies to new briefs only". **Medium.**

**T7**: Create `EmailSection` — shadcn `Switch` toggle gated by tier (disabled for Free with upgrade hint). Calls existing email-preferences endpoint. **Small.**

**T8**: Create `ExportSection` — dropdown for default format (PDF/Markdown/CSV/All). Tier-gated: Free/Starter see locked dropdown with upgrade hint. Pro/Business enable formats per `TIERS.features.export`. **Medium.**

**T9**: Create `BillingSection` — tier line + renew date + 3 action buttons delegating to Stripe Customer Portal. Free variant shows Upgrade CTA + Compare plans link. Integrates `CancellationDowngradeBanner` (Pricing T9). **Medium.**

**T10**: Create `AccountSection` — Clerk `<UserProfile>` for email/2FA/connected accounts; "Delete account" destructive CTA opening `DeleteAccountDialog`. **Medium.**

**T11**: Create `DeleteAccountDialog` — typed-email-match confirmation; disabled Delete button until match; calls `DELETE /api/account`; signs out on success. **Medium.**

**T12**: Analytics events — `settings_section_viewed`, `settings_field_changed`, `settings_export_default_changed`, `settings_email_toggle_changed`, `settings_billing_action`, `settings_delete_account_confirmed`. **Small.**

**T13**: E2E tests — section navigation via URL hash; profile auto-save; email toggle persistence; export format change affects Brief page Export default; billing action opens Stripe portal; delete account flow with typed-email-match + account actually removed. **Large.**

**T14**: Vocab sweep — no "daily delivery time", "daily summary", "weekly summary", "notification preferences" in settings copy. **Small.**

### Dependency Graph

```
T1 (schema) ──→ T2 (repo/API) ──→ [T5, T6, T7, T8] (sections that write to profile)
T3 (delete endpoint) ──→ T11 (delete dialog)
T4 (shell) ──→ [T5, T6, T7, T8, T9, T10] (sections) → T11 → T12 (analytics) → T13 (E2E) → T14 (vocab)
```

---

## 6. Testing Strategy

Unit: each section renders correctly per tier; dialog flow; API schema validation.

Integration: T2 (PATCH profile); T3 (DELETE account cascade verification).

E2E (T13): 8 flow tests covering all sections.

Coverage target: >85%.

---

## 7. Migration & Rollout

- Schema migration (T1) first — additive nullable, zero-downtime.
- UI behind optional flag; default on at launch.
- Delete-account path tested in staging extensively before prod enable.

---

## 8. Risk Assessment

| Risk                                                                       | Severity | Mitigation                                                                                        |
| -------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------- |
| Delete account cascade misses tables, leaves orphan data                   | High     | T3 integration test asserts every related table cleaned; Supabase FK constraints enforce cascade  |
| Stripe portal session token leak                                           | Medium   | Session URL is short-lived + single-use; no long-term token storage                               |
| Demographic fields accidentally read by pipeline                           | Low      | Verified zero reads in Onboarding v2 T2; surveillance via linter rule optional                    |
| Email toggle desync between Clerk and profile                              | Low      | Single source of truth = `profiles.email_delivery_enabled`; Clerk webhooks don't touch this field |
| Export default format change doesn't propagate to Brief page Export button | Medium   | T13 E2E verifies round-trip                                                                       |

---

## 9. Verification Checklist

- [ ] `profiles` has 4 new columns; migration tested
- [ ] `/settings` renders with desktop 2-col (nav + content) and mobile tab strip
- [ ] Profile section: display name primary + 4 demographic selects demoted with helper "not used to generate"
- [ ] No JTBD field anywhere in Profile
- [ ] Brief preferences: default delivery day + time + audience; reuses DeliveryDayPicker
- [ ] No "Daily delivery time" control
- [ ] No "Cadence" / "Frequency" pickers
- [ ] Email section: shadcn Switch with tier gating (Free disabled + upgrade hint)
- [ ] No "Daily summary" / "Weekly summary" frequency toggles
- [ ] Export section: dropdown with tier-gated options (PDF/Markdown for Pro; + CSV for Business)
- [ ] Free/Starter see locked Export dropdown with upgrade hint
- [ ] Billing section: tier + renew date + 3 actions delegate to Stripe portal
- [ ] Free billing variant: Upgrade CTA + Compare plans
- [ ] Cancellation flow shows `CancellationDowngradeBanner` before confirmation
- [ ] Account section: Clerk widget for email/2FA/OAuth; destructive Delete button
- [ ] Delete dialog: typed-email-match required; disabled until match
- [ ] Successful delete signs user out; account removed from DB + Clerk
- [ ] Analytics events fire
- [ ] E2E flows pass
- [ ] `pnpm tsc --noEmit`, `pnpm build`, `pnpm lint` clean

---

## Summary

**14 tasks** shipping first comprehensive Settings page with 6 sections.

NEW: `SettingsContent`, `SettingsNav`, 6 Section components, `DeleteAccountDialog`, `DELETE /api/account` endpoint, 4 profile schema columns.

Demographic fields retained for back-compat but demoted visually and marked non-pipeline. No JTBD, no daily delivery time, no frequency toggles.

Prerequisites: `src/lib/tiers.ts` from Pricing plan; `DeliveryDayPicker` from Onboarding v2 T3; `UpgradeModal`/`TierGatedTooltip`/`CancellationDowngradeBanner` from Pricing plan.
