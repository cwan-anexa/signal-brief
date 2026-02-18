# Unit Test Suite Overhaul & Consolidation — Engineering Plan

**Date:** 2026-02-17
**Status:** Approved
**Scope:** 109 test files across `src/` and `scripts/`

---

## Context

The test suite has grown to ~1200 tests across 109 files with significant accumulated debt: 174 `jest.mock()` calls using 3+ inconsistent styles for the same modules, ~40 CSS-only assertion tests, duplicate coverage, skip'd placeholders, and no unit/integration separation. This plan consolidates mock infrastructure into shared factories, prunes low-value tests, and establishes conventions to prevent future drift.

**Net impact:** ~65-85 tests removed (all low/no-value), ~80% of mock boilerplate eliminated, clear testing conventions established.

---

## 1. Shared Mock Factory Architecture

### Directory Structure

```
src/test-utils/
  index.ts                      # Barrel export
  mocks/
    supabase.ts                 # createMockSupabaseClient()
    logger.ts                   # createMockLogger(), wireLoggerMock()
    auth.ts                     # createMockAuth()
    rate-limit.ts               # createMockRateLimiter()
  fixtures/
    tracker.ts                  # makeTracker(overrides?)
    digest.ts                   # makeDigest(overrides?), makeDevelopment(overrides?)
    profile.ts                  # makeProfile(overrides?)
    slot.ts                     # makeSlot(overrides?)
  __tests__/
    factories.test.ts           # Self-tests for all factories
```

### Factory APIs

**`createMockSupabaseClient(defaultResult?)`** — Replaces 3 inconsistent styles across 15 files.

```typescript
// Returns { client, mockFrom: { resolveWith(result) } }
// Chain methods (.select, .eq, .single, etc.) auto-chain and resolve to defaultResult
const { client, mockFrom } = createMockSupabaseClient();
mockFrom.resolveWith({ data: [profile], error: null });
(createServerClient as jest.Mock).mockResolvedValue(client);
```

**`createMockLogger()` / `wireLoggerMock()`** — Replaces duplicated `{ info: jest.fn(), warn: jest.fn(), error: jest.fn() }` in 10 files.

```typescript
const mockLogger = createMockLogger();
// OR with auto-wiring:
const mockLogger = wireLoggerMock(createLogger as jest.Mock);
```

**`createMockAuth(overrides?)`** — Standardizes Clerk auth mocking.

```typescript
const auth = createMockAuth({ userId: "user-123" });
(auth as jest.Mock).mockResolvedValue(auth);
```

**`createMockRateLimiter(overrides?)`** — Replaces 2 styles across 4 files.

```typescript
const { checkRateLimit, recordAttempt } = createMockRateLimiter({ allowed: false });
```

**Domain fixtures** — Follow contracts pattern: canonical valid object + spread overrides.

```typescript
const tracker = makeTracker({ is_active: false, title: "Custom" });
const digest = makeDigest({ tracker_id: tracker.id });
const profile = makeProfile({ subscription_tier: "pro" });
const slot = makeSlot({ slot_type: "daily", is_active: true });
```

### `@/lib/env` Decision

**Do NOT create a factory.** `jest.setup.ts` already sets all `process.env` vars. The 6 files that mock `@/lib/env` do so because the module is imported at top level — keep those inline mocks but standardize their shape. Document this in testing guide.

---

## 2. Test Classification & Naming

| Type | Naming | Scope | Mocking |
|------|--------|-------|---------|
| **Unit** | `*.test.ts` / `*.test.tsx` | Single module | Mock all external deps |
| **Integration** | `*.integration.test.ts` | Multi-module flow | Mock only external boundaries (DB, APIs) |

**No separate Jest projects.** The naming convention is sufficient — only ~3 integration tests exist. `jest.config.ts` changes: add `src/integration/` to `roots` array.

---

## 3. File-by-File Audit (109 files)

### DELETE — 4 files, ~36 tests

| File | Tests | Reason |
|------|-------|--------|
| `src/__tests__/security-headers.test.ts` | 13 | 100% tautological: `expect("DENY").toBe("DENY")` |
| `src/__tests__/proxy-preview.test.ts` | 13 | 100% redundant with `proxy.test.ts` |
| `src/app/(marketing)/__tests__/page.test.tsx` | 6 | Mocks all children, asserts mock testids exist |
| `src/lib/services/__tests__/digest-generation-service.integration.test.ts` | 4 | `describe.skip` with `expect(true).toBe(true)` stub; 3 real tests → RECLASSIFY to `src/integration/` |

### MODIFY: CSS Class Removals — 19 files, ~40 test cases removed

Delete individual `it()` blocks that assert only Tailwind classes (`toHaveClass("bg-muted/50")`, `container.querySelector('[class*="..."]')`). Keep all behavioral tests in the same files.

| File | CSS tests to remove |
|------|-------------------|
| `development/__tests__/BulletList.test.tsx` | "apply correct styling" |
| `development/__tests__/SourceCard.test.tsx` | "apply correct styling" |
| `development/__tests__/SourcesSection.test.tsx` | `mt-8` test, `.flex.items-center` DOM query |
| `development/__tests__/SectionLabel.test.tsx` | Individual utility class tests (`text-xs`, `font-semibold`, etc.) |
| `development/__tests__/TitleMetadata.test.tsx` | `border-l-4`, `pb-6 border-b` tests |
| `development/__tests__/SignificanceBlock.test.tsx` | Container styling, text styling, spacing tests (3 of 6) |
| `development/__tests__/BackNavigation.test.tsx` | "apply correct styling" test |
| `digest/__tests__/DigestBottomCTA.test.tsx` | `line-clamp-2` test |
| `digest/__tests__/InlineCTA.test.tsx` | `border-dashed` test |
| `digest/__tests__/DigestDevelopmentCard.test.tsx` | `border-l-4`, `border-highlight`, `text-highlight` tests |
| `digest/__tests__/ExecutiveSummary.test.tsx` | `text-highlight` test |
| `tracker/__tests__/CadenceBadge.test.tsx` | 4 color class selector tests |
| `tracker/__tests__/OverviewStats.test.tsx` | `[class*="warning"]`, `[class*="destructive"]` tests |
| `tracker/__tests__/StatusTrackerCard.test.tsx` | `hover:shadow-md`, `border-primary`, `line-clamp-1` tests |
| `marketing/__tests__/CredibilityPricing.test.tsx` | `max-w-7xl`, `py-16 lg:py-24` tests |
| `marketing/__tests__/MarketingHeader.test.tsx` | `sticky top-0 z-50` test |
| `marketing/__tests__/Footer.test.tsx` | `border-t py-12`, `grid-cols-1 sm:grid-cols-3` tests |
| `marketing/__tests__/LegalPageLayout.test.tsx` | Entire "Styling" describe block (4 tests) |
| `marketing/__tests__/FinalCTA.test.tsx` | `py-16 lg:py-20`, `max-w-3xl`, spacing class tests |
| `watch/__tests__/BriefPreview.test.tsx` | `transition-opacity`, `uppercase tracking-wider` tests |
| `watch/__tests__/CadencePicker.test.tsx` | `border-primary bg-primary/5`, `rounded-md` tests |
| `components/__tests__/PricingTable.test.tsx` | "Design token conformance" describe block (3 tests) |
| `development/[id]/__tests__/DevelopmentDetailContent.test.tsx` | `border-highlight` test |

### MODIFY: Mock/Structure Refactoring — 10 files

| File | Action |
|------|--------|
| `app/actions/__tests__/digest-actions.test.ts` | Replace 8 inline mocks with shared factories |
| `app/api/digest/__tests__/get-digest.test.ts` | Extract duplicate `mockDigest` objects → `makeDigest()` |
| `inngest/functions/__tests__/send-daily-user-emails.test.ts` | Add missing email bundling/idempotency coverage |
| `app/api/trackers/__tests__/route.test.ts` | Strip POST tests that overlap `route-post-cadence.test.ts` |
| `app/api/explore/__tests__/explore-api.test.ts` | Split 34-test/1247-line file into 7 per-endpoint files |
| `lib/ai/__tests__/generate-digest.test.ts` | Delete "AI Output Validation" suite (tests plain objects) |
| `lib/analytics/__tests__/events.test.ts` | Delete redundant "Type safety" suite |
| `lib/services/__tests__/digest-response-factory.test.ts` | Use real `DigestResponseSchema.parse` instead of identity mock |
| `lib/email/__tests__/client.test.ts` | Replace `typeof === "object"` with behavioral assertions |
| `components/__tests__/FollowButton.test.tsx` | Fix variant/size tests to assert rendered output |

### KEEP — 76 files

All remaining files test real behavioral logic and are well-structured. Highlights:

- **Inngest tests** (6 files): `InngestTestEngine` + step name contracts — gold standard
- **Contracts tests** (5 files): Zero mocks, boundary testing, backward compat — gold standard
- **Routing tests** (4 files): Security-critical redirect/validation tests, zero mocks
- **Repository tests** (4 files): Correct Supabase mock patterns, full CRUD coverage
- **Intelligence Assist tests** (6 files): Behavior-driven, no CSS, proper interaction testing
- **API route tests** (13 of 15 files): Auth, tier gating, payment, security assertions

---

## 4. Jest Config Changes

Minimal changes to `jest.config.ts`:

```diff
  roots: ["<rootDir>/src", "<rootDir>/scripts"],
+ // Integration tests live in src/integration/ with *.integration.test.ts naming
```

No multi-project configuration needed — the naming convention provides sufficient separation.

---

## 5. Workstream Breakdown

### Dependency Graph

```
[T1: Create factories] → [T2: Delete/prune, T3: Refactor to factories] → [T4: Documentation]
                           ^^^^^^^^^^^^^^^^   ^^^^^^^^^^^^^^^^^^^^^^^
                           (can run in parallel after T1 merges)
```

### T1: Create Shared Mock Factories (PR #1)

**Complexity:** Medium | **Files:** 10 new | **~300 LOC added**

| Task | File | LOC |
|------|------|-----|
| Supabase mock factory | `src/test-utils/mocks/supabase.ts` | ~60 |
| Logger mock factory | `src/test-utils/mocks/logger.ts` | ~30 |
| Auth mock factory | `src/test-utils/mocks/auth.ts` | ~20 |
| Rate-limit mock factory | `src/test-utils/mocks/rate-limit.ts` | ~25 |
| Tracker fixture | `src/test-utils/fixtures/tracker.ts` | ~25 |
| Digest fixture | `src/test-utils/fixtures/digest.ts` | ~40 |
| Profile fixture | `src/test-utils/fixtures/profile.ts` | ~25 |
| Slot fixture | `src/test-utils/fixtures/slot.ts` | ~25 |
| Barrel export | `src/test-utils/index.ts` | ~15 |
| Factory self-tests | `src/test-utils/__tests__/factories.test.ts` | ~80 |

**Verification:** All 109 existing tests still pass. Factory self-tests pass.

### T2: Delete & Prune (PR #2, after T1 merges)

**Complexity:** Medium | **~400 LOC removed, ~50 LOC modified**

- Delete 4 files (security-headers, proxy-preview, marketing/page, integration placeholder)
- Remove ~40 CSS assertion test cases from 19 files
- Fix 4 structural issues (digest-response-factory, email/client, events.ts, generate-digest.ts)
- Strip duplicate POST tests from trackers/route.test.ts
- Move 3 real integration tests to `src/integration/`

**Verification:** `pnpm test` passes. Test count drops by ~65-85.

### T3: Refactor to Shared Factories (PR #3, after T1 merges, parallel with T2)

**Complexity:** Large | **~200 LOC removed, ~150 LOC added**

- Refactor 6 Inngest tests → import shared logger/fixtures
- Refactor 10 API route tests → import `createMockSupabaseClient`
- Refactor 4 rate-limit files → import shared factory
- Refactor `digest-actions.test.ts` → shared factories
- Split `explore-api.test.ts` → 7 per-endpoint files

**Verification:** `pnpm test` passes. Test count unchanged from post-T2.

### T4: Documentation (PR #4, after T2+T3)

**Complexity:** Small | **~200 LOC**

- Rewrite `docs/technical/testing-guide.md` with new conventions
- Add test naming section to `CLAUDE.md`
- Add comments to `jest.setup.ts` pointing to shared factories

---

## 6. Migration Strategy

**Phased PRs** — each independently revertible:

| Phase | PR | Risk | Rollback |
|-------|-----|------|----------|
| T1: Factories | #1 | Zero (additive only) | Revert PR |
| T2: Prune | #2 | Low (only removes tests) | Revert PR |
| T3: Refactor | #3 | Medium (changes mock wiring) | Revert PR |
| T4: Docs | #4 | Zero (docs only) | Revert PR |

**CI gate:** Every PR must pass `pnpm test` before merge.

---

## 7. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Shared factory doesn't cover edge case | Medium | Low | All factories accept `overrides`; tests can augment |
| `jest.mock()` hoisting conflicts with factory imports | Low | Medium | Factories provide implementations, not mock declarations. `jest.mock()` stays at file top level |
| CSS assertion removal was the ONLY test for a component | Low | Low | Audit verified each file has behavioral tests alongside CSS tests |
| explore-api split introduces import bugs | Low | Medium | Run explore tests individually after split |

**Key constraint:** `jest.mock()` calls remain at top of each test file (Jest hoisting requirement). Shared factories provide what mocks RETURN, not the mock declarations themselves.

---

## 8. Updated Testing Conventions (testing-guide.md)

### Test Quality Rules (for new and surviving tests)

1. Test **behavior**, not styling — never assert CSS/Tailwind classes
2. Test **observable outcomes**, not implementation details
3. Use shared factories from `src/test-utils/` — no inline mock factories for common modules
4. One assertion theme per test
5. No tautological assertions (`expect(x).toBe(x)`)
6. No page composition tests (mocking children to assert testids)

### Pruning Criteria (ongoing)

DELETE a test if it:
- Asserts only CSS/Tailwind classes
- Asserts only that a component renders without crashing
- Asserts only that child components are present
- Duplicates another test's assertion pattern
- Is a skip'd placeholder with no real assertions
- Tests the framework, not our code

### Mock Rules

- Use `createMockSupabaseClient()` for all Supabase mocks (not inline chains)
- Use `createMockLogger()` for all logger mocks (not inline objects)
- Use `createMockAuth()` for Clerk auth overrides
- Do NOT mock `@/lib/env` — rely on `jest.setup.ts` `process.env` unless module-level import requires it
- Domain objects: use `makeTracker()`, `makeDigest()`, etc. from `src/test-utils/fixtures/`

---

## 9. Verification Checklist

### Phase 1 (Factories)
- [ ] All factory files exist in `src/test-utils/`
- [ ] Factory self-tests pass
- [ ] All 109 existing tests still pass unchanged
- [ ] `pnpm test` green

### Phase 2 (Prune)
- [ ] 4 files deleted (security-headers, proxy-preview, marketing/page, integration stub)
- [ ] ~40 CSS test cases removed from 19 files
- [ ] 4 structural fixes applied
- [ ] Integration tests moved to `src/integration/`
- [ ] `pnpm test` green, count reduced by ~65-85

### Phase 3 (Refactor)
- [ ] 0 inline `createMockLogger()` definitions remain (all from shared)
- [ ] 0 inline `buildSupabaseMock()` definitions remain (all from shared)
- [ ] `explore-api.test.ts` split into 7 files
- [ ] Test count unchanged from Phase 2 end
- [ ] `pnpm test` green

### Phase 4 (Docs)
- [ ] `docs/technical/testing-guide.md` rewritten
- [ ] `CLAUDE.md` updated with test conventions
- [ ] `jest.setup.ts` has factory reference comments

### Overall
- [ ] `pnpm test` green at every phase boundary
- [ ] `pnpm tsc --noEmit` passes (no type errors in test-utils)
- [ ] `pnpm lint` passes
