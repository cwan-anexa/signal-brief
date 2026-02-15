# Enriched Watch Settings Ingestion

**Version**: 1.0
**Date**: 2026-02-15
**Status**: Implementation Plan
**References**:
- [watch-form-implementation.md](watch-form-implementation.md)
- [watch-cadence-design.md](../design/ux/watch-cadence-design.md)
- [watch-editing-design.md](../design/ux/watch-editing-design.md)

---

## Overview

The watch creation flow now collects 5 enriched fields (`watchFor`, `whyItMatters`, `industry`, `actionsFor`, `geographicFocus`) to better contextualize what users are tracking and why. However, the digest generation pipeline only understands the legacy `{ topics, locale, timeframe }` format.

This document outlines the engineering plan to integrate enriched settings into:
1. **Digest generation** — leverage enriched context in AI prompts for higher-quality briefs
2. **API responses** — correctly map enriched settings to digest data
3. **UI components** — display enriched context appropriately

---

## Critical Issues

### 1. BLOCKER: Digest generation fails for enriched watches
**Location**: `src/lib/services/digest-service.ts:187`

```typescript
if (topics.length === 0) {
  throw new Error(`Tracker has no topics configured: ${tracker.title}`);
}
```

For enriched watches, `settings.topics` is undefined → `topics = []` → generation fails. This blocks all newly created watches from generating briefs.

### 2. Settings extraction duplicated in 5 places
The pattern `settings?.topics ?? []` appears in:
- `src/lib/services/digest-service.ts:175` — generation orchestration
- `src/app/api/digest/[id]/route.ts:108` — digest retrieval API
- `src/app/api/explore/[id]/route.ts:83` — explore API
- `src/app/actions/digest-actions.ts:242` — cache hit response
- `src/app/actions/digest-actions.ts:526` — generation result response

All return empty arrays for enriched watches, breaking schema validation.

### 3. DigestResponseSchema requires `topics.min(1)`
`src/contracts/digest.ts:197`:
```typescript
topics: z.array(TopicSchema).min(1, "At least one topic is required")
```

Fails validation if topics array is empty.

### 4. Enriched fields unused in AI prompts
The fields `whyItMatters`, `industry`, `actionsFor`, and `geographicFocus` are collected from users but never passed to the AI during brief generation. This wastes rich context that could improve development selection, importance scoring, and action item personalization.

---

## Architecture Solution

Introduce a **unified settings extractor** that normalizes enriched settings for the entire generation pipeline and API layer. This eliminates DRY violations and provides a single source of truth for format conversion.

```
trackers.settings (JSONB)
    │
    └── { watchFor, whyItMatters, industry, actionsFor, geographicFocus }
        │
        ▼
    extractDigestSettings()  [NEW]
        │
        ├─→ trackerDescription (= watchFor)
        ├─→ enrichedContext { whyItMatters, industry, actionsFor, geographicFocus }
        ├─→ topics [watchFor] (for DigestResponse compat)
        ├─→ locale { country: derived or "US" }
        ├─→ timeframe "today"
        └─→ maxStories 5
```

**Design decisions:**

1. **Drop legacy format entirely** — curated trackers are handled separately; all user-created watches use enriched format going forward
2. **Derive topics from watchFor** — `topics: [watchFor]` satisfies the DigestResponseSchema contract while representing the tracking focus
3. **Default geographic scope** — if `geographicFocus` is specified, attempt to map to country; else default to US
4. **Fixed timeframe and maxStories** — enriched watches don't specify these; use sensible defaults (today, 5 developments)

---

## Implementation Plan

### Workstream 1: Foundation (Types + Extractor + Contracts)

**Must complete first — other workstreams depend on this.**

#### Task 1.1: Update TrackerSettings type
**File**: `src/lib/db/types/digest-types.ts`

Replace the old `TrackerSettings` interface with one matching the enriched format:

```typescript
export interface TrackerSettings {
  watchFor: string;
  whyItMatters: string;
  industry?: string | null;
  actionsFor?: string | null;
  geographicFocus?: string | null;
}

export function isValidTrackerSettings(settings: unknown): settings is TrackerSettings {
  return (
    typeof settings === "object" &&
    settings !== null &&
    typeof (settings as any).watchFor === "string"
  );
}
```

#### Task 1.2: Create settings extractor module
**New file**: `src/lib/services/settings-extractor.ts`

Single function that converts enriched settings to a generation-ready format:

```typescript
export interface NormalizedDigestSettings {
  /** Natural language description of what to track (= watchFor) */
  trackerDescription: string;

  /** Enriched context for AI prompt */
  enrichedContext: {
    whyItMatters: string;
    industry?: string;
    actionsFor?: string;
    geographicFocus?: string;
  };

  /** Topics array for backward compatibility (= [watchFor]) */
  topics: string[];

  /** Geographic scope for news filtering */
  locale: { country: string; region?: string };

  /** Time window for news recency (fixed: "today") */
  timeframe: "today" | "24h" | "7d";

  /** Max developments to generate (fixed: 5) */
  maxStories: number;
}

/**
 * Extract and normalize tracker settings for digest generation.
 * Converts enriched watch settings into a format suitable for AI prompt building and API responses.
 */
export function extractDigestSettings(settings: unknown): NormalizedDigestSettings {
  if (!settings || typeof settings !== "object") {
    throw new Error("Tracker settings are missing or invalid");
  }

  const enriched = settings as any;

  if (!enriched.watchFor || typeof enriched.watchFor !== "string") {
    throw new Error("Tracker settings missing required field: watchFor");
  }

  return {
    trackerDescription: enriched.watchFor,
    enrichedContext: {
      whyItMatters: enriched.whyItMatters || "",
      industry: enriched.industry ?? undefined,
      actionsFor: enriched.actionsFor ?? undefined,
      geographicFocus: enriched.geographicFocus ?? undefined,
    },
    topics: [enriched.watchFor],
    locale: {
      country: deriveCountryFromGeographicFocus(enriched.geographicFocus) || "US",
      region: undefined,
    },
    timeframe: "today",
    maxStories: 5,
  };
}

/**
 * Attempt to derive ISO country code from geographic focus string.
 * If not mappable, return undefined to fall back to US default.
 */
function deriveCountryFromGeographicFocus(geographicFocus?: string): string | undefined {
  if (!geographicFocus) return undefined;

  // Expand as needed with actual mappings
  const focusUpper = geographicFocus.toUpperCase();
  const countryMap: Record<string, string> = {
    "US": "US",
    "USA": "US",
    "UNITED STATES": "US",
    "CANADA": "CA",
    "UNITED KINGDOM": "GB",
    "UK": "GB",
    "EUROPE": "US", // default: falls back to US
    "APAC": "US", // default
  };

  return countryMap[focusUpper] || undefined;
}
```

#### Task 1.3: Update DigestResponseSchema
**File**: `src/contracts/digest.ts:197`

Remove the min(1) constraint to be defensive for edge cases:

```typescript
// FROM:
topics: z.array(TopicSchema).min(1, "At least one topic is required")

// TO:
topics: z.array(TopicSchema)
```

#### Task 1.4: Unit tests
**New file**: `src/lib/services/__tests__/settings-extractor.test.ts`

Test cases:
- Enriched with all fields → correct output with all enrichedContext fields
- Enriched with only required fields → enrichedContext has undefined for optionals
- Missing watchFor → throws descriptive error
- Null/undefined settings → throws
- Geographic focus mapping (e.g., "UNITED KINGDOM" → "GB", "APAC" → "US")

---

### Workstream 2: Generation Pipeline (depends on WS1)

**Goal**: Integrate enriched context into AI prompt building for higher-quality briefs.

#### Task 2.1: Extend prompt template
**File**: `src/lib/ai/prompts/digest.ts`

Add `enrichedContext` to `DigestPromptParams`:

```typescript
export interface DigestPromptParams {
  trackerDescription: string;
  locale: LocaleInfo;
  timeframe: "today" | "24h" | "7d";
  maxStories?: number;
  enrichedContext?: {
    whyItMatters: string;
    industry?: string;
    actionsFor?: string;
    geographicFocus?: string;
  };
}
```

In `buildDigestPrompt()`, after the `## TRACKING FOCUS` section, conditionally insert:

```
## BUSINESS CONTEXT
**Why This Matters**: ${enrichedContext.whyItMatters}
${enrichedContext.industry ? `**Industry**: ${enrichedContext.industry}` : ''}
${enrichedContext.actionsFor ? `**Target Audience**: ${enrichedContext.actionsFor}` : ''}
${enrichedContext.geographicFocus ? `**Geographic Focus**: ${enrichedContext.geographicFocus}` : ''}

Use this business context to:
- Prioritize developments most relevant to the stated business significance
- Tailor "why it matters" bullets to the target audience's role/function
- Focus geographic coverage on the specified region when applicable
- Frame action items for the target audience's responsibilities
```

This section only renders when `enrichedContext` is provided.

#### Task 2.2: Extend GenerateDigestInput
**File**: `src/lib/ai/generate-digest.ts`

Add `enrichedContext` to the input interface:

```typescript
export interface GenerateDigestInput {
  topics: string[];
  locale: { country: string; region?: string; city?: string; timezone?: string };
  timeframe: "today" | "24h" | "7d";
  maxStories?: number;
  requestId: string;
  enrichedContext?: {
    whyItMatters: string;
    industry?: string;
    actionsFor?: string;
    geographicFocus?: string;
  };
}
```

Do the same for `GenerateDigestWithOptionsInput`.

In both `generateDigest()` and `generateDigestWithOptions()`, pass `enrichedContext` to the prompt builder:

```typescript
const promptParams: DigestPromptParams = {
  trackerDescription,
  locale,
  timeframe,
  maxStories,
  enrichedContext: input.enrichedContext,
};
```

#### Task 2.3: Update digest-service.ts
**File**: `src/lib/services/digest-service.ts`

Replace inline settings extraction (lines 174-195):

```typescript
import { extractDigestSettings } from "@/lib/services/settings-extractor";

// OLD:
const settings = tracker.settings as { ... };
const topics = settings.topics ?? [];
const locale = settings.locale ?? { country: "US" };
const timeframe = (settings.timeframe ?? "today") as ...;
const maxStories = settings.maxStories ?? 5;
if (topics.length === 0) throw new Error(...);

// NEW:
const normalized = extractDigestSettings(tracker.settings);

const generateInput: GenerateDigestInput = {
  topics: normalized.topics,
  locale: {
    country: normalized.locale.country?.toUpperCase() ?? "US",
    region: normalized.locale.region,
  },
  timeframe: normalized.timeframe,
  maxStories: normalized.maxStories,
  requestId,
  enrichedContext: normalized.enrichedContext,
};
```

#### Task 2.4: Update digest-generation-service.ts
**File**: `src/lib/services/digest-generation-service.ts`

Replace any inline settings extraction with `extractDigestSettings()`. Update validation error handling.

#### Task 2.5: Tests
- **New**: `src/lib/ai/prompts/__tests__/digest.test.ts` — test that enrichedContext renders in prompt template
- **Update**: `src/lib/ai/__tests__/generate-digest.test.ts` — test enrichedContext flows through to API call
- **Update**: `src/lib/services/__tests__/digest-generation-service.test.ts` — test enriched watches don't throw

---

### Workstream 3: Response Layer + UI (depends on WS1)

**Goal**: Fix all response-mapping code to use the unified extractor, ensuring API responses and UI display work correctly.

#### Task 3.1: Fix digest API endpoint
**File**: `src/app/api/digest/[id]/route.ts`

Replace inline extraction (lines 99-115):

```typescript
import { extractDigestSettings } from "@/lib/services/settings-extractor";

const normalized = extractDigestSettings(tracker.settings);

const digestResponse: DigestResponse = {
  id: digest.id,
  trackerTitle: tracker.title,
  trackerDescription: normalized.trackerDescription,
  isCuratedTracker: tracker.is_curated ?? false,
  developments: content?.developments ?? [],
  generatedAt: content?.generatedAt ?? digest.created_at,
  topics: normalized.topics,
  locale: {
    country: normalized.locale.country?.toUpperCase() ?? "US",
    region: normalized.locale.region,
  },
  timeframe: normalized.timeframe,
  summary: content?.summary as ...,
};
```

#### Task 3.2: Fix explore API endpoint
**File**: `src/app/api/explore/[id]/route.ts`

Same pattern — replace `settings?.topics ?? []` (lines 83-88) with extractor output.

#### Task 3.3: Fix digest-actions.ts (2 locations)
**File**: `src/app/actions/digest-actions.ts`

Replace cache-hit response mapping (line 242):
```typescript
const normalized = extractDigestSettings(tracker.settings);
topics: normalized.topics,
locale: { country: normalized.locale.country?.toUpperCase() ?? "US", region: normalized.locale.region },
timeframe: normalized.timeframe,
```

Replace generation-result response mapping (line 526):
```typescript
const normalized = extractDigestSettings(result.tracker.settings);
topics: normalized.topics,
locale: { country: normalized.locale.country?.toUpperCase() ?? "US", region: normalized.locale.region },
timeframe: normalized.timeframe,
```

#### Task 3.4: Fix TrackerCard topics display
**File**: `src/components/tracker/TrackerCard.tsx:41`

Replace:
```typescript
// FROM:
const topics = settings?.topics ?? [];

// TO:
const topics = settings?.watchFor ? [settings.watchFor] : [];
```

#### Task 3.5: Verify email template
**File**: `src/lib/email/templates/digest.tsx:307`

Currently displays `digest.topics.join(", ")`. After these changes, this will show the `watchFor` value (derived into `topics[0]`). Verify the rendering is clean and clear.

#### Task 3.6: UI component verification (likely no code changes)
These components read from `KeyDevelopment` (inside `content.developments`), not tracker settings. They should work unchanged:
- [DigestDevelopmentCard.tsx](../../components/digest/DigestDevelopmentCard.tsx) — reads `title`, `bullets`, `significance`, `actionHint`
- [DigestContent.tsx](../../components/digest/DigestContent.tsx) — reads `trackerDescription` (now correctly populated from watchFor)
- [DevelopmentDetailContent.tsx](../../app/(app)/development/[id]/DevelopmentDetailContent.tsx) — reads `fullSummary`, `whyItMatters`, `actionItems`, `outlook`
- [ExecutiveSummary.tsx](../../components/digest/ExecutiveSummary.tsx) — reads structured summary fields

#### Task 3.7: Tests
- Add test case to API tests: enriched tracker digest retrieval works correctly
- Add test case to action tests: enriched tracker generation + cache hit return correct response
- E2E test: Create enriched watch → generate digest → view digest page → view development detail

---

## Files Modified

| File | Workstream | Change |
|------|-----------|--------|
| `src/lib/db/types/digest-types.ts` | 1 | Replace TrackerSettings with enriched type |
| **`src/lib/services/settings-extractor.ts`** | 1 | **NEW** — unified extraction |
| `src/contracts/digest.ts` | 1 | Remove topics `.min(1)` constraint |
| `src/lib/ai/prompts/digest.ts` | 2 | Add enrichedContext to params + template section |
| `src/lib/ai/generate-digest.ts` | 2 | Extend input interface, pass enrichedContext through |
| `src/lib/services/digest-service.ts` | 2 | Use extractor instead of inline extraction |
| `src/lib/services/digest-generation-service.ts` | 2 | Use extractor |
| `src/app/api/digest/[id]/route.ts` | 3 | Use extractor for response mapping |
| `src/app/api/explore/[id]/route.ts` | 3 | Use extractor for response mapping |
| `src/app/actions/digest-actions.ts` | 3 | Use extractor (2 locations: cache hit + result) |
| `src/components/tracker/TrackerCard.tsx` | 3 | Display watchFor instead of topics |
| `src/lib/email/templates/digest.tsx` | 3 | Verify topics display (likely no change) |

**New test files:**
- `src/lib/services/__tests__/settings-extractor.test.ts`
- `src/lib/ai/prompts/__tests__/digest.test.ts`

---

## Verification

### Unit tests
```bash
pnpm jest src/lib/services/__tests__/settings-extractor.test.ts
pnpm jest src/lib/ai/prompts/__tests__/digest.test.ts
pnpm jest src/lib/ai/__tests__/generate-digest.test.ts
pnpm jest src/lib/services/__tests__/digest-generation-service.test.ts
```

### Type checking and build
```bash
pnpm tsc --noEmit
pnpm build
```

### E2E tests
```bash
pnpm test:e2e
```

### Manual smoke test
1. **Create enriched watch** via UI with all 5 fields filled
2. **Trigger generation** — click "Generate Now" or wait for cron
3. **View digest page** — verify developments render with titles, bullets, importance tiers
4. **View development detail** — verify SITUATION, IMPACT, ACTION, OUTLOOK sections present
5. **Check executive summary** — verify Bottom Line, Why It Matters, Action Needed, What to Watch appear
6. **Verify prompt quality** — review AI-generated content for relevance to `whyItMatters`, `industry`, `actionsFor` context

---

## Security Considerations

✅ **No security issues identified**

Enriched fields (`watchFor`, `whyItMatters`, etc.) are user-provided strings that are interpolated into the AI prompt **context section** (not instruction section). This is consistent with the existing treatment of `topics` fields. The prompt template's instruction hierarchy (role → task → constraints) provides defense-in-depth against prompt injection.

---

## Performance Impact

✅ **Zero performance impact**

- No new database queries
- No schema migrations (JSONB is flexible)
- Settings extractor is a pure synchronous function (O(1) complexity)
- No additional indexes needed

---

## Dependencies

- `src/contracts/watch.ts` — `WatchSettingsSchema` (reused for type definitions)
- `src/lib/ai/prompts/digest.ts` — prompt template (extended)
- `src/lib/ai/generate-digest.ts` — AI generation logic (extended)
- `src/lib/services/digest-service.ts` — orchestration (refactored to use extractor)
