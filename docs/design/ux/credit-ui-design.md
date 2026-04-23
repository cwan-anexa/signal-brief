# Credit UI Design v1: Action-Count Framing

**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.8
**Date:** 2026-04-22
**Priority:** P1 (post-launch polish)
**Scope:** Credit balance display + manual-regen CTA + Ask UI framing + exhaustion banner. Pervasive across header/account menu, brief page, and ask UI.

---

## Context

Credits today are shown as a bare number (e.g., "1,247 credits") in the header or account menu. Bare numbers don't communicate **what credits are for** in workflow terms. The user has to mentally translate "1,247 credits" into "how many things can I do?"

The asymmetry between the dominant cheap action (Ask follow-up = 1 credit) and the rare expensive action (Manual regen = 8 credits) is also invisible. Users either over-estimate or under-estimate what their balance enables.

This design adds **action-count translation** to credit displays, names the use cases for each action type, and crafts an exhaustion-state banner that preserves the artifact promise (your scheduled brief still arrives) when credits run out.

---

## Design Principles

| Principle                                        | Source                                               | Application                                                        |
| ------------------------------------------------ | ---------------------------------------------------- | ------------------------------------------------------------------ |
| Convert system metrics to user-meaningful counts | NN/g "Numbers in UI" 2023                            | Credits → "~156 questions or ~155 mid-week regens"                 |
| Name the use case at the moment of expense       | UX writing best practices (Wix, Stripe)              | Manual regen CTA names "when a big story breaks mid-week"          |
| Soft scarcity, never alarmist                    | Healthy SaaS subscription messaging (Notion, Linear) | Exhaustion banner reinforces artifact promise; doesn't punish      |
| Don't expose internal accounting details         | Card density principle (philosophy §6)               | No "credits used / credits earned this month" breakdown by default |

---

## 1. Credit Balance Display

### 1.1 Default format (header / account menu)

```
1,247 credits · ~156 questions or ~155 mid-week regens
```

**Specs:**

- Class: `text-sm text-muted-foreground` (header) or `text-base text-foreground` (account menu)
- Number formatting: comma separators (1,247 not 1247)
- Conversion math:
  - `~{floor(credits / 1)} questions` (1 credit per question, but bounded by tier-specific Q&A monthly cap if applicable)
  - `or ~{floor(credits / 8)} mid-week regens` (8 credits per regen)
- Separator: `·` (em-spaced middle-dot)

### 1.2 Compact variant (header on narrow viewport)

```
1,247 credits
```

- Just the number on `<md` viewports
- Tooltip on hover/tap: "~156 questions or ~155 mid-week regens"

### 1.3 Detail page (account menu / settings)

```
Your credits

  1,247 available
  • ~156 follow-up questions (1 credit each)
  • ~155 mid-week brief regenerations (8 credits each)

  Resets monthly · 1,500 credits/mo on Pro
```

- Card-style, full account-menu surface
- Each conversion line on its own row with bullet
- Reset cadence + tier note in `text-xs text-muted-foreground`

### 1.4 Free user variant

```
40 credits · ~40 questions or ~5 brief generations
Lifetime allowance — upgrade for monthly resets
```

- Free has no monthly reset; mark "lifetime"
- Append upgrade CTA inline as `text-xs text-primary hover:underline` link

---

## 2. Manual Regenerate CTA

### 2.1 Placement

Available on the Brief page (next to Share / Export / Ask) and on `/watch/edit/[id]` (top-right).

### 2.2 Default state (sufficient credits)

```
[Regenerate this week's brief (8 credits)]
```

- Variant: `Button variant="outline" size="sm"`
- Icon: `RefreshCw` from lucide-react

### 2.3 Hover / focus tooltip

```
Regenerate this week's brief (8 credits)
Use when a big story breaks mid-week and you need an updated view.
Your scheduled brief still arrives Monday.
```

- Tooltip body: `text-xs text-muted-foreground max-w-xs`
- 3 lines: action + use case + reassurance

### 2.4 Confirmation modal

```
Regenerate "EU Fintech Regulation"?

This costs 8 credits.
Your current brief will be replaced with a fresh one.
Past briefs from this brief stay in your archive.

[Cancel]   [Regenerate (8 credits)]
```

- Confirm button: `Button variant="default"` — explicit cost in label

### 2.5 Insufficient credits state

```
[Regenerate (8 credits)] (disabled)
```

- Hover tooltip: "Not enough credits. [Add credit pack] or [upgrade]."
- Click on disabled: opens credit-pack purchase modal directly

### 2.6 During regeneration

```
[Regenerating…] (with spinner)
```

- Disabled while polling
- Toast on success: "Regenerated. View new brief."
- Auto-navigate to new brief on completion

---

## 3. Ask UI Framing

### 3.1 Default state (Ask button on Brief or Signal page)

```
[Ask a question about this brief (1 credit)]
```

- Variant: `Button variant="outline" size="sm"` (or `default` on signal-detail addendum)
- Cost surfaced inline in label — no hidden charge

### 3.2 Inside Ask chat panel

**Input placeholder:**

> Ask anything about this brief or its signals…

**Below input, helper line:**

```
Each question uses 1 credit · {credits_remaining} left this month
```

- Class: `text-xs text-muted-foreground`
- Updates after each question fires

### 3.3 Insufficient credits state

```
[Ask] (disabled)
```

Replaced with helper:

```
You've used all your credits this month.
Your scheduled brief still arrives Monday.
[Add credit pack] [Upgrade for more]
```

---

## 4. Exhaustion Banner

### 4.1 Trigger

- Renders on `/trackers`, `/brief/[id]`, `/signal/[id]`, and `/watch/edit/[id]` when `credits_remaining === 0`
- Dismissible, persists in `localStorage` for 24h after dismiss
- Re-shows after 24h or on credit reset (whichever first)

### 4.2 Layout

```
┌──────────────────────────────────────────────────────────────────┐
│ ℹ  You've used all your credits this month.                      │
│    Your next scheduled brief still arrives Monday.               │
│    Want mid-week flexibility? [Add credit pack] [Upgrade] ✕     │
└──────────────────────────────────────────────────────────────────┘
```

**Specs:**

- Container: `bg-muted/40 border border-border rounded-md px-4 py-3 flex items-start gap-3`
- Info icon: `text-muted-foreground` (NOT amber/red — this is informational, not alarming)
- Body text: `text-sm text-foreground`
- Headline `font-medium`
- Reassurance line `text-sm text-foreground` (separate paragraph)
- CTAs: `Button variant="link" size="sm"` for both
- Dismiss: `X` icon top-right with `aria-label="Dismiss"`

### 4.3 Free user variant

```
ℹ You've used all your lifetime credits.
  Upgrade to Starter for 300 credits/month and weekly autopilot delivery.
  [Upgrade for $7.99/mo] ✕
```

### 4.4 Why this framing

- **Not punishing**: "You've used all credits" is neutral; "You're out!" is alarming
- **Reassures the artifact promise**: "Your next scheduled brief still arrives Monday" reminds the user that scheduled value continues even at zero credits
- **Two upgrade paths**: credit pack (no commitment) + tier upgrade (long-term) — respects user choice

---

## 5. Microcopy

| Surface                         | Copy                                                                                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header credit display           | "{n} credits · ~{q} questions or ~{r} mid-week regens"                                                                                            |
| Compact (mobile) credit display | "{n} credits"                                                                                                                                     |
| Account menu detail             | "Your credits · {n} available · ~{q} follow-up questions · ~{r} mid-week brief regenerations"                                                     |
| Free credit display             | "{n} credits · ~{q} questions or ~{r} brief generations · Lifetime allowance — [upgrade for monthly resets]"                                      |
| Regenerate button (default)     | "Regenerate this week's brief (8 credits)"                                                                                                        |
| Regenerate tooltip              | "Use when a big story breaks mid-week and you need an updated view. Your scheduled brief still arrives Monday."                                   |
| Regenerate confirmation         | "Regenerate \"{title}\"? This costs 8 credits. Your current brief will be replaced. Past briefs stay in your archive."                            |
| Regenerate disabled tooltip     | "Not enough credits. [Add credit pack] or [upgrade]."                                                                                             |
| Ask button                      | "Ask a question about this brief (1 credit)"                                                                                                      |
| Ask helper                      | "Each question uses 1 credit · {n} left this month"                                                                                               |
| Ask disabled                    | "You've used all your credits this month. Your scheduled brief still arrives Monday. [Add credit pack] [Upgrade for more]"                        |
| Exhaustion banner (paid)        | "You've used all your credits this month. Your next scheduled brief still arrives Monday. Want mid-week flexibility? [Add credit pack] [Upgrade]" |
| Exhaustion banner (Free)        | "You've used all your lifetime credits. Upgrade to Starter for 300 credits/month and weekly autopilot delivery. [Upgrade for $7.99/mo]"           |

---

## 6. Verification Checklist

### Credit display

- [ ] Header / account menu shows action-count translation (not bare number) at default viewport
- [ ] Compact (mobile) variant shows bare number with tooltip translation
- [ ] Account menu detail card shows per-action breakdown
- [ ] Free variant marks lifetime allowance + upgrade hint

### Manual regen CTA

- [ ] Button label includes "(8 credits)" cost
- [ ] Tooltip names use case + reassures scheduled delivery
- [ ] Confirmation modal explicitly states cost in confirm CTA label
- [ ] Disabled state when credits < 8; click opens purchase modal

### Ask UI

- [ ] Ask button label includes "(1 credit)" cost
- [ ] Chat panel helper shows remaining credits, updates per question
- [ ] Disabled state preserves artifact promise + offers two upgrade paths

### Exhaustion banner

- [ ] Renders only when `credits_remaining === 0`
- [ ] Dismissible; persists 24h dismissal in localStorage
- [ ] Tone is informational, not alarming (no red/amber color)
- [ ] Reassures scheduled delivery still works
- [ ] Free / paid variants per §4

### Vocabulary

- [ ] No "use", "consume", "burn" verbs around credits — neutral "uses" only
- [ ] No "out of credits" / "ran out" — "used all your credits" instead
- [ ] No "limit" / "quota" / "exhausted" — workflow-positive language

### Build

- [ ] `pnpm tsc --noEmit` — no type errors
- [ ] `pnpm build` — successful

### Done-criteria from alignment-tasks §6

- [ ] Doc references core-design-philosophy.md as source
- [ ] No "daily / real-time / live / alert / dashboard" framing

---

## Implementation Notes

### Component changes

| Component (path)                                    | Status                  | Notes                                                                        |
| --------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------- |
| `src/components/header/CreditDisplay.tsx`           | **NEW** or **MODIFIED** | Action-count translation; compact variant for mobile                         |
| `src/components/account/CreditDetailCard.tsx`       | **NEW**                 | Account menu detail surface                                                  |
| `src/components/brief/RegenerateBriefButton.tsx`    | **NEW**                 | Tooltip + confirmation flow + cost-in-label                                  |
| `src/components/brief/AskButton.tsx`                | **MODIFIED**            | Cost-in-label                                                                |
| `src/components/chat/AskInputHelper.tsx`            | **NEW** or **MODIFIED** | Remaining-credits live count                                                 |
| `src/components/banners/CreditExhaustionBanner.tsx` | **NEW**                 | Page-level banner with dismissal logic                                       |
| `src/lib/credit-format.ts`                          | **NEW**                 | `creditsToActionCount(n)` helper returns `{ questions, regens, briefs }` map |

### Data needs

- `credits_remaining` already in user profile / context
- Tier info to determine reset cadence (lifetime for Free; monthly for paid)
- localStorage key for banner dismissal: `credit_banner_dismissed_until` (timestamp)

### Analytics

- `credit_balance_viewed` (location: header / account / brief, value)
- `regen_clicked` (brief_id, credits_remaining, confirmed_or_canceled)
- `ask_clicked` (brief_id, credits_remaining)
- `exhaustion_banner_shown` (location, tier)
- `exhaustion_banner_dismissed` (location, tier)
- `exhaustion_banner_upgrade_clicked` (location, tier, target_tier)

---

## Out of scope

- Per-user credit pack purchase flow (separate engineering work — design doc `credit-system-simplification-plan.md` covers)
- Detailed credit usage history view ("last 10 transactions") — v3.2
- Auto-recharge toggle ("when below 50, add a pack") — v3.2
- Refund / reversal flows for canceled regenerations — engineering policy decision
