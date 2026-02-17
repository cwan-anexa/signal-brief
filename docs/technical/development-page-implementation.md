# Development Detail Page Redesign — Implementation Plan

## Context

The development detail page at `/development/[id]` currently shows a generic layout (hero image → title → raw bullet lists → "Ask a Question" button linking to a separate chat page). The design document specifies a Decision-First intelligence briefing layout: BLUF significance statement, labeled SITUATION/IMPACT/ACTION/OUTLOOK sections, inline Intelligence Assist with structured prompt buttons and two-tier query model (Instant Analysis vs Deep Research), and user profile for personalization.

**Design reference:** [development-page-design.md](../ux/Legacy/development-page-design.md)

---

## DB Schema Analysis

### Current state
- Developments are JSONB arrays inside `digests.content` — no separate table
- `profiles` table has tier/credits/stripe fields but **no** industry/role/companySize
- Credit system exists with `credit_transactions` (action types: `ask`, `ask_live_web`)
- Existing Q&A at `POST /api/explore/[id]/ask` — uses gpt-4o-mini, 300 max tokens, returns plain text

### What's needed
| Change | Migration? | Notes |
|--------|-----------|-------|
| New development fields (actionItems, outlook, suggestedFollowUps, freeFormExample) | **No** | JSONB column — just schema evolution. All optional. |
| User profile (industry, role, company_size) on profiles | **Yes** | `ALTER TABLE profiles ADD COLUMN` — 3 nullable varchar columns |
| Intelligence Assist responses | **No new table** | Keep ephemeral (client state). Credits tracked via existing `credit_transactions`. |

### Performance assessment
| Concern | Verdict |
|---------|---------|
| Full digest fetch to get 1 development (~10-30KB JSONB) | **Acceptable** — single row read by PK. Not worth a separate developments table. |
| Intelligence Assist: 1 digest read + 1 profile read per query | **Acceptable** — both PK lookups, <10ms combined. |
| New fields increase JSONB size by ~500-800 bytes/development | **Negligible** — well within JSONB performance envelope. |

---

## Architecture: Workstreams & Parallelization

```
WS1 (Schema + AI Pipeline) ──┐
WS2 (DB Migration + Profile) ─┤
WS3 (Page Layout Components) ─┼──→ WS6 (Integration) ──→ WS7 (E2E Tests)
WS4 (Intel Assist UI) ────────┤
WS5 (Intel Assist API) ───────┘
```

**WS1-WS5 run as 5 parallel Sonnet subagents.** WS6 wires everything together. WS7 is sequential E2E.

---

## Key Implementation Details

### Smart Button Selection (3rd contextual button)

The 3rd prompt button depends on **tracker type**, not user auth status. Anonymous vs authenticated only controls whether clicking triggers the API call or shows a sign-up overlay.

- **Curated tracker** (`tracker.is_curated === true`): 3rd button = "Impact on my industry"
- **Custom tracker**: 3rd button = `development.suggestedFollowUps[0]` (AI-picked during digest generation); fallback to "Impact on my industry" if none

**Data flow:** The `GET /api/digest/[id]` endpoint already loads the tracker (line 76 of `src/app/api/digest/[id]/route.ts`). Add `isCuratedTracker: tracker.is_curated ?? false` to `DigestResponseSchema` as a new optional boolean field. Frontend reads this to decide which button to show.

### Follow-Up Button Display (two layers)

| Layer | Source | When shown | Tagged with |
|-------|--------|------------|-------------|
| Pre-generated | `development.suggestedFollowUps[]` (JSONB, generated during digest creation) | Before any query, alongside prompt buttons | `contextAnswerable: boolean` |
| Dynamic | `followUps[]` in Intelligence Assist API response | After each AI response, below the response block | `contextAnswerable: boolean` |

Visual: `contextAnswerable: true` → plain outline button. `contextAnswerable: false` → same button + Search icon (lucide-react). Both run Instant Analysis first; the `contextAnswerable: false` responses include a more prominent "Deepen" CTA.

### Two-Tier Query: Instant Analysis vs Deep Research

**Instant Analysis (1 credit, `ask`):**
```typescript
// openai.chat.completions.create — NO web_search tool
model: "gpt-4o-mini", max_tokens: 1000, temperature: 0.3
```

**Deep Research (10 credits, `ask_live_web`):**
```typescript
// openai.responses.parse — WITH web_search tool (same pattern as generate-digest.ts:213-217)
model: AI_MODEL, tools: [{ type: "web_search" }],
include: ["web_search_call.action.sources"], max_output_tokens: 2000
```

**"Deepen" flow:** User clicks prompt → Instant runs (1 credit) → response renders with "Deepen with web research · 10 credits" CTA → user clicks Deepen → same query re-runs as Deep (10 credits) → Deep response **replaces** Instant block (not appended).

### Credit Flow: Reserve-Then-Confirm Pattern

Follow the same atomic pattern as `src/app/api/digest/generate/route.ts` using existing functions from `src/lib/db/repositories/credit-repository.ts`:

```
1. reserveCredits(supabase, userId, action, developmentId)  // "ask" or "ask_live_web"
   └─ Uses CREDIT_COSTS from src/lib/tier/limits.ts: ask=1, ask_live_web=10
2. Call OpenAI API
3a. Success → confirmReservation(supabase, reservationId, metadata)
3b. Failure → releaseReservation(supabase, reservationId, errorMessage)
```

This prevents TOCTOU race conditions on concurrent requests and auto-expires stale reservations after 5 minutes.

---

## WS1: Schema Evolution + AI Pipeline

**Goal:** Add new fields to development schema, update AI prompts/structured output, update generation mapping.

### Files to modify

**1. `src/contracts/digest.ts`** — Two changes:

Add to `KeyDevelopmentSchema` before `.strict()` (after line 124):
```typescript
actionItems: z.array(z.string().min(1)).min(1).max(4).optional(),
outlook: z.array(z.string().min(1)).min(1).max(3).optional(),
suggestedFollowUps: z.array(z.object({
  label: z.string().min(1),
  promptKey: z.string().min(1),
  contextAnswerable: z.boolean(),
})).max(3).optional(),
freeFormExample: z.string().optional(),
```

Add to `DigestResponseSchema` (for smart button selection):
```typescript
isCuratedTracker: z.boolean().optional(),
```

**2. `src/lib/ai/schemas/digest.ts`** — Add matching fields to development `properties` (after `actionHint` at line 255). Do NOT add to `required` array (line 257-268) — these are optional.

**3. `src/lib/ai/prompts/digest.ts`** — Add generation instructions for actionItems (2-4 role-attributed), outlook (1-3 forward-looking), suggestedFollowUps (2-3 with contextAnswerable tag), freeFormExample (1 example question).

**4. `src/lib/ai/generate-digest.ts`** — Two changes:
- `DigestOutputSchema` (line 48-98): Add fields with `.nullable()` (OpenAI uses nullable, contract uses optional)
- Development mapping (line 272-293): Add `actionItems: dev.actionItems ?? undefined`, etc.

### Tests
- `src/contracts/__tests__/digest-detail-fields.test.ts` — validate new optional fields parse/reject correctly, legacy developments without them still pass

---

## WS2: DB Migration + User Profile API

**Goal:** Add profile fields, create profile API, create user-profile contract.

### Files

**1. New migration: `supabase/migrations/20260214000000_profiles_add_user_context.sql`**
```sql
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS industry VARCHAR(100),
  ADD COLUMN IF NOT EXISTS role VARCHAR(100),
  ADD COLUMN IF NOT EXISTS company_size VARCHAR(20);
```

**2. New contract: `src/contracts/user-profile.ts`**
- `INDUSTRY_OPTIONS`, `ROLE_OPTIONS`, `COMPANY_SIZE_OPTIONS` as const arrays
- `UserProfileSchema` (Zod) and `UpdateUserProfileRequestSchema`

**3. Update `src/lib/db/types.ts`** — Add `industry`, `role`, `company_size` to Profile type

**4. New API: `src/app/api/profile/route.ts`**
- `GET /api/profile` — returns {industry, role, companySize}
- `PATCH /api/profile` — validates + updates, returns updated profile

### Tests
- `src/contracts/__tests__/user-profile.test.ts` — schema validation
- `src/app/api/profile/__tests__/route.test.ts` — GET/PATCH with auth, validation

---

## WS3: Page Layout Components (Sections 1-8)

**Goal:** Create reusable components for the redesigned page structure.

### New components in `src/components/development/`

| Component | Props | data-testid |
|-----------|-------|-------------|
| `BackNavigation.tsx` | `digestId?: string` | `development-back-nav` |
| `TitleMetadata.tsx` | `title, importance?, sourceCount, publishedAt?` | `development-title-metadata` |
| `SignificanceBlock.tsx` | `significance: string` | `development-significance` |
| `SectionLabel.tsx` | `label: string, variant?: "default" \| "action"` | — (used within sections) |
| `BulletList.tsx` | `items: string[]` | — (used within sections) |
| `SourceCard.tsx` | `url, title?, publisher?` | `development-source-card` |
| `SourcesSection.tsx` | `sources[], sourceCount` | `development-sources-section` |
| `index.ts` | barrel export | — |

**Styling per design doc:**
- `SectionLabel`: `text-xs font-semibold uppercase tracking-wider text-muted-foreground` (action variant: `text-amber-600 dark:text-amber-400`)
- `BulletList`: `list-disc pl-5 space-y-3 text-sm leading-relaxed text-foreground`
- `SignificanceBlock`: `bg-muted/50 rounded-lg p-4 border border-border/50`
- `TitleMetadata`: High importance gets `border-l-4 border-amber-500` + amber Badge

### Tests
- One test file per component in `src/components/development/__tests__/`
- Verify rendering, conditional visibility, data-testid presence

---

## WS4: Intelligence Assist UI Components

**Goal:** Build the interactive Intelligence Assist panel (prompts, responses, follow-ups, free-form).

### New components in `src/components/development/intelligence/`

| Component | Purpose | data-testid |
|-----------|---------|-------------|
| `IntelligenceAssist.tsx` | Main container, state management | `intelligence-assist-section` |
| `PromptButtons.tsx` | 3 prompt buttons (2 fixed + 1 contextual) | `intelligence-prompt-buttons` |
| `FreeFormInput.tsx` | Expandable text input | `intelligence-freeform-toggle`, `intelligence-freeform-input` |
| `ResponseBlock.tsx` | Structured response display (ANALYSIS, IMPLICATIONS, BOTTOM LINE) | `intelligence-response-block` |
| `FollowUpButtons.tsx` | Dynamic follow-up buttons with Search icon | `intelligence-followup-buttons` |
| `AnonymousOverlay.tsx` | Sign-up prompt for anonymous users | `intelligence-anonymous-overlay` |
| `types.ts` | `IntelligenceResponse` interface | — |
| `index.ts` | barrel export | — |

**Key behaviors:**
- Prompt buttons: "Impact on my industry" (curated tracker) / contextual (custom tracker), "What are we missing?" (🔍), "Quantify the impact" (🔍)
- Free-form: hidden by default, "Ask something specific ›" expands it
- Response blocks: structured labeled sections, NOT chat bubbles
- Deepen CTA: "Deepen with web research · 10 credits" at bottom of Instant response
- Multi-turn: max 5 visible, older collapse behind "Show N earlier analyses"
- Anonymous: full UI visible, clicks trigger sign-up overlay

### Tests
- Per-component unit tests in `src/components/development/intelligence/__tests__/`
- `IntelligenceAssist.test.tsx` — integration test for prompt click → loading → response flow (mock fetch)

---

## WS5: Intelligence Assist API

**Goal:** New API endpoint for structured Intelligence Assist queries (replaces chat page).

**Decision: New endpoint** `POST /api/development/[id]/analyze` (not evolving existing `/api/explore/[id]/ask` — different response format, different models, different credit costs, different data access pattern).

### Files

**1. New contract: `src/contracts/intelligence-assist.ts`**
- `IntelligenceAssistRequestSchema`: developmentId, digestId, promptKey, query, tier ("instant"|"deep"), conversationHistory?
- `IntelligenceAssistResponseSchema`: analysis, implications?, bottomLine, webSources? (deep only), followUps?, creditsUsed, creditsRemaining

**2. New API: `src/app/api/development/[id]/analyze/route.ts`**
- Auth required (401 if anonymous)
- Loads development from digest JSONB, loads user profile (industry, role, companySize)
- **Credit flow (reserve-then-confirm):**
  1. `reserveCredits(supabase, userId, tier === "instant" ? "ask" : "ask_live_web", developmentId)`
  2. Call OpenAI
  3. Success → `confirmReservation(supabase, reservationId, { development_id, prompt_key })`
  4. Failure → `releaseReservation(supabase, reservationId, error.message)`
- Instant (1 credit, `ask`): `openai.chat.completions.create` with gpt-4o-mini, context-only, max 1000 tokens
- Deep (10 credits, `ask_live_web`): `openai.responses.parse` with web_search tool, max 2000 tokens
- Returns structured response validated against `IntelligenceAssistResponseSchema`

**3. New prompt: `src/lib/ai/prompts/intelligence-assist.ts`**
- `buildIntelligenceAssistPrompt(params)` — builds structured prompt with development context, tracker context, user profile, query, tier, conversation history
- Response format instruction: ANALYSIS → IMPLICATIONS → BOTTOM LINE (+ WEB SOURCES for deep)
- Follow-up generation instruction: 2-3 follow-ups tagged with contextAnswerable

### Tests
- `src/contracts/__tests__/intelligence-assist.test.ts` — schema validation
- `src/lib/ai/prompts/__tests__/intelligence-assist.test.ts` — prompt construction
- `src/app/api/development/[id]/analyze/__tests__/route.test.ts` — auth, credit flow, tier routing

---

## WS6: Integration Wiring

**Depends on:** WS1-WS5 all complete.

### Files to modify

**1. Rewrite `src/app/(app)/development/[id]/DevelopmentDetailContent.tsx`**

Replace current 230-line component with new structure importing WS3/WS4 components:
- Add `trackerDescription`, `isCuratedTracker`, `isAuthenticated` state
- `isCuratedTracker` comes from the digest response (new field added in WS1)
- `trackerDescription` already available in digest response (`trackerDescription` field)

**Also update `src/app/api/digest/[id]/route.ts`** — Add `isCuratedTracker: tracker.is_curated ?? false` to the response object (line 99-112)
- Auth detection: check Supabase session client-side
- Render: BackNavigation → TitleMetadata → SignificanceBlock → SITUATION → IMPACT → ACTION → OUTLOOK → Sources → IntelligenceAssist
- data-testid: `development-detail-loading`, `development-detail-loaded`, `development-detail-error`
- Sections with new fields (ACTION, OUTLOOK) render conditionally — hidden when field is absent (graceful degradation for legacy digests)

**2. Update `src/app/(app)/development/[id]/page.tsx`**
- Remove Card wrapper, update container to `max-w-3xl mx-auto px-4`

**3. New: `src/components/settings/ProfileSection.tsx`**
- Client component with 3 Select dropdowns (industry, role, company size)
- Auto-saves on change via `PATCH /api/profile`
- data-testid: `settings-profile-section`, `settings-profile-industry`, etc.

**4. Update `src/app/(app)/settings/page.tsx`**
- Add ProfileSection between Account and Flex Credits sections

**5. Deprecate `src/app/(app)/development/[id]/chat/`**
- Remove or mark as deprecated (Intelligence Assist replaces it)

### Tests
- Integration test for `DevelopmentDetailContent` with mock data (verify all sections render)
- `ProfileSection.test.tsx` — dropdown rendering, save behavior

---

## WS7: E2E Tests (Sequential, after all features)

**File:** `e2e/development-detail.spec.ts`

**Test scenarios:**

1. **Page structure** — Navigate from digest → development, verify all sections present with correct data-testid attributes, verify section order
2. **High importance styling** — Verify amber border and HIGH IMPACT badge
3. **Graceful degradation** — Development without actionItems/outlook renders without those sections
4. **Back navigation** — Click "Back to Brief" → navigates to digest page
5. **Intelligence Assist (authenticated)** — Click prompt button → loading → structured response block → follow-up buttons → Deepen CTA
6. **Intelligence Assist (anonymous)** — Click prompt → sign-up overlay appears
7. **Free-form input** — Expand → type → submit → response appears
8. **Settings profile** — Navigate to settings → fill industry/role/company size → verify persistence

**Pattern:** Use `waitForComponentLoad(page, "development-detail")` per project gold standard. Run all E2E tests sequentially to avoid flakiness.

---

## Verification Checklist

After all workstreams complete:
1. `pnpm tsc --noEmit` passes
2. `pnpm build` succeeds
3. All unit tests pass (`pnpm test`)
4. All E2E tests pass (`pnpm test:e2e` — sequential)
5. Legacy developments (without new fields) render gracefully
6. Anonymous users see 100% content; Intelligence Assist triggers sign-up
7. Mobile responsive at all breakpoints
