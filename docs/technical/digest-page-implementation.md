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

---

## Phase 2: Executive Summary + Development Card Redesign

**Reference:** `docs/design/ux/digest-page-design.md` (updated), `docs/design/ux/core-design-philosophy.md` (Section 3: Decision-First Framework)

This phase refines the digest page content structure to reduce mental load by applying the Decision-First Framework at both the digest summary and development card levels. Instead of raw facts, the AI synthesizes significance and recommends actions.

### Dependency Graph

```
WS1 (Schema) ─────────┐
                      ├──→ WS3 (UI Components) ──→ WS4 (E2E Tests)
WS2 (AI Prompt + Gen)─┘
```

**WS1 and WS2** are parallelizable. **WS3** depends on both. **WS4** is last.

---

## Workstream 1: Schema Changes

**Goal:** Add structured summary type + card-level fields to contracts. All 4 schema files must stay in sync.

### Task 1a: Add `ExecutiveSummarySchema` to contracts

**File:** `src/contracts/digest.ts`

Add before `DigestResponseSchema` (~line 155):
```typescript
export const ExecutiveSummarySchema = z.object({
  bottomLine: z.string().min(1),
  whyItMatters: z.string().min(1),
  actionNeeded: z.string().min(1),
  whatToWatch: z.string().min(1),
});

export type ExecutiveSummary = z.infer<typeof ExecutiveSummarySchema>;
```

Update `summary` field in `DigestResponseSchema` (line 172):
```typescript
// Before:
summary: z.string().optional(),
// After:
summary: z.union([z.string(), ExecutiveSummarySchema]).optional(),
```

### Task 1b: Add `significance` and `actionHint` to `KeyDevelopmentSchema`

**File:** `src/contracts/digest.ts`

Add to `KeyDevelopmentSchema` after `importance` (line ~120), before `.strict()`:
```typescript
significance: z.string().min(1).optional(),
actionHint: z.string().min(1).optional(),
```

Both optional for backwards compat with existing digests in DB.

### Task 1c: Update JSON schema for OpenAI structured outputs

**File:** `src/lib/ai/schemas/digest.ts`

Replace `summary` property (lines ~343-346):
```typescript
summary: {
  type: "object" as const,
  description: "Structured executive summary with 4 decision-first fields",
  properties: {
    bottomLine: {
      type: "string" as const,
      description: "1-2 sentences. Single most important takeaway (BLUF). If the reader reads nothing else.",
    },
    whyItMatters: {
      type: "string" as const,
      description: "1-2 sentences. Business/strategic implications for the reader's organization.",
    },
    actionNeeded: {
      type: "string" as const,
      description: "1 sentence. Specific next steps. Name teams, functions, or roles.",
    },
    whatToWatch: {
      type: "string" as const,
      description: "1 sentence. Forward-looking signals, deadlines, or decisions to monitor.",
    },
  },
  required: ["bottomLine", "whyItMatters", "actionNeeded", "whatToWatch"],
  additionalProperties: false,
},
```

Add `"summary"` to the top-level `required` array (line ~364).

Add `significance` and `actionHint` to development items properties (after `importance`, line ~237):
```typescript
significance: {
  type: "string" as const,
  description: "1-2 sentences synthesizing key facts + business impact for card display",
},
actionHint: {
  type: "string" as const,
  description: "1 sentence: what the reader should do about this development",
},
```

Add `"significance"` and `"actionHint"` to development `required` array (line ~248).

### Task 1d: Unit tests for schema changes

**File:** `src/contracts/__tests__/digest.test.ts` (extend existing or create)

Tests to add:
- `ExecutiveSummarySchema` validates structured object with all 4 fields
- `ExecutiveSummarySchema` rejects missing fields
- `DigestResponseSchema` accepts structured summary object
- `DigestResponseSchema` accepts legacy string summary (backwards compat)
- `DigestResponseSchema` accepts `undefined` summary
- `KeyDevelopmentSchema` accepts development with `significance` and `actionHint`
- `KeyDevelopmentSchema` accepts development without `significance`/`actionHint` (backwards compat)

**Verify:** `pnpm tsc --noEmit && pnpm test -- src/contracts/__tests__`

---

## Workstream 2: AI Prompt + Generation Changes

**Goal:** Update AI to output structured summary + per-development significance/actionHint.

### Task 2a: Update `DigestOutputSchema` in generate-digest

**File:** `src/lib/ai/generate-digest.ts`

Update `DigestOutputSchema` (line ~90). Replace `summary`:
```typescript
// Before:
summary: z.string().nullable().describe("Executive summary: 2-4 sentences..."),
// After:
summary: z.object({
  bottomLine: z.string(),
  whyItMatters: z.string(),
  actionNeeded: z.string(),
  whatToWatch: z.string(),
}).nullable().describe("Structured executive summary with 4 decision-first fields"),
```

Add to per-development schema (inside the `z.array(z.object({...}))` around line ~50-88):
```typescript
significance: z.string().describe("1-2 sentence synthesis of facts + business impact for card display"),
actionHint: z.string().describe("1 sentence: what the reader should do about this development"),
```

Update mapping logic (~line 262-288) to include new fields:
```typescript
significance: dev.significance,
actionHint: dev.actionHint,
```

### Task 2b: Update AI prompt

**File:** `src/lib/ai/prompts/digest.ts`

Replace EXECUTIVE SUMMARY section (lines ~198-217):
```
## EXECUTIVE SUMMARY

Generate a structured executive summary as a JSON object with exactly 4 fields:

- **bottomLine**: 1-2 sentences. The single most important takeaway. If the reader reads nothing else, this is what they need to know. Use the BLUF (Bottom Line Up Front) convention.
- **whyItMatters**: 1-2 sentences. Business and strategic implications. Why should a company executive or decision maker care? Frame patterns and themes as business impact, not academic observations.
- **actionNeeded**: 1 sentence. Specific next steps. Who should do what. Be concrete — name teams, functions, or roles when possible.
- **whatToWatch**: 1 sentence. Forward-looking signals. What developments, deadlines, or decisions are coming next that the reader should monitor.

Each field must be concise, standalone, and written in professional intelligence-briefing tone.
```

Add to development output format section (after importance instructions):
```
## PER-DEVELOPMENT CARD FIELDS

For each development, generate these additional fields for the digest card display:

- **significance**: 1-2 sentences. Synthesize the key facts with their business impact into a flowing statement. Do the thinking for the reader — combine "what happened" with "why it matters" into prose. Do NOT use bullet points.
- **actionHint**: 1 sentence. What the reader should do about this specific development. Be concrete — name teams, functions, or roles when possible.
```

Update CONSTRAINTS section (~line 228):
- Change "Executive summary is REQUIRED... must answer all 4 questions: scope, top signal, pattern, action orientation" to "Executive summary is REQUIRED... must include all 4 structured fields: bottomLine, whyItMatters, actionNeeded, whatToWatch"
- Add: "Every development MUST include significance and actionHint fields"

### Task 2c: Unit tests for AI generation changes

**File:** `src/lib/ai/__tests__/generate-digest.test.ts` (extend existing)

Tests to add:
- `DigestOutputSchema` accepts structured summary object
- `DigestOutputSchema` development items include `significance` and `actionHint`
- Mapping preserves `significance` and `actionHint` through to output
- Prompt string contains "bottomLine", "whyItMatters", "actionNeeded", "whatToWatch"
- Prompt string contains "significance" and "actionHint" instructions

**Verify:** `pnpm tsc --noEmit && pnpm test -- src/lib/ai/__tests__`

---

## Workstream 3: UI Components

**Goal:** Redesign ExecutiveSummary and DigestDevelopmentCard components. Update DigestDevelopmentList to pass new props.

### Task 3a: Redesign `ExecutiveSummary` component

**File:** `src/components/digest/ExecutiveSummary.tsx`

Replace current implementation. New component handles both legacy string and structured object:

```typescript
type StructuredSummary = {
  bottomLine: string;
  whyItMatters: string;
  actionNeeded: string;
  whatToWatch: string;
};

interface ExecutiveSummaryProps {
  summary: string | StructuredSummary;
}
```

**Structured rendering (labeled rows):**
- Container: keep `bg-muted/50 border border-border/50 rounded-lg p-4`
- Rows: `space-y-3`, each row `flex gap-3` (desktop) / `flex-col gap-1` (mobile `< sm`)
- Labels: `text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap min-w-[110px] shrink-0 pt-0.5`
  - "BOTTOM LINE", "WHY IT MATTERS", "ACTION NEEDED", "WATCH FOR"
  - ACTION NEEDED label: `text-amber-600 dark:text-amber-400`
- Content: `text-sm leading-relaxed text-foreground flex-1`
- Fallback: `typeof summary === "string"` → current `<p>` rendering

### Task 3b: Redesign `DigestDevelopmentCard` component

**File:** `src/components/digest/DigestDevelopmentCard.tsx`

Update props interface:
```typescript
interface DigestDevelopmentCardProps {
  id: string;
  title: string;
  bullets: string[];        // kept for fallback
  significance?: string;    // NEW
  actionHint?: string;      // NEW
  sourceCount: number;
  importance?: "high" | "medium" | "low";
  digestId: string;
}
```

**Changes:**
1. If `significance` exists → show significance paragraph instead of bullets list
2. If `significance` missing → fall back to current bullets rendering
3. Add ACTION hint row below significance:
   - Layout: `flex items-start gap-2 mt-3 pt-3 border-t border-border/50`
   - Label "ACTION": `text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400`
   - Content: `text-sm text-foreground`
   - Only shown when `actionHint` exists
4. Remove "Read More →" footer entirely (card is already clickable)
5. Remove `data-testid="digest-development-card-readmore"`

### Task 3c: Update `DigestDevelopmentList` to pass new props

**File:** `src/components/digest/DigestDevelopmentList.tsx`

Pass `significance` and `actionHint` through to each `DigestDevelopmentCard`:
```typescript
<DigestDevelopmentCard
  ...existing props
  significance={development.significance}
  actionHint={development.actionHint}
/>
```

### Task 3d: Update `DigestContent` type handling

**File:** `src/components/digest/DigestContent.tsx`

The summary prop passed to `<ExecutiveSummary>` currently expects `string`. Update to accept the union type. Since `DigestContent` reads from `digest.summary` which is now `string | ExecutiveSummary | undefined`, just pass it through — the component handles both.

### Task 3e: Unit tests for ExecutiveSummary

**File:** `src/components/digest/__tests__/ExecutiveSummary.test.tsx`

Replace existing 3 tests. New tests:
- Renders structured summary with all 4 labels: "BOTTOM LINE", "WHY IT MATTERS", "ACTION NEEDED", "WATCH FOR"
- Renders structured summary content for each field
- ACTION NEEDED label has amber color class (`text-amber-600`)
- Legacy string summary renders as single paragraph (backwards compat)
- Renders section label "Executive Summary"

### Task 3f: Unit tests for DigestDevelopmentCard

**File:** `src/components/digest/__tests__/DigestDevelopmentCard.test.tsx`

Update/add tests:
- Renders significance statement when `significance` prop is provided
- Falls back to bullets when `significance` is missing
- Renders ACTION label + actionHint when `actionHint` prop is provided
- Does not render ACTION row when `actionHint` is missing
- ACTION label has amber color class
- "Read More →" is NOT rendered (removed)
- Existing tests for title, sourceCount, importance accent still pass
- Link href still correct

### Task 3g: Unit tests for DigestDevelopmentList

**File:** `src/components/digest/__tests__/DigestDevelopmentList.test.tsx`

Update mock data to include `significance` and `actionHint`. Verify:
- New props are passed through to cards
- Existing grouping logic tests still pass
- Existing CTA placement tests still pass

### Task 3h: Unit tests for DigestContent

**File:** `src/components/digest/__tests__/DigestContent.test.tsx`

Update mock data to use structured summary object. Verify:
- Shows ExecutiveSummary when structured summary exists
- Hides ExecutiveSummary when summary is undefined
- All existing loading/error/empty state tests still pass

**Verify WS3:** `pnpm tsc --noEmit && pnpm test -- src/components/digest/__tests__`

---

## Workstream 4: E2E Tests

**Goal:** Update existing E2E tests to verify new rendering. Run full E2E suite.

### Task 4a: Update digest page E2E test

**File:** `e2e/digest-page.spec.ts`

Update existing tests:
- Verify executive summary shows labeled rows (check for "BOTTOM LINE", "ACTION NEEDED" text in summary section)
- Verify development cards show significance text (not bullet `•` characters)
- Verify ACTION label is visible on cards
- Verify "Read More" is NOT present
- Remove any assertions checking for bullet point rendering on cards
- All existing navigation, share, importance grouping tests should still pass

### Task 4b: Update share page E2E test

**File:** `e2e/share-page.spec.ts`

Same updates as digest page but for anonymous context:
- Verify structured executive summary renders
- Verify significance-based cards render
- All existing anonymous-specific tests (inline CTA, bottom CTA, auth buttons) still pass

### Task 4c: Run full E2E suite

```bash
pnpm build && pnpm test:e2e -- digest-page share-page
```

Uses gold standard pattern: `waitForComponentLoad(page, "digest-content")`

---

## Execution Order

```
Phase 1 (parallel):
  ├── WS1: Schema changes (Tasks 1a-1d) ─── run tests ✓
  └── WS2: AI prompt + gen (Tasks 2a-2c) ── run tests ✓

Phase 2 (after Phase 1):
  └── WS3: UI components (Tasks 3a-3h) ──── run tests ✓

Phase 3 (after Phase 2):
  └── WS4: E2E tests (Tasks 4a-4c) ──────── run tests ✓
```

---

## Files Summary

| Action | File | WS |
|--------|------|-----|
| Modify | `src/contracts/digest.ts` | 1 |
| Modify | `src/lib/ai/schemas/digest.ts` | 1 |
| Modify | `src/lib/ai/generate-digest.ts` | 2 |
| Modify | `src/lib/ai/prompts/digest.ts` | 2 |
| Modify | `src/components/digest/ExecutiveSummary.tsx` | 3 |
| Modify | `src/components/digest/DigestDevelopmentCard.tsx` | 3 |
| Modify | `src/components/digest/DigestDevelopmentList.tsx` | 3 |
| Modify | `src/components/digest/DigestContent.tsx` | 3 |
| Modify/Create | `src/contracts/__tests__/digest.test.ts` | 1 |
| Modify | `src/lib/ai/__tests__/generate-digest.test.ts` | 2 |
| Modify | `src/components/digest/__tests__/ExecutiveSummary.test.tsx` | 3 |
| Modify | `src/components/digest/__tests__/DigestDevelopmentCard.test.tsx` | 3 |
| Modify | `src/components/digest/__tests__/DigestDevelopmentList.test.tsx` | 3 |
| Modify | `src/components/digest/__tests__/DigestContent.test.tsx` | 3 |
| Modify | `e2e/digest-page.spec.ts` | 4 |
| Modify | `e2e/share-page.spec.ts` | 4 |

---

## Verification Checklist

After all workstreams complete:

```bash
# Type check
pnpm tsc --noEmit

# All unit tests
pnpm test

# E2E tests (requires build)
pnpm build && pnpm test:e2e -- digest-page share-page

# Full build succeeds
pnpm build
```

**Visual verification:**
1. Open digest page → executive summary shows 4 labeled rows
2. Development cards show significance prose + ACTION row (no bullets)
3. High-impact cards still have amber left border
4. Old digest with string summary falls back to paragraph rendering
5. Mobile: summary labels stack above content; cards reflow correctly
