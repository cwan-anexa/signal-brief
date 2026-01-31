# Middleware Test Coverage

## Overview

Comprehensive test suite for `src/middleware.ts` with 20 tests covering authentication, routing, cookie handling, and error scenarios.

**Test Location:** `src/__tests__/middleware.test.ts`

## Test Coverage Summary

### 1. Protected Path Detection (10 tests)

**Purpose:** Verify that protected and public routes are correctly identified

**Protected Routes Tested:**
- `/feed` - News feed
- `/tracker` - Story tracker
- `/settings` - User settings

**Test Cases:**
- ✅ Each protected path redirects unauthenticated users
- ✅ Subpaths are also protected (e.g., `/feed/123`, `/settings/profile`)
- ✅ Public paths (`/`, `/login`, `/onboarding`, `/api/health`) remain accessible

**Key Learning:**
```typescript
// startsWith() protects both route and subpaths
pathname.startsWith("/feed")
// ✅ Matches: /feed, /feed/123, /feed/story-abc
```

### 2. Authentication Flow (3 tests)

**Purpose:** Verify redirect logic and session refresh behavior

**Test Cases:**
- ✅ Unauthenticated users → redirect to `/login?next=<path>`
- ✅ Authenticated users → access protected routes normally
- ✅ `getUser()` called on EVERY request (even public routes)

**Key Learning:**
```typescript
// Session refresh happens automatically
await supabase.auth.getUser()
// Even if you don't use the user, this refreshes the JWT
```

**Why refresh on public routes?**
- Keeps session alive as user browses
- Prevents unexpected logout during navigation
- Updates cookies before hitting protected routes

### 3. Cookie Handling (3 tests)

**Purpose:** Verify bidirectional cookie sync between request and response

**Test Cases:**
- ✅ Supabase client created with cookie handlers
- ✅ Cookies read from request via `getAll()`
- ✅ Cookies set on both request and response via `setAll()`

**Key Learning:**
```typescript
// Why set on BOTH request and response?
setAll(cookiesToSet) {
  cookiesToSet.forEach(({ name, value, options }) => {
    request.cookies.set(name, value)      // For this middleware
    response.cookies.set(name, value, options) // For client
  })
}
```

**Cookie Flow:**
1. Request arrives with session cookie
2. Middleware reads cookie via `getAll()`
3. `getUser()` validates JWT, may refresh token
4. New token written to request (for middleware) and response (for client)
5. Client receives updated session cookie automatically

### 4. Redirect URL Construction (2 tests)

**Purpose:** Verify `next` parameter preserves intended destination

**Test Cases:**
- ✅ Original path preserved in `next` parameter
- ✅ URL encoding handled correctly

**Examples:**
```
/feed → /login?next=%2Ffeed
/feed/story-123 → /login?next=%2Ffeed%2Fstory-123
/settings/profile → /login?next=%2Fsettings%2Fprofile
```

**Post-Login UX:**
```typescript
// Login callback can read next param
const next = searchParams.get('next') || '/feed'
redirect(next) // Takes user back to intended page
```

### 5. Error Handling (2 tests)

**Purpose:** Verify graceful degradation when errors occur

**Test Cases:**
- ✅ `getUser()` errors (invalid token) → redirect to login
- ✅ Supabase client creation succeeds → processing continues

**Error Scenarios:**
```typescript
// Scenario 1: Invalid/expired token
{ data: { user: null }, error: { message: "Invalid token" } }
// Result: Redirect to login (safe default)

// Scenario 2: Network error
// Result: User treated as unauthenticated, redirect to login
```

## Running Tests

```bash
# Run middleware tests only
pnpm test src/__tests__/middleware.test.ts

# Run all tests
pnpm test

# Run with coverage
pnpm test:coverage
```

## Test Results

```
Test Suites: 1 passed
Tests:       20 passed
Time:        ~0.35s
```

## Mock Strategy

### Why Mock Supabase?
- Edge runtime constraints (can't use real Supabase in tests)
- Deterministic behavior (control user state)
- Fast execution (no network calls)

### What's Mocked?
```typescript
jest.mock("@supabase/ssr");
jest.mock("@/lib/env");

// Mocked Supabase client
{
  auth: {
    getUser: jest.fn().mockResolvedValue({
      data: { user: mockUser },
      error: null
    })
  }
}
```

### Mock Patterns Used

**Pattern 1: Unauthenticated User**
```typescript
mockGetUser.mockResolvedValue({
  data: { user: null },
  error: null
})
```

**Pattern 2: Authenticated User**
```typescript
mockGetUser.mockResolvedValue({
  data: {
    user: {
      id: "user-123",
      email: "test@example.com",
      aud: "authenticated"
    }
  },
  error: null
})
```

**Pattern 3: Error State**
```typescript
mockGetUser.mockResolvedValue({
  data: { user: null },
  error: { message: "Invalid token" }
})
```

## Key Testing Insights

### 1. NextRequest/NextResponse in Tests
```typescript
// Create test request
const request = new NextRequest(
  new URL("http://localhost:3000/feed")
)

// Check redirect response
expect(response.status).toBe(307) // Redirect status
expect(response.headers.get("location")).toContain("/login")
```

### 2. Testing Cookie Behavior
```typescript
// Set request cookie
request.cookies.set("session", "test-token")

// Capture cookie handlers from Supabase client creation
let capturedHandlers: any
mockCreateServerClient.mockImplementation((url, key, options) => {
  capturedHandlers = options.cookies
  return mockClient
})

// Test cookie operations
capturedHandlers.getAll() // Read cookies
capturedHandlers.setAll([...]) // Write cookies
```

### 3. Testing Middleware Behavior Indirectly
```typescript
// isProtectedPath() is not exported
// Test it indirectly by checking middleware behavior

// Protected path + no user = redirect
const response = await middleware(requestToProtectedPath)
expect(response.status).toBe(307)

// Public path + no user = no redirect
const response = await middleware(requestToPublicPath)
expect(response.status).not.toBe(307)
```

## Edge Cases Covered

✅ **Subpath protection** - `/feed/123` protected like `/feed`
✅ **Query parameters** - `next` param properly URL-encoded
✅ **Cookie sync** - Updates propagate to both request and response
✅ **Error states** - Invalid tokens treated as unauthenticated
✅ **Public routes** - Login page accessible without auth (no infinite loop)
✅ **Session refresh** - `getUser()` called even on public routes

## Not Covered (Future Improvements)

⚠️ **Rate limiting** - Not implemented yet
⚠️ **CSRF protection** - Handled by Supabase, not tested here
⚠️ **Concurrent requests** - Edge runtime handles this
⚠️ **Token expiry edge cases** - Supabase handles refresh automatically

## Integration Testing

These are **unit tests** with mocked Supabase. For full integration testing:

1. **Manual Testing** - See `docs/middleware-verification.md`
2. **E2E Testing** (future) - Use Playwright/Cypress with real Supabase
3. **Staging Environment** - Test with real user sessions

## References

- Test file: `src/__tests__/middleware.test.ts`
- Implementation: `src/middleware.ts`
- Verification guide: `docs/middleware-verification.md`
- Supabase SSR: https://supabase.com/docs/guides/auth/server-side/creating-a-client
