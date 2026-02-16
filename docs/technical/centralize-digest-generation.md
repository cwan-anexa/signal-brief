# Unified Digest Generation & Legacy Settings Cleanup

## Context

After migrating to enriched watch settings, digest generation has been unreliable. Investigation reveals the generation pipeline itself is already unified (`generateDigestWithContext` → `getOrGenerateDigest` → `generateDigest`), but there are **4 duplicate copies** of DigestResponse construction logic and **legacy settings format** still present in the codebase. This plan consolidates the response assembly layer, removes legacy code, and ensures a single settings format throughout.

**Scope**: Pure backend/service refactor. Zero UI/UX changes.

---

## Architecture Summary

### Current State
- Generation pipeline: **Already unified** (all 4 entry points converge on `generateDigestWithContext`)
- DigestResponse construction: **Duplicated in 4 locations**
- Settings format: **Two coexisting formats** (enriched + legacy) with fallback extractor
- Curated tracker seed script: **Already uses enriched format** (confirmed in `scripts/seed-curated-watches.ts:97-103`)

### Target State
- DigestResponse construction: **1 factory function** (`buildDigestResponse`)
- Settings format: **Enriched only** — remove legacy fallback
- Legacy contracts: **Deleted** (`contracts/news.ts`, `mockDigest.ts`)
- All `extractDigestSettingsWithFallback` calls → `extractDigestSettings` (no fallback)

---

## Workstream Breakdown

### Dependency Graph
```
[T1] → [T2, T3] → T4 → T5 → T6
```
- T1 (foundation) must complete first
- T2 + T3 can run in parallel
- T4 (migration) after T2+T3 verified
- T5 (legacy removal) after T4 verified
- T6 (tests) after T5

---

### T1: Create DigestResponse Factory

**Description**: Extract duplicated DigestResponse construction into a single factory function.

**Files**:
- `src/lib/services/digest-response-factory.ts` (CREATE)
- `src/lib/services/__tests__/digest-response-factory.test.ts` (CREATE)

**Factory function**:
```typescript
export function buildDigestResponse(
  digest: Digest,
  tracker: Tracker
): DigestResponse
```

**Logic** (extracted from existing code — e.g., `digest-actions.ts:248-267`):
1. Validate `digest.content` with `isValidDigestContent()`
2. Cast to `DigestContent`
3. Extract settings with `extractDigestSettings(tracker.settings)` (enriched only — no fallback needed since T4 migrates data)
4. Construct `DigestResponse` object:
   - `id`, `trackerId` from digest/tracker
   - `trackerTitle` from content or tracker fallback
   - `trackerDescription` from settings or content
   - `isCuratedTracker` from `tracker.is_curated ?? false`
   - `developments` from content
   - `generatedAt` from content or `digest.created_at`
   - `topics` from `normalized.topics`
   - `geographicFocus` from enrichedContext or locale
   - `timeframe` from normalized
   - `summary` from content
5. Validate with `DigestResponseSchema.parse()` (throws on failure)

**Note**: Place in `src/lib/services/` (alongside `settings-extractor.ts`) rather than a new `factories/` folder — follows existing pattern.

**Tests**: Valid input, invalid content, missing watchFor, curated vs custom, schema validation failure.

**Complexity**: Small

---

### T2: Refactor DigestResponse Callers (4 locations)

**Description**: Replace all 4 duplicated DigestResponse constructions with factory call.

**Dependencies**: Requires T1

**Files to modify**:

1. **`src/app/actions/digest-actions.ts`** — 2 call sites:
   - Cache hit path (lines 237-297): Replace ~30 lines with `buildDigestResponse(cached, tracker)`
   - Generation path (lines 534-583): Replace ~30 lines with `buildDigestResponse(result.digest, result.tracker)`
   - Remove `extractDigestSettingsWithFallback` import
   - Remove `isValidDigestContent`, `DigestContent` imports (handled by factory)
   - Wrap factory call in try/catch → return `SCHEMA_MISMATCH` error on failure

2. **`src/app/api/digest/[id]/route.ts`** — 1 call site:
   - Lines 100-164: Replace ~40 lines with `buildDigestResponse(digest, tracker)`
   - Remove `extractDigestSettingsWithFallback` import
   - Remove `isValidDigestContent`, `DigestContent` imports

3. **`src/app/api/explore/[id]/route.ts`** — 1 call site:
   - Lines 73-122: Replace ~30 lines with `buildDigestResponse(latestDigest, tracker)`
   - Remove `extractDigestSettingsWithFallback` import
   - Keep the `validationWarning` pattern for graceful degradation

**Impact**: ~130 lines of duplicated code → 4 factory calls + error handling

**Complexity**: Medium

---

### T3: Refactor Settings Extraction Callers (2 locations)

**Description**: Update generation service callers to use `extractDigestSettings` (no fallback).

**Dependencies**: Requires T1 (but can run in parallel with T2)

**Files to modify**:

1. **`src/lib/services/digest-generation-service.ts`**:
   - Line 43: Change import from `extractDigestSettingsWithFallback` → `extractDigestSettings`
   - Line 339: Change call from `extractDigestSettingsWithFallback(tracker.settings, tracker.description)` → `extractDigestSettings(tracker.settings)`

2. **`src/lib/services/digest-service.ts`**:
   - Line 28: Change import
   - Line 177: Change call (same pattern)

**Risk**: If any tracker still has legacy settings, `extractDigestSettings` will throw.
**Mitigation**: T4 (migration) must run before deploying to production.

**Complexity**: Small

---

### T4: Full Database Reset + Re-seed

**Description**: Reset the database entirely (pre-launch, no real users) and re-seed curated trackers using the existing enriched-format seed script. This eliminates any legacy settings data cleanly.

**Dependencies**: Requires T2 + T3 complete

**Steps**:
1. `supabase db reset` (or equivalent — drops and recreates from migrations)
2. `pnpm seed:curated-watches` (re-seeds curated trackers with enriched format — `scripts/seed-curated-watches.ts`)
3. Verify: `SELECT COUNT(*) FROM trackers WHERE NOT settings ? 'watchFor'` returns 0

**No migration SQL needed** — clean slate approach.

**Complexity**: Small

---

### T5: Remove Legacy Code

**Description**: Delete legacy settings types, contracts, and utilities after migration verified.

**Dependencies**: Requires T4 verified in production

**Files to modify/delete**:

1. **DELETE `src/contracts/news.ts`** (244 lines) — Legacy `StoryCard`, `Digest`, `TopicConfig` schemas
   - Update importers:
     - `src/lib/mockDigest.ts` → DELETE this file too (uses legacy schemas)
     - `src/app/(app)/tracker/create/CreateTrackerForm.tsx` → Remove import, note: form already marked as "legacy" in comments; keep form working but remove news.ts dependency (it already creates enriched settings at lines 97-103)
     - `src/app/api/dev/send-test-email/route.ts` → Update to use `contracts/digest.ts` types

2. **Modify `src/lib/db/types/digest-types.ts`**:
   - Delete `LegacyTrackerSettings` interface (lines 28-35)
   - Delete `isLegacyTrackerSettings` type guard (lines 89-98)
   - Simplify `TrackerSettings` to just `EnrichedTrackerSettings`

3. **Modify `src/lib/services/settings-extractor.ts`**:
   - Delete `extractDigestSettingsWithFallback()` function (lines 164-207)
   - Keep only `extractDigestSettings()` and `deriveCountryFromGeographicFocus()`

**Impact**: ~350 lines of legacy code removed

**Complexity**: Medium

---

### T6: Update Tests

**Description**: Remove legacy test cases, add factory tests, update integration tests.

**Dependencies**: Requires T5

**Files**:

1. **`src/lib/services/__tests__/settings-extractor.test.ts`**:
   - Remove any legacy fallback test cases
   - Keep enriched format tests (these should already exist)

2. **`src/lib/services/__tests__/digest-generation-service.test.ts`**:
   - Update to use `extractDigestSettings` (not `WithFallback`)
   - Remove legacy settings test scenarios

3. **`e2e/enriched-watch-integration.spec.ts`**:
   - Remove legacy tracker compatibility tests
   - Keep enriched format integration tests

4. **`src/app/api/digest/__tests__/get-digest.test.ts`**:
   - Update to use factory pattern
   - Remove legacy settings references

5. Run full test suite: `pnpm test && pnpm tsc --noEmit && pnpm lint`

**Complexity**: Medium

---

## Code Reuse Analysis

| Existing Code | Reused? | How |
|---|---|---|
| `extractDigestSettings()` in settings-extractor.ts | Yes | Factory calls it (enriched only) |
| `isValidDigestContent()` in digest-types.ts | Yes | Factory uses for validation |
| `DigestResponseSchema.parse()` in contracts/digest.ts | Yes | Factory validates output |
| `Digest` type from digest-repository.ts | Yes | Factory input parameter |
| `Tracker` type from tracker-repository.ts | Yes | Factory input parameter |
| `generateDigestWithContext()` | Yes (unchanged) | Core generation — no changes needed |
| `getOrGenerateDigest()` | Yes (unchanged) | Cache-first logic — no changes needed |

**Net-new code**: Only `digest-response-factory.ts` (~60 lines + tests)

---

## Risk Assessment

| Risk | Severity | Mitigation |
|---|---|---|
| Factory throws on unexpected content | Medium | Comprehensive unit tests + graceful error handling in callers |
| `contracts/news.ts` has unknown importers | Low | Grep confirms only 4 importers; `pnpm tsc --noEmit` will catch any missed |
| DB reset loses test data | None | Pre-launch, no real users — clean slate is fine |

---

## Verification Checklist

**After implementation**:
- [ ] `pnpm tsc --noEmit` passes (no type errors)
- [ ] `pnpm lint` passes
- [ ] `pnpm test` passes (all unit tests)
- [ ] `pnpm build` succeeds
- [ ] Manual: Generate digest for custom tracker → verify DigestResponse format unchanged
- [ ] Manual: Generate digest for curated tracker → verify `isCuratedTracker: true`
- [ ] Manual: View digest detail page → verify renders correctly
- [ ] Manual: View explore page curated tracker → verify renders correctly
- [ ] `grep -r "extractDigestSettingsWithFallback" src/` returns 0 results
- [ ] `grep -r "LegacyTrackerSettings" src/` returns 0 results
- [ ] `grep -r "contracts/news" src/` returns 0 results (except possibly docs)
- [ ] DB: `SELECT COUNT(*) FROM trackers WHERE NOT settings ? 'watchFor'` returns 0
