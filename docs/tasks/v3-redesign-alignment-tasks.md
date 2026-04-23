# v3.1 Redesign Alignment Tasks

**Created:** 2026-04-22
**Canonical reference:** [`docs/design/ux/app-positioning-v3-workflow-pivot.md`](../design/ux/app-positioning-v3-workflow-pivot.md)
**Purpose:** Checklist of docs that actively contradict v3.1 positioning/tier/cadence and need editing during the redesign pass.

Each item: what to change, why it conflicts, and which v3 section to align with.

---

## 🔴 Needs rewrite — actively contradicts v3.1

These docs have daily-cadence framing, old tier numbers, or stale slot structures baked into their core content. Don't cherry-pick edits — plan a full rewrite per doc.

### 1. `docs/design/ux/daily-brief-email-design.md`

- [ ] **Rename the file** to `weekly-brief-email-design.md`
- [ ] Rewrite all "Daily Brief" references to "Weekly Brief" (header, subject lines, section titles, body copy)
- [ ] Drop the "DAILY BRIEFING" header treatment; replace with weekly equivalent
- [ ] Update subject-line pattern — remove "daily" from dynamic templates
- [ ] Update section 1 Context — remove "highest-frequency touchpoint" daily framing; weekly is now the cadence
- [ ] Re-validate research sources (Bloomberg First Word, Axios Smart Brevity, Morning Brew) — most still apply but cite them for _weekly synthesis_ patterns, not daily
- [ ] Update references pointing into this file (grep `daily-brief-email-design.md` across the repo)
- **Align with:** v3 §2 (positioning), §4.1 (weekly-only principle), §4.2 (tier email-delivery column)

### 2. `docs/design/ux/watch-cadence-design.md`

- [ ] Delete the Daily Slots column from the tier limits table
- [ ] Update tier numbers: Free 0w / Starter 2w / Pro 10w / Business 30w (weekly slots only)
- [ ] Five-scenario cadence picker → three scenarios (free / paid-with-slot-available / paid-at-slot-limit)
- [ ] Remove "Tier Education — Free users see what automation looks like" section that references daily slots
- [ ] Rewrite §Context — "Automation as Core Paid Value" still holds, but drop daily-cadence framing
- [ ] Retire the "Daily Briefing" option from the inline cadence picker UI spec; only "Weekly" and "Manual" remain
- [ ] Update the SlotAssignmentDialog behavior spec to match
- **Align with:** v3 §4.1 (design principle), §4.2 (tier structure), §4.6 (conversion triggers)

### 3. `docs/design/ux/watches-design-v3.md`

- [ ] Rewrite status line format: `✓ 2 daily briefs · 1 weekly` → `✓ 2 weekly briefs on autopilot` (or equivalent; see v3 §0 TL;DR hero-copy options for voice)
- [ ] CadenceBadge component: retire the "Daily" variant; only "Weekly" and "Manual" remain
- [ ] Per-card metric "Tomorrow 6AM" → "Monday 6AM" or next-weekly-occurrence pattern
- [ ] Curated watch fallback: "Updated daily" → "Updated weekly" (always weekly now for curated)
- [ ] Update all checklist items at §Acceptance — line `Status line default: "✓ {N} daily briefs · {N} weekly"` → weekly-only format
- [ ] "Automation as value" narrative: keep the framing, drop daily specificity
- **Align with:** v3 §2.3 (what changes in brand messaging), §4.2 (tier numbers)

### 4. `docs/technical/implementation/daily-brief-email-implementation-plan.md`

- [ ] Rename to `weekly-brief-email-implementation-plan.md`
- [ ] Replace `daily-cron.ts` references with `weekly-cron.ts` (or confirm existing weekly-cron handles this)
- [ ] Remove or update `send-daily-user-emails.ts` references
- [ ] Update `last_daily_email_sent_date` field references (may need column rename to `last_email_sent_date`)
- [ ] Rewrite implementation sequence — email delivery is now tied to weekly-slot generation schedule, not a 7am daily cron
- **Align with:** v3 §7.2 (tier structure layer — "delete daily-cron.ts"), §7.3 (workflow features)

---

## ⚠️ Pointer added, content edits still needed

These docs have v3 pointers now but the body content still references old positioning. Less urgent than 🔴 rewrites — edit during the redesign pass when you're already in the file.

### 5. `docs/design/ux/landing-page-design.md`

- [ ] Current hero ("Clarity before your morning meeting") — **keep**, compatible with v3
- [ ] Trust line: `50+ curated watches · Free to follow · No credit card` — swap "watches" → "briefs" (nomenclature) and verify count is current
- [ ] Section 3 (Pricing transparency block) — update tier numbers + cadence descriptions to v3.1
- [ ] Hero subheadline may need minor edit to reinforce workflow framing vs. just "structured briefs"
- **Align with:** v3 §2.2 (hero copy variants), §4.2 (tier table)

### 6. `docs/design/ux/onboarding-page-design.md`

- [ ] Review schedule-selection step — remove Daily option, default to Weekly
- [ ] Update copy that frames the product as "daily brief" arrival
- [ ] Confirm that free-tier onboarding demonstrates manual generation (not scheduled) so the upgrade-to-autopilot trigger is intact
- **Align with:** v3 §4.1 (weekly-only principle), §4.2 (free tier structure)

### 7. `docs/design/ux/marketing-pages-design.md`

- [ ] Update pricing-page tier copy to v3.1 structure (2 slots / 10 slots / 30 slots + credit counts)
- [ ] Update feature-comparison tables — remove daily cadence references; add exports and team-share as Pro/Business differentiators
- [ ] Update FAQ entries that mention "daily briefs"
- **Align with:** v3 §4.2 (tier table), §4.6 (conversion triggers)

### 8. `docs/design/ux/watch-create-page-design.md`

- [ ] Remove "Daily" option from cadence picker UI spec
- [ ] Update tier-aware messaging to reference weekly slots only
- **Align with:** v3 §4.1 (design principle), §4.2 (tier slots)

### 9. `docs/design/ux/watch-editing-design.md`

- [ ] Same as watch-create — remove Daily cadence option references
- [ ] Update edit-flow tier-limit messaging
- **Align with:** v3 §4.2

### 10. `docs/design/ux/watch-form-standardization-design.md`

- [ ] Remove Daily cadence from shared form cadence picker spec
- [ ] Verify tier-limit enforcement patterns match v3 allocations
- **Align with:** v3 §4.2

### 11. `docs/design/ux/digest-page-design-v2.md`

- [ ] Verify "digest" vocabulary throughout (should already be "brief" per nomenclature)
- [ ] Check for any daily-cadence language in metadata/header descriptions
- [ ] Update any tier-gated feature references
- **Align with:** core-design-philosophy.md (nomenclature) + v3 §4.2 (tier-gated features)

### 12. `docs/design/ux/user-flow-map.md`

- [ ] Update any flow step that references "daily email arrives" to weekly cadence
- [ ] Verify free-tier flow reflects manual-only generation (no auto-trigger)
- [ ] Update upgrade-trigger flow points to match v3 §4.6 conversion triggers
- **Align with:** v3 §4.6 (conversion triggers)

### 13. `docs/technical/implementation/landing-page-v3-implementation-plan.md`

- [ ] Verify hero copy + pricing sections align with v3.1 positioning
- [ ] Update any tier-limit variables referenced in component specs
- **Align with:** v3 §2.2 (hero), §4.2 (tier)

### 14. `docs/technical/implementation/credit-system-simplification-plan.md`

- [ ] Verify credit-action mapping matches v3 §4.3 (1 credit = cached Q&A, 4 = live-web Q&A, 8 = manual brief regen)
- [ ] Confirm credit pack SKUs match v3 §7.3 if addressed (small/medium/large)
- **Align with:** v3 §4.3 (credit mapping), §7.3 (credit packs)

### 15. `docs/technical/PAYMENT.md`

- [ ] Tier limit references in payment testing guide — update to v3.1 numbers
- [ ] Stripe config unchanged (prices same), but subscription-provisioning limits need sync
- **Align with:** v3 §4.2

### 16. `docs/technical/tdd/.claude-tdd-reference.md`

- [ ] Check for daily-cron references in architecture summary
- [ ] Update tier-structure quick-reference if present
- **Align with:** v3 §4.2

---

## ✅ Already aligned — no action

For reference, these docs don't need editing:

- `docs/design/ux/brief-page-design-v2.md` — daily mentions are research citations, not product claims
- `docs/design/ux/signal-detail-page-design-v3.md` — no daily/tier dependencies
- `docs/design/ux/auth-pages-design.md` — positioning-agnostic
- `docs/design/ux/og-image-design.md` — visual, positioning-agnostic
- `docs/design/ux/design-theme.md` — typography/color, positioning-agnostic
- `docs/design/ux/explore-page-design.md` — curated briefs already weekly (verify during pass)
- `docs/design/ux/core-design-philosophy.md` — nomenclature/voice stays; pointer added to v3 for positioning/tier

---

## 🗄️ Already superseded — do not edit

These have SUPERSEDED banners; historical only:

- `docs/design/ux/app-positioning-v2.md`
- `docs/technical/implementation-plan-tier-system.md` (partial — only auth/DB/Stripe sections still valid)

---

## Out of scope for this codebase's redesign pass

The business planning repo (`/Users/tszfungwan/Repo/signalbrief-business-planning/`) has its own stale positioning references. Handle during the next business-planning refresh, not this pass:

- `00-signalbrief-product-summary.md`
- `02-brand-messaging.md`
- `03-pricing-monetization-plan.md`

If sharing any of those externally before that refresh, flag that v3.1 in _this_ repo is the current source of truth.

---

## Working notes

- Every 🔴 doc should get fully rewritten in one pass, not edited line-by-line
- Every ⚠️ doc should be reviewed during its adjacent redesign task — don't make a separate pass just for pointer edits
- When closing a task, verify the change by grepping for tell-tale old-positioning phrases: `daily brief`, `daily briefing`, `Flex Credit` (capital F), `daily slot`, `25 tracker`, `100 tracker`
- If a doc gets a full rewrite, drop its ⚠️/🔴 marker in v3 §11 to ✅
