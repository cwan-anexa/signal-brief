# Taxonomy Rename Implementation Plan

## 1. Implementation Overview

Complete the internal taxonomy migration with a two-axis rename that eliminates ambiguity between configuration and delivery entities:

| Old Name    | New Internal Name | DB Table           | Meaning                                                    |
| ----------- | ----------------- | ------------------ | ---------------------------------------------------------- |
| **Tracker** | **BriefConfig**   | `briefs`           | The configuration/setup (what to watch, settings, cadence) |
| **Digest**  | **Brief**         | `brief_deliveries` | The generated output (the actual intelligence brief)       |

**Key constraints:**

- Database table/column names stay as-is (no migrations)
- Purely mechanical — no logic changes
- All 126+ unit tests and 103+ E2E tests must pass after rename
- DB query column references (`.eq("brief_id", ...)`) stay unchanged

**Scope:** ~100+ files across repositories, services, components, actions, inngest functions, AI pipeline, routing, and tests.

---

## 2. Architecture & Data Model

### Database Changes

**None.** Table names (`briefs`, `brief_deliveries`) and column names (`brief_id`, `tracker_id`, etc.) remain unchanged. Only application-layer TypeScript code is renamed.

### API Changes

**No URL changes.** API route file paths (`/api/briefs`, `/api/explore`) are already correct. Only internal function names, type names, and import paths change.

### Type Rename Map

**Axis 1: tracker → briefConfig**
| Current | New |
|---------|-----|
| `Brief` (tracker-repository) | `BriefConfig` |
| `BriefInsert` | `BriefConfigInsert` |
| `BriefUpdate` | `BriefConfigUpdate` |
| `BriefWithSlot` | `BriefConfigWithSlot` |
| `TrackerWithDigest` | `BriefConfigWithDelivery` |
| `UserTrackerSubscription` | `UserBriefConfigSubscription` |
| `StatusTrackerCardProps` | `BriefConfigCardProps` |
| `TrackerSectionProps` | `BriefConfigSectionProps` |
| `TrackerGridProps` | `BriefConfigGridProps` |
| `ExploreTrackerData` | `ExploreBriefConfigData` |
| `CloneTrackerModalProps` | `CloneBriefConfigModalProps` |
| `NormalizedDigestSettings` | `NormalizedBriefSettings` |

**Axis 2: digest → brief**
| Current | New |
|---------|-----|
| `BriefDelivery` (digest-repository) | `Brief` |
| `BriefDeliveryInsert` | `BriefInsert` |
| `BriefDeliveryUpdate` | `BriefUpdate` |
| `BriefDeliveryResponse` | `BriefResponse` |
| `BriefDeliveryContent` | `BriefContent` |
| `DigestGenerationError` | `BriefGenerationError` |
| `GenerateDigestResult` | `GenerateBriefResult` |
| `GetOrGenerateDigestInput` | `GetOrGenerateBriefInput` |
| `GetOrGenerateDigestResult` | `GetOrGenerateBriefResult` |
| `DigestViewContext` | `BriefViewContext` |
| `DigestPageData` | `BriefPageData` |
| `DigestOutputStage` | `BriefOutputStage` |
| `DigestOutputV2` | `BriefOutputV2` |
| `DigestPromptParams` | `BriefPromptParams` |
| `GeneratedDigestContent` | `GeneratedBriefContent` |

**Parameter rename:**
| Current | New |
|---------|-----|
| `trackerId` | `briefConfigId` |
| `digestId` | `briefId` |

### File Rename Map

**Axis 1: tracker → briefConfig**
| Current Path | New Path |
|-------------|----------|
| `src/lib/db/repositories/tracker-repository.ts` | `src/lib/db/repositories/brief-config-repository.ts` |
| `src/lib/db/repositories/curated-tracker-repository.ts` | `src/lib/db/repositories/curated-brief-config-repository.ts` |
| `src/lib/db/repositories/user-tracker-subscription-repository.ts` | `src/lib/db/repositories/user-brief-config-subscription-repository.ts` |
| `src/lib/utils/tracker-health.ts` | `src/lib/utils/brief-config-health.ts` |
| `src/test-utils/fixtures/tracker.ts` | `src/test-utils/fixtures/brief-config.ts` |
| `src/components/brief/StatusTrackerCard.tsx` | `src/components/brief-config/BriefConfigCard.tsx` |
| `src/components/brief/TrackerSection.tsx` | `src/components/brief-config/BriefConfigSection.tsx` |
| `src/components/brief/TrackerGrid.tsx` | `src/components/brief-config/BriefConfigGrid.tsx` |
| `src/components/explore/ExploreTrackerCard.tsx` | `src/components/explore/ExploreBriefConfigCard.tsx` |
| `src/components/explore/CloneTrackerModal.tsx` | `src/components/explore/CloneBriefConfigModal.tsx` |
| `src/components/preview/tracker/StatusTrackerCardV3.tsx` | `src/components/preview/brief-config/BriefConfigCardV3.tsx` |
| `src/components/preview/tracker/TrackersContentV3.tsx` | `src/components/preview/brief-config/BriefConfigsContentV3.tsx` |

**Axis 2: digest → brief**
| Current Path | New Path |
|-------------|----------|
| `src/lib/db/repositories/digest-repository.ts` | `src/lib/db/repositories/brief-repository.ts` |
| `src/lib/db/repositories/digest-output-repository.ts` | `src/lib/db/repositories/brief-output-repository.ts` |
| `src/lib/services/digest-service.ts` | `src/lib/services/brief-service.ts` |
| `src/lib/services/digest-generation-service.ts` | `src/lib/services/brief-generation-service.ts` |
| `src/lib/services/digest-response-factory.ts` | `src/lib/services/brief-response-factory.ts` |
| `src/app/actions/digest-actions.ts` | `src/app/actions/brief-actions.ts` |
| `src/inngest/functions/generate-digest.ts` | `src/inngest/functions/generate-brief.ts` |
| `src/lib/ai/generate-digest.ts` | `src/lib/ai/generate-brief.ts` |
| `src/lib/ai/prompts/digest.ts` | `src/lib/ai/prompts/brief.ts` |
| `src/lib/ai/schemas/digest.ts` | `src/lib/ai/schemas/brief.ts` |
| `src/lib/ai/pipelines/brief/v2/stages/digest-output.ts` | `src/lib/ai/pipelines/brief/v2/stages/brief-output.ts` |
| `src/lib/ai/pipelines/brief/v2/schemas/digest-output.ts` | `src/lib/ai/pipelines/brief/v2/schemas/brief-output.ts` |
| `src/lib/ai/pipelines/brief/v2/prompts/digest-output.ts` | `src/lib/ai/pipelines/brief/v2/prompts/brief-output.ts` |
| `src/lib/email/templates/digest.tsx` | `src/lib/email/templates/brief-email.tsx` |
| `src/lib/email/templates/daily-digest.tsx` | `src/lib/email/templates/daily-brief-email.tsx` |
| `src/components/brief-delivery/*` | `src/components/brief/*` (rename directory) |
| `src/test-utils/fixtures/digest.ts` | `src/test-utils/fixtures/brief.ts` |

**Component renames within brief-delivery → brief directory:**
| Current | New |
|---------|-----|
| `DigestContent.tsx` | `BriefContent.tsx` |
| `DigestContentBody.tsx` | `BriefContentBody.tsx` |
| `DigestDevelopmentList.tsx` | `BriefSignalList.tsx` |
| `DigestDevelopmentCard.tsx` | `BriefSignalCard.tsx` |
| `DigestPageHeader.tsx` | `BriefPageHeader.tsx` |
| `DigestBottomCTA.tsx` | `BriefBottomCTA.tsx` |
| `DigestEmptyState.tsx` | `BriefEmptyState.tsx` |

**Function renames:**
| Current | New |
|---------|-----|
| `getOrGenerateDigest()` | `getOrGenerateBrief()` |
| `generateDigestAction()` | `generateBriefAction()` |
| `generateDigestHandler()` | `generateBriefHandler()` |
| `generateDigestWithContext()` | `generateBriefWithContext()` |
| `generateBriefDeliveryWithContext()` | `generateBriefWithContext()` |
| `buildDigestResponse()` | `buildBriefResponse()` |
| `buildDigestPrompt()` | `buildBriefPrompt()` |
| `getCachedDigest()` | `getCachedBrief()` |
| `invalidateCache()` | stays `invalidateCache()` |
| `extractDigestSettings()` | `extractBriefSettings()` |
| `getBriefHealth()` | stays `getBriefHealth()` (already renamed in prior pass — file rename only) |
| `deleteBrief()` (tracker-repo) | `deleteBriefConfig()` |
| `canCreateBriefCheck()` | `canCreateBriefConfigCheck()` |
| `getBriefsWithSlots()` | `getBriefConfigsWithSlots()` |
| `cloneCuratedTracker()` | `cloneCuratedBriefConfig()` |
| `getCuratedTrackers()` | `getCuratedBriefConfigs()` |
| `getCuratedTrackerWithDigest()` | `getCuratedBriefConfigWithDelivery()` |
| `getFeaturedTrackers()` | `getFeaturedBriefConfigs()` |
| `findSubscribedTrackerIds()` | `findSubscribedBriefConfigIds()` |
| `makeTracker()` | `makeBriefConfig()` |
| `makeDigest()` | `makeBrief()` |

**Routing renames:**
| Current | New |
|---------|-----|
| `trackers()` | remove (deprecated, `briefs()` exists) |
| `trackerDetail(id)` | `briefConfigDetail(id)` |
| `trackerCreate()` | remove (deprecated, `briefCreate()` exists) |
| `ROUTES.TRACKERS` | `ROUTES.BRIEF_CONFIGS` (if separate from BRIEFS) |
| `ROUTES.TRACKER_CREATE` | remove |
| `digestDetail(id)` | `briefDetail(id)` |

### Repository & Actor Pattern Compliance

No changes — patterns already established. File renames preserve the same patterns.

---

## 3. Code Reuse Analysis

- **No new code** — 100% rename/move operations
- **Remove all deprecated aliases** — `Tracker`, `TrackerInsert`, `Digest`, `DigestInsert`, `findByTrackerAndDate`, `deleteTracker`, `buildDigestResponse`, `generateDigestWithContext`, etc.
- **Remove local `Tracker` type redefinitions** in components that define `type Tracker = Database["public"]["Tables"]["briefs"]["Row"]` — replace with `BriefConfig` import

---

## 4. Database Performance Assessment

**No impact.** No database queries, indexes, or schema changes. Only TypeScript variable names change; `.eq("brief_id", briefConfigId)` — the column string literal stays, only the variable name changes.

---

## 5. Workstream Breakdown

### Dependency Graph

```
T1 (Foundation: repo types + contracts)
 ↓
[T2, T3, T4, T5, T6] (parallel — services, components, AI, actions, routing)
 ↓
[T7, T8] (parallel — unit tests, E2E tests)
```

### Critical Order: Type Swap Strategy

The `Brief` → `BriefConfig` and `BriefDelivery` → `Brief` renames create a name swap. T1 must handle both atomically:

1. Rename `Brief` → `BriefConfig` in tracker-repository
2. Rename `BriefDelivery` → `Brief` in digest-repository
3. Update all imports in the same pass to avoid ambiguity

---

### T1: Foundation — Repository Types, Contracts & Type Definitions

**Dependencies:** None
**Estimated Complexity:** Large
**Description:** Rename core types and repository files. This is the critical foundation that everything depends on.

**File renames:**

- `tracker-repository.ts` → `brief-config-repository.ts`
- `curated-tracker-repository.ts` → `curated-brief-config-repository.ts`
- `user-tracker-subscription-repository.ts` → `user-brief-config-subscription-repository.ts`
- `digest-repository.ts` → `brief-repository.ts`
- `digest-output-repository.ts` → `brief-output-repository.ts`

**Type renames (inside these files):**

- `Brief` → `BriefConfig`, `BriefInsert` → `BriefConfigInsert`, `BriefUpdate` → `BriefConfigUpdate`, `BriefWithSlot` → `BriefConfigWithSlot`
- `BriefDelivery` → `Brief`, `BriefDeliveryInsert` → `BriefInsert`, `BriefDeliveryUpdate` → `BriefUpdate`
- `TrackerWithDigest` → `BriefConfigWithDelivery`
- `UserBriefSubscription` → `UserBriefConfigSubscription`
- Remove ALL deprecated aliases (Tracker, Digest, findByTrackerAndDate, etc.)

**Function renames (inside these files):**

- `deleteBrief` → `deleteBriefConfig`, `canCreateBriefCheck` → `canCreateBriefConfigCheck`, `getBriefsWithSlots` → `getBriefConfigsWithSlots`
- `cloneCuratedTracker` → `cloneCuratedBriefConfig`, `getCuratedTrackers` → `getCuratedBriefConfigs`, etc.
- `findSubscribedTrackerIds` → `findSubscribedBriefConfigIds`
- `deleteBriefDelivery` → `deleteBrief`, `findByBriefAndDate` stays (it finds a Brief by BriefConfig+date)

**Contract updates:**

- `src/contracts/digest.ts` — remove deprecated aliases (`DigestResponse`, `KeyDevelopment`, `DigestResponseSchema`, `KeyDevelopmentSchema`)
- `src/lib/db/types/brief-types.ts` — remove deprecated aliases (`EnrichedTrackerSettings`, `TrackerSettings`, `isValidTrackerSettings`, `isEnrichedTrackerSettings`, `DigestContent`)
- `src/lib/db/types.ts` — update type references

**Consumer import updates (ALL files importing from renamed repos):**

- ~40 files import from tracker-repository → update to brief-config-repository
- ~16 files import from digest-repository → update to brief-repository
- ~15 files import from user-tracker-subscription-repository
- ~5 files import from curated-tracker-repository

**Parameter renames in repository functions:**

- `trackerId` → `briefConfigId` (function params and internal variables)

**Barrel export updates:**

- `src/components/brief/index.ts` → `src/components/brief-config/index.ts`
- `src/test-utils/index.ts` — update re-exports

**Verification:**

- `pnpm tsc --noEmit` passes
- All repository-level unit tests pass after updating test imports

---

### T2: Service Layer

**Dependencies:** Requires T1 completion
**Estimated Complexity:** Medium
**Description:** Rename service files, update types, function names, and parameter names.

**File renames:**

- `digest-service.ts` → `brief-service.ts`
- `digest-generation-service.ts` → `brief-generation-service.ts`
- `digest-response-factory.ts` → `brief-response-factory.ts`
- `tracker-health.ts` → `brief-config-health.ts`
- `settings-extractor.ts` — no file rename, but rename `NormalizedDigestSettings` → `NormalizedBriefSettings` and `extractDigestSettings` → `extractBriefSettings`

**Function renames:**

- `getOrGenerateDigest` → `getOrGenerateBrief`
- `getCachedDigest` → `getCachedBrief`
- `generateBriefDeliveryWithContext` → `generateBriefWithContext`
- `DigestGenerationError` → `BriefGenerationError`
- `buildBriefDeliveryResponse` → `buildBriefResponse` (remove deprecated `buildDigestResponse` alias)

**Type renames:**

- `GetOrGenerateDigestInput` → `GetOrGenerateBriefInput`
- `GetOrGenerateDigestResult` → `GetOrGenerateBriefResult`
- `GenerationResult.digest` field → `GenerationResult.brief`
- `GenerationResult.tracker` field → `GenerationResult.briefConfig`

**Parameter renames:**

- `trackerId` → `briefConfigId` throughout all service files
- `digestId` → `briefId` where applicable

**Consumer import updates:**

- ~4 files import from digest-service
- ~4 files import from digest-generation-service
- ~4 files import from digest-response-factory

**Verification:**

- `pnpm tsc --noEmit` passes

---

### T3: AI Pipeline Layer

**Dependencies:** Requires T1 completion
**Estimated Complexity:** Medium
**Description:** Rename AI generation files, prompts, schemas, and pipeline stages.

**File renames:**

- `generate-digest.ts` → `generate-brief.ts`
- `prompts/digest.ts` → `prompts/brief.ts`
- `schemas/digest.ts` → `schemas/brief.ts`
- `v2/stages/digest-output.ts` → `v2/stages/brief-output.ts`
- `v2/schemas/digest-output.ts` → `v2/schemas/brief-output.ts`
- `v2/prompts/digest-output.ts` → `v2/prompts/brief-output.ts`

**Type/class renames:**

- `DigestOutputStage` → `BriefOutputStage`
- `DigestOutputV2` → `BriefOutputV2`
- `DigestOutputSchemaV2` → `BriefOutputSchemaV2`
- `DigestOutputInput` → `BriefOutputInput`
- `DigestPromptParams` → `BriefPromptParams`
- `GeneratedDigestContent` → `GeneratedBriefContent`
- `generateDigest()` → `generateBrief()`
- `generateDigestWithOptions()` → `generateBriefWithOptions()`
- `buildDigestPrompt()` → `buildBriefPrompt()`
- `buildDigestOutputSystemPrompt()` → `buildBriefOutputSystemPrompt()`
- `DIGEST_STRUCTURED_OUTPUT_SCHEMA` → `BRIEF_STRUCTURED_OUTPUT_SCHEMA`

**Consumer import updates:**

- ~6 files import from generate-digest
- ~3 files import from prompts/digest
- ~2 files import from schemas/digest
- Pipeline internal imports

**Verification:**

- `pnpm tsc --noEmit` passes
- V2 pipeline tests pass

---

### T4: Server Actions, Inngest & Email

**Dependencies:** Requires T1, T2 completion
**Estimated Complexity:** Medium
**Description:** Rename action files, inngest functions, email templates.

**File renames:**

- `digest-actions.ts` → `brief-actions.ts`
- `generate-digest.ts` (inngest) → `generate-brief.ts`
- `daily-digest.tsx` → `daily-brief-email.tsx`
- `digest.tsx` (email) → `brief-email.tsx`
- `test-digest-actions.ts` → `test-brief-actions.ts`

**Function/type renames:**

- `generateDigestAction` → `generateBriefAction`
- `generateDigestHandler` → `generateBriefHandler`
- `GenerateDigestResult` → `GenerateBriefResult`
- `DailyDigestEmail` → `DailyBriefEmail`
- `DailyDigestEmailProps` → `DailyBriefEmailProps`
- `DigestEmail` → `BriefEmail`
- `DigestEmailProps` → `BriefEmailProps`
- `TrackerDigest` → `BriefConfigDelivery`

**Inngest function ID updates:**

- `"generate-digest"` → `"generate-brief"`
- Event name `"digest/generate.requested"` → `"brief/generate.requested"` (update in daily-cron, curated-cron, weekly-cron, and event handler)

**Parameter renames:**

- `trackerId` → `briefConfigId` in all cron functions and event payloads
- `digestId` → `briefId` in event payloads and logs

**Consumer import updates:**

- `GenerateNowButton.tsx` imports `generateDigestAction` → `generateBriefAction`
- `inngest/route.ts` imports generate-digest default → generate-brief
- Email send functions import templates

**Verification:**

- `pnpm tsc --noEmit` passes

---

### T5: Components Layer

**Dependencies:** Requires T1 completion
**Estimated Complexity:** Large
**Description:** Rename all component files, component names, prop types.

**Brief config components (tracker → briefConfig):**

- `src/components/brief/` → `src/components/brief-config/`
- `StatusTrackerCard.tsx` → `BriefConfigCard.tsx` (component: `BriefConfigCard`)
- `TrackerSection.tsx` → `BriefConfigSection.tsx`
- `TrackerGrid.tsx` → `BriefConfigGrid.tsx`
- `ExploreTrackerCard.tsx` → `ExploreBriefConfigCard.tsx`
- `CloneTrackerModal.tsx` → `CloneBriefConfigModal.tsx`
- `CuratedTrackerDetail.tsx` → `CuratedBriefConfigDetail.tsx`
- `ExploreDetailActions.tsx` — update local `Tracker` type → `BriefConfig` import
- `SlotAssignmentDialog.tsx` — update local `Tracker` type → `BriefConfig` import
- Preview components: rename `preview/tracker/` → `preview/brief-config/`
- `StatusTrackerCardV3.tsx` → `BriefConfigCardV3.tsx`
- `TrackersContentV3.tsx` → `BriefConfigsContentV3.tsx`

**Brief delivery components (digest → brief):**

- `src/components/brief-delivery/` → `src/components/brief/` (NOTE: the old `brief/` dir becomes `brief-config/`, freeing this name)
- `DigestContent.tsx` → `BriefContent.tsx`
- `DigestContentBody.tsx` → `BriefContentBody.tsx`
- `DigestDevelopmentList.tsx` → `BriefSignalList.tsx`
- `DigestDevelopmentCard.tsx` → `BriefSignalCard.tsx`
- `DigestPageHeader.tsx` → `BriefPageHeader.tsx`
- `DigestBottomCTA.tsx` → `BriefBottomCTA.tsx`
- `DigestEmptyState.tsx` → `BriefEmptyState.tsx`
- `types.ts` — rename `DigestViewContext` → `BriefViewContext`, `DigestPageData` → `BriefPageData`

**Other component updates:**

- `FollowButton.tsx` — `trackerId` prop → `briefConfigId`
- `ShareButton.tsx` — update if has tracker/digest refs
- `BackNavigation.tsx` — `digestId` prop → `briefId`
- `GenerateNowButton.tsx` — update action import

**Barrel export updates:**

- `src/components/brief-config/index.ts` (new barrel for renamed components)
- `src/components/brief/index.ts` (new barrel for delivery components)

**Page consumer updates:**

- `BriefsContent.tsx` — update all component imports
- `explore/ExploreContent.tsx` — update ExploreTrackerCard import
- `explore/FollowingShelf.tsx` — update import
- All page files using renamed components

**Verification:**

- `pnpm tsc --noEmit` passes

---

### T6: Routing & Misc Utilities

**Dependencies:** Requires T1 completion
**Estimated Complexity:** Small
**Description:** Update routing constants, route builder functions, and misc utilities.

**Files:**

- `src/lib/routing/constants.ts` — remove `TRACKER_CREATE`, `TRACKERS` if separate from `BRIEFS`/`BRIEF_CONFIGS`
- `src/lib/routing/routes.ts` — remove deprecated `trackers()`, `trackerCreate()`; rename `trackerDetail()` → `briefConfigDetail()`; rename `digestDetail()` → `briefDetail()` if exists
- `src/lib/routing/index.ts` — update exports
- `src/lib/routing/validation.ts` — update if references digest/tracker paths

**Consumer updates:**

- ~30 files import from routing — update import names where needed

**Verification:**

- `pnpm tsc --noEmit` passes
- Routing unit tests pass

---

### T7: Unit & Integration Tests

**Dependencies:** Requires T1-T6 completion
**Estimated Complexity:** Large
**Description:** Rename test files, update imports, update describe/it block text.

**Test file renames (tracker):**

- `__tests__/StatusTrackerCard.test.tsx` → `__tests__/BriefConfigCard.test.tsx`
- `__tests__/StatusTrackerCard-edit.test.tsx` → `__tests__/BriefConfigCard-edit.test.tsx`
- `__tests__/ExploreTrackerCard.test.tsx` → `__tests__/ExploreBriefConfigCard.test.tsx`
- `__tests__/CuratedTrackerDetail.test.tsx` → `__tests__/CuratedBriefConfigDetail.test.tsx`
- `__tests__/curated-tracker-repository.test.ts` → `__tests__/curated-brief-config-repository.test.ts`
- API test files: `delete-unfollow-tracker.test.ts` → `delete-unfollow-brief-config.test.ts`, etc.

**Test file renames (digest):**

- `__tests__/digest-actions.test.ts` → `__tests__/brief-actions.test.ts`
- `__tests__/first-brief-free.test.ts` — update internal references
- `__tests__/digest-generation-service.test.ts` → `__tests__/brief-generation-service.test.ts`
- `__tests__/digest-response-factory.test.ts` → `__tests__/brief-response-factory.test.ts`
- `__tests__/generate-digest.test.ts` (AI) → `__tests__/generate-brief.test.ts`
- `__tests__/generate-digest.test.ts` (inngest) → `__tests__/generate-brief.test.ts`
- `__tests__/digest.test.ts` (contracts) → `__tests__/brief-contracts.test.ts`
- `__tests__/digest-detail-fields.test.ts` → `__tests__/brief-detail-fields.test.ts`
- `__tests__/digest.test.ts` (prompts) → `__tests__/brief.test.ts`
- `__tests__/digest-output.test.ts` → `__tests__/brief-output.test.ts`
- Component tests: `DigestDevelopmentList.test.tsx` → `BriefSignalList.test.tsx`, etc.
- `__tests__/daily-digest.test.tsx` → `__tests__/daily-brief-email.test.tsx`
- `__tests__/digest.test.tsx` (email) → `__tests__/brief-email.test.tsx`

**Test fixture renames:**

- `fixtures/tracker.ts` → `fixtures/brief-config.ts` (`makeTracker` → `makeBriefConfig`)
- `fixtures/digest.ts` → `fixtures/brief.ts` (`makeDigest` → `makeBrief`, `makeDevelopment` → `makeSignal`)
- `test-utils/index.ts` — update barrel exports

**Content updates across ALL test files:**

- Update `jest.mock()` paths to new file locations
- Update import names (types, functions)
- Update `describe()` and `it()` text: "tracker" → "brief config", "digest" → "brief"
- Update variable names: `trackerId` → `briefConfigId`, `digestId` → `briefId`
- Update mock factory calls: `makeTracker()` → `makeBriefConfig()`, `makeDigest()` → `makeBrief()`

**Verification:**

- `pnpm jest --no-coverage` — all unit tests pass
- No orphaned test files referencing old paths

---

### T8: E2E Tests

**Dependencies:** Requires T1-T6 completion
**Estimated Complexity:** Medium
**Description:** Rename E2E test files, update test descriptions and assertions.

**File renames:**

- `e2e/trackers.spec.ts` → `e2e/brief-configs.spec.ts`
- `e2e/tracker-create.spec.ts` → `e2e/brief-config-create.spec.ts`
- `e2e/tracker-limits.spec.ts` → `e2e/brief-config-limits.spec.ts`
- `e2e/clone-tracker.spec.ts` → `e2e/clone-brief-config.spec.ts`
- `e2e/curated-tracker-detail.spec.ts` → `e2e/curated-brief-config-detail.spec.ts`
- `e2e/share-curated-tracker.spec.ts` → `e2e/share-curated-brief-config.spec.ts`
- `e2e/digest-page.spec.ts` → `e2e/brief-page.spec.ts`

**Content updates:**

- Update `describe()` and `test()` text
- Update variable names
- Update `data-testid` references if any use "tracker" or "digest" prefix (check component testids)
- Update `e2e/helpers/database.ts`: `createDigestForTracker()` → `createBriefForConfig()`

**NOTE:** If component `data-testid` values change (e.g., `trackers-loaded` → `brief-configs-loaded`), those must be updated in both the component AND the E2E test. Coordinate with T5.

**Verification:**

- `pnpm test:e2e` — all E2E tests pass

---

## 6. Testing Strategy

### Unit Tests

- **Approach:** Rename files and update imports/content mechanically
- **No new tests needed** — same coverage, just renamed
- **Remove deprecated alias tests** that only exist to verify backward-compat exports

### E2E Tests

- **Approach:** Rename files, update test descriptions and selectors
- **data-testid coordination:** If testids change in T5, E2E tests in T8 must match
- **Recommendation:** Keep existing `data-testid` values unchanged if possible (they're internal and don't need to match the taxonomy). Only rename if they contain "tracker" or "digest" verbatim.

### Test Data

- **Fixtures:** `makeTracker()` → `makeBriefConfig()`, `makeDigest()` → `makeBrief()`
- **No schema changes** — fixture data shapes stay the same

---

## 7. Migration & Rollout Plan

### Database Migrations

**None.** No schema changes.

### Breaking Changes

- **Inngest function ID change:** `"generate-digest"` → `"generate-brief"`. Any in-flight Inngest jobs using the old ID will fail. **Mitigation:** Deploy during low-traffic window, or keep old ID as alias temporarily.
- **Inngest event name change:** `"digest/generate.requested"` → `"brief/generate.requested"`. Same concern.
- **No API URL changes** — external consumers unaffected.

### Deployment Steps

1. Merge PR
2. Deploy (no DB migration needed)
3. Verify Inngest functions register with new IDs
4. Monitor for any failed background jobs

### Rollback Plan

- Revert PR (single commit revert)

---

## 8. Risk Assessment

### Technical Risks

| Risk                                                                | Severity | Mitigation                                            |
| ------------------------------------------------------------------- | -------- | ----------------------------------------------------- |
| **Missed import** — one file still references old path              | Medium   | `pnpm tsc --noEmit` catches all broken imports        |
| **Inngest ID change** — in-flight jobs fail                         | Low      | Deploy during low-traffic; Inngest auto-retries       |
| **data-testid mismatch** — E2E tests break                          | Medium   | Run full E2E suite before merge; coordinate T5 and T8 |
| **Git merge conflicts** — large rename conflicts with in-flight PRs | Medium   | Merge this as a single PR; communicate with team      |
| **Circular dependency** introduced                                  | Low      | Dependency graph is acyclic (verified by exploration) |

### Mitigation Strategy

- Run `pnpm tsc --noEmit` after every task
- Run full unit test suite after T7
- Run full E2E test suite after T8
- Single PR for entire rename (atomic merge)

---

## 9. Verification Checklist

### Code Quality

- [ ] All files renamed per mapping table
- [ ] All deprecated aliases removed (no backward-compat exports remaining)
- [ ] No local `type Tracker = ...` redefinitions remain
- [ ] No `trackerId` parameter names remain (except DB column string literals)
- [ ] No `digestId` parameter names remain (except DB column string literals)
- [ ] `pnpm tsc --noEmit` passes with zero errors
- [ ] `pnpm lint` passes

### Testing

- [ ] All unit tests pass (`pnpm jest --no-coverage`)
- [ ] All E2E tests pass (`pnpm test:e2e`)
- [ ] Test file names match source file names
- [ ] Test `describe()` blocks use new terminology

### Grep Verification (post-merge)

- [ ] `grep -r "trackerId" src/` — only DB column string literals remain
- [ ] `grep -r "digestId" src/` — only DB column string literals remain
- [ ] `grep -r "tracker-repository" src/` — zero results
- [ ] `grep -r "digest-repository" src/` — zero results (except brief-repository internal comments if any)
- [ ] `grep -r "TrackerCard" src/` — zero results
- [ ] `grep -r "DigestContent" src/` — zero results
- [ ] `grep -r "makeTracker" src/` — zero results
- [ ] `grep -r "makeDigest" src/` — zero results

### Data Integrity

- [ ] No database migration files created
- [ ] DB column string literals in `.eq()`, `.from()` calls unchanged
- [ ] Inngest function IDs updated in both definition and all event senders
