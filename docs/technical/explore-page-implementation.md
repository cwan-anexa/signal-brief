# Explore Page Redesign: Implementation Plan

## Context

Redesign the explore page (`/explore`) to match the UX design at [explore-page-design.md](../design/ux/explore-page-design.md). The current page uses a generic hero + 3-section layout (Followed, Featured, Template Library with Tabs). The redesign replaces this with a 5-section discovery-focused layout with a unified `ExploreTrackerCard` featuring an "Intelligence Recipe" block.

**Design source of truth**: `docs/design/ux/explore-page-design.md`

---

## Schema Assessment

**No database migration needed.** All required fields exist:

| Card Data Point | DB Source | Index |
|---|---|---|
| Title | `trackers.title` | - |
| Description (Intelligence Recipe) | `trackers.description` | - |
| Category badge | `trackers.template_category` | `idx_trackers_template_category` |
| Featured badge | `trackers.is_featured` | `idx_trackers_curated` (composite) |
| Last updated | `trackers.last_digest_generated_at` | - |
| Development count | `trackers.unread_development_count` | - |
| Digest link | `trackers.last_digest_id` | - |

**Follower count**: No column exists. Computed via `COUNT(*) FROM user_tracker_subscriptions WHERE tracker_id IN (...)`. The `idx_subscriptions_tracker` index on `tracker_id` makes this efficient. For ~50 curated trackers, this is negligible.

**Search**: Client-side only (title + description + topics from `settings` jsonb). No DB change needed.

**Index optimization**: Current indexes are sufficient. The page fetches all ~50 curated trackers in a single query filtered by `is_curated=true`. The composite index `idx_trackers_curated` covers this.

---

## Rendering Strategy

**Pattern**: Keep consistent with the rest of the app — server component `page.tsx` wrapping client `ExploreContent.tsx`. Restructure the client to render progressively instead of blocking on a single loading state:

1. **Instant**: Header, category pills, bottom CTA render immediately (no data dependency)
2. **Phase 1**: Fetch curated trackers + categories → grid renders (public data, no auth)
3. **Phase 2**: Check auth + fetch followed tracker IDs → following shelf appears, follow button states populate
4. **Phase 3**: Follower counts included in Phase 1 API response (computed server-side)

This means the grid paints as soon as tracker data arrives. Auth-dependent sections (following shelf, follow button states) fill in asynchronously without blocking.

---

## Auth Redirect Fix (Prerequisite)

**Problem discovered**: The app's return-URL redirect is broken. Two issues:

1. **Wrong URLs in code**: `FollowButton.tsx` and `CuratedTrackerDetail.tsx` use `/auth/sign-in`, but the actual login page is at `/login`. Signup is at `/signup`.
2. **`?next` param ignored**: `proxy.ts` sets `?next=/path` when redirecting to login, but neither `login-form.tsx` nor `signup-form.tsx` reads it. Users always land at `/trackers` after auth, never back where they came from.

**Scoped fix** (hardcode correct URLs, defer `?next` implementation):

| File | Change |
|---|---|
| `src/components/FollowButton.tsx` | Change `/auth/sign-in` → `/login?next=/explore` |
| `src/components/explore/ExploreHeader.tsx` | Anon banner links to `/signup?next=/explore` |
| `src/components/explore/BottomCTA.tsx` | Anon CTA links to `/signup?next=/explore` |

The `?next` param is set in the URL but login/signup forms don't read it yet — users will still land on `/trackers` after auth. Implementing `?next` support in the auth forms is a separate task. The URLs are correct and ready for when that's implemented.

---

## API Changes

### New: `GET /api/explore/curated`

Unified endpoint replacing the current split between `/api/explore/featured` and `/api/explore/templates`. Returns everything the grid needs in one call.

**File**: `src/app/api/explore/curated/route.ts`

**Response**:
```json
{
  "success": true,
  "data": {
    "categories": ["Technology", "Market Intelligence", ...],
    "trackers": [
      {
        "id": "...",
        "title": "...",
        "description": "...",
        "template_category": "Technology",
        "is_featured": true,
        "settings": { "topics": [...] },
        "last_digest_generated_at": "2026-02-13T...",
        "last_digest_id": "...",
        "unread_development_count": 12,
        "followerCount": 47
      }
    ]
  }
}
```

**Logic**:
1. `getCuratedTrackers(supabase)` + `getTemplateCategories(supabase)` via `Promise.all()`
2. Compute follower counts: query `user_tracker_subscriptions` for all curated tracker IDs, count in JS (Supabase client doesn't support `GROUP BY`)
3. Merge and sort: featured first, then by `created_at` descending

### Keep unchanged
- `GET /api/explore/followed` — still needed for the following shelf (auth-only)
- `GET/POST/DELETE /api/explore/[id]/*` — detail page and follow/unfollow unchanged

### Deprecate (remove after verification)
- `GET /api/explore/featured` — replaced by `/api/explore/curated`
- `GET /api/explore/templates` — replaced by `/api/explore/curated`

---

## Workstreams (Parallelizable)

### Workstream 1: API Layer

**Can run in parallel with Workstreams 2 and 3.**

#### Step 1.1: Add `getFollowerCounts()` to repository

**File**: `src/lib/db/repositories/curated-tracker-repository.ts`

```typescript
export async function getFollowerCounts(
  supabase: SupabaseClient<Database>,
  trackerIds: string[]
): Promise<Map<string, number>>
```

Fetch all rows from `user_tracker_subscriptions` where `tracker_id IN (trackerIds)`, count occurrences in JS. Returns `Map<trackerId, count>`.

#### Step 1.2: Create `GET /api/explore/curated` route

**File**: `src/app/api/explore/curated/route.ts`

Public endpoint (no auth). Fetches all curated trackers, categories, and follower counts in parallel. Returns unified response.

#### Step 1.3: Unit test for `getFollowerCounts()`

**File**: `src/lib/db/repositories/__tests__/curated-tracker-repository.test.ts`

Test: empty IDs → empty map, multiple trackers → correct counts, tracker with no followers → 0.

---

### Workstream 2: ExploreTrackerCard Component

**Can run in parallel with Workstreams 1 and 3.**

#### Step 2.1: Create `ExploreTrackerCard`

**File**: `src/components/explore/ExploreTrackerCard.tsx`

**Props interface**:
```typescript
export interface ExploreTrackerData {
  id: string;
  title: string;
  description: string | null;
  template_category: string | null;
  is_featured: boolean;
  settings: Record<string, unknown>;
  last_digest_generated_at: string | null;
  last_digest_id: string | null;
  unread_development_count: number;
  followerCount: number;
}

interface ExploreTrackerCardProps {
  tracker: ExploreTrackerData;
}
```

**Layout** (per design doc):
```
CardHeader:
  Row: [Featured badge?] [Category badge] ............ [FollowButton]
  Title: bold, text-base, truncate single line

CardContent:
  Intelligence Recipe block:
    bg-muted/50 rounded-md px-3 py-2
    Label: "Tracking" (text-xs text-muted-foreground font-medium)
    tracker.description in text-sm italic line-clamp-4

CardContent (metrics):
  "12 developments · Updated 2h ago · 1.2K followers"
  OR "Awaiting first brief" when no last_digest_id

CardFooter:
  "View Latest Brief" → /explore/[id] (outline, full width)
  OR "Coming Soon" (disabled) when no last_digest_id
```

**Reuse existing components**:
- `FollowButton` from `src/components/FollowButton.tsx` — pass `source="explore_card"`, `trackerTitle`, `trackerCategory`
- `Badge` from `@/components/ui/badge`
- `Card/CardHeader/CardContent/CardFooter` from `@/components/ui/card`
- `formatRelativeTime` from `src/lib/hooks/use-relative-time.ts`
- `formatFollowerCount` from `src/lib/utils/formatters.ts`
- Icons: `FileText`, `Clock`, `Users` from `lucide-react`

**Featured badge styling**: `<Badge className="bg-amber-500/15 text-amber-700 border-amber-200 dark:bg-amber-500/25 dark:text-amber-400">Featured</Badge>`

**data-testid attributes**:
- `explore-tracker-card` — root Card
- `explore-tracker-card-featured-badge` — Featured badge
- `explore-tracker-card-category-badge` — category badge
- `explore-tracker-card-title` — title element
- `explore-tracker-card-recipe` — intelligence recipe block
- `explore-tracker-card-metrics` — metrics row
- `explore-tracker-card-cta` — CTA button

#### Step 2.2: Update `FollowButton` source prop

**File**: `src/components/FollowButton.tsx`

Extend `source` type to include `"explore_card"`:
```typescript
source?: "detail_page" | "followed_list" | "explore_card";
```

#### Step 2.3: Unit tests for ExploreTrackerCard

**File**: `src/components/explore/__tests__/ExploreTrackerCard.test.tsx`

Test cases:
- Renders title and description in recipe block
- Shows Featured badge only when `is_featured=true`, hides otherwise
- Shows category badge, hides when `template_category=null`
- Shows metrics (dev count, relative time, follower count) when digest exists
- Shows "Awaiting first brief" when no `last_digest_id`
- CTA links to `/explore/[id]` when digest exists
- CTA shows "Coming Soon" disabled when no digest
- `line-clamp-4` class present on recipe text
- FollowButton rendered with correct props

---

### Workstream 3: Page Section Components

**Can run in parallel with Workstreams 1 and 2.**

#### Step 3.1: `ExploreHeader`

**File**: `src/components/explore/ExploreHeader.tsx`

Props: `{ searchQuery: string; onSearchChange: (q: string) => void; isAuthenticated: boolean }`

- h1: "Explore Intelligence Briefs"
- Subtitle: "Curated trackers built by our research team. Follow them for regular updates, or clone and customize your own."
- Search input with magnifying glass icon (controlled)
- Anonymous banner: "Free to browse. Sign up to follow trackers and get briefs." + [Create Account] button → `/signup?next=/explore` (shown when `!isAuthenticated`)

data-testid: `explore-header`, `explore-search-input`, `explore-anon-banner`

#### Step 3.2: `CategoryPills`

**File**: `src/components/explore/CategoryPills.tsx`

Props: `{ categories: string[]; activeCategory: string; onCategoryChange: (cat: string) => void }`

- Horizontal scrollable container: `overflow-x-auto flex gap-2 pb-2`
- "All" pill always first
- Active: `Button variant="default"`, Inactive: `Button variant="outline"` with `size="sm" rounded-full`
- Scroll fade on mobile: use `mask-image` gradient on edges

data-testid: `category-pills`, `category-pill-all`, `category-pill-{slugified-category}`

#### Step 3.3: `FollowingShelf`

**File**: `src/components/explore/FollowingShelf.tsx`

Props: `{ trackers: ExploreTrackerData[] }`

- Section header: "Following ({count})" + "View All" link → `/trackers`
- Horizontal scroll: `overflow-x-auto flex gap-4 snap-x snap-mandatory`
- Cards at fixed width: `min-w-[300px] snap-start`
- Mobile peek: container `pr-8` so partial next card is visible
- Uses `ExploreTrackerCard` for each item

**Only rendered if `trackers.length > 0`** (parent handles this conditional).

data-testid: `following-shelf`, `following-shelf-scroll`, `following-shelf-view-all`

#### Step 3.4: `BottomCTA`

**File**: `src/components/explore/BottomCTA.tsx`

Props: `{ isAuthenticated: boolean }`

Authenticated variant:
- "These trackers are just starting points."
- "Describe what matters to YOUR business in plain English — a competitor move, a regulation change, a market shift — and get a custom intelligence brief delivered automatically."
- [Create Your Tracker] → `/trackers`

Anonymous variant:
- "Want to build trackers like these for your business?"
- "Describe any topic in plain English and get an AI-powered intelligence brief — no keywords, no filters, just tell it what to watch for."
- [Get Started Free] → `/signup?next=/explore`

Styling: `rounded-lg border bg-muted/30 p-8 text-center` (subtle, not aggressive)

data-testid: `explore-bottom-cta`, `explore-bottom-cta-button`

#### Step 3.5: Unit tests for section components

**File**: `src/components/explore/__tests__/ExploreHeader.test.tsx`
- Renders title and subtitle
- Shows search input, fires onSearchChange
- Shows anon banner when not authenticated, hides when authenticated

**File**: `src/components/explore/__tests__/CategoryPills.test.tsx`
- Renders "All" + all categories
- Active pill has correct variant
- Clicking pill calls onCategoryChange

**File**: `src/components/explore/__tests__/BottomCTA.test.tsx`
- Authenticated: shows "Create Your Tracker" linking to /trackers
- Anonymous: shows "Get Started Free" linking to /signup?next=/explore

---

### Workstream 4: Integration (depends on 1, 2, 3)

#### Step 4.1: Rewrite `ExploreContent.tsx`

**File**: `src/app/(app)/explore/ExploreContent.tsx`

**State**:
```typescript
const [trackers, setTrackers] = useState<ExploreTrackerData[]>([]);
const [categories, setCategories] = useState<string[]>([]);
const [followedTrackers, setFollowedTrackers] = useState<ExploreTrackerData[]>([]);
const [followedIds, setFollowedIds] = useState<Set<string>>(new Set());
const [isAuthenticated, setIsAuthenticated] = useState(false);
const [searchQuery, setSearchQuery] = useState("");
const [activeCategory, setActiveCategory] = useState("All");
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);
```

**Progressive data loading**:
```typescript
useEffect(() => {
  async function load() {
    setLoading(true);

    // Phase 1: Public data (renders grid)
    const curatedRes = await fetch("/api/explore/curated");
    const curatedData = await curatedRes.json();
    setTrackers(curatedData.data.trackers);
    setCategories(curatedData.data.categories);
    setLoading(false); // Grid is now paintable

    // Phase 2: Auth-dependent data (renders shelf)
    const supabase = createBrowserClient();
    const { data: { user } } = await supabase.auth.getUser();
    setIsAuthenticated(!!user);

    if (user) {
      const followedRes = await fetch("/api/explore/followed");
      if (followedRes.ok) {
        const followedData = await followedRes.json();
        // Transform followed data to ExploreTrackerData shape
        setFollowedTrackers(followedData.data.trackers);
        setFollowedIds(new Set(followedData.data.trackers.map(t => t.id)));
      }
    }

    // Analytics
    trackExplorePageViewed({ ... });
  }
  load();
}, []);
```

**Client-side filtering** (via `useMemo`):
```typescript
const filteredTrackers = useMemo(() => {
  let result = trackers;

  if (activeCategory !== "All") {
    result = result.filter(t => t.template_category === activeCategory);
  }

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    result = result.filter(t =>
      t.title.toLowerCase().includes(q) ||
      t.description?.toLowerCase().includes(q) ||
      (t.settings as { topics?: string[] })?.topics?.some(
        topic => topic.toLowerCase().includes(q)
      )
    );
  }

  return result; // Server already sorts featured first
}, [trackers, activeCategory, searchQuery]);
```

**Composition**:
```tsx
<div className="space-y-8" data-testid="explore-loaded">
  <ExploreHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} isAuthenticated={isAuthenticated} />
  <CategoryPills categories={categories} activeCategory={activeCategory} onCategoryChange={setActiveCategory} />
  {isAuthenticated && followedTrackers.length > 0 && (
    <FollowingShelf trackers={followedTrackers} />
  )}
  <section data-testid="explore-tracker-grid">
    {filteredTrackers.length === 0 ? (
      <p data-testid="explore-grid-empty" className="py-8 text-center text-muted-foreground">
        {searchQuery ? "No trackers match your search." : "No trackers in this category yet."}
      </p>
    ) : (
      <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {filteredTrackers.map(tracker => (
          <ExploreTrackerCard key={tracker.id} tracker={tracker} />
        ))}
      </div>
    )}
  </section>
  <BottomCTA isAuthenticated={isAuthenticated} />
</div>
```

**Existing data-testid maintained**: `explore-loading`, `explore-error`, `explore-loaded`

#### Step 4.2: Delete deprecated components

After integration is verified:
- Delete `src/components/explore/CuratedTrackerCard.tsx`
- Delete `src/components/explore/FollowedTrackerCard.tsx`
- Delete `src/components/explore/__tests__/FollowedTrackerCard.test.tsx`
- Delete existing `ExploreContent` test (will be replaced)

These are only imported in `ExploreContent.tsx` (verified via grep).

#### Step 4.3: Update analytics events

**File**: `src/lib/analytics/events.ts`

Add `explore_search_used` and `explore_category_filtered` events if tracking search/filter usage is desired. Low priority — can be deferred.

---

## Execution Order

```
Parallel:
  Workstream 1 (API)      ─── [1.1 repo] → [1.2 route] → [1.3 test]
  Workstream 2 (Card)     ─── [2.1 component] → [2.2 FollowButton] → [2.3 test]
  Workstream 3 (Sections) ─── [3.1 Header] → [3.2 Pills] → [3.3 Shelf] → [3.4 CTA] → [3.5 tests]

Sequential (after all above complete):
  Workstream 4 (Integration) ─── [4.1 ExploreContent rewrite] → [4.2 cleanup] → [4.3 analytics]
```

---

## Files Summary

### New files (9)
| File | Purpose |
|---|---|
| `src/app/api/explore/curated/route.ts` | Unified curated trackers API |
| `src/components/explore/ExploreTrackerCard.tsx` | Unified card with Intelligence Recipe |
| `src/components/explore/ExploreHeader.tsx` | Header with search + anon banner |
| `src/components/explore/CategoryPills.tsx` | Horizontal pill filter bar |
| `src/components/explore/FollowingShelf.tsx` | Netflix-style horizontal shelf |
| `src/components/explore/BottomCTA.tsx` | Conversion/education banner |
| `src/components/explore/__tests__/ExploreTrackerCard.test.tsx` | Card unit tests |
| `src/components/explore/__tests__/ExploreHeader.test.tsx` | Header unit tests |
| `src/components/explore/__tests__/CategoryPills.test.tsx` | Pills unit tests |

### Modified files (3)
| File | Change |
|---|---|
| `src/app/(app)/explore/ExploreContent.tsx` | Complete rewrite |
| `src/lib/db/repositories/curated-tracker-repository.ts` | Add `getFollowerCounts()` |
| `src/components/FollowButton.tsx` | Extend `source` type to include `"explore_card"` |

### Deleted files (3)
| File | Reason |
|---|---|
| `src/components/explore/CuratedTrackerCard.tsx` | Replaced by ExploreTrackerCard |
| `src/components/explore/FollowedTrackerCard.tsx` | Replaced by ExploreTrackerCard |
| `src/components/explore/__tests__/FollowedTrackerCard.test.tsx` | Tests for deleted component |

### Existing utilities to reuse
| Utility | Location |
|---|---|
| `formatFollowerCount()` | `src/lib/utils/formatters.ts` |
| `formatRelativeTime()` | `src/lib/hooks/use-relative-time.ts` |
| `FollowButton` | `src/components/FollowButton.tsx` |
| `Badge`, `Card`, `Button` | `src/components/ui/*` |
| `getCuratedTrackers()` | `src/lib/db/repositories/curated-tracker-repository.ts` |
| `getTemplateCategories()` | `src/lib/db/repositories/curated-tracker-repository.ts` |

---

## Verification

1. **Type check**: `pnpm tsc --noEmit` passes
2. **Build**: `pnpm build` succeeds
3. **Unit tests**: `pnpm test` passes (new tests for card, sections, repository)
4. **Manual — Anonymous**: Visit `/explore` logged out → full catalog visible, search works, categories filter, Follow redirects to sign-in, View Brief opens detail
5. **Manual — Authenticated**: Sign in → following shelf appears (if following any), follow/unfollow works, bottom CTA shows "Create Your Tracker"
6. **Manual — Mobile**: Category pills scroll horizontally, grid collapses to 1-col, following shelf uses peek pattern
7. **E2E tests**: Deferred to separate task after implementation is stable
