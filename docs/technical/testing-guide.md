# Testing Guide

This guide covers the testing framework setup, how to write and run tests, and best practices for the News Aggregator project.

## Table of Contents

- [Overview](#overview)
- [Quick Start](#quick-start)
- [Running Tests](#running-tests)
- [Code Coverage](#code-coverage)
- [Writing Tests](#writing-tests)
- [Testing Patterns](#testing-patterns)
- [Configuration](#configuration)
- [Troubleshooting](#troubleshooting)

## Overview

### Tech Stack

- **Test Runner**: [Jest](https://jestjs.io/) - JavaScript testing framework
- **TypeScript Support**: [ts-jest](https://kulshekhar.github.io/ts-jest/) - TypeScript preprocessor for Jest
- **Test Environment**: Node.js (configurable per test file)

### What We Test

- **Unit Tests**: Individual functions, utilities, error handlers
- **Integration Tests**: API routes, database queries (future)
- **Component Tests**: React components (future, with React Testing Library)

## Quick Start

```bash
# Install dependencies (if not already installed)
pnpm install

# Run all tests
pnpm test

# Run tests in watch mode (for development)
pnpm test:watch

# Generate coverage report
pnpm test:coverage
```

## Running Tests

### Basic Commands

```bash
# Run all tests
pnpm test

# Run tests in watch mode (re-runs on file changes)
pnpm test:watch

# Run tests with coverage
pnpm test:coverage

# Run a specific test file
pnpm test error-handling

# Run tests matching a pattern
pnpm test --testPathPattern=ai
```

### Watch Mode

Watch mode is ideal for Test-Driven Development (TDD):

```bash
pnpm test:watch
```

**Interactive Options**:
- Press `a` to run all tests
- Press `f` to run only failed tests
- Press `p` to filter by filename pattern
- Press `t` to filter by test name pattern
- Press `q` to quit

### Running Specific Tests

```bash
# Run tests in a specific directory
pnpm test src/lib/ai

# Run tests matching a name pattern
pnpm test -t "should detect OpenAI 429"

# Run only tests in files that changed
pnpm test --onlyChanged
```

## Code Coverage

### Generating Coverage Reports

```bash
# Generate coverage report
pnpm test:coverage
```

This generates:
- **Terminal output**: Summary of coverage metrics
- **HTML report**: `coverage/lcov-report/index.html` (open in browser)
- **LCOV data**: `coverage/lcov.info` (for CI tools)

### Coverage Metrics

Jest tracks four coverage metrics:

1. **Statements**: Percentage of code statements executed
2. **Branches**: Percentage of conditional branches tested (if/else, switch, ternary)
3. **Functions**: Percentage of functions called
4. **Lines**: Percentage of lines executed

### Viewing Coverage Reports

```bash
# Generate and view coverage in browser
pnpm test:coverage
open coverage/lcov-report/index.html
```

The HTML report shows:
- Overall coverage percentage
- Per-file breakdown
- Highlighted uncovered lines

### Coverage Configuration

Coverage is collected from:
- ✅ All `src/**/*.{ts,tsx}` files
- ❌ Excludes `*.d.ts` (type definitions)
- ❌ Excludes `*.stories.{ts,tsx}` (Storybook stories)
- ❌ Excludes `__tests__/**` (test files)

See `jest.config.ts` `collectCoverageFrom` for configuration.

## Writing Tests

### Test File Location

Follow these conventions:

```
src/
├── lib/
│   ├── ai/
│   │   ├── errors.ts              # Source file
│   │   └── __tests__/
│   │       └── error-handling.test.ts  # Test file
│   └── utils.ts                   # Source file
│       └── utils.test.ts          # Co-located test
```

**Two patterns**:
1. **`__tests__/` directory**: Group tests in a dedicated folder
2. **Co-located `.test.ts`**: Place test next to source file

### File Naming

- `*.test.ts` or `*.test.tsx` - Test files
- `*.spec.ts` or `*.spec.tsx` - Spec files (alternative)

### Basic Test Structure

```typescript
import { describe, it, expect } from '@jest/globals';
import { functionToTest } from '../module';

describe('functionToTest', () => {
  it('should do something', () => {
    const result = functionToTest('input');
    expect(result).toBe('expected output');
  });

  it('should handle edge cases', () => {
    expect(() => functionToTest(null)).toThrow();
  });
});
```

### Example: Testing a Utility Function

```typescript
// src/lib/utils/format.ts
export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

// src/lib/utils/__tests__/format.test.ts
import { describe, it, expect } from '@jest/globals';
import { formatCurrency } from '../format';

describe('formatCurrency', () => {
  it('should format whole numbers', () => {
    expect(formatCurrency(100)).toBe('$100.00');
  });

  it('should format decimals', () => {
    expect(formatCurrency(99.99)).toBe('$99.99');
  });

  it('should round to 2 decimal places', () => {
    expect(formatCurrency(99.999)).toBe('$100.00');
  });
});
```

### Example: Testing Error Handling

```typescript
// src/lib/ai/__tests__/error-handling.test.ts
import { describe, it, expect } from '@jest/globals';
import { toAiError, AiErrorCode } from '../errors';

describe('toAiError', () => {
  it('should detect OpenAI 429 RateLimitError', () => {
    const mockError = {
      status: 429,
      message: 'Rate limit exceeded',
      code: 'rate_limit_error',
    };

    const aiError = toAiError(mockError);

    expect(aiError.code).toBe(AiErrorCode.RATE_LIMITED);
    expect(aiError.status).toBe(429);
    expect(aiError.retryable).toBe(true);
  });
});
```

## Testing Patterns

### 1. Arrange-Act-Assert (AAA)

Structure tests clearly:

```typescript
it('should calculate total price', () => {
  // Arrange: Set up test data
  const items = [{ price: 10 }, { price: 20 }];

  // Act: Execute the function
  const total = calculateTotal(items);

  // Assert: Verify the result
  expect(total).toBe(30);
});
```

### 2. Test One Thing Per Test

```typescript
// ❌ Bad: Testing multiple things
it('should handle user creation', () => {
  const user = createUser({ name: 'Alice' });
  expect(user.name).toBe('Alice');
  expect(user.id).toBeDefined();
  expect(user.createdAt).toBeInstanceOf(Date);
});

// ✅ Good: Separate tests
describe('createUser', () => {
  it('should set the user name', () => {
    const user = createUser({ name: 'Alice' });
    expect(user.name).toBe('Alice');
  });

  it('should generate a unique ID', () => {
    const user = createUser({ name: 'Alice' });
    expect(user.id).toBeDefined();
  });

  it('should set the creation timestamp', () => {
    const user = createUser({ name: 'Alice' });
    expect(user.createdAt).toBeInstanceOf(Date);
  });
});
```

### 3. Use Descriptive Test Names

```typescript
// ❌ Bad: Vague names
it('works', () => { ... });
it('test case 1', () => { ... });

// ✅ Good: Descriptive names
it('should return empty array when no items match', () => { ... });
it('should throw error when API key is missing', () => { ... });
it('should retry on 429 rate limit error', () => { ... });
```

### 4. Test Edge Cases

```typescript
describe('divide', () => {
  it('should divide positive numbers', () => {
    expect(divide(10, 2)).toBe(5);
  });

  it('should handle negative numbers', () => {
    expect(divide(-10, 2)).toBe(-5);
  });

  it('should throw error on division by zero', () => {
    expect(() => divide(10, 0)).toThrow('Division by zero');
  });

  it('should handle zero dividend', () => {
    expect(divide(0, 5)).toBe(0);
  });
});
```

### 5. Mock External Dependencies

```typescript
import { jest } from '@jest/globals';

// Mock external API
jest.mock('../api/client', () => ({
  fetchData: jest.fn().mockResolvedValue({ data: 'mock data' }),
}));

it('should process fetched data', async () => {
  const result = await processData();
  expect(result).toEqual({ data: 'mock data' });
});
```

## Configuration

### jest.config.ts

```typescript
import type { Config } from "jest";

const config: Config = {
  // Use ts-jest for TypeScript support
  preset: "ts-jest",

  // Test environment (node | jsdom)
  testEnvironment: "node",

  // Test file patterns
  testMatch: [
    "**/__tests__/**/*.+(ts|tsx|js)",
    "**/?(*.)+(spec|test).+(ts|tsx|js)",
  ],

  // Path alias mapping (must match tsconfig.json)
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },

  // Coverage collection
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "!src/**/*.d.ts",
    "!src/**/__tests__/**",
  ],
};

export default config;
```

### Path Aliases

Jest doesn't read `tsconfig.json` by default. Path aliases must be duplicated:

**tsconfig.json**:
```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

**jest.config.ts**:
```typescript
{
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1"
  }
}
```

### Test Environment

Change environment per test file if needed:

```typescript
/**
 * @jest-environment jsdom
 */
import { render } from '@testing-library/react';

it('should render component', () => {
  // This test runs in browser-like environment (jsdom)
  const { getByText } = render(<MyComponent />);
  expect(getByText('Hello')).toBeInTheDocument();
});
```

## Troubleshooting

### TypeScript Errors in Tests

**Issue**: TypeScript can't find `@jest/globals` types

**Solution**: Ensure packages are installed:
```bash
pnpm add -D @jest/globals @types/jest
```

### Path Alias Not Resolving

**Issue**: `Cannot find module '@/lib/utils'`

**Solution**: Check `jest.config.ts` has correct `moduleNameMapper`:
```typescript
moduleNameMapper: {
  "^@/(.*)$": "<rootDir>/src/$1",
}
```

### Tests Timing Out

**Issue**: Tests hang or timeout

**Solution**: Increase timeout or check for unresolved promises:
```typescript
jest.setTimeout(10000); // 10 seconds

// Ensure async tests return promises or use async/await
it('should fetch data', async () => {
  await fetchData(); // Don't forget await!
});
```

### Module Not Mocked

**Issue**: `jest.mock()` not working

**Solution**: Move mock to top of file (before imports):
```typescript
import { jest } from '@jest/globals';

// Mock must be at top level
jest.mock('@/lib/api');

import { functionThatUsesApi } from '@/lib/service';
```

## Best Practices

### ✅ Do

- Write tests alongside code (TDD when possible)
- Test edge cases and error conditions
- Use descriptive test names
- Keep tests simple and focused
- Mock external dependencies
- Run tests before committing (`pnpm test`)
- Check coverage regularly (`pnpm test:coverage`)

### ❌ Don't

- Test implementation details (test behavior, not internals)
- Write tests that depend on execution order
- Use hardcoded sleeps (`setTimeout`) - use proper async/await
- Commit code without running tests
- Ignore failing tests

## Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [ts-jest Documentation](https://kulshekhar.github.io/ts-jest/)
- [Testing Best Practices](https://github.com/goldbergyoni/javascript-testing-best-practices)
- [Jest Matchers](https://jestjs.io/docs/expect) (expect API reference)

## Next Steps

### Future Enhancements

- [ ] Add React Testing Library for component tests
- [ ] Set up CI/CD with test coverage reporting
- [ ] Add E2E tests with Playwright
- [ ] Configure test coverage thresholds
- [ ] Add visual regression testing

### Getting Help

- Check existing tests in `src/lib/ai/__tests__/` for examples
- Review this guide for common patterns
- Ask team members for code review on test PRs
