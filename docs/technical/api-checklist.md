# API Checklist & Contract Mapping

**Purpose**: Document all Zod schemas, their contracts, and implementation status for the News Aggregator SaaS.

**Last Updated**: 2026-01-24

---

## Executive Summary

- **2 contract files** with overlapping but different schemas
- **0 real API endpoints** (only `/api/health` exists as utility)
- **All digest generation is currently mocked** via `generateMockDigest()`
- **Migration needed** from `news.ts` (current UI) → `digest.ts` (API contract standard)

---

## Contract Files Overview

| File | Purpose | Status | Used By |
|------|---------|--------|---------|
| `src/contracts/news.ts` | Domain schemas (legacy/simple) | ✅ **Active** | All UI components, mock generator |
| `src/contracts/digest.ts` | API contract (formal envelope) | ⏳ **Planned** | TDD docs only, not yet integrated |

---

## Schema Inventory

### 1. `src/contracts/news.ts` (Current Active)

#### Request Schemas

| Schema | Type | Purpose | Validation Rules |
|--------|------|---------|------------------|
| `LocaleSchema` | `z.enum()` | Locale options | 11 locales: en-US, en-GB, es-ES, fr-FR, de-DE, it-IT, pt-BR, ja-JP, zh-CN, ko-KR |
| `TimeframeSchema` | `z.enum()` | Timeframe options | 5 options: 1h, 6h, 24h, 7d, 30d |
| `TopicConfigSchema` | `z.object()` | Topic with locale/timeframe | topic: 1-50 chars, locale, timeframe |
| `DigestRequestSchema` | `z.object()` | User preferences | topics: 1-10 TopicConfigs |

**Inferred Types**:
```typescript
type Locale = "en-US" | "en-GB" | ...
type Timeframe = "1h" | "6h" | "24h" | "7d" | "30d"
type TopicConfig = { topic: string; locale: Locale; timeframe: Timeframe }
type DigestRequest = { topics: TopicConfig[] }
```

#### Response Schemas

| Schema | Type | Purpose | Key Fields |
|--------|------|---------|------------|
| `SourceSchema` | `z.object()` | News source | name, url (required) |
| `StoryCardSchema` | `z.object()` | Single story | id, title, summary?, whyItMatters?, source, url, sources?, publishedAt, imageUrl?, topics? |
| `DigestSchema` | `z.object()` | Complete digest | id, generatedAt, topics, stories, summary? |

**Inferred Types**:
```typescript
type Source = { name: string; url: string }
type StoryCard = {
  id: string;
  title: string;
  summary?: string;         // Single text block
  whyItMatters?: string;    // Single text block
  source: string;           // Primary source (backward compat)
  url: string;              // Primary URL (backward compat)
  sources?: Source[];       // All sources
  publishedAt: string;
  imageUrl?: string;
  topics?: string[];
}
type Digest = {
  id: string;
  generatedAt: string;
  topics: TopicConfig[];
  stories: StoryCard[];
  summary?: string;
}
```

---

### 2. `src/contracts/digest.ts` (Planned API Contract)

#### Request Schemas

| Schema | Type | Purpose | Validation Rules |
|--------|------|---------|------------------|
| `LocaleSchema` | `z.object().strict()` | Locale with granular fields | country: ISO 3166-1 alpha-2 (2 uppercase letters), region?, city?, timezone? |
| `TimeframeSchema` | `z.enum()` | Timeframe options | 3 options: "today", "24h", "7d" |
| `DigestRequestSchema` | `z.object().strict()` | Digest generation params | topics: string[] (min 1), locale: Locale, timeframe, maxStories: 3-10 (default 5) |

**Inferred Types**:
```typescript
type Locale = { country: string; region?: string; city?: string; timezone?: string }
type Timeframe = "today" | "24h" | "7d"
type DigestRequest = {
  topics: string[];
  locale: Locale;
  timeframe: Timeframe;
  maxStories: number;  // 3-10, default 5
}
```

**Key Differences from `news.ts`**:
- Locale: object (structured) vs enum (simple string)
- Topics: flat `string[]` vs `TopicConfig[]` (locale/timeframe per topic)
- Timeframe: global (one per request) vs per-topic
- Explicit `maxStories` control

#### Response Schemas

| Schema | Type | Purpose | Key Fields |
|--------|------|---------|------------|
| `SourceSchema` | `z.object().strict()` | News source | url (required), title?, publisher? |
| `DigestStorySchema` | `z.object().strict()` | Single story | id, title, summary: string[], whyItMatters: string[], sources: Source[], publishedAt? |
| `DigestResponseSchema` | `z.object().strict()` | Digest data | stories: Story[] (min 1), generatedAt: ISO 8601, cacheKey? |

**Inferred Types**:
```typescript
type Source = { url: string; title?: string; publisher?: string }
type DigestStory = {
  id: string;
  title: string;
  summary: string[];        // Array of bullets (required)
  whyItMatters: string[];   // Array of bullets (required)
  sources: Source[];        // Min 1 source
  publishedAt?: string;
}
type DigestResponse = {
  stories: DigestStory[];
  generatedAt: string;      // ISO 8601 datetime
  cacheKey?: string;
}
```

**Key Differences from `news.ts`**:
- Summary/whyItMatters: `string[]` (bullets) vs `string?` (single text)
- Sources: required (min 1) vs optional
- No backward-compat fields (`source`, `url`, `imageUrl`, `topics`)
- Strict validation (`.strict()` rejects unknown keys)

#### API Envelope Schemas

| Schema | Type | Purpose | Structure |
|--------|------|---------|-----------|
| `ApiErrorCodeSchema` | `z.enum()` | Error taxonomy | BAD_REQUEST, RATE_LIMITED, UPSTREAM_ERROR, SCHEMA_MISMATCH, INTERNAL_ERROR |
| `ApiErrorSchema` | `z.object().strict()` | Error response | success: false, code, message, requestId, details? |
| `ApiSuccessSchema` | `z.object().strict()` | Success response | success: true, data: DigestResponse, requestId |
| `ApiEnvelopeSchema` | `z.discriminatedUnion()` | Top-level response | ApiSuccess \| ApiError |

**Inferred Types**:
```typescript
type ApiError = {
  success: false;
  code: "BAD_REQUEST" | "RATE_LIMITED" | "UPSTREAM_ERROR" | "SCHEMA_MISMATCH" | "INTERNAL_ERROR";
  message: string;
  requestId: string;
  details?: Record<string, unknown>;
}
type ApiSuccess = {
  success: true;
  data: DigestResponse;
  requestId: string;
}
type ApiEnvelope = ApiSuccess | ApiError
```

**Type Guards**:
- `isApiSuccess(value)`: Lightweight type guard for success responses
- `isApiError(value)`: Lightweight type guard for error responses

---

## Endpoint Mapping

### Existing Endpoints

| Endpoint | Method | Status | Contract | Notes |
|----------|--------|--------|----------|-------|
| `/api/health` | GET | ✅ **Implemented** | None | Returns `{ ok: true, timestamp: ISO string }` |

### Needed Endpoints (Not Yet Implemented)

| Endpoint | Method | Request Schema | Response Schema | Implementation Notes |
|----------|--------|----------------|-----------------|---------------------|
| `/api/digest` | POST | `DigestRequestSchema` (digest.ts) | `ApiEnvelopeSchema` (digest.ts) | **Primary endpoint**: Generate digest from user preferences. Replace mock with real AI/cache/DB logic. |
| `/api/story/:id` | GET | None (id in URL) | TBD (story detail) | **Story detail**: Return full story data + context for Q&A. Currently handled client-side via mock lookup. |
| `/api/story/:id/chat` | POST | TBD (Q&A request) | TBD (Q&A response) | **Chat Q&A**: Answer questions about a story. Not yet designed. |

---

## Current Implementation Status

### What's Mocked Today

| Component | Location | Mock Method | Contract Used |
|-----------|----------|-------------|---------------|
| Feed digest generation | `src/app/(app)/feed/DigestView.tsx:11` | `generateMockDigest()` | `news.ts` |
| Story lookup | `src/lib/mockDigest.ts:108` | `findStoryById()` | `news.ts` |
| Story detail | `src/app/(app)/story/[id]/StoryDetailContent.tsx` | Client-side lookup via mock | `news.ts` |

**Mock Logic** (`src/lib/mockDigest.ts`):
- **Deterministic IDs**: Stories get IDs via hash of topic config (`generateStoryId()`)
- **Same prefs → same IDs**: Enables deep linking without server state
- **Digest ID**: Hash of sorted topics (`generateDigestId()`)
- **Story counts**: 2-4 stories per topic (deterministic via hash)
- **Sources**: 2-4 sources per story (deterministic)

### What Needs Real Implementation (M2+)

| Feature | Current State | Needs | Milestone |
|---------|--------------|-------|-----------|
| **Digest Generation** | Mock function (client-side) | POST `/api/digest` endpoint with AI/cache/DB | M2 (Core API) |
| **Cache Layer** | None | Redis/Upstash with cache keys | M2 |
| **Database** | None | Postgres/Neon for digest/story persistence | M2 |
| **Story Detail API** | Client-side lookup | GET `/api/story/:id` endpoint | M2 |
| **Chat Q&A** | Static placeholder | POST `/api/story/:id/chat` endpoint | M3 (AI Chat) |
| **Source Fetching** | Hardcoded URLs | Real news source aggregation | M2 |

---

## Mock Replacement Plan

### Phase 1: M2 (Core API Implementation)

**Goal**: Replace client-side mock with real `/api/digest` endpoint

**Steps**:
1. **Create `/api/digest/route.ts`**:
   - Accept `DigestRequestSchema` (digest.ts)
   - Validate with Zod
   - Return `ApiEnvelopeSchema`
   - Start with same mock logic, but server-side

2. **Migrate UI from `news.ts` → `digest.ts`**:
   - Update `DigestRequest` type (locale object, flat topics, timeframe global)
   - Update onboarding to save new format
   - Update feed to call API instead of `generateMockDigest()`
   - Handle `summary[]` and `whyItMatters[]` bullets in UI

3. **Add cache layer**:
   - Cache key: hash of request params
   - TTL: based on timeframe (1h → 5min TTL, 7d → 1hr TTL)
   - Return cached `DigestResponse` if fresh

4. **Add database persistence**:
   - Store digests and stories
   - Enable story lookup by ID without regenerating digest

### Phase 2: M3 (Real AI Integration)

**Goal**: Replace mock content with real AI-generated summaries

**Steps**:
1. **News source aggregation**:
   - Fetch articles from real APIs (NewsAPI, RSS, etc.)
   - Filter by locale and timeframe

2. **AI summarization**:
   - Call Claude API to generate:
     - Story title
     - Summary bullets
     - "Why it matters" bullets
   - Validate output against `DigestStorySchema`

3. **Q&A endpoint**:
   - Create `/api/story/:id/chat/route.ts`
   - Accept question text
   - Return AI-generated answer with sources

### Phase 3: M4+ (Advanced Features)

- User accounts and saved preferences
- Personalization and learning
- Push notifications
- Email digests

---

## Schema Migration Strategy

### Breaking Changes

| Field | `news.ts` | `digest.ts` | Migration Path |
|-------|-----------|-------------|----------------|
| `locale` | Enum string | Object | Convert "en-US" → { country: "US" } |
| `timeframe` | Per-topic | Global | Pick first topic's timeframe or ask user |
| `topics` | TopicConfig[] | string[] | Extract `.topic` field only |
| `summary` | string? | string[] | Split on newlines or sentences |
| `whyItMatters` | string? | string[] | Split on newlines or sentences |
| `sources` | Optional | Required | Ensure at least 1 source |

### Backward Compatibility

**Option A: Support Both Schemas** (Recommended for M2)
- Keep `news.ts` types in UI temporarily
- Add adapter layer to convert `digest.ts` API responses → `news.ts` UI types
- Migrate UI gradually

**Option B: Hard Cutover**
- Update all UI components to use `digest.ts` types
- Requires more upfront work but cleaner architecture

**Recommendation**: Use Option A for M2 (gradual migration), then clean up in M3.

---

## Verification Checklist

- [x] All schemas in `src/contracts/` listed
- [x] Request/response schemas documented
- [x] Error codes enumerated
- [x] Endpoint mapping created (existing + needed)
- [x] Mock vs real implementation identified
- [x] Migration strategy outlined

---

## Next Steps

1. **M0.4**: Set up development environment (API route structure, mock endpoint)
2. **M1**: Complete UI polish and localhost testing
3. **M2**: Implement real `/api/digest` endpoint (cache + DB)
4. **M3**: Integrate real AI for content generation
5. **M4+**: Advanced features (auth, personalization, etc.)

---

## References

- **Contracts**: `src/contracts/news.ts`, `src/contracts/digest.ts`
- **Mock Generator**: `src/lib/mockDigest.ts`
- **TDD**: `docs/technical/tdd/ai_intelligence_briefing_tdd_mvp.md`
- **Project Structure**: `docs/technical/project-structure.md`
