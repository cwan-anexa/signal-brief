# Watch Create Page + Form Standardization — Engineering Plan

## Context

Two UX design documents need to be implemented together:

1. **Watch Create Page** (`watch-create-page-design.md`): Replace the legacy 3-field `CreateTrackerForm` at `/watch/create` with the enriched 5-field WatchForm, cadence picker, brief preview, inspiration cards, AI-generated title with success state, and watch limit awareness.

2. **Watch Form Standardization** (`watch-form-standardization-design.md`): Propagate create page improvements to all 3 watch form surfaces — specifically the Automation Value Block (free tier), outcome-first cadence descriptions (paid tier), sticky mobile bottom bar, `rounded-md` fix, and description text alignment in onboarding.

These are tightly coupled: the CadencePicker changes serve both designs, and the sticky mobile bar pattern is shared across all 3 surfaces.

---

## 1. Implementation Overview

**What's being built:**
- A complete watch creation page replacing the legacy form, with server-side data fetching, enriched form, cadence picker, inspiration cards, success state with AI title + rename, and watch limit awareness
- Cross-surface standardization of CadencePicker (Automation Value Block for free, outcome-first for paid) and sticky mobile CTA bar

**Key technical challenges:**
- CadencePicker refactor must not break existing 44 unit tests while adding new rendering paths
- Sticky mobile bar requires a shared hook (IntersectionObserver) used by 3 different surfaces with different button labels
- Create page needs server component for data fetching + client component for interactivity (same pattern as edit page)
- InspirationSection needs conditional visibility (expanded ≤5 watches, collapsed >5) with lazy API loading

**Dependencies on existing systems:**
- `WatchForm` component (reuse as-is with `mode="create"`)
- `POST /api/trackers` endpoint (already supports enriched settings + cadence)
- `GET /api/trackers/status` (for tier context + watch count)
- `GET /api/explore/curated` (for inspiration cards)
- `SuccessState` component from onboarding (extract/adapt for create page)
- `TIER_LIMITS` from `src/lib/tier/limits.ts`

---

## 2. Architecture & Data Model

### Database Changes
**None.** All data structures already exist (trackers, automation_slots, profiles). No schema changes needed.

### API Changes
**None.** All required endpoints already exist:
- `POST /api/trackers` — creates tracker with enriched settings + cadence
- `PATCH /api/trackers/[id]` — updates tracker (used for rename)
- `GET /api/trackers/status` — tier context, slot counts, watch counts
- `GET /api/explore/curated` — inspiration cards

### Component Hierarchy

**New components:**
| Component | Location | Purpose |
|-----------|----------|---------|
| `CreateWatchContent` | `src/app/(app)/watch/create/CreateWatchContent.tsx` | Client component: form + inspiration + success state |
| `InspirationSection` | `src/app/(app)/watch/create/InspirationSection.tsx` | Conditional inspiration cards (expanded/collapsed) |
| `CreateSuccessState` | `src/app/(app)/watch/create/CreateSuccessState.tsx` | Post-creation success with cadence-aware messaging + "Create another" |
| `useStickyBar` | `src/hooks/use-sticky-bar.ts` | Shared IntersectionObserver hook for sticky mobile CTA |
| `StickyBottomBar` | `src/components/watch/StickyBottomBar.tsx` | Shared sticky bottom bar UI component |

**Modified components:**
| Component | Location | Changes |
|-----------|----------|---------|
| `CadencePicker` | `src/components/watch/CadencePicker.tsx` | Automation Value Block (free), outcome-first descriptions (paid), `rounded-md` |
| Create page | `src/app/(app)/watch/create/page.tsx` | Server component with data fetching (replaces simple wrapper) |
| `FirstWatchStep` | `src/app/(app)/onboarding/FirstWatchStep.tsx` | Sticky bar, description text update |
| `EditWatchContent` | `src/app/(app)/watch/[id]/edit/EditWatchContent.tsx` | Sticky bar |

**Deleted:**
| File | Reason |
|------|--------|
| `CreateTrackerForm.tsx` | Legacy 3-field form, fully replaced |

**Reused (no changes):**
| Component | Purpose |
|-----------|---------|
| `WatchForm` | 5-field form with mode="create" |
| `BriefPreview` | Brief output preview |
| `InspirationCard` | Individual card (from onboarding) |
| `SuccessState` (onboarding) | Reference pattern for create success state |

### State Management
- **Client state:** Form data managed by WatchForm internally; success state + inspiration state in CreateWatchContent
- **Server state:** Profile, tier context, watch count fetched server-side in page.tsx and passed as props
- **No new caching:** All data fetched fresh on page load (same as edit page pattern)

### Repository & Actor Pattern Compliance
- **No new repositories needed** — existing `tracker-repository`, `automation-slot-repository`, `profile-repository` cover all operations
- **No new services needed** — API routes handle creation via existing repositories
- **Server component** uses `auth()` from Clerk + `createServerClient()` from Supabase (same pattern as edit page)
- **Compliant:** All DB access goes through repositories, no direct Supabase calls in components

---

## 3. Code Reuse Analysis

**Existing APIs reused (no changes):**
- `POST /api/trackers` — watch creation with enriched settings
- `PATCH /api/trackers/[id]` — rename after creation
- `GET /api/trackers/status` — tier context + watch count
- `GET /api/explore/curated` — inspiration cards

**Existing components reused (no changes):**
- `WatchForm` — shared form component with `mode="create"`
- `BriefPreview` — brief output preview
- `InspirationCard` — individual inspiration card from onboarding
- shadcn/ui: `Button`, `Input`, `Select`, `Textarea`

**Existing patterns followed:**
- Server component data fetching: mirrors `src/app/(app)/watch/[id]/edit/page.tsx` exactly
- Success state pattern: adapted from `src/app/(app)/onboarding/SuccessState.tsx`
- Inspiration card fetching: extracted from `FirstWatchStep.tsx`
- Back navigation: matches edit page pattern

**What's net-new and why:**
- `CreateWatchContent.tsx` — new client component because create page didn't have one (legacy was self-contained)
- `InspirationSection.tsx` — extracted from `FirstWatchStep.tsx` because create page needs conditional expanded/collapsed behavior (onboarding is always expanded)
- `CreateSuccessState.tsx` — new because create success state differs from onboarding (cadence-aware messaging, "Create another" link, no "first brief free" message)
- `useStickyBar` hook — new shared utility because 3 surfaces need the same IntersectionObserver logic
- `StickyBottomBar` — new shared UI component because 3 surfaces render the same sticky bar with different button labels

---

## 4. Database Performance Assessment

**No new queries.** All queries are through existing endpoints:
- Tracker creation: single INSERT + optional INSERT to automation_slots (existing)
- Tier context: single query to profiles + count queries to automation_slots (existing)
- Inspiration cards: single SELECT on curated trackers (existing, cached)

**Cost estimate: None** — no new DB load introduced.

---

## 5. Workstream Breakdown

### Dependency Graph

```
[T1: CadencePicker refactor] ──┐
[T2: Sticky bar hook + component] ──┤
[T3: InspirationSection] ──────────┤
[T4: CreateSuccessState] ──────────┼──→ T5: Create page (page.tsx + CreateWatchContent)
                                   │
                                   ├──→ T6: Onboarding standardization (FirstWatchStep)
                                   │
                                   └──→ T7: Edit page standardization (EditWatchContent)
                                               │
                                               └──→ T8: Tests (unit + integration)
```

**Parallel execution:** `[T1, T2, T3, T4]` → `[T5, T6, T7]` → `T8`

---

### T1: Refactor CadencePicker — Automation Value Block + Outcome-First Descriptions

**Description:** Replace the free-tier upgrade banner with Automation Value Block showing locked Daily/Weekly options with outcome-first descriptions. Add outcome-first descriptions for paid tier. Fix `rounded-lg` → `rounded-md`.

**Dependencies:** None
**Estimated Complexity:** Medium
**Files:**
- `src/components/watch/CadencePicker.tsx` (modify)
- `src/components/watch/__tests__/CadencePicker.test.tsx` (modify — update 44 tests for new rendering)

**Changes:**
1. **Free tier (Scenario 1):** Replace the upgrade banner with Automation Value Block:
   - Manual option remains active with `[Active]` badge
   - Below Manual: a `bg-muted/30 border border-border/50 rounded-md p-4 mt-3` container
   - Header: "AUTOMATED BRIEFINGS" (structural label)
   - Value line: "Your brief, delivered before your morning meeting."
   - Locked Daily: Lock icon + "Daily" + "Brief in your inbox at 6 AM, every day"
   - Locked Weekly: Lock icon + "Weekly" + "Monday roundup of the week's signals"
   - Tier info: "Starter: 1 daily + 4 weekly automated watches."
   - CTA: "See Plans →" linking to `/pricing`

2. **Paid tier (Scenarios 2-5):** Update descriptions to outcome-first:
   - Daily: "Brief in your inbox at 6 AM — clarity before your morning meeting"
   - Weekly: "Monday roundup — catch weekly trends"
   - Manual: "Generate on demand" (remove "uses Flex Credits" if present)

3. **Border radius fix:** All `rounded-lg` → `rounded-md` on radio option containers and banners

4. **Test updates:** Update existing tests to match new text content and structure. Add tests for Automation Value Block rendering.

**Verification:** All CadencePicker tests pass. Visual check: free user sees value block, paid user sees outcome-first descriptions.

---

### T2: Create Shared Sticky Bottom Bar Hook + Component

**Description:** Create a reusable IntersectionObserver hook and sticky bar component for mobile CTA persistence across all 3 watch form surfaces.

**Dependencies:** None
**Estimated Complexity:** Small
**Files:**
- `src/hooks/use-sticky-bar.ts` (create)
- `src/components/watch/StickyBottomBar.tsx` (create)

**Hook spec (`useStickyBar`):**
```typescript
function useStickyBar(ref: React.RefObject<HTMLDivElement>): boolean
// Returns true when the ref element is NOT in viewport (bar should show)
// Uses IntersectionObserver, mobile only (< 640px via matchMedia)
// Respects prefers-reduced-motion (no slide animation)
```

**Component spec (`StickyBottomBar`):**
```typescript
interface StickyBottomBarProps {
  visible: boolean;
  secondaryLabel: string;
  secondaryOnClick: () => void;
  primaryLabel: string;
  primaryOnClick?: () => void;  // undefined = submit button (form submit)
  primaryDisabled?: boolean;
  primaryType?: "button" | "submit";
}
```
- Container: `fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t border-border px-4 py-3 z-40`
- Safe area: `pb-[env(safe-area-inset-bottom)]`
- Layout: `flex gap-3` — secondary (ghost, flex-1) + primary (default, flex-2)
- Hidden on desktop (≥ 640px): `sm:hidden`

**Verification:** Hook returns correct visibility state. Bar renders with correct buttons.

---

### T3: Create InspirationSection Component

**Description:** Extract inspiration card logic from onboarding into a standalone component with conditional expanded/collapsed behavior based on watch count.

**Dependencies:** None
**Estimated Complexity:** Small
**Files:**
- `src/app/(app)/watch/create/InspirationSection.tsx` (create)

**Props:**
```typescript
interface InspirationSectionProps {
  watchCount: number;        // determines expanded (≤5) vs collapsed (>5)
  profileIndustry: string | null;  // for filtering cards
  onUseThis: (watchFor: string, whyItMatters: string) => void;
}
```

**Behavior:**
- `watchCount <= 5`: Expanded — fetch cards on mount, show 3 InspirationCards (same as onboarding)
- `watchCount > 5`: Collapsed — show "Need ideas? Browse watch templates ›" text link. Fetch cards only on expand (lazy).
- Reuses `InspirationCard` from onboarding
- Reuses `getRecommendedCategories()` for filtering
- API: `GET /api/explore/curated`

**Verification:** Renders expanded for ≤5 watches, collapsed for >5. Lazy loads on expand.

---

### T4: Create CreateSuccessState Component

**Description:** Post-creation success view adapted from onboarding SuccessState with cadence-aware messaging and "Create another" link.

**Dependencies:** None
**Estimated Complexity:** Small
**Files:**
- `src/app/(app)/watch/create/CreateSuccessState.tsx` (create)

**Props:**
```typescript
interface CreateSuccessStateProps {
  watchId: string;
  title: string;
  watchFor: string;
  cadence: CadenceType;
  onRename: (newTitle: string) => Promise<void>;
  onGoToWatches: () => void;
  onCreateAnother: () => void;
}
```

**Differences from onboarding SuccessState:**
- Cadence-aware confirmation message (not "first brief free"):
  - Daily: "Your first brief will arrive tomorrow at 6 AM."
  - Weekly: "Your first brief will arrive next Monday at 6 AM."
  - Manual: "Generate your first brief from the dashboard."
- "Create another watch ›" link (right-aligned next to "Go to My Watches")
- Same rename behavior (inline input with save/cancel)
- Same recipe block styling

**Verification:** Shows correct cadence message. Rename works. "Create another" triggers callback.

---

### T5: Build Create Page (Server + Client Components)

**Description:** Replace legacy `CreateTrackerForm` with server component data fetching + `CreateWatchContent` client component.

**Dependencies:** Requires T1 (CadencePicker), T2 (StickyBar), T3 (InspirationSection), T4 (CreateSuccessState)
**Estimated Complexity:** Large
**Files:**
- `src/app/(app)/watch/create/page.tsx` (rewrite — server component)
- `src/app/(app)/watch/create/CreateWatchContent.tsx` (create — client component)
- `src/app/(app)/watch/create/CreateTrackerForm.tsx` (delete)

**Server component (`page.tsx`):**
Mirror edit page pattern:
1. `auth()` for userId, redirect if unauthenticated
2. Fetch in parallel: profile, watch count, daily slot count, weekly slot count
3. Compute tier context from `TIER_LIMITS`
4. Check if at watch limit — if so, pass `atLimit: true` prop
5. Pass props to `CreateWatchContent`

**Client component (`CreateWatchContent`):**
```typescript
interface CreateWatchContentProps {
  profileDefaults: { industry; role; primaryMarket };
  tierContext: { tier; dailySlotsUsed; dailySlotsMax; weeklySlotsUsed; weeklySlotsMax };
  watchCount: number;
  watchMax: number;
  atLimit: boolean;
}
```

**Page structure:**
1. Back navigation: "← Back to My Watches" → `/trackers`
2. Section label: "CREATE WATCH" + watch limit indicator (right-aligned, shown ≥80%)
3. Description text
4. If `atLimit`: upgrade prompt instead of form
5. Else: `WatchForm` with `mode="create"`, `showTitleField=false`, `showBriefPreview=true`, `showCadencePicker=true`
6. Brief preview (handled by WatchForm)
7. `InspirationSection` (conditional)
8. Button row: Cancel + Create Watch
9. Sticky mobile bar (via useStickyBar)
10. Success state (replaces form after creation)

**Form submission:**
- `POST /api/trackers` with settings + cadence + template_type
- On success: transition to `CreateSuccessState`
- "Create another" resets form, preserves context fields

**Verification:** Full create flow works: fill form → create → success state → rename → go to watches. Watch limit shows upgrade prompt.

---

### T6: Standardize Onboarding (FirstWatchStep)

**Description:** Add sticky mobile bar and update description text in onboarding.

**Dependencies:** Requires T1 (CadencePicker — though onboarding doesn't show it, the text update is standalone), T2 (StickyBar)
**Estimated Complexity:** Small
**Files:**
- `src/app/(app)/onboarding/FirstWatchStep.tsx` (modify)

**Changes:**
1. **Description text:** "Create a watch by describing what your business needs to track." → "Describe what your business needs to track. You'll receive a structured brief with signals, analysis, and recommended actions tailored to your role."
2. **Sticky mobile bar:** Add `useStickyBar` hook + `StickyBottomBar` with:
   - Secondary: "← Back" (ghost) → calls `onBack`
   - Primary: "Create Watch" (default) → submits form
   - Hidden on success state
3. **WatchForm button row:** Hide on mobile when sticky bar is active (add `className="sm:block hidden"` wrapper or similar conditional)

**Verification:** Sticky bar appears on 375px viewport. Description text updated. Existing onboarding flow unaffected.

---

### T7: Standardize Edit Page (EditWatchContent)

**Description:** Add sticky mobile bar to edit watch page.

**Dependencies:** Requires T1 (CadencePicker), T2 (StickyBar)
**Estimated Complexity:** Small
**Files:**
- `src/app/(app)/watch/[id]/edit/EditWatchContent.tsx` (modify)

**Changes:**
1. **Sticky mobile bar:** Add `useStickyBar` hook + `StickyBottomBar` with:
   - Secondary: "Cancel" (ghost) → navigates to `/trackers`
   - Primary: "Save Changes" (default) → submits form
   - Hidden when success banner is showing
2. **Edit page heading:** Fix `text-3xl` → section label style (`text-xs font-semibold uppercase tracking-wider text-muted-foreground`)

**Note:** The CadencePicker changes from T1 will automatically apply since EditWatchContent already renders CadencePicker via WatchForm.

**Verification:** Sticky bar appears on 375px. CadencePicker shows Automation Value Block for free user, outcome-first for paid.

---

### T8: Tests

**Description:** Update existing CadencePicker tests and add unit tests for new components.

**Dependencies:** Requires T1-T7 completion
**Estimated Complexity:** Medium
**Files:**
- `src/components/watch/__tests__/CadencePicker.test.tsx` (modify — covered in T1)
- `src/hooks/__tests__/use-sticky-bar.test.ts` (create)
- `src/app/(app)/watch/create/__tests__/CreateSuccessState.test.tsx` (create)
- `src/app/(app)/watch/create/__tests__/InspirationSection.test.tsx` (create)

**Test coverage:**
- CadencePicker: Automation Value Block renders for free tier, outcome-first for paid, `rounded-md` classes present
- useStickyBar: Returns correct visibility based on IntersectionObserver
- CreateSuccessState: Cadence-aware messages, rename flow, "Create another" callback
- InspirationSection: Expanded vs collapsed based on watchCount, lazy loading

**Verification:** All tests pass. `pnpm tsc --noEmit` passes. `pnpm lint` passes.

---

## 6. Testing Strategy

### Unit Tests
- **CadencePicker:** Update 44 existing tests for new text/structure. Add ~10 tests for Automation Value Block, outcome-first descriptions, and `rounded-md` classes.
- **useStickyBar:** Test IntersectionObserver behavior (mock), desktop vs mobile detection.
- **CreateSuccessState:** Test cadence-aware messages (3 cases), rename flow, "Create another" callback.
- **InspirationSection:** Test expanded/collapsed rendering, lazy API fetch on expand.

### E2E Tests
**Not added in this PR.** E2E auth fixtures are broken (Clerk migration in progress). When Clerk E2E testing is ready, add:
- Create watch flow (fill form → create → success → rename → go to watches)
- Watch limit gate (at-limit user sees upgrade prompt)
- Mobile sticky bar visibility

### data-testid Requirements
New components must include:
- `createwatch-loading`, `createwatch-loaded`, `createwatch-error`
- `createwatch-success` (success state)
- `createwatch-limit-reached` (at-limit prompt)
- `inspiration-section` (inspiration cards area)
- `sticky-bottom-bar` (mobile sticky CTA)

---

## 7. Migration & Rollout Plan

### Breaking Changes
- `CreateTrackerForm.tsx` is deleted. The route `/watch/create` gets a completely new implementation.
- No API changes, no DB migrations, no backward compatibility concerns.

### Deployment Steps
1. Deploy all code changes together (single PR)
2. No feature flags needed — the create page is a complete replacement
3. The `data-testid="tracker-create-loaded"` on the old form changes to `data-testid="createwatch-loaded"` — update any E2E tests referencing it

### Rollback Plan
- Revert PR. Legacy `CreateTrackerForm` is restored.

---

## 8. Risk Assessment

### Technical Risks
| Risk | Severity | Mitigation |
|------|----------|------------|
| CadencePicker test breakage | Medium | Run existing 44 tests after each change; update incrementally |
| WatchForm button row conflict with sticky bar | Low | Sticky bar uses form `submit` event, not duplicate button. Hide inline row on mobile when sticky active |
| InspirationSection API failure | Low | Already handled in onboarding — graceful fallback to empty state |
| Race condition on "Create another" (form reset while API in flight) | Low | Disable "Create another" during submission; clear success state first |

### No Security Concerns
- No new API endpoints
- All existing auth/authorization patterns preserved
- No new user inputs beyond what WatchForm already validates

---

## 9. Verification Checklist

### Code Quality
- [ ] `CreateTrackerForm.tsx` deleted
- [ ] CadencePicker uses `rounded-md` (not `rounded-lg`) on all sub-blocks
- [ ] Free tier shows Automation Value Block with locked options + outcome-first descriptions
- [ ] Paid tier shows outcome-first cadence descriptions
- [ ] Create page server component fetches profile + tier context (mirrors edit page pattern)
- [ ] Repository pattern maintained (no direct Supabase calls in components)
- [ ] TypeScript strict mode passes (`pnpm tsc --noEmit`)
- [ ] ESLint passes (`pnpm lint`)

### Watch Create Page
- [ ] Back navigation → `/trackers`
- [ ] Watch limit indicator shows when ≥80% capacity
- [ ] At-limit shows upgrade prompt instead of form
- [ ] WatchForm renders with mode="create", all 5 fields, cadence picker, brief preview
- [ ] Form disabled until both textareas ≥10 chars
- [ ] POST creates tracker with enriched settings + cadence
- [ ] AI-generated title shown in success state with rename
- [ ] Cadence-aware confirmation message in success state
- [ ] "Create another watch" resets form, preserves context fields
- [ ] "Go to My Watches" navigates to `/trackers`

### Cross-Surface Standardization
- [ ] Free user sees identical Automation Value Block in onboarding, create, and edit
- [ ] Paid user sees identical outcome-first descriptions in create and edit
- [ ] Sticky mobile bar appears in all 3 surfaces with correct button labels
- [ ] Onboarding description text updated (no "Create a watch by" prefix)
- [ ] Edit page heading uses section label style (not `text-3xl`)

### Inspiration Cards
- [ ] Expanded when watchCount ≤ 5
- [ ] Collapsed with "Need ideas?" toggle when watchCount > 5
- [ ] Lazy-loaded API call on expand for experienced users
- [ ] "Use this" pre-fills both textareas

### Mobile
- [ ] Sticky bar appears on <640px when inline buttons scroll out
- [ ] Sticky bar has safe area padding (`pb-[env(safe-area-inset-bottom)]`)
- [ ] Sticky bar hidden on success state
- [ ] All touch targets ≥44px
- [ ] Form fields stack single-column on 375px

### Testing
- [ ] CadencePicker tests all pass (updated for new rendering)
- [ ] New component unit tests pass
- [ ] `pnpm build` succeeds
