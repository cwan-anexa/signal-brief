# Testing Guide

This guide covers the testing framework setup, conventions, and patterns for the News Aggregator project. It reflects the conventions established by the test suite overhaul.

## Table of Contents

- [Overview](#overview)
- [Quick Start](#quick-start)
- [Running Tests](#running-tests)
- [Shared Mock Factories](#shared-mock-factories)
- [Domain Fixtures](#domain-fixtures)
- [Writing Tests](#writing-tests)
- [Testing Patterns](#testing-patterns)
- [Anti-Patterns](#anti-patterns)
- [Configuration](#configuration)
- [Troubleshooting](#troubleshooting)

## Overview

### Tech Stack

- **Test Runner**: [Jest](https://jestjs.io/) with [ts-jest](https://kulshekhar.github.io/ts-jest/)
- **Component Testing**: React Testing Library + jsdom
- **E2E Testing**: Playwright (see `docs/technical/E2E_TESTING.md`)

### What We Test

- **Unit Tests**: Individual functions, utilities, error handlers, actors, repositories
- **Integration Tests**: API route handlers end-to-end (per-endpoint test files)
- **Component Tests**: React components with behavioral assertions

## Quick Start

```bash
pnpm test             # Run all tests
pnpm test:watch       # Watch mode for TDD
pnpm test:coverage    # Generate coverage report
pnpm test -- src/lib/ai  # Run tests in a specific directory
pnpm test -- -t "should detect OpenAI 429"  # Run tests by name pattern
```

## Running Tests

### Watch Mode

```bash
pnpm test:watch
```

Interactive options: `a` (all), `f` (failed only), `p` (filter by filename), `t` (filter by test name), `q` (quit).

### Coverage Reports

```bash
pnpm test:coverage
open coverage/lcov-report/index.html
```

Coverage is collected from `src/**/*.{ts,tsx}`, excluding `*.d.ts`, `*.stories.*`, and `__tests__/**`.

## Shared Mock Factories

All shared factories live in `src/test-utils/` and are barrel-exported from `@/test-utils`. Always import from `@/test-utils`; never inline mock objects.

### Supabase Client: `createMockSupabaseClient()`

Creates a chainable Supabase mock. All query builder methods (`select`, `eq`, `in`, `insert`, `update`, `delete`, `order`, `limit`, etc.) are pre-wired to return the chain. Terminal methods (`single`, `maybeSingle`) and bare `await` resolve the current result.

```typescript
import { createMockSupabaseClient } from "@/test-utils";

const { client, resolveWith, resolveWithError } = createMockSupabaseClient();

// Default: resolves { data: null, error: null }

// Override per test:
resolveWith({ data: [{ id: "tracker-1" }], error: null });
resolveWithError("DB connection failed");
```

Use `createEmptySupabaseMock()` when you only need a typed stub that is never called.

### Logger: `createMockLogger()` / `wireLoggerMock()`

```typescript
import { createMockLogger, wireLoggerMock } from "@/test-utils";

// In a test that imports the module under test directly:
const logger = createMockLogger();
// logger.info / .warn / .error / .debug are all jest.fn()

// When the module creates its own logger via createLogger():
jest.mock("@/lib/logging/logger"); // hoisted at file top
import { createLogger } from "@/lib/logging/logger";

const logger = wireLoggerMock(jest.mocked(createLogger));
// Automatically returns the mock logger from createLogger()
```

### Clerk Auth: `createMockAuth()`

`jest.setup.ts` globally mocks `@clerk/nextjs/server` with `userId: null`. Use `createMockAuth()` only for per-test overrides where a signed-in user is required.

```typescript
import { createMockAuth } from "@/test-utils";
import { auth } from "@clerk/nextjs/server";

jest.mocked(auth).mockResolvedValue(createMockAuth({ userId: "user-abc" }));
```

### Rate Limiting: `createMockRateLimitResult()` / `createMockRateLimiter()`

```typescript
import { createMockRateLimitResult, createMockRateLimiter } from "@/test-utils";

// Just the result object (for assertions):
const result = createMockRateLimitResult({ exceeded: true, remaining: 0 });

// Full mock with checkRateLimit / recordAttempt functions:
const { checkRateLimit, recordAttempt } = createMockRateLimiter({ exceeded: false });
```

### Placement of `jest.mock()` calls

`jest.mock()` is hoisted by Babel/Jest to the top of the compiled module. Always place them at the **file top** (before imports). Factory functions from `@/test-utils` configure what those mocks **return** — they are separate from the hoisted mock registration.

```typescript
// ✅ Correct structure
jest.mock("@/lib/logging/logger");     // hoisted — stays at file top
jest.mock("@/lib/rate-limit");         // hoisted

import { createLogger } from "@/lib/logging/logger";
import { checkRateLimit } from "@/lib/rate-limit";
import { wireLoggerMock, createMockRateLimiter } from "@/test-utils";

describe("MyService", () => {
  const logger = wireLoggerMock(jest.mocked(createLogger));
  const { checkRateLimit: mockCheck } = createMockRateLimiter();
  // ...
});
```

## Domain Fixtures

Domain fixtures are factory functions that produce valid database row shapes. Pass spread overrides for any field you need to change.

```typescript
import {
  makeTracker,
  makeDigest,
  makeDevelopment,
  makeProfile,
  makeSlot,
} from "@/test-utils";

// Defaults — ready to use immediately
const tracker = makeTracker();
const digest  = makeDigest();
const dev     = makeDevelopment();
const profile = makeProfile();
const slot    = makeSlot();

// Per-test overrides via spread
const proProfile = makeProfile({ subscription_tier: "pro", email_delivery_enabled: true });
const inactiveTracker = makeTracker({ is_active: false, owner_user_id: "user-xyz" });
const failedDigest = makeDigest({ status: "failed", content: null });
```

Default values for all fixtures use deterministic IDs (`"tracker-1"`, `"user-123"`, etc.) so tests are stable without seeding UUIDs.

## Writing Tests

### File Location

```
src/
├── lib/
│   └── ai/
│       ├── errors.ts
│       └── __tests__/
│           └── error-handling.test.ts
├── app/
│   └── api/
│       └── digest/
│           └── __tests__/
│               ├── route.happy-path.test.ts    # per-endpoint split
│               └── route.error-cases.test.ts
```

**Large API test files must be split per-endpoint or per-concern.** This keeps files focused, fast, and independently runnable.

### Naming Convention

```typescript
describe("functionName" /* or "ComponentName" */, () => {
  it("should [observable behavior]", () => { ... });
  it("should [error condition]", () => { ... });
});
```

Use `describe` for the unit under test. Use `it("should ...")` for every case. Avoid vague names like `it("works")` or `it("test case 1")`.

### Basic Structure

```typescript
import { makeTracker, createMockSupabaseClient } from "@/test-utils";

jest.mock("@/lib/db/server");

import { getServerSupabase } from "@/lib/db/server";

describe("TrackerRepository.findByUser", () => {
  it("should return trackers for a given user", async () => {
    // Arrange
    const { client, resolveWith } = createMockSupabaseClient();
    jest.mocked(getServerSupabase).mockReturnValue(client);
    resolveWith({ data: [makeTracker()], error: null });

    // Act
    const result = await TrackerRepository.findByUser("user-123");

    // Assert
    expect(result).toHaveLength(1);
    expect(result[0].owner_user_id).toBe("user-123");
  });

  it("should return empty array when user has no trackers", async () => {
    const { client, resolveWith } = createMockSupabaseClient();
    jest.mocked(getServerSupabase).mockReturnValue(client);
    resolveWith({ data: [], error: null });

    const result = await TrackerRepository.findByUser("user-123");

    expect(result).toEqual([]);
  });
});
```

## Testing Patterns

### Arrange-Act-Assert (AAA)

Every test should have a clear Arrange / Act / Assert structure. One observable behavior per `it` block.

### Behavioral Assertions Over Structural Assertions

Test what the code **does**, not how it is internally structured. Prefer assertions on return values, side effects (mocked function calls), and thrown errors. Avoid assertions on implementation details like internal variable names, call counts that don't affect behavior, or private methods.

```typescript
// ✅ Behavioral: what does the caller observe?
expect(result.status).toBe("completed");
expect(mockLogger.error).toHaveBeenCalledWith(
  expect.stringContaining("rate limit exceeded"),
  expect.any(Object)
);

// ❌ Structural: internal detail leaking into the test
expect(internalHelper).toHaveBeenCalledTimes(3);
```

### Edge Cases

Always cover: null/undefined inputs, empty arrays, error paths (DB error, auth failure, rate limit exceeded), and boundary values.

## Anti-Patterns

### No CSS-Only Assertions

Tailwind class assertions are banned. They are low-value, tightly coupled to styling decisions, and break on any refactor.

```typescript
// ❌ Never do this
expect(element).toHaveClass("bg-red-500");
expect(container.querySelector(".text-sm.font-bold")).toBeTruthy();

// ✅ Assert on accessible or semantic properties
expect(screen.getByRole("alert")).toBeInTheDocument();
expect(screen.getByText("Error: rate limit exceeded")).toBeInTheDocument();
```

### No Inline Mock Objects

Do not hand-craft mock objects that duplicate what shared factories already provide. This leads to drift between tests and production types.

```typescript
// ❌ Inline mock — will go stale when schema changes
const tracker = {
  id: "123",
  title: "My Tracker",
  is_active: true,
  // missing 8 fields...
};

// ✅ Use factory — always type-safe
const tracker = makeTracker({ title: "My Tracker" });
```

### No Hardcoded Sleeps

Never use `setTimeout` / `sleep` in tests. Use `async/await` and proper mock resolution.

## Configuration

### jest.config.ts

```typescript
import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest",
  testEnvironment: "node",
  setupFilesAfterFramework: ["<rootDir>/jest.setup.ts"],
  testMatch: [
    "**/__tests__/**/*.+(ts|tsx|js)",
    "**/?(*.)+(spec|test).+(ts|tsx|js)",
  ],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "!src/**/*.d.ts",
    "!src/**/__tests__/**",
  ],
};

export default config;
```

### Test Environment Override

For component tests that need browser APIs:

```typescript
/**
 * @jest-environment jsdom
 */
import { render, screen } from "@testing-library/react";
```

### Global Setup (`jest.setup.ts`)

`jest.setup.ts` provides:
- `@testing-library/jest-dom` matchers
- Global mocks for `server-only`, `@clerk/nextjs/server`, `@clerk/nextjs`
- `ResizeObserver` polyfill for Radix UI
- Test environment variables

Do not duplicate these global mocks in individual test files.

## Troubleshooting

### Path Alias Not Resolving

**Cause**: `moduleNameMapper` missing or misconfigured.

**Fix**: Ensure `jest.config.ts` has `"^@/(.*)$": "<rootDir>/src/$1"`.

### `jest.mock()` Not Intercepting Imports

**Cause**: `jest.mock()` placed after the import it should intercept.

**Fix**: Place all `jest.mock()` calls before any imports. Jest hoists them, but the source ordering still needs to be correct for editor tooling and clarity.

### TypeScript Errors in Tests

```bash
pnpm add -D @jest/globals @types/jest
```

### Tests Timing Out

Ensure all async paths use `async/await` or return a `Promise`. Increase timeout when integrating with real I/O:

```typescript
jest.setTimeout(10000);
```

## Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Testing Library](https://testing-library.com/docs/)
- [ts-jest Documentation](https://kulshekhar.github.io/ts-jest/)
- [Jest Matchers Reference](https://jestjs.io/docs/expect)
- E2E testing: `docs/technical/E2E_TESTING.md`
