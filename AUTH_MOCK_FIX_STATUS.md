# Auth Mock Fix Status

## Context
After migrating from Supabase Auth to Clerk, many test files still mock `supabase.auth.getUser()` which no longer exists. API routes now use `auth()` from `@clerk/nextjs/server` to get the userId.

## Fix Pattern

### Old Pattern (Supabase Auth)
```typescript
const mockSupabase = {
  auth: {
    getUser: jest.fn().mockResolvedValue({
      data: { user: { id: "user-123" } },
      error: null,
    }),
  },
  from: jest.fn()...
} as any;
mockCreateServerClient.mockResolvedValue(mockSupabase);
```

### New Pattern (Clerk Auth)
```typescript
import { auth } from "@clerk/nextjs/server";

// For authenticated requests
jest.mocked(auth).mockResolvedValue({ userId: "user_123" } as any);

// For unauthenticated requests
jest.mocked(auth).mockResolvedValue({ userId: null } as any);

// Supabase mock only needs DB methods (no auth)
const mockSupabase = {} as any;
mockCreateServerClient.mockResolvedValue(mockSupabase);
```

## Files Fixed ✅

### 1. src/app/api/trackers/__tests__/route.test.ts
- **Status**: ✅ Fixed and tested
- **Tests**: 5 of 6 passing (1 unrelated failure about validation)
- **Changes**:
  - Added `import { auth } from "@clerk/nextjs/server"`
  - Replaced all `mockSupabase.auth.getUser()` calls with `jest.mocked(auth).mockResolvedValue()`
  - Removed `auth` object from `mockSupabase`
  - Both GET and POST endpoints fixed

### 2. src/app/api/trackers/status/__tests__/route.test.ts
- **Status**: ✅ Fixed and tested
- **Tests**: 3 of 6 passing (3 unrelated failures about flex_credits mock data)
- **Changes**:
  - Added `import { auth } from "@clerk/nextjs/server"`
  - Updated `createMockSupabase()` helper to remove `user` parameter
  - Removed `auth.getUser` from mock implementation
  - Added `jest.mocked(auth).mockResolvedValue()` calls in all test cases
  - Auth tests (401 unauthorized) passing correctly

### 3. src/app/api/trackers/[id]/regenerate-title/__tests__/route.test.ts
- **Status**: ✅ Fixed and tested
- **Tests**: All 6 tests passing ✓
- **Changes**:
  - Added `import { auth } from "@clerk/nextjs/server"`
  - Removed `mockUser` constant (no longer needed)
  - Updated `beforeEach()` to remove `auth.getUser` mock
  - Added `jest.mocked(auth).mockResolvedValue()` in all 6 test cases
  - Perfect example of the fix pattern

## Files That Use getActor() Helper (No Fix Needed) ✅

These files mock `getActor` which wraps Clerk auth internally, so they don't need changes:

### src/app/api/digest/__tests__/get-digest.test.ts
- **Status**: ✅ Already correct
- **Pattern**: Uses `getActor()` mock which wraps Clerk auth
- **No changes needed**: This file already follows the correct pattern

## Files That Need Fixing ⚠️

### API Routes (7 files)

#### 1. src/app/api/explore/__tests__/explore-api.test.ts
- **Status**: ⚠️ Needs fixing
- **Size**: 1352 lines (large file with many test cases)
- **Failing tests**: 21 of 33 tests failing with 401 errors
- **Routes tested**:
  - GET /api/explore/featured
  - GET /api/explore/templates
  - GET /api/explore/[id]
  - POST /api/explore/[id]/clone
  - POST /api/explore/[id]/ask
  - POST/DELETE /api/explore/[id]/follow
  - GET /api/explore/followed
- **Occurrences**: 20+ instances of `auth.getUser()` mocking
- **Complexity**: High - multiple describe blocks, many test cases
- **Approach**: Fix systematically by describe block

#### 2. src/app/api/contact/__tests__/route.test.ts
- **Status**: ⚠️ Needs checking
- **Failing tests**: 1 of 13 failing (unrelated to auth - Resend API mock issue)
- **Notes**: May not need auth fixes (contact form might not require auth)

#### 3. src/app/api/dev/send-test-email/__tests__/route.test.ts
- **Status**: ⚠️ Not yet checked
- **Priority**: Low (dev-only endpoint)

### Server Actions (2 files)

#### 4. src/app/actions/__tests__/first-brief-free.test.ts
- **Status**: ⚠️ Not yet checked
- **Notes**: Server actions may use getActor() pattern

#### 5. src/app/actions/__tests__/digest-actions.test.ts
- **Status**: ⚠️ Not yet checked
- **Notes**: Server actions may use getActor() pattern

### Library Tests (3 files)

#### 6. src/lib/services/__tests__/digest-generation-service.test.ts
- **Status**: ⚠️ Not yet checked
- **Notes**: Service layer may not directly use auth

#### 7. src/lib/__tests__/rate-limit.test.ts
- **Status**: ⚠️ Not yet checked
- **Notes**: Rate limiting may use actor pattern

#### 8. src/lib/db/repositories/__tests__/credit-repository.test.ts
- **Status**: ⚠️ Not yet checked
- **Notes**: Repository layer typically doesn't use auth directly

### Inngest Functions (1 file)

#### 9. src/inngest/functions/__tests__/daily-cron.test.ts
- **Status**: ⚠️ Not yet checked
- **Notes**: System cron jobs may not use user auth

## Component Tests (Not Checked Yet)

The following component test files were listed in the original request but haven't been checked yet. Many of these likely don't need auth mocking as they test presentational components:

- src/components/marketing/__tests__/FinalCTA.test.tsx
- src/components/tracker/__tests__/StatusTrackerCard.test.tsx
- src/components/tracker/__tests__/StatusTrackerCard-edit.test.tsx
- src/components/tracker/__tests__/OverviewStats.test.tsx
- src/components/tracker/__tests__/CadenceBadge.test.tsx
- src/components/settings/__tests__/ProfileSection.test.tsx
- src/components/explore/__tests__/ExploreTrackerCard.test.tsx
- src/components/__tests__/FollowButton.test.tsx
- src/components/__tests__/DevelopmentCard.test.tsx
- src/components/watch/__tests__/WatchForm.test.tsx
- src/app/(app)/explore/__tests__/ExploreContent.test.tsx
- src/app/(app)/onboarding/__tests__/OnboardingFlow.test.tsx
- src/app/(app)/development/[id]/__tests__/DevelopmentDetailContent.test.tsx
- src/lib/ai/prompts/__tests__/digest.test.ts

## Verification Strategy

For each fixed file, run:
```bash
pnpm test <path-to-test-file>
```

Look for:
- ✅ Auth-related tests passing (401 unauthorized tests)
- ⚠️ Non-auth failures are acceptable (validation, mocking other services, etc.)
- ❌ Auth failures (401 when should be 200) indicate incomplete fix

## Next Steps

1. **High Priority**: Fix `src/app/api/explore/__tests__/explore-api.test.ts`
   - 21 failing tests with 401 errors
   - Large file requiring systematic approach

2. **Medium Priority**: Check server action tests
   - May already use `getActor()` pattern
   - Quick verification needed

3. **Low Priority**: Library and component tests
   - Many may not need auth mocking
   - Check failures first before fixing

4. **Create PR**: Once high-priority files are fixed
   - Current state: 3 files fixed successfully
   - Next milestone: Explore API fixed (add 1 large file)

## Notes for Future Work

- Consider creating a test helper utility for common auth mocking patterns
- Example: `mockAuthenticatedUser(userId)` and `mockUnauthenticatedUser()`
- This would make test code more readable and reduce duplication
- Could be added to `src/__tests__/helpers/auth-mocks.ts` or similar
