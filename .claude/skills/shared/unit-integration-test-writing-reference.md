# Unit & Integration Test Writing Reference

## Scope

This reference covers **unit tests** (`*.test.ts` / `*.test.tsx`) and **integration tests** (`*.integration.test.ts`) ONLY. All patterns here use **Jest** as the test runner.

**This document does NOT apply to:**
- E2E tests (Playwright) — see `e2e/README.md` and `docs/technical/E2E_TESTING.md`
- Performance tests, load tests, or any browser-based testing

Do NOT mix patterns from this document into E2E test writing.

---

## 1. Decision Framework

Before writing ANY test, answer these four questions:

### Q1: Is this test needed?

- Search for existing tests covering the same behavior
- If the behavior is already tested, **do not add a duplicate**
- A new test is justified only when it covers a behavior not yet asserted

### Q2: Should old tests be removed?

- If new code changes existing behavior, find and **remove or update** stale tests
- If a refactor makes old assertions obsolete, delete them
- Apply pruning criteria (Section 4) to any tests you touch

### Q3: Unit or integration?

Apply the boundary rule:

| Type | Scope | What to mock | Location |
|------|-------|-------------|----------|
| **Unit** | Single function, class, or component | Mock **all** external dependencies | Co-located `__tests__/` directory |
| **Integration** | 2-5 interacting modules forming a **feature flow** | Mock only **external boundaries** (DB, third-party APIs, email) | `src/integration/` |

- **Unit tests test a component. Integration tests test a feature.**
- Both test through **API/function calls** — never through UI interaction (unless unit-testing a UI element itself)
- Integration tests must NOT involve UI elements — test through service/repository/API function calls

### Q4: What's the minimal test set?

- Test **behavior**, not implementation details
- Happy path + edge cases + error handling
- No CSS/Tailwind class assertions
- No tautological assertions (`expect(x).toBe(x)`)
- No "renders without crashing" tests
- No "child component is present" tests

---

## 2. Naming & Location

| Type | File naming | Location |
|------|------------|----------|
| Unit | `*.test.ts` / `*.test.tsx` | `__tests__/` dir next to source |
| Integration | `*.integration.test.ts` | `src/integration/` |

---

## 3. Mock Conventions (Jest Only)

### Global Mocks (already in `jest.setup.ts`)

These are pre-configured — do NOT re-mock them:
- **Clerk** (server + client): `auth()` returns `{ userId: null }` by default
- **`server-only`** module: stubbed to `{}`
- **Environment variables**: All `process.env` vars set

**Override auth per test:**
```typescript
jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
```

### `jest.mock()` Placement

`jest.mock()` calls MUST stay at **file top level** (Jest hoisting requirement). Shared factories provide what mocks RETURN, not the mock declarations themselves.

### Shared Mock Factories (`src/test-utils/`)

Use these when available. If `src/test-utils/` doesn't exist yet, use inline patterns matching these APIs (so migration is easy later).

**`createMockSupabaseClient(defaultResult?)`** — Chainable Supabase mock:
```typescript
const { client, mockFrom } = createMockSupabaseClient();
mockFrom.resolveWith({ data: [profile], error: null });
(createServerClient as jest.Mock).mockResolvedValue(client);
```

**`createMockLogger()` / `wireLoggerMock()`** — Logger mock:
```typescript
const mockLogger = createMockLogger();
// OR with auto-wiring:
const mockLogger = wireLoggerMock(createLogger as jest.Mock);
```

**`createMockAuth(overrides?)`** — Clerk auth mock:
```typescript
const auth = createMockAuth({ userId: "user-123" });
```

**`createMockRateLimiter(overrides?)`** — Rate limit mock:
```typescript
const { checkRateLimit, recordAttempt } = createMockRateLimiter({ allowed: false });
```

### Domain Fixtures (`src/test-utils/fixtures/`)

Canonical valid objects with spread overrides:
```typescript
const tracker = makeTracker({ is_active: false, title: "Custom" });
const digest = makeDigest({ tracker_id: tracker.id });
const profile = makeProfile({ subscription_tier: "pro" });
const slot = makeSlot({ slot_type: "daily", is_active: true });
```

### `@/lib/env` — No Factory

Do NOT create a factory for env. `jest.setup.ts` already sets all `process.env` vars. The few files that mock `@/lib/env` do so because of module-level imports — keep those inline but standardize shape.

---

## 4. Pruning Criteria

**DELETE** a test if it:
- Asserts only CSS/Tailwind classes (`toHaveClass("bg-muted/50")`, `querySelector('[class*="..."]')`)
- Asserts only that a component renders without crashing
- Asserts only that child components are present (mock children, assert testids)
- Duplicates another test's assertion pattern
- Is a `describe.skip` or `it.skip` placeholder with no real assertions
- Tests the framework, not our code (`expect("DENY").toBe("DENY")`)

---

## 5. Gold Standard Patterns

### Contract Tests (zero mocks)
**Example:** `src/contracts/__tests__/digest.test.ts`
- Pure Zod `safeParse()` — no mocks, no `beforeEach`
- Baseline valid objects + spread mutations per test
- Test both success and failure paths
- Test backwards compatibility (missing optional fields)

### API Route Tests (handler as function)
**Example:** `src/app/api/trackers/__tests__/route.test.ts`
- Import handler directly: `import { GET, POST } from "../route"`
- `jest.mock()` at module level for Supabase, repositories, services
- Override `auth()` per test
- Create mock `Request` objects or real `NextRequest`
- Call handler as function: `const response = await GET()`
- Assert `response.status` and `await response.json()` shape

### Repository Tests (Supabase mock pattern)
**Example:** `src/lib/db/repositories/__tests__/`
- Mock Supabase client with chainable `.from().select().eq()` pattern
- Full CRUD coverage
- Assert query parameters passed to Supabase

### Inngest Tests (test engine)
**Example:** `src/inngest/functions/__tests__/generate-digest.test.ts`
- `InngestTestEngine` from `@inngest/test`
- Fresh engine per test (prevents step mock cache pollution)
- Assert `result` shape + `ctx.step.run` / `ctx.step.sendEvent` calls
- Use `jest.requireActual()` + spread to mock only specific functions

### Service/Business Logic Tests
- Mock repositories and external dependencies
- Test through the service's public API
- Assert return values, side effects (calls to mocked deps), and error cases
- Use `Actor` pattern where applicable

---

## 6. Integration Test Rules

Integration tests verify that **multiple modules work together** to deliver a feature.

### What to test
- Feature flows: "user creates tracker → cron triggers digest generation → digest is stored"
- Cross-module interactions: service calls repository, repository returns to service, service formats response
- Error propagation across module boundaries

### What NOT to test
- UI rendering or interaction (that's E2E territory)
- Single-module behavior (that's a unit test)
- External service behavior (mock it)

### Mocking boundaries
- Mock: database, third-party APIs (OpenAI, Stripe, Resend), external HTTP calls
- Do NOT mock: internal services, repositories, utilities (let them interact)

### Structure
- Named `*.integration.test.ts`
- Located in `src/integration/`
- Keep simple: 2-5 interacting modules max
- Fewer tests than unit tests — focus on the critical paths

---

## 7. Test Quality Rules

1. Test **behavior**, not styling — never assert CSS/Tailwind classes
2. Test **observable outcomes**, not implementation details
3. Use shared factories from `src/test-utils/` — no inline mock factories for common modules
4. One assertion theme per test
5. No tautological assertions (`expect(x).toBe(x)`)
6. No page composition tests (mocking children to assert testids)
7. Prefer `jest.mocked()` over `as jest.Mock` for type-safe mock access
