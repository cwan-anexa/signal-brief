# Digest Page Redesign - Implementation Plan

## Context

The current digest page (`/digest/[id]`) is a minimal 3-column card grid with a generic "Your Feed" header. The share page (`/share/[token]`) is a completely separate implementation. Both fail the target executive audience: no hierarchy, no importance signals, no executive summary, and weak conversion for anonymous users.

This redesign unifies both views into a single `DigestContent` component tree with a single-column, importance-grouped triage layout. See `docs/design/ux/digest-page-design.md` for full UX specs.

---

## Dependency Graph

```
WS1 (Schema + AI) ──────────────┐
                                 ├──→ WS4 (Page Integration) ──→ WS5 (E2E Tests)
WS2 (API Changes) ──────────────┤
                                 │
WS3 (UI Components) ────────────┘
```

**WS1, WS2, WS3** are parallelizable. **WS4** depends on all three. **WS5** is last.

---

## Workstream 1: Schema + AI Changes

### 1a. Add `importance` to contract schema

**File:** `src/contracts/digest.ts`

Add to `KeyDevelopmentSchema` (before `.strict()`):
```typescript
importance: z.enum(["high", "medium", "low"]).default("medium").optional(),
```

Backwards compatible: existing digests without `importance` parse as `undefined`, UI treats as `"medium"`.

### 1b. Add `importance` to AI output schema

**File:** `src/lib/ai/generate-digest.ts`

Add to `DigestOutputSchema` developments object:
```typescript
importance: z.enum(["high", "medium", "low"])
  .describe("Impact tier: 'high' = must-read (max 1-2 per digest), 'medium' = should-read, 'low' = background/minor"),
```

Update mapping (line ~262-288) to include `importance: dev.importance`.

Update `summary` field `.describe()` to specify the 4-part structure: scope, top signal, pattern, action orientation (see design doc Section "Executive Summary: Content Specification").

### 1c. Update JSON schema reference (keep in sync)

**File:** `src/lib/ai/schemas/digest.ts`

Add `importance` property to `DIGEST_STRUCTURED_OUTPUT_SCHEMA` developments items, and add to `required` array.

### 1d. Update AI prompt

**File:** `src/lib/ai/prompts/digest.ts`

Add two new sections to the prompt output format:

1. **Importance Tier section** (after Sources): 3-tier system instructions with scoring criteria and distribution guideline (1-2 high, 2-3 medium, 1-2 low per digest).

2. **Executive Summary section**: Required 2-4 sentence synthesis answering: scope, top signal, pattern/theme, action orientation. Include example output from design doc.

Add to CONSTRAINTS:
- Every development MUST include importance tier
- Maximum 2 "high" developments per digest
- Summary is REQUIRED (not optional)

### 1e. Unit Tests

- `src/contracts/__tests__/digest.test.ts`: importance field validation (valid values, missing = backwards compat, invalid rejected)
- `src/lib/ai/__tests__/generate-digest.test.ts`: DigestOutputSchema accepts importance; mapping preserves importance; prompt contains importance instructions

**Verification:** `pnpm tsc --noEmit && pnpm test -- src/contracts/__tests__ src/lib/ai/__tests__`

---

## Workstream 2: API Changes

### 2a. Extend DigestResponse with tracker metadata

**File:** `src/contracts/digest.ts`

Add to `DigestResponseSchema`:
```typescript
trackerTitle: z.string().optional(),
trackerDescription: z.string().optional(),
```

### 2b. Return tracker metadata from GET /api/digest/[id]

**File:** `src/app/api/digest/[id]/route.ts`

Add to `digestResponse` construction (~line 99-110):
```typescript
trackerTitle: tracker.title,
trackerDescription: tracker.description ?? undefined,
```

Tracker is already fetched (line 76) -- no additional DB query needed.

### 2c. Store trackerDescription in digest JSONB content

**File:** `src/app/api/digest/generate/route.ts`

Where `trackerTitle: tracker.title` is stored in content JSONB (~line 213), add:
```typescript
trackerDescription: tracker.description ?? undefined,
```

This ensures the share page can access it from the stored JSONB without a separate tracker lookup.

### 2d. Unit Tests

- `src/app/api/digest/__tests__/get-digest.test.ts` (new or extend existing): response includes trackerTitle/trackerDescription, schema validates

**Verification:** `pnpm tsc --noEmit && pnpm test -- src/app/api/digest/__tests__`

---

## Workstream 3: UI Components

All components in `src/components/digest/`. Each has `data-testid` attributes for E2E.

### Component Tree
```
DigestContent (orchestrator)
├── DigestPageHeader
│   ├── Back link (auth) | "Shared Brief" badge + auth buttons (anon)
│   ├── Tracker title + absolute timestamp
│   ├── Metrics row + ShareButton (auth)
├── ExecutiveSummary (if summary exists)
├── DigestDevelopmentList
│   ├── "HIGH IMPACT" header + DigestDevelopmentCard[] (high importance, amber border-l-4)
│   ├── InlineCTA (anon only, after 2nd card)
│   └── "UPDATES" header + DigestDevelopmentCard[] (medium + low)
├── DigestBottomCTA (anon only)
└── DigestEmptyState (0 developments)
```

### Files to create

| File | Key Responsibility | data-testid |
|------|-------------------|-------------|
| `types.ts` | `DigestViewContext` type, `DigestPageData` interface | - |
| `DigestPageHeader.tsx` | Header with conditional auth/anon chrome | `digest-header`, `digest-header-back-link`, `digest-header-shared-badge`, `digest-header-title`, `digest-header-timestamp`, `digest-header-metrics`, `digest-header-share`, `digest-header-auth-signup`, `digest-header-auth-signin` |
| `ExecutiveSummary.tsx` | Summary block with label | `digest-executive-summary` |
| `DigestDevelopmentCard.tsx` | List-style card, clickable, importance accent | `digest-development-card`, `digest-development-card-title`, `digest-development-card-sources`, `digest-development-card-readmore` |
| `DigestDevelopmentList.tsx` | Groups by importance, renders section headers, places inline CTA | `digest-development-list`, `digest-section-high-impact`, `digest-section-updates` |
| `InlineCTA.tsx` | Mid-content sign-up CTA (anon only) | `digest-inline-cta` |
| `DigestBottomCTA.tsx` | Bottom persuasive CTA with tracker recipe quote | `digest-bottom-cta`, `digest-bottom-cta-signup`, `digest-bottom-cta-explore` |
| `DigestEmptyState.tsx` | Empty state (auth vs anon variants) | `digest-empty-state` |
| `DigestContent.tsx` | Orchestrator composing all above | `digest-content-loading`, `digest-content-loaded`, `digest-content-error` |
| `index.ts` | Barrel exports | - |

### Key design specs (from UX doc)

- **Layout:** Single-column, `max-w-3xl mx-auto px-4`
- **Card:** `Card` from shadcn, `p-4 sm:p-5`, `hover:shadow-md`, full-width clickable `<Link>`
- **High-impact accent:** `border-l-4 border-amber-500` (amber, not red)
- **Section headers:** `text-xs font-semibold uppercase tracking-wider`
- **Timestamp:** Full date format, NOT relative ("Friday, February 14, 2026 · 6:00 AM")
- **Removed from cards:** images, per-card timestamps, topic pills, publisher names
- **Grouping logic:** If all same tier → flat list, no headers. Otherwise HIGH IMPACT / UPDATES split.

### Unit Tests (one per component)

8 test files in `src/components/digest/__tests__/`:
- DigestPageHeader: auth vs anon rendering, back link, timestamp format
- ExecutiveSummary: renders text, label
- DigestDevelopmentCard: title/bullets/sources, importance accent, link URL, removed elements
- DigestDevelopmentList: grouping logic, section headers, CTA placement, backwards compat
- InlineCTA: source count text, sign-up link
- DigestBottomCTA: recipe quote, buttons, missing description
- DigestEmptyState: auth vs anon variants
- DigestContent: orchestration, conditional sections

**Verification:** `pnpm tsc --noEmit && pnpm test -- src/components/digest/__tests__`

---

## Workstream 4: Page Integration

### 4a. Update authenticated digest page

**File:** `src/app/(app)/digest/[id]/page.tsx`

- Replace `DigestView` import with `DigestContent` from `@/components/digest`
- Render `<DigestContent viewContext={{ mode: "authenticated", onBack: () => router.push("/trackers") }} digest={state.digest} />`
- Add `data-testid` to loading/error/not-found states

### 4b. Update share page

**File:** `src/app/share/[token]/page.tsx`

- Replace inline JSX with `<DigestContent viewContext={{ mode: "anonymous" }} digest={digestResponse} />`
- Update `DigestContentSchema` to parse `trackerDescription` and `summary` from JSONB
- Keep error/expired/not-found edge states at page level

### 4c. Delete old components

- Delete `src/app/(app)/trackers/DigestView.tsx`
- Delete `src/components/DigestHeader.tsx`
- Grep to verify no remaining imports

Note: `DevelopmentCard.tsx` is NOT deleted -- still used on explore page.

### 4d. Update existing tests

Update any existing share page or digest page tests to match new component structure.

**Verification:** `pnpm tsc --noEmit && pnpm build && pnpm test`

---

## Workstream 5: E2E Tests

### Files

- `e2e/digest-page.spec.ts` (new): authenticated digest flow
- `e2e/share-page.spec.ts` (new or extend): anonymous share flow

### Test cases

**Authenticated:**
1. Navigate to digest → verify header, summary, development list, importance grouping
2. "← Back to Trackers" → navigates to `/trackers`
3. Click development card → navigates to `/development/[id]?digestId=...`
4. Share button → dialog with copy link
5. Importance grouping: "HIGH IMPACT" / "UPDATES" sections render correctly

**Anonymous:**
1. Visit `/share/[token]` → "Shared Brief" badge, no back link, no share button
2. Sign Up / Sign In buttons present with returnUrl
3. Inline CTA between 2nd and 3rd card with source count
4. Bottom CTA with tracker description and both buttons
5. Development cards still clickable

All using gold standard: `data-testid` + `waitForComponentLoad(page, "digest-content")`

**Verification:** `pnpm test:e2e -- digest-page share-page`

---

## Schema/Index Optimization Notes

- **No DB migration needed:** `importance` is stored inside `content` JSONB column
- **No new indexes needed:** Digests are queried by `(tracker_id, run_date)` which already has a composite index; importance-based queries happen client-side after fetching
- **JSONB content growth:** Adding `importance` (6-8 bytes per development) and longer `summary` (~500 chars) is negligible relative to existing JSONB size
- `trackerDescription` added to stored JSONB at generation time avoids a tracker join on the share page

---

## Files Summary

| Action | File | WS |
|--------|------|----|
| Modify | `src/contracts/digest.ts` | 1, 2 |
| Modify | `src/lib/ai/generate-digest.ts` | 1 |
| Modify | `src/lib/ai/prompts/digest.ts` | 1 |
| Modify | `src/lib/ai/schemas/digest.ts` | 1 |
| Modify | `src/app/api/digest/[id]/route.ts` | 2 |
| Modify | `src/app/api/digest/generate/route.ts` | 2, 4 |
| Create | `src/components/digest/types.ts` | 3 |
| Create | `src/components/digest/DigestPageHeader.tsx` | 3 |
| Create | `src/components/digest/ExecutiveSummary.tsx` | 3 |
| Create | `src/components/digest/DigestDevelopmentCard.tsx` | 3 |
| Create | `src/components/digest/DigestDevelopmentList.tsx` | 3 |
| Create | `src/components/digest/InlineCTA.tsx` | 3 |
| Create | `src/components/digest/DigestBottomCTA.tsx` | 3 |
| Create | `src/components/digest/DigestEmptyState.tsx` | 3 |
| Create | `src/components/digest/DigestContent.tsx` | 3 |
| Create | `src/components/digest/index.ts` | 3 |
| Modify | `src/app/(app)/digest/[id]/page.tsx` | 4 |
| Modify | `src/app/share/[token]/page.tsx` | 4 |
| Delete | `src/app/(app)/trackers/DigestView.tsx` | 4 |
| Delete | `src/components/DigestHeader.tsx` | 4 |
| Create | 8 unit test files in `src/components/digest/__tests__/` | 3 |
| Create/Modify | Contract + AI test files | 1, 2 |
| Create | `e2e/digest-page.spec.ts` | 5 |
| Create/Modify | `e2e/share-page.spec.ts` | 5 |
