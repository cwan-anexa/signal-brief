# Fix AI Generation Path to Use DigestResponse Factory

## Problem Statement

PR #63 centralized DigestResponse construction into a factory, but only fixed the **cache hit path**. The **AI generation path** (cache miss) still bypasses the factory and returns a DigestResponse with incorrect data:

- `generateDigest()` returns full `DigestResponse` with hardcoded `topics: []`
- `digest-service.ts:308` returns `aiResponse` directly, bypassing factory
- Factory is only used on cache hit, creating inconsistent behavior

**Root cause**: Architecture mismatch between AI output schema and database storage schema.

---

## Architecture Analysis

### Current Flow (BROKEN)

```
Cache Miss Path:
1. generateDigest() → DigestResponse with topics:[], locale, geographicFocus
2. digest-service saves content to DB
3. digest-service returns aiResponse directly ← BYPASSES FACTORY
4. Caller gets DigestResponse with topics:[] ← BUG

Cache Hit Path:
1. Load digest from DB
2. buildDigestResponse(digest, tracker) ← USES FACTORY
3. Caller gets DigestResponse with topics:[watchFor] ← CORRECT
```

###

 Target Flow (CORRECT)

```
Both Paths:
1. generateDigest() → DigestContent (developments, summary, generatedAt)
2. digest-service saves content to DB
3. buildDigestResponse(savedDigest, tracker) ← ALWAYS USE FACTORY
4. Caller gets DigestResponse with consistent data from tracker settings
```

---

## Schema Mismatch

### Current Schemas

**AI Output** (`generateDigest` returns):
```typescript
DigestResponse {
  id: string
  developments: KeyDevelopment[]
  generatedAt: string
  topics: []  // ← Hardcoded empty!
  locale: { country: string }
  geographicFocus: string
  timeframe: string
  summary?: ExecutiveSummary
}
```

**Database Storage** (`digest.content` JSONB):
```typescript
DigestContent {
  developments?: KeyDevelopment[]
  generatedAt?: string
  trackerTitle?: string
  trackerDescription?: string
  summary?: ExecutiveSummary
}
```

**Factory Input** (`buildDigestResponse` expects):
```typescript
buildDigestResponse(
  digest: Digest,  // Has content: DigestContent
  tracker: Tracker // Has settings: EnrichedTrackerSettings
) → DigestResponse
```

### The Mismatch

1. **AI returns DigestResponse** (full contract) but only AI-generated fields are valid
2. **DB stores DigestContent** (minimal) - only developments, summary, generatedAt
3. **Factory expects DigestContent** and enriches it with tracker settings (topics, locale, etc.)

**The bug**: `digest-service` returns the AI's `DigestResponse` directly instead of:
   - Saving AI content to DB
   - Using factory to build response from DB + tracker settings

---

## Solution: Separate AI Content from API Response

### Changes Required

#### 1. Create New AI Output Type

**New file**: `src/lib/ai/types.ts`

```typescript
/**
 * AI-generated digest content (minimal output from generateDigest)
 * This is NOT the full API response - use buildDigestResponse to create DigestResponse
 */
export interface GeneratedDigestContent {
  /** Unique digest ID */
  id: string;

  /** AI-generated developments */
  developments: KeyDevelopment[];

  /** Generation timestamp */
  generatedAt: string;

  /** Optional executive summary */
  summary?: {
    bottomLine?: string;
    whyItMatters?: string;
    actionNeeded?: string;
    whatToWatch?: string;
  };
}
```

#### 2. Refactor `generateDigest()` Return Type

**File**: `src/lib/ai/generate-digest.ts`

**Changes**:
- Change return type from `DigestResponse` to `GeneratedDigestContent`
- Remove lines constructing `topics`, `locale`, `geographicFocus`, `timeframe` (these come from tracker settings via factory)
- Return minimal object with only AI-generated fields

**Before** (lines 296-343):
```typescript
const digestResponse: DigestResponse = {
  id: digestId,
  developments: [...],
  generatedAt,
  topics: [], // ← REMOVE
  locale,  // ← REMOVE
  geographicFocus,  // ← REMOVE
  timeframe,  // ← REMOVE
  summary: {...}
};
return DigestResponseSchema.parse(digestResponse);
```

**After**:
```typescript
const generatedContent: GeneratedDigestContent = {
  id: digestId,
  developments: [...],
  generatedAt,
  summary: {...}
};
return generatedContent; // No schema validation - factory will validate
```

#### 3. Update `digest-service.ts` to Use Factory

**File**: `src/lib/services/digest-service.ts`

**Changes**:
- Import `buildDigestResponse` from factory
- Change `aiResponse` type from `DigestResponse` to `GeneratedDigestContent`
- After saving digest, use factory to build response
- Return factory output for both cache hit AND cache miss

**Current** (lines 201-309):
```typescript
let aiResponse: DigestResponse;  // ← WRONG TYPE
// ... generate ...
aiResponse = await generateDigest(generateInput);
// ... save to DB ...
return {
  digest: savedDigest,
  cacheHit: false,
  aiResponse,  // ← RETURNS AI OUTPUT DIRECTLY
};
```

**Target**:
```typescript
let aiContent: GeneratedDigestContent;  // ← CORRECT TYPE
// ... generate ...
aiContent = await generateDigest(generateInput);
// ... save to DB ...

// Use factory to build response (same as cache hit path)
const response = buildDigestResponse(savedDigest, tracker);

return {
  digest: savedDigest,
  cacheHit: false,
  aiResponse: response,  // ← RETURNS FACTORY OUTPUT
};
```

#### 4. Update Return Type

**File**: `src/lib/services/digest-service.ts`

**Current**:
```typescript
export interface GetOrGenerateDigestResult {
  digest: digestRepo.Digest;
  cacheHit: boolean;
  aiResponse?: DigestResponse;  // ← Only present on cache miss
}
```

**Target**:
```typescript
export interface GetOrGenerateDigestResult {
  digest: digestRepo.Digest;
  cacheHit: boolean;
  response: DigestResponse;  // ← ALWAYS present (from factory)
}
```

---

## Task Breakdown

### T1: Create AI Output Type
- Create `src/lib/ai/types.ts` with `GeneratedDigestContent` interface
- Export from `src/lib/ai/index.ts` (if exists)

**Complexity**: Trivial

---

### T2: Refactor `generateDigest()` Return Type

**File**: `src/lib/ai/generate-digest.ts`

**Changes**:
1. Import `GeneratedDigestContent` from `@/lib/ai/types`
2. Change function signature: `Promise<DigestResponse>` → `Promise<GeneratedDigestContent>`
3. Remove lines constructing `topics`, `locale`, `geographicFocus`, `timeframe`
4. Remove `DigestResponseSchema.parse()` validation (factory will validate)
5. Return minimal `GeneratedDigestContent` object
6. Update JSDoc comments
7. Repeat for `generateDigestWithOptions()` if separate function

**Lines to modify**: ~296-366 (main function), ~700-800 (with-options variant)

**Complexity**: Medium (2 functions to update, validation logic to remove)

---

### T3: Update `digest-service.ts` to Use Factory

**File**: `src/lib/services/digest-service.ts`

**Changes**:
1. Import `buildDigestResponse` from `@/lib/services/digest-response-factory`
2. Change `aiResponse` variable type to `GeneratedDigestContent`
3. After saving digest (line 274), add factory call:
   ```typescript
   const response = buildDigestResponse(savedDigest, tracker);
   ```
4. Return `response` instead of `aiResponse`
5. Update `GetOrGenerateDigestResult.aiResponse` → `response` (always present)
6. Wrap factory call in try/catch for error handling

**Complexity**: Small

---

### T4: Update Callers

**Files**:
- `src/app/actions/digest-actions.ts` (uses `getOrGenerateDigest`)
- Any other files that call `getOrGenerateDigest` or `generateDigest` directly

**Changes**:
- Update variable names: `result.aiResponse` → `result.response`
- Remove conditional checks (`if (result.aiResponse)` → always present)
- Update error handling if needed

**Complexity**: Small (likely only 1-2 call sites)

---

### T5: Update Tests

**Files**:
- `src/lib/ai/__tests__/generate-digest.test.ts`
- `src/lib/services/__tests__/digest-service.test.ts`

**Changes**:
- Update assertions for new return type
- Remove checks for `topics`, `locale`, `geographicFocus`, `timeframe` in AI output
- Add assertions that factory is called for both cache hit and miss

**Complexity**: Medium

---

### T6: Integration Testing

**Manual testing**:
1. Create new custom tracker
2. Generate digest (cache miss) → verify topics populated from settings
3. Generate again (cache hit) → verify same response
4. Check curated tracker digest → verify `isCuratedTracker: true`

**Complexity**: Small

---

## Benefits

1. **Single source of truth**: Factory is ALWAYS used for DigestResponse construction
2. **Correct data**: `topics`, `locale`, `geographicFocus` always come from tracker settings
3. **Consistent behavior**: Cache hit and cache miss return identical structures
4. **Clear separation**: AI generates content, factory assembles API response
5. **Type safety**: `GeneratedDigestContent` clearly distinguishes AI output from API contract

---

## Risks

- **Breaking change**: `generateDigest()` return type changes (but it's internal-only)
- **Test updates**: All tests calling `generateDigest()` need updates
- **Error handling**: Factory can throw - need try/catch in digest-service

---

## Verification Checklist

- [ ] `generateDigest()` returns `GeneratedDigestContent` (not `DigestResponse`)
- [ ] `digest-service` uses factory for both cache hit and cache miss
- [ ] Custom tracker digest has `topics: [watchFor]` (not empty array)
- [ ] Curated tracker digest has `isCuratedTracker: true`
- [ ] Cache hit and cache miss return identical structures
- [ ] All tests pass
- [ ] Manual testing confirms correct behavior

---

## Rollback Plan

If issues arise:
1. Revert T2-T4 commits (keep T1 - new type file is harmless)
2. Keep PR #63 (factory is still correct, just not fully used)
3. Fix issues and re-attempt

---

## Timeline Estimate

- T1: 5 min
- T2: 30 min
- T3: 20 min
- T4: 15 min
- T5: 30 min
- T6: 15 min

**Total**: ~2 hours
