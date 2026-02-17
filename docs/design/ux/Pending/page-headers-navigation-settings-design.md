# UX Design: Unified Page Headers, Navigation Header & Settings Page

**Status:** UX Design Phase
**Target Audience:** C-suite, executives, decision-makers, SMB owners, professionals
**References:** [core-design-philosophy.md](core-design-philosophy.md), [design-theme.md](design-theme.md)

---

## 1. Context & Problem

Three related inconsistencies degrade the professional feel of SignalBrief:

### A. Inconsistent Page Headers
Every page implements its own header pattern. The audit found:

| Inconsistency | Examples |
|---|---|
| **Title sizes vary wildly** | Explore: `text-4xl`, Settings/Edit Watch: `text-3xl`, Trackers/Digest: `text-2xl`, Signal detail: `text-xl` |
| **Container widths differ** | `container mx-auto`, `max-w-3xl`, `max-w-4xl`, `max-w-2xl`, none |
| **Vertical spacing varies** | `py-6`, `py-8`, `pb-16` with no rationale |
| **Back navigation inconsistent** | 3 different implementations with different spacing, icons, text |
| **Subtitle treatment varies** | Some pages have subtitles (`text-lg` vs `text-sm`), most don't |
| **Border separators** | Digest and Signal detail have `border-b`; others don't |

### B. App Navigation Header Gaps
- Brand name still says **"News Aggregator"** (should be "SignalBrief")
- **No active page highlighting** — user can't tell which page they're on
- **No mobile responsive collapse** — nav links overflow on small screens (marketing header has Sheet drawer; app header doesn't)
- **No user menu** — no avatar, no quick access to account/sign-out
- **No Explore link** — core discovery feature missing from navigation
- "Create Tracker" label not updated to "Create Watch"

### C. Settings Page Design Issues
- **Hardcoded colors**: `bg-gray-50`, `text-gray-900` instead of semantic tokens
- **No organization**: 7 sections dumped on one scroll with no navigation
- **Title size mismatch**: `text-3xl` (unique to this page)
- **No mobile optimization**: Long scroll with no collapsing or section navigation
- **No accessibility landmarks**: Sections lack `<section>` + `aria-label`

### What This Design Must Do
1. **Standardize page headers** — one reusable pattern across all pages
2. **Fix the app navigation** — brand name, active states, mobile collapse, user menu
3. **Redesign settings** — tabbed organization, semantic colors, consistent header

---

## 2. Research Foundation

| Pattern | Source | Application |
|---|---|---|
| Top-nav with active indicator | Linear, Stripe Dashboard, Vercel — all use underline or background highlight for current route | Active page state in our header |
| Grouped settings with tabs | GitHub Settings, Stripe Dashboard, Linear Settings — tab-based organization for 5+ setting groups | Settings page reorganization into 3 tabs |
| Consistent page header system | Carbon Design System "Page Header" pattern — title + subtitle + breadcrumb + actions in standard slots | Unified `PageHeader` component spec |
| Mobile responsive nav collapse | NN/g "Mobile Navigation" (2023) — hamburger + drawer for 4+ items | Sheet drawer on mobile (same as marketing header) |
| User avatar in header | Clerk `UserButton`, GitHub, Linear, Notion — avatar in top-right corner with dropdown for account/sign-out | Replace settings-page-only sign-out |
| Breadcrumb for deep pages | NN/g "Breadcrumbs" (2023) — use on pages 2+ levels deep; omit on top-level pages | Back navigation on digest, signal detail, edit watch |
| Sticky tab bar | Apple Settings, Linear Settings — tabs stay visible while content scrolls | Settings tab navigation |

---

## 3. User Flow

### Navigation Header (all pages)
```
User lands on any app page
  → Sees: [SignalBrief logo] — [My Watches] [Explore] [Settings] — [+ Create Watch] [Avatar]
  → Current page is visually highlighted (underline/bg)
  → On mobile: [SignalBrief] — [+ Create Watch] [Avatar] [☰]
     → ☰ opens Sheet drawer with nav links
```

### Page Header (standardized)
```
[← Back to {parent}]          ← Only on child pages (digest, signal, edit)
[Page Title]                   ← Standardized: text-2xl font-bold tracking-tight
[Subtitle or description]      ← Optional: text-sm text-muted-foreground
[Action area]                  ← Optional: right-aligned buttons (Create Watch, etc.)
```

### Settings Page
```
User navigates to /settings
  → Sees standard page header: "Settings"
  → Tab bar: [Account] [Preferences] [Usage]
  → Default tab: Account
  → Each tab shows relevant sections as cards
  → Tabs persist in URL as ?tab=account|preferences|usage
```

---

## 4. Page/Component Structure

### A. Unified Page Header Spec

A **design specification** (not a React component — that's for engineering) for consistent page headers across all pages.

**Slots:**

```
┌─────────────────────────────────────────────────────┐
│ [← Back to {parent}]                                │  ← Slot 1: Back navigation (optional)
│                                                     │
│ [Page Title]                    [Action button(s)]  │  ← Slot 2: Title row (required) + actions (optional)
│ [Subtitle / description]                            │  ← Slot 3: Subtitle (optional)
│ [Metadata line]                                     │  ← Slot 4: Metadata (optional, e.g. stats, timestamp)
└─────────────────────────────────────────────────────┘
```

**Applied per page:**

| Page | Back Nav | Title | Subtitle | Actions | Metadata |
|---|---|---|---|---|---|
| `/trackers` (My Watches) | No | "My Watches" | "Monitors your topics and delivers structured briefs on schedule." | "Create Watch" button | Stats line (active watches, credits) |
| `/explore` | No | "Explore" | "Curated watches built by our research team." | — | — |
| `/settings` | No | "Settings" | — | — | — |
| `/digest/[id]` | "← Back to My Watches" | `{trackerTitle}` | — | Share button | Timestamp + metrics |
| `/development/[id]` | "← Back to Brief" | `{signalTitle}` | — | — | Importance + sources + date |
| `/watch/create` | "← Back to My Watches" | "Create Watch" | "Describe what you want to monitor." | — | — |
| `/watch/[id]/edit` | "← Back to My Watches" | "Edit Watch" | "Update your watch settings and schedule." | — | — |

### B. App Navigation Header Structure

**Desktop (md and up):**
```
┌──────────────────────────────────────────────────────────────────────┐
│  [SignalBrief]          [My Watches]  [Explore]  [Settings]    [+ Create Watch]  [Avatar]  │
│                         ─────────                                                          │
│                         (active underline)                                                 │
└──────────────────────────────────────────────────────────────────────┘
```

**Mobile (below md):**
```
┌──────────────────────────────────────────────┐
│  [SignalBrief]           [+ icon]  [Avatar]  [☰]  │
└──────────────────────────────────────────────┘
         ☰ opens Sheet drawer:
         ┌─────────────────┐
         │  My Watches      │
         │  Explore          │
         │  Settings         │
         │  ──────────       │
         │  Create Watch     │
         └─────────────────┘
```

**Nav items:**
1. **My Watches** → `/trackers`
2. **Explore** → `/explore`
3. **Settings** → `/settings`
4. **Create Watch** (CTA button) → `/watch/create`
5. **User Avatar** → Clerk `UserButton` (includes sign-out, account management)

**Active state:** The current route gets a bottom border indicator (`border-b-2 border-primary`) on desktop. On mobile drawer, the active item gets `bg-accent/10` background.

### C. Settings Page Structure (Tabbed)

**Tab 1: Account** (default)
- Email (read-only, from Clerk)
- Current Plan + Upgrade button (free tier)
- Subscription Management (paid tiers — Stripe portal link)
- Sign Out button

**Tab 2: Preferences**
- Theme & Appearance (dark mode toggle + palette selector)
- Profile Context (industry, role, company size, primary market)

**Tab 3: Usage**
- Flex Credits (remaining, monthly allowance, reset date)
- Automation Slots (daily/weekly briefing counts, link to trackers)
- Data Retention (history days)

---

## 5. UI Specifications

### A. Page Header Specs

**Back Navigation (when present):**
- Typography: `text-sm font-medium text-muted-foreground`
- Hover: `hover:text-foreground transition-colors`
- Icon: `ArrowLeft` (lucide), `h-4 w-4`, inline with text via `inline-flex items-center gap-1.5`
- Spacing: `mb-4` below back nav

**Title:**
- Typography: `text-2xl font-bold tracking-tight text-foreground`
- **All pages use `text-2xl`** — no exceptions. This is the standard.
- On mobile: remains `text-2xl` (no responsive size change needed — 24px is readable)

**Subtitle (when present):**
- Typography: `text-sm text-muted-foreground leading-relaxed`
- Spacing: `mt-1` below title
- Max 1-2 lines. Describes what the page does, not marketing copy.

**Action Area (when present):**
- Right-aligned on desktop: `flex items-center justify-between` on the title row
- Below title on mobile: `flex flex-col gap-3 md:flex-row md:items-start md:justify-between`

**Metadata Line (when present):**
- Typography: `text-sm text-muted-foreground`
- Spacing: `mt-2` below title/subtitle
- Uses `·` separator between items: `flex items-center gap-1.5 flex-wrap`

**Container:**
- All pages use: `container mx-auto px-4 py-8 sm:px-6 lg:px-8`
- Exception: Reading-focused pages (digest, signal detail) use `max-w-3xl mx-auto px-4 py-8` per core philosophy section 10 (optimal line length)
- No more `py-6` or `pb-16` variations

**Border separator:**
- **Remove** inconsistent border-b from digest and signal detail headers
- The page header is separated from content by spacing alone (`mb-6` after header block)
- Exception: Signal detail retains `border-b` after title+metadata because it transitions to structured labeled sections (SITUATION, IMPACT, etc.) that need visual separation

### B. App Navigation Header Specs

**Container:**
- `border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60`
- Height: `h-14` (44px mobile touch-friendly, was h-16 — slightly more compact for content-first)
- Inner: `container mx-auto flex items-center justify-between px-4 sm:px-6 lg:px-8`

**Brand:**
- Text: "SignalBrief" (replaces "News Aggregator")
- Typography: `text-lg font-semibold tracking-tight text-foreground`
- Links to `/trackers` (home for authenticated users)

**Nav Links (desktop):**
- Typography: `text-sm font-medium`
- Default: `text-muted-foreground hover:text-foreground transition-colors`
- Active: `text-foreground` + bottom border `border-b-2 border-primary` (2px underline indicator)
- Active detection: Match current pathname prefix (e.g., `/trackers` matches `/trackers` and `/watch/*`)
- Spacing: `gap-6` between items
- Layout: `hidden md:flex items-center gap-6`

**Create Watch CTA (desktop):**
- `Button variant="default" size="sm"` — primary style, compact
- Text: "Create Watch"
- Links to `/watch/create`

**User Avatar:**
- Clerk `<UserButton />` component — provides avatar, account settings, sign-out
- Size: default (32px)
- Removes need for sign-out on settings page

**Mobile (below md):**
- Show: Brand + Create Watch icon button (`Plus` icon) + UserButton + hamburger (`Menu` icon)
- Hamburger opens `Sheet` (shadcn) from right side
- Sheet contains: nav links as stacked full-width buttons + "Create Watch" link
- Active item in sheet: `bg-accent/10 text-foreground` background

**Accessibility:**
- `<nav aria-label="Main navigation">`
- Active link: `aria-current="page"`
- Mobile menu button: `aria-label="Open navigation menu"` + `aria-expanded`
- Focus ring on all interactive elements

### C. Settings Page Specs

**Page Header:**
- Uses standard page header spec: `text-2xl font-bold tracking-tight`, no subtitle
- Container: `container mx-auto px-4 py-8 sm:px-6 lg:px-8`

**Background:**
- Remove `bg-gray-50` — use default `bg-background` (semantic token)
- Remove all hardcoded `text-gray-*` — use `text-foreground` / `text-muted-foreground`

**Tab Bar:**
- Uses shadcn `Tabs` component
- 3 tabs: "Account", "Preferences", "Usage"
- Tab list: `border-b` style (not pill/button style — matches intelligence platform aesthetic)
- Active tab: `border-b-2 border-primary text-foreground font-medium`
- Inactive tab: `text-muted-foreground hover:text-foreground`
- Spacing: `mt-6` below page header, `mb-6` above content
- Tab state persisted in URL search params: `?tab=account|preferences|usage`
- Default tab: `account`

**Section Cards (within tabs):**
- Each section: `Card` component with `p-6` padding
- Section title: `text-lg font-semibold text-foreground mb-4`
- Spacing between cards: `space-y-6`
- Max width: `max-w-3xl` (reading-focused, not full container width — settings are forms, not dashboards)

**Tab Content Mapping:**

**Account tab:**
| Section | Fields | Notes |
|---|---|---|
| Account Info | Email (read-only), Current Plan badge | Plan shown as Badge (Free/Starter/Pro/Business) |
| Plan & Billing | Upgrade button (free tier) OR Manage Subscription button (paid) | Consolidates upgrade + Stripe portal into one section |
| Sign Out | Sign Out button | Kept for users who prefer explicit sign-out over avatar menu. Destructive variant in settings context. |

**Preferences tab:**
| Section | Fields | Notes |
|---|---|---|
| Theme & Appearance | Dark mode toggle, Palette selector | Existing `ThemeSettings` component (already well-built) |
| Profile Context | Industry, Role, Company Size, Primary Market | Existing `ProfileSection` component (auto-save pattern) |

**Usage tab:**
| Section | Fields | Notes |
|---|---|---|
| Flex Credits | Credits remaining, monthly allowance, reset date | Read-only display |
| Automation Slots | Daily/weekly slot counts, "Manage Watches →" link | Read-only display |
| Data Retention | History retention days | Read-only display |

**Mobile Responsive:**
- Tab bar scrolls horizontally if needed (unlikely with 3 tabs, but safe)
- Cards stack vertically (already default)
- Form controls use full width on mobile

---

## 6. Content Strategy

### Page Headers
- Titles use user-facing nomenclature: "My Watches" (not "Trackers"), "Explore" (not "Explore Intelligence Briefs")
- Subtitles describe function, not market: "Monitors your topics and delivers structured briefs on schedule."
- Explore subtitle simplified from `text-lg` marketing copy to `text-sm` functional description

### Navigation
- Nav items match page titles exactly: "My Watches", "Explore", "Settings"
- CTA says "Create Watch" (not "Create Tracker")
- Brand links to `/trackers` (authenticated home)

### Settings
- Tab names are short, scannable: "Account", "Preferences", "Usage"
- Section descriptions kept minimal — form labels do the work
- Remove sign-out from settings page body if Clerk UserButton is in header (keep as secondary option with less prominence)

---

## 7. Anonymous vs Authenticated Variants

### Navigation Header
- **Authenticated:** Full nav with My Watches, Explore, Settings + Create Watch CTA + UserButton avatar
- **Anonymous:** Brand + "Sign In" ghost button + "Get Started Free" primary button (matches marketing header pattern)
- Anonymous users on shared pages (digest, explore) see auth CTA in header instead of nav links

### Page Headers
- Authenticated pages show back navigation to parent
- Anonymous shared pages (digest via share link) show auth CTA in place of back nav (existing pattern, keep)

### Settings
- Settings page is auth-protected — no anonymous variant needed

---

## 8. Mobile Responsive Behavior

### Navigation Header
| Element | Desktop (md+) | Mobile (<md) |
|---|---|---|
| Brand | Text "SignalBrief" | Text "SignalBrief" |
| Nav links | Horizontal row with active underline | Hidden, in Sheet drawer |
| Create Watch | Text button | Icon-only button (`Plus` icon) |
| User avatar | `UserButton` | `UserButton` (compact) |
| Hamburger | Hidden | Visible, opens Sheet |

### Page Headers
| Element | Desktop | Mobile |
|---|---|---|
| Title + actions | Side by side (`justify-between`) | Stacked (`flex-col gap-3`) |
| Title size | `text-2xl` | `text-2xl` (same) |
| Metadata | Inline row | Wrapping row (`flex-wrap`) |

### Settings
| Element | Desktop | Mobile |
|---|---|---|
| Tab bar | Horizontal tabs | Horizontal tabs (scrollable if needed) |
| Cards | `max-w-3xl` centered | Full width with `px-4` padding |
| Form controls | Standard width | Full width |

---

## 9. Verification Checklist

### Navigation Header
- [ ] Brand says "SignalBrief", links to `/trackers`
- [ ] Nav items: My Watches, Explore, Settings — all link correctly
- [ ] Active page has underline indicator on correct item
- [ ] "Create Watch" CTA visible and links to `/watch/create`
- [ ] Clerk UserButton renders with avatar, sign-out works
- [ ] Mobile: hamburger opens Sheet with all nav items
- [ ] Mobile: active item highlighted in Sheet
- [ ] Anonymous variant shows Sign In / Get Started buttons
- [ ] All interactive elements have focus indicators
- [ ] `aria-current="page"` on active link

### Page Headers (per-page)
- [ ] All pages use `text-2xl font-bold tracking-tight` for title
- [ ] Container widths standardized (container or max-w-3xl for reading)
- [ ] Vertical padding standardized to `py-8`
- [ ] Back navigation uses consistent pattern (ArrowLeft + gap-1.5 + mb-4)
- [ ] Subtitles use `text-sm text-muted-foreground` consistently
- [ ] Settings page uses semantic color tokens (no hardcoded gray-*)
- [ ] Explore header reduced from `text-4xl` to `text-2xl`

### Settings Page
- [ ] 3 tabs render: Account, Preferences, Usage
- [ ] Default tab is Account
- [ ] Tab state persists in URL (`?tab=...`)
- [ ] Account tab: email, plan badge, billing section, sign-out
- [ ] Preferences tab: theme settings, profile context
- [ ] Usage tab: credits, slots, retention
- [ ] All sections use `Card` with semantic tokens
- [ ] No hardcoded `bg-gray-50` or `text-gray-900` anywhere
- [ ] Tab content transitions without page reload
- [ ] Mobile: tabs accessible, cards full width

---

## Key Files to Modify

### Navigation
- `src/components/Header.tsx` — Complete rewrite (brand, nav items, active states, mobile drawer, UserButton)
- `src/app/(app)/layout.tsx` — May need client wrapper for pathname detection

### Page Headers (apply standard pattern)
- `src/app/(app)/explore/ExploreHeader.tsx` — Reduce title to text-2xl, simplify subtitle
- `src/app/(app)/settings/page.tsx` — Replace hardcoded styles, add tabs
- `src/app/(app)/watch/[id]/edit/EditWatchContent.tsx` — Standardize header
- `src/app/(app)/watch/create/` — Add page header with back nav
- `src/app/(app)/digest/[id]/DigestPageHeader.tsx` — Standardize spacing
- `src/components/watches/WatchesHeader.tsx` — Align with standard pattern
- `src/app/(app)/development/[id]/DevelopmentDetailContent.tsx` — Standardize back nav

### Settings
- `src/app/(app)/settings/page.tsx` — Major restructure: tabs, semantic colors, reorganized sections
- Existing components reused as-is: `ThemeSettings.tsx`, `ProfileSection.tsx`, `SubscriptionManagement.tsx`, `SignOutButton.tsx`

### Existing Components to Reuse
- `Sheet` from shadcn/ui (`src/components/ui/sheet.tsx`) — for mobile nav drawer
- `Tabs` from shadcn/ui — for settings tabs (may need to add if not installed)
- `Button` variants — existing, no changes needed
- `Card` — existing, for settings sections
- `UserButton` from `@clerk/nextjs` — for avatar/account menu
- Marketing header's mobile drawer pattern (`src/components/marketing/MarketingHeader.tsx`) — reference for implementation
