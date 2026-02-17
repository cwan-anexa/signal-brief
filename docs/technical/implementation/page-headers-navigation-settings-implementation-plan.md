# Engineering Plan: Unified Page Headers, Navigation Header & Settings Page

## Context

Every app page implements its own header pattern with inconsistent title sizes (`text-4xl`, `text-3xl`, `text-2xl`), container widths, spacing, and back navigation. The app navigation header still says "News Aggregator", has no mobile responsive collapse, no active page highlighting, no user avatar, and is missing the Explore link. The settings page uses hardcoded `bg-gray-50`/`text-gray-900` colors and dumps all sections in one scroll with no organization.

This plan standardizes all page headers via a shared `PageHeader` component, rewrites the app navigation header, and restructures settings with tabbed navigation.

**Design spec:** `docs/design/ux/Pending/page-headers-navigation-settings-design.md`

---

## 1. Architecture

**No database changes. No API changes. Purely frontend.**

### New Components

| Component | Location | Purpose |
|-----------|----------|---------|
| `PageHeader` | `src/components/PageHeader.tsx` | Reusable page header with slots: back nav, title + actions, subtitle, metadata |

### Modified Components

| Component | Changes |
|-----------|---------|
| `src/components/Header.tsx` | Complete rewrite (brand, nav, active states, mobile drawer, UserButton) |
| `src/app/(app)/settings/page.tsx` | Tabs (Account/Preferences/Usage), semantic tokens, PageHeader |
| `src/components/explore/ExploreHeader.tsx` | Title `text-4xl` → `text-2xl`, subtitle `text-lg` → `text-sm` |
| `src/components/tracker/WatchesHeader.tsx` | Align spacing with PageHeader pattern |
| `src/components/digest/DigestPageHeader.tsx` | Standardize back nav pattern |
| `src/app/(app)/watch/create/CreateWatchContent.tsx` | Use PageHeader for back nav + title |
| `src/app/(app)/watch/[id]/edit/EditWatchContent.tsx` | Use PageHeader for back nav + title |
| `src/app/(app)/development/[id]/DevelopmentDetailContent.tsx` | Standardize back nav pattern |

### Reused Components (no changes needed)

- `Sheet` from `src/components/ui/sheet.tsx` — mobile nav drawer
- `Tabs` with `variant="line"` from `src/components/ui/tabs.tsx` — settings tabs
- `Card` — settings section containers
- `Button` — Create Watch CTA
- `UserButton` from `@clerk/nextjs` — avatar/account/sign-out
- `ThemeSettings`, `ProfileSection`, `SubscriptionManagement`, `SignOutButton` — reused as-is inside settings tabs
- `MarketingHeader.tsx` — reference pattern for mobile Sheet drawer implementation

---

## 2. Workstream Breakdown

### T1: Create `PageHeader` Reusable Component

**Dependencies:** None
**Complexity:** Small
**Files:** `src/components/PageHeader.tsx` (create)

Props interface with optional slots:
- `backHref` + `backLabel` — renders ArrowLeft + link (`text-sm font-medium text-muted-foreground`, `mb-4`)
- `title` (required) — `text-2xl font-bold tracking-tight`
- `subtitle` — `text-sm text-muted-foreground mt-1`
- `actions` — ReactNode, right-aligned on desktop, below title on mobile
- `metadata` — ReactNode, `text-sm text-muted-foreground mt-2`
- `className` — for container overrides
- `borderBottom` — boolean, default false (signal detail exception)

---

### T2: Rewrite App Navigation Header

**Dependencies:** None (parallel with T1)
**Complexity:** Medium
**Files:** `src/components/Header.tsx` (rewrite)

Implementation details:
- `"use client"` — needed for `usePathname()`, Sheet state, UserButton
- Brand: "SignalBrief" → `/trackers`, `text-lg font-semibold tracking-tight`
- Height: `h-14`
- Desktop nav (`hidden md:flex items-center gap-6`):
  - "My Watches" → `/trackers`
  - "Explore" → `/explore`
  - "Settings" → `/settings`
  - Active: `text-foreground border-b-2 border-primary`
  - Inactive: `text-muted-foreground hover:text-foreground`
- Active route matching logic:
  - `/trackers` active when pathname starts with `/trackers`, `/watch`, `/digest`, `/development`
  - `/explore` active when pathname starts with `/explore`
  - `/settings` active when pathname starts with `/settings`
- Create Watch CTA: `Button variant="default" size="sm"` on desktop, icon-only (`Plus`) on mobile
- Clerk `UserButton` (32px)
- Mobile (`md:hidden`): hamburger (Menu icon) → Sheet from right with stacked nav links, active item gets `bg-accent/10`
- Accessibility: `<nav aria-label="Main navigation">`, `aria-current="page"`, `aria-expanded` on hamburger, `aria-label="Open navigation menu"`
- `data-testid="header-loaded"`

---

### T3: Redesign Settings Page with Tabs

**Dependencies:** T1
**Complexity:** Medium
**Files:** `src/app/(app)/settings/page.tsx` (rewrite)

Implementation details:
- `"use client"` — for `useSearchParams()` tab state
- Use `PageHeader` with title "Settings"
- Replace all `bg-gray-50` → `bg-background`, `text-gray-900` → `text-foreground`, `bg-white` → `bg-card`
- `Tabs` with `variant="line"`, 3 tabs: Account, Preferences, Usage
- Tab state: read/write `?tab=` search param, default "account"
- Content area: `max-w-3xl`
- Each section: `Card` with `p-6`, `space-y-6` between cards

Tab content mapping:
- **Account:** Account Info (email + plan badge), Plan & Billing (upgrade or manage subscription), Sign Out
- **Preferences:** ThemeSettings, ProfileSection (reuse existing components as-is)
- **Usage:** Flex Credits display, Automation Slots display, Data Retention display

- `data-testid="settings-loaded"`

---

### T4: Apply PageHeader to All App Pages

**Dependencies:** T1
**Complexity:** Medium (parallel with T3)

**Files & changes:**

1. `src/components/explore/ExploreHeader.tsx`:
   - Title: "Explore" (was "Explore Intelligence Briefs"), `text-2xl` (was `text-4xl`)
   - Subtitle: "Curated watches built by our research team." `text-sm` (was `text-lg`)
   - Keep search input + anon CTA below header section

2. `src/components/tracker/WatchesHeader.tsx`:
   - Already `text-2xl` — align spacing with PageHeader conventions
   - Keep inline stats (page-specific, not PageHeader's job)

3. `src/components/digest/DigestPageHeader.tsx`:
   - Standardize back nav: ArrowLeft + `gap-1.5` + `mb-4` pattern
   - Keep metadata row and share button

4. `src/app/(app)/watch/create/CreateWatchContent.tsx`:
   - Replace inline back nav + title with `PageHeader`
   - Back: "Back to My Watches" → `/trackers`
   - Title: "Create Watch"
   - Subtitle: "Describe what you want to monitor."
   - Keep limit indicator as action slot

5. `src/app/(app)/watch/[id]/edit/EditWatchContent.tsx`:
   - Replace inline back nav + title with `PageHeader`
   - Back: "Back to My Watches" → `/trackers`
   - Title: "Edit Watch"
   - Subtitle: "Update your watch settings and schedule."

6. `src/app/(app)/development/[id]/DevelopmentDetailContent.tsx`:
   - Standardize back nav to match PageHeader pattern
   - Keep `border-b` after title+metadata (design spec exception)

---

### T5: E2E Test & Selector Updates

**Dependencies:** T2, T3, T4
**Complexity:** Small

- Update any E2E selectors referencing old text ("Create Tracker" → "Create Watch", "News Aggregator" → "SignalBrief", "Trackers" → "My Watches")
- Ensure `data-testid` attributes present on Header, Settings
- Run full E2E suite to catch regressions

---

### Dependency Graph

```
[T1, T2] → [T3, T4] → T5
```

T1 + T2 parallel → T3 + T4 parallel (both need T1) → T5 last

---

## 3. Testing Strategy

### Unit Tests
- `PageHeader`: renders with all slot combinations (all props, minimal, back nav only, actions only)
- `Header`: active state detection for each route group

### E2E Tests (Gold Standard)
- Navigation: brand links to `/trackers`, active underline correct per route
- Mobile: hamburger opens drawer, links work, drawer closes
- Settings: tabs switch, URL param updates, sub-components render in correct tabs
- All pages: correct title text rendered

### data-testid Requirements
- `header-loaded` on Header
- `settings-loaded` / `settings-loading` on Settings
- Maintain existing testids on all modified pages

---

## 4. Risk Assessment

| Risk | Severity | Mitigation |
|------|----------|------------|
| Header becomes client component | Low | Negligible hydration cost (~30 lines HTML). Already needs client for Sheet + UserButton. Standard Next.js pattern. |
| Settings tab URL param conflicts | Low | Dedicated `tab` param, preserve other params |
| E2E selector breakage | Medium | Update selectors in same PR, run full suite |
| ExploreHeader search positioning after title change | Low | Keep search outside PageHeader — PageHeader only handles title block |

---

## 5. Verification

1. `pnpm tsc --noEmit` — no type errors
2. `pnpm lint` — no warnings
3. `pnpm build` — succeeds
4. Visual smoke test on all pages: `/trackers`, `/explore`, `/settings`, `/watch/create`, any digest page, any signal detail page
5. Mobile responsive check (Chrome DevTools) on all above pages
6. Verify: brand "SignalBrief", active underline, mobile drawer, UserButton, settings tabs, consistent title sizes
7. Run E2E: `pnpm test:e2e`
