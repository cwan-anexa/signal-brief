# Pricing Page Design v1: 2-Variable Tier Expression

**Aligned with:** [`core-design-philosophy.md`](./core-design-philosophy.md) and [`app-positioning-v3-workflow-pivot.md`](./app-positioning-v3-workflow-pivot.md)
**Driven by:** [`v3.1-design-alignment-tasks.md`](./v3.1-design-alignment-tasks.md) §2.13
**Date:** 2026-04-22
**Priority:** P0 (launch-blocking — 4-variable framing contradicts v3.1 simplification)
**Scope:** Standalone /pricing page + in-app upgrade prompts + tier-gated UI tooltips. Coordinates with `landing-page-design-v2.md` §7 (which embeds a pricing block) and `PAYMENT.md` (engineering implementation).

---

## Context

Current pricing page (and in-app upgrade prompts) reflect a 4-variable tier model (topic cap × daily slots × weekly slots × credits). v3.1 collapses this to 2 variables:

1. **Weekly slots** — how many briefs deliver on autopilot per week
2. **Monthly credits** — how many manual actions (Q&A 1/credit; manual regen 8/credit)

Plus one differentiator that v1 hid: **unlimited brief configs.** Users can save as many briefs as they want; the slot cap is only on scheduled delivery.

This doc specifies:

1. The standalone `/pricing` page (4-card comparison table)
2. In-app upgrade prompt components (cap-reached banner, gated-control tooltips)
3. The tier-comparison vocabulary that all upgrade surfaces reuse

---

## 1. Standalone Pricing Page (`/pricing`)

### 1.1 Page structure

```
0. Marketing Header (sticky, auth-aware)
1. ABOVE THE FOLD: Hero — "Pricing designed for your cadence"
2. TIER COMPARISON: 4-card grid with 2-variable rewrite
3. WHAT'S A WEEKLY SLOT: explanation strip
4. FAQ: 5-7 common questions
5. FINAL CTA
6. Footer
```

### 1.2 Hero

```
                Pricing designed for your cadence

       Weekly briefs on autopilot. Unlimited configs.
              Pay only for the actions you take.
```

- Heading: `text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-center`
- Sub: `text-base sm:text-lg text-muted-foreground text-center max-w-2xl mx-auto mt-5`
- Section: `py-16 lg:py-20 text-center`

### 1.3 Tier comparison (the centerpiece)

**Layout:**

```
┌──────────┐  ┌──────────┐  ┌──────────────┐  ┌──────────┐
│   Free   │  │ Starter  │  │  ⭐ Pro       │  │ Business │
│   $0     │  │  $7.99   │  │   $19.99     │  │  $49.99  │
│  /forever│  │  /month  │  │   /month     │  │  /month  │
│          │  │          │  │              │  │          │
│ ─────    │  │ ─────    │  │ ─────        │  │ ─────    │
│          │  │          │  │              │  │          │
│ Manual   │  │ 2 weekly │  │ 10 weekly    │  │ 30 weekly│
│ only     │  │ slots    │  │ slots        │  │ slots    │
│          │  │ (auto)   │  │ (auto)       │  │ (auto)   │
│          │  │          │  │              │  │          │
│ 40 life- │  │ 300/mo   │  │ 1,500/mo     │  │ 5,000/mo │
│ time crd │  │ credits  │  │ credits      │  │ credits  │
│          │  │          │  │              │  │          │
│ Unlimited│  │ Unlimited│  │ Unlimited    │  │ Unlimited│
│ configs  │  │ configs  │  │ configs      │  │ configs  │
│          │  │          │  │              │  │          │
│ —        │  │ Email    │  │ Email        │  │ Email    │
│          │  │ delivery │  │ delivery     │  │ delivery │
│          │  │          │  │              │  │          │
│ —        │  │ —        │  │ Export       │  │ Export   │
│          │  │          │  │ PDF + MD     │  │ PDF+MD+CSV│
│          │  │          │  │              │  │          │
│ —        │  │ —        │  │ Priority gen │  │ Priority │
│          │  │          │  │              │  │          │
│ —        │  │ —        │  │ —            │  │ Team     │
│          │  │          │  │              │  │ share (3)│
│          │  │          │  │              │  │          │
│ 14-day   │  │ 90-day   │  │ 1-year       │  │ 2-year   │
│ history  │  │ history  │  │ history      │  │ history  │
│          │  │          │  │              │  │          │
│ [Start   │  │ [Start   │  │ [Start Pro]  │  │ [Start   │
│  Free]   │  │  Starter]│  │              │  │ Business]│
└──────────┘  └──────────┘  └──────────────┘  └──────────┘
```

### 1.4 Pricing card specs

**Container:**

- Default: `rounded-md border border-border bg-card p-6`
- Pro highlight: `border-primary border-2 shadow-lg relative` + ribbon

**Pro ribbon:**

```
┌─ ⭐ Most popular ─┐
└────────────────────┘
```

- Position: `absolute top-0 right-0 -translate-y-1/2 px-3 py-1`
- Background: `bg-primary text-primary-foreground rounded-full text-xs font-semibold`

**Tier name:** `text-lg font-semibold tracking-tight`

**Price block:**

- Number: `text-4xl font-bold` (e.g., "$19.99")
- Cadence: `text-sm text-muted-foreground` (e.g., "/month")

**Feature rows:**

- Container: `space-y-3 mt-6 text-sm`
- Each row: `flex items-start gap-2`
- Bullet style:
  - "✓" green check for included
  - "—" em-dash for not included
  - "⭐" for differentiator (unlimited configs)

**Differentiator emphasis:** "Unlimited brief configs" gets `text-foreground font-medium` while other rows are `text-muted-foreground`. This is the visual hook that v1 missed.

**CTA:**

- Free: `Button variant="outline" size="sm" className="w-full mt-6"` — "Start Free"
- Starter / Pro / Business: `Button variant="default" size="sm" className="w-full mt-6"` — "Start [Tier]"
- All CTAs: `/sign-up?tier=[tier]` for new users; `/billing/change-plan?tier=[tier]` for existing logged-in users

### 1.5 "What's a weekly slot?" explanation strip

```
─────────────────────────────────────────────

What's a weekly slot?
A scheduled brief delivered every week on autopilot.

What are credits?
Each follow-up question = 1 credit.
Each mid-week brief regeneration = 8 credits.

What does "unlimited configs" mean?
Save as many brief recipes as you want. Schedule the ones
you want delivered weekly (limited by your plan's weekly slots).
```

- Section: `py-12 bg-muted/20 border-y border-border/30`
- Container: `max-w-3xl mx-auto px-4`
- Question lines: `text-base font-semibold mt-4`
- Answer lines: `text-sm text-muted-foreground leading-relaxed`

### 1.6 FAQ

5-7 questions. Examples:

- "Can I switch plans?"
- "What happens to my credits if I cancel?"
- "Do unused weekly slots roll over?"
- "What payment methods do you accept?"
- "Is there a free trial of Pro?"
- "Can I export my data if I cancel?"
- "How does team-share work on Business?"

Each in `Accordion` shadcn primitive. Default-collapsed.

### 1.7 Final CTA

```
                  Ready to stop researching on Sunday night?

                       [Start Free]   [Start Pro for $19.99/mo]
```

Mirrors landing-page-v2 final CTA.

---

## 2. In-App Upgrade Prompt Components

### 2.1 Cap-reached banner (Briefs page)

**Triggered:** Paid user reaches their weekly-slot cap.

```
┌──────────────────────────────────────────────────────────────────┐
│ ⚠ You've used all 10 of your weekly slots.                      │
│   Pause an existing brief or upgrade to add more.                │
│   [Manage briefs]   [Upgrade to Business]                        │
└──────────────────────────────────────────────────────────────────┘
```

**Specs:**

- Container: `bg-amber-500/10 border border-amber-500/20 rounded-md px-4 py-3 flex items-start gap-3`
- Icon: `text-amber-600`
- Body text: `text-sm text-foreground`
- 2-variable framing: "weekly slots" + cap number
- CTAs: `Button variant="link" size="sm"` for both

### 2.2 Out-of-credits banner (any page)

Already designed in `credit-ui-design.md` §4 — reused.

### 2.3 Tier-gated control tooltip pattern

Used wherever a feature is hidden behind tier gating (Export buttons, advanced features).

**Pattern:**

```
[Export] (disabled, cursor-help)
         ↓ on hover ↓
┌──────────────────────────────────────────┐
│ Export to PDF · Pro feature              │
│ — from $19.99/mo                         │
│ [Upgrade to Pro →]                        │
└──────────────────────────────────────────┘
```

**Specs:**

- Tooltip container: `bg-popover border border-border rounded-md shadow-md p-3 max-w-xs`
- Headline: `text-sm font-medium text-foreground`
- Pricing line: `text-xs text-muted-foreground mt-1`
- CTA: `text-xs text-primary hover:underline mt-2 inline-flex items-center gap-1`

**Behavior:**

- Hover (desktop) / long-press (mobile) shows tooltip
- Click on disabled control opens upgrade modal directly (skip the tooltip on click)

### 2.4 Upgrade modal

Triggered by:

- Click on disabled tier-gated control
- Click on Upgrade CTA in any banner
- Click on "Upgrade" button in BriefsHeader

**Layout:**

```
┌──────────────────────────────────────────────────────────────────┐
│ Upgrade to Pro                                              [✕]  │
│                                                                    │
│ You'll get:                                                       │
│                                                                    │
│  ✓ 10 weekly briefs on autopilot (you have 2)                   │
│  ✓ 1,500 credits / month (you have 300)                          │
│  ✓ Export to PDF + Markdown                                      │
│  ✓ Priority generation                                           │
│  ✓ 1-year history                                                │
│                                                                    │
│ $19.99/month · Cancel anytime                                    │
│                                                                    │
│ [Continue to checkout]   [Compare plans]                          │
└──────────────────────────────────────────────────────────────────┘
```

**Specs:**

- Modal width: `max-w-md`
- Heading: `text-xl font-semibold`
- Benefits list: `space-y-2 text-sm`
- Each benefit shows current vs target (e.g., "(you have 2)") for clarity
- Price line: `text-base font-medium`
- Primary CTA: `Button variant="default" size="lg"` → Stripe Checkout for that tier
- Secondary: `Button variant="link"` → /pricing

**Variant for Free → Starter:**

Same structure, replace target tier with Starter:

```
✓ 2 weekly briefs on autopilot (you have manual-only)
✓ 300 credits / month (you have 40 lifetime)
✓ Email delivery
✓ 90-day history
```

### 2.5 Cancellation downgrade banner

When a paid user clicks "Cancel subscription" in Settings, show:

```
Before you cancel — you'd lose:
  • Email delivery
  • Weekly autopilot ({n} active briefs would become manual)
  • Export ({format} feature)
  • Extended history (back to 14 days)

[Continue cancellation]   [Keep my plan]
```

This is honest scarcity (per credit-ui-design tone): no manipulation, just facts.

---

## 3. Microcopy

| Surface                                   | Copy                                                                                                                         |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Pricing page heading                      | "Pricing designed for your cadence"                                                                                          |
| Pricing page sub                          | "Weekly briefs on autopilot. Unlimited configs. Pay only for the actions you take."                                          |
| Free tier CTA                             | "Start Free"                                                                                                                 |
| Paid tier CTAs                            | "Start Starter" / "Start Pro" / "Start Business"                                                                             |
| Pro ribbon                                | "⭐ Most popular"                                                                                                            |
| "What's a weekly slot" answer             | "A scheduled brief delivered every week on autopilot."                                                                       |
| "What are credits" answer                 | "Each follow-up question = 1 credit. Each mid-week brief regeneration = 8 credits."                                          |
| "What does unlimited configs mean" answer | "Save as many brief recipes as you want. Schedule the ones you want delivered weekly (limited by your plan's weekly slots)." |
| Cap-reached banner                        | "You've used all {cap} of your weekly slots. Pause an existing brief or upgrade to add more."                                |
| Tier-gated tooltip headline               | "{Feature name} · {Tier} feature"                                                                                            |
| Tier-gated tooltip pricing                | "— from $X.XX/mo"                                                                                                            |
| Upgrade modal heading                     | "Upgrade to {Tier}"                                                                                                          |
| Upgrade modal benefits intro              | "You'll get:"                                                                                                                |
| Upgrade modal price line                  | "$X.XX/month · Cancel anytime"                                                                                               |
| Cancellation downgrade banner             | "Before you cancel — you'd lose: …"                                                                                          |

### Banned upgrade-surface copy

- "Limited time" / "Only X spots left" / "Sale ends in X" — fake urgency
- "Premium" / "VIP" / "Exclusive" — corporate-elitist tone
- "Save X%" — only if there's a real annual discount; v3.1 ships monthly only
- "Unlock" — implies feature lockout; we use "feature" with tier name explicitly

---

## 4. Verification Checklist

### Pricing page

- [ ] Hero copy matches §1.2
- [ ] 4 tier cards render with correct prices
- [ ] Pro highlighted with primary border + ⭐ ribbon
- [ ] Each card shows weekly-slot count + credits + unlimited configs (highlighted)
- [ ] No reference to "topic cap", "daily slots" (4-variable model retired)
- [ ] Differentiator row (unlimited configs) has heavier visual weight
- [ ] Explanation strip explains weekly slot, credits, and configs distinction
- [ ] FAQ renders with collapsed accordion

### Cap-reached banner

- [ ] 2-variable framing: "{n} of {cap} weekly slots"
- [ ] Banner only renders when at cap (not at 80% — that's escalation, different surface)
- [ ] Action CTAs: Manage briefs + Upgrade to next tier

### Tier-gated tooltips

- [ ] Hover shows tooltip with feature name + tier + price
- [ ] Click on disabled control opens upgrade modal directly
- [ ] Long-press on mobile triggers tooltip

### Upgrade modal

- [ ] Heading: "Upgrade to {Tier}"
- [ ] Benefits list shows current vs target counts
- [ ] Primary CTA links to Stripe Checkout
- [ ] Secondary CTA links to /pricing comparison

### Cancellation downgrade banner

- [ ] Lists what user loses (per their current tier)
- [ ] Both CTAs (Continue + Keep) present
- [ ] No manipulative language

### Vocabulary

- [ ] No "topic cap" / "daily slot" / "tracker" / "watch"
- [ ] "Weekly slot" + "credits" + "unlimited configs" used consistently
- [ ] No "premium" / "exclusive" / "limited time" / "unlock"

### Build

- [ ] `pnpm tsc --noEmit` — no type errors
- [ ] `pnpm build` — successful

### Done-criteria from alignment-tasks §6

- [ ] Doc references core-design-philosophy.md as source
- [ ] No "daily / real-time / live / alert / dashboard" framing

---

## 5. Implementation Notes

### Component changes

| Component (path)                                         | Status                  | Notes                                                             |
| -------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------- |
| `src/app/pricing/page.tsx`                               | **NEW** or **MODIFIED** | Standalone /pricing page                                          |
| `src/components/pricing/PricingHero.tsx`                 | **NEW**                 | Hero block                                                        |
| `src/components/pricing/TierCard.tsx`                    | **NEW**                 | Reusable card; props for current vs target tier comparison        |
| `src/components/pricing/SlotExplainerStrip.tsx`          | **NEW**                 | "What's a weekly slot" answer card                                |
| `src/components/pricing/PricingFAQ.tsx`                  | **NEW**                 | Accordion FAQ                                                     |
| `src/components/upgrade/CapReachedBanner.tsx`            | **NEW**                 | Reusable banner shown on /trackers when at cap                    |
| `src/components/upgrade/TierGatedTooltip.tsx`            | **NEW**                 | Reusable tooltip primitive                                        |
| `src/components/upgrade/UpgradeModal.tsx`                | **NEW**                 | Reusable modal triggered from any tier-gated control              |
| `src/components/billing/CancellationDowngradeBanner.tsx` | **NEW**                 | In Settings cancellation flow                                     |
| `src/lib/tiers.ts`                                       | **NEW**                 | Tier metadata source-of-truth (slots, credits, features per tier) |

### Tier source-of-truth

**Critical:** Pricing card content, tier-comparison logic, gating logic, and Stripe product IDs must all read from a single source. Recommendation: `src/lib/tiers.ts` exports a `TIERS` object:

```typescript
export const TIERS = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
    cadence: "forever",
    weeklySlots: 0,
    credits: { amount: 40, reset: "lifetime" },
    features: { emailDelivery: false, export: [], teamShare: 0, history: 14 },
    stripeProductId: null,
  },
  starter: {
    id: "starter",
    name: "Starter",
    price: 7.99,
    cadence: "month",
    weeklySlots: 2,
    credits: { amount: 300, reset: "monthly" },
    features: { emailDelivery: true, export: [], teamShare: 0, history: 90 },
    stripeProductId: "prod_starter",
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 19.99,
    cadence: "month",
    weeklySlots: 10,
    credits: { amount: 1500, reset: "monthly" },
    features: {
      emailDelivery: true,
      export: ["pdf", "markdown"],
      teamShare: 0,
      history: 365,
      priorityQueue: true,
    },
    stripeProductId: "prod_pro",
    highlighted: true,
  },
  business: {
    id: "business",
    name: "Business",
    price: 49.99,
    cadence: "month",
    weeklySlots: 30,
    credits: { amount: 5000, reset: "monthly" },
    features: {
      emailDelivery: true,
      export: ["pdf", "markdown", "csv"],
      teamShare: 3,
      history: 730,
      priorityQueue: true,
    },
    stripeProductId: "prod_business",
  },
};
```

All UI surfaces read from this object — eliminates drift between landing-page pricing block, /pricing page, in-app banners, and Stripe product configuration.

### Analytics

- `pricing_page_viewed` (referrer)
- `pricing_tier_clicked` (tier, source: 'pricing_page' | 'cap_banner' | 'gated_tooltip' | 'upgrade_modal')
- `upgrade_modal_viewed` (current_tier, target_tier, trigger: 'cap' | 'feature_gate' | 'manual')
- `upgrade_modal_continue_clicked` (current_tier, target_tier)
- `cancellation_downgrade_viewed` (current_tier)
- `cancellation_kept_plan` (current_tier)
- `cancellation_continued` (current_tier)

---

## 6. Mobile Responsive Behavior

- Pricing page tier grid: 4-col → 2-col → 1-col stack (Pro card first when stacked)
- Cap-reached banner: full-width with stacked CTAs on mobile
- Upgrade modal: full-screen on mobile (`<sm`), modal on desktop
- Tier-gated tooltips: long-press trigger on mobile

---

## 7. Anonymous vs Authenticated

### Anonymous viewing /pricing

- All tier CTAs link to `/sign-up?tier=[tier]` with tier carried through onboarding to Stripe Checkout
- Free CTA leads to standard signup
- Paid CTAs trigger signup → onboarding → Stripe Checkout post-onboarding

### Authenticated viewing /pricing

- All tier CTAs adjust based on current tier:
  - Same tier: button shows "Current plan" (disabled)
  - Lower tier: "Downgrade to [Tier]"
  - Higher tier: "Upgrade to [Tier]"
- All upgrade flows route through Stripe Customer Portal session

---

## 8. Out of scope for v1

- Annual pricing (12-month commit at discount) — v3.2
- Team plans beyond Business (Enterprise tier with custom pricing) — v3.2
- Add-on credit packs (one-time top-ups) — separate engineering work in `credit-system-simplification-plan.md`
- Promo codes — v3.2
- Refund flows — engineering policy
- Trial period for paid tiers — v3.2 if conversion data warrants

---

## 9. Open questions

1. **Pro vs Starter as default-selected tier on /pricing landing**: Pro is `highlighted=true` but no card is "selected." Recommendation: keep highlight visual only; let user choose actively.
2. **Annual pricing discount**: Common B2B SaaS pattern (~20% off annual). v3.2 candidate but not v3.1.
3. **Showing real customer count or revenue social proof**: "Trusted by 1,200+ knowledge workers" — only if real, defer until launch + traction.
4. **Side-by-side current tier comparison in upgrade modal**: helpful for clarity but adds modal complexity. Recommendation: ship with the current/target benefits list shown side-by-side ("you have X / you'd get Y") inline within bullets — already specified.
