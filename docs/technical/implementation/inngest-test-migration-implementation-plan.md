# Engineering Plan: Migrate Inngest Tests to @inngest/test

## Context

Our Inngest function tests currently use a manual mock pattern — extracting named handler exports and passing a hand-built `mockStep` object. This bypasses Inngest's execution engine entirely. Additionally, `daily-cron.test.ts` is **stale** (tests the old `trackerRepo.findActive` implementation, not the current `automation_slots` query), and 3 functions (`weekly-cron`, `curated-cron`, `credit-reset`) have **zero test coverage**.

Migrating to `@inngest/test` (`InngestTestEngine`) will:
1. Test through Inngest's real execution layer (catches step orchestration bugs)
2. Provide built-in Jest-compatible step spies (`ctx.step.run`, `ctx.step.sendEvent`)
3. Enable step-level testing with `executeStep()` for multi-step functions
4. Fix stale tests and add missing coverage

**Compatibility**: `@inngest/test` requires `inngest >= 3.22.12`. We have `inngest@^3.50.0`. ✅

---

## 1. Implementation Overview

- **Install** `@inngest/test` as dev dependency
- **Migrate** 3 existing test files to use `InngestTestEngine` instead of manual step mocks
- **Fix** stale `daily-cron.test.ts` to match current implementation
- **Add** tests for 3 untested functions (`weekly-cron`, `curated-cron`, `credit-reset`)
- **Remove** `generate-digest.integration.test.ts` (stub file with `describe.skip`, no real tests)

### Key Technical Decision

For functions where `step.run` callbacks contain business logic (all our functions), we let `InngestTestEngine` **execute the real callbacks** (don't mock step outputs). External dependencies (repos, Clerk, Resend) remain mocked via `jest.mock()`. This gives us:
- Real Inngest execution engine wrapping our step callbacks
- Same dependency mocking as before
- Step spies for assertion via `ctx.step.run`

---

## 2. Architecture & Data Model

No database, API, component, or state changes. This is a **test-only** migration.

### Migration Pattern (Before → After)

**Before (manual mock):**
```typescript
import { generateDigestHandler } from "../generate-digest";

const mockStep = {
  run: jest.fn(async (_name, cb) => await cb()),
  sendEvent: jest.fn(),
};

const result = await generateDigestHandler({ event: mockEvent, step: mockStep });
expect(mockStep.run).toHaveBeenCalledWith("generate-digest", expect.any(Function));
```

**After (@inngest/test):**
```typescript
import { InngestTestEngine } from "@inngest/test";
import generateDigest from "../generate-digest"; // default export

const t = new InngestTestEngine({ function: defaultExport });

const { result, ctx } = await t.execute({
  events: [{ name: "digest/generate.requested", data: { trackerId: "t-1", runDate: "2026-01-30" } }],
});
expect(ctx.step.run).toHaveBeenCalledWith("generate-digest", expect.any(Function));
```

**What stays the same:** All `jest.mock(...)` calls for external dependencies (repos, Clerk, Resend, logger, DB client).

---

## 3. Code Reuse Analysis

- **Reuse**: All existing `jest.mock()` setups, mock data fixtures, and assertion patterns
- **Reuse**: `@inngest/test` provides `InngestTestEngine` and `mockCtx` — no custom utilities needed
- **Remove**: Manual `createMockStep()` helper (replaced by `InngestTestEngine` internals)
- **Net-new**: Only the `InngestTestEngine` wiring per test file + 3 new test files for untested functions

---

## 4. Database Performance Assessment

N/A — no database changes.

---

## 5. Workstream Breakdown

### Dependency Graph

```
T1 → [T2, T3, T4, T5, T6, T7] (all parallel after install)
```

---

**Task ID**: T1
**Title**: Install @inngest/test and mock inngest client
**Description**: Add `@inngest/test` as dev dependency. Update the shared inngest client mock pattern — currently tests mock `@/inngest/client` to prevent real Inngest initialization. Verify `InngestTestEngine` works with our Jest setup.
**Dependencies**: None
**Estimated Complexity**: Small
**Files**:
  - `package.json` (modify — add `@inngest/test`)
  - `pnpm-lock.yaml` (auto-generated)
**Verification**: `pnpm install` succeeds, `InngestTestEngine` is importable in a test file

---

**Task ID**: T2
**Title**: Migrate generate-digest.test.ts to @inngest/test
**Description**: Replace manual `createMockStep()` with `InngestTestEngine`. Import the default export instead of named handler. Keep all existing `jest.mock()` calls for `digest-generation-service`, `logger`, `db/client`. Preserve all 8 existing test cases (idempotency, error handling, successful generation). Use `t.execute({ events: [...] })` with event payload.
**Dependencies**: T1
**Estimated Complexity**: Medium
**Files**:
  - `src/inngest/functions/__tests__/generate-digest.test.ts` (rewrite)
**Verification**: All 8 tests pass with `pnpm test src/inngest/functions/__tests__/generate-digest.test.ts`

---

**Task ID**: T3
**Title**: Rewrite daily-cron.test.ts (fix stale tests + migrate)
**Description**: Current tests are **stale** — they mock `trackerRepo.findActive` but the implementation queries `automation_slots` table directly via Supabase. Step names also don't match (`"get-active-trackers"` in test vs `"get-daily-slots"` in code). Rewrite entirely:
- Mock `@/lib/db/client` (`getSupabaseServerClient`) to return a chainable Supabase mock
- Mock the Supabase query chain: `.from("automation_slots").select(...).eq(...).eq(...)`
- Use `InngestTestEngine` with default export
- Test cases: empty slots, slots with inactive trackers, successful fan-out, event structure
**Dependencies**: T1
**Estimated Complexity**: Medium
**Files**:
  - `src/inngest/functions/__tests__/daily-cron.test.ts` (rewrite)
**Verification**: All tests pass, step names match actual implementation (`"get-daily-slots"`, `"trigger-generations"`)

---

**Task ID**: T4
**Title**: Migrate send-daily-user-emails.test.ts to @inngest/test
**Description**: Most complex test file (12 test cases). Replace `mockStep` with `InngestTestEngine`. Import default export. Keep all `jest.mock()` calls (Clerk, 4 repos, email client, React Email, logger). This function has 3 steps (`find-eligible-users`, `send-emails-for-users`, `mark-emails-sent`) — verify step-to-step data flow works through real engine.
**Dependencies**: T1
**Estimated Complexity**: Medium
**Files**:
  - `src/inngest/functions/__tests__/send-daily-user-emails.test.ts` (rewrite)
**Verification**: All 12 tests pass

---

**Task ID**: T5
**Title**: Add weekly-cron.test.ts using @inngest/test
**Description**: New test file for `weekly-cron.ts` (currently untested). Structure mirrors `daily-cron` but queries `slot_type = "weekly"`. Test cases:
- Empty weekly slots → early return
- Slots with inactive trackers filtered out
- Successful fan-out with correct event structure
- Step names match (`"get-weekly-slots"`, `"trigger-generations"`)
**Dependencies**: T1
**Estimated Complexity**: Small
**Files**:
  - `src/inngest/functions/__tests__/weekly-cron.test.ts` (create)
**Verification**: Tests pass, covers empty/happy/filter paths

---

**Task ID**: T6
**Title**: Add curated-cron.test.ts using @inngest/test
**Description**: New test file for `curated-cron.ts` (currently untested). Queries `trackers` table directly (not `automation_slots`). Test cases:
- No curated trackers → early return
- Successful fan-out with correct event structure
- Step names match (`"get-curated-trackers"`, `"trigger-generations"`)
**Dependencies**: T1
**Estimated Complexity**: Small
**Files**:
  - `src/inngest/functions/__tests__/curated-cron.test.ts` (create)
**Verification**: Tests pass, covers empty/happy paths

---

**Task ID**: T7
**Title**: Add credit-reset.test.ts using @inngest/test
**Description**: New test file for `credit-reset.ts` (currently untested). Uses `createServerClient` (different from `getSupabaseServerClient` used elsewhere). Test cases:
- No paid users → early return
- Successful credit reset for multiple users
- Partial failure (some users fail, others succeed)
- Step names match (`"get-paid-users"`, `"reset-credits"`)
**Dependencies**: T1
**Estimated Complexity**: Small
**Files**:
  - `src/inngest/functions/__tests__/credit-reset.test.ts` (create)
**Verification**: Tests pass, covers empty/happy/partial-failure paths

---

### Cleanup (part of T2-T4, not separate tasks)

- Remove `generate-digest.integration.test.ts` (stub with `describe.skip`, no real value)
- Remove `createMockStep()` helpers from migrated files
- Remove `jest.mock("@/inngest/client", ...)` if InngestTestEngine handles client initialization (verify during T2)

---

## 6. Testing Strategy

### Unit Tests
- **Coverage target**: 100% of Inngest functions (currently 3/7 have tests, 1 is stale)
- **After migration**: All 6 testable functions covered (excluding `test-hello.ts` which is trivial)
- **Pattern**: `InngestTestEngine` + `jest.mock()` for external dependencies
- **Assertions**: Function return values, step spy calls, error types

### Test Counts (estimated)
| File | Before | After |
|------|--------|-------|
| generate-digest.test.ts | 8 tests | 8 tests (migrated) |
| daily-cron.test.ts | 7 tests (STALE) | ~6 tests (rewritten, accurate) |
| send-daily-user-emails.test.ts | 12 tests | 12 tests (migrated) |
| weekly-cron.test.ts | 0 | ~4 tests (new) |
| curated-cron.test.ts | 0 | ~3 tests (new) |
| credit-reset.test.ts | 0 | ~4 tests (new) |
| **Total** | **27** (7 stale) | **~37** (all accurate) |

### E2E Tests
No E2E changes needed — this is test infrastructure only.

---

## 7. Migration & Rollout Plan

- **No database migrations** — test-only changes
- **No breaking changes** — tests are internal
- **Rollback**: Revert the PR (no production impact)
- **Deployment**: None — CI runs tests automatically

---

## 8. Risk Assessment

| Risk | Severity | Mitigation |
|------|----------|------------|
| `@inngest/test` Jest compatibility issues | Medium | T2 validates first; if issues, check for vitest-specific behavior |
| Step callbacks with `getSupabaseServerClient()` inside may behave differently through real engine | Low | External mocks still intercept; engine just wraps the call |
| `inngest.createFunction()` mock conflicts with `InngestTestEngine` | Medium | May need to remove `jest.mock("@/inngest/client")` — engine provides its own client |
| `@react-email/components` render issue persists | Low | Keep existing `jest.mock` pattern; unrelated to Inngest test engine |

---

## 9. Verification Checklist

**Code Quality**
- [ ] `@inngest/test` installed as devDependency
- [ ] All test files use `InngestTestEngine` (no manual `mockStep`)
- [ ] No `createMockStep()` helpers remain
- [ ] TypeScript compiles cleanly (`pnpm tsc --noEmit`)
- [ ] ESLint passes (`pnpm lint`)

**Testing**
- [ ] `generate-digest.test.ts` — all 8 tests pass
- [ ] `daily-cron.test.ts` — rewritten, all tests pass, step names match implementation
- [ ] `send-daily-user-emails.test.ts` — all 12 tests pass
- [ ] `weekly-cron.test.ts` — new, all tests pass
- [ ] `curated-cron.test.ts` — new, all tests pass
- [ ] `credit-reset.test.ts` — new, all tests pass
- [ ] `generate-digest.integration.test.ts` — removed
- [ ] Full test suite passes (`pnpm test`)

**Quality**
- [ ] No regressions in existing test assertions
- [ ] Step names in tests match actual implementation code
- [ ] Event payloads in tests match actual event schemas
