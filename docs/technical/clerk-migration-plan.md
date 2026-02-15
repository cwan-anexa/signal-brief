# Engineering Plan: Migrate from Supabase Auth to Clerk as Third-Party Auth Provider

## Context

**Why this change is being made:**
The application currently uses Supabase Auth for authentication (email/password + Google OAuth). However, Clerk offers native bot protection with CAPTCHA/Cloudflare Turnstile, which is critical for preventing bot sign-ups in a SaaS application. By migrating to Clerk as a third-party auth provider within Supabase, we gain:

1. **Native bot protection** - Clerk's Smart CAPTCHA (Cloudflare-based) shows interactive challenges only when bot traffic is suspected
2. **Better UX** - Clerk's pre-built, customizable UI components for sign-up/sign-in flows
3. **All major OAuth providers** - Clerk supports Google, Facebook, Microsoft, Apple, LinkedIn, GitHub, and more (configured in Clerk Dashboard)
4. **Enhanced security** - Third-party auth integration eliminates JWT secret sharing (more secure than deprecated JWT template approach)
5. **Maintained data access control** - Supabase RLS policies continue to enforce data access using Clerk user IDs

**IMPORTANT:** The database will be wiped as part of this migration, so there is NO need to migrate existing users or preserve existing data. This is a clean-slate integration.

**Integration Architecture (New 2026 Pattern):**
```
Clerk (Auth Provider)
  ↓ generates session tokens with 'authenticated' role
Supabase (Third-Party Auth Provider)
  ↓ validates Clerk tokens via auth.jwt()
RLS Policies
  ↓ enforce data access using Clerk user ID from sub claim
Database
```

**What prompted this:**
User explicitly requested Clerk integration for native CAPTCHA support to combat bot sign-ups.

**Intended outcome:**
- Clerk handles all authentication (sign-up, sign-in, CAPTCHA, session management)
- Existing users can be migrated to Clerk (or use dual auth temporarily)
- All existing Supabase database queries, RLS policies, and business logic continue to work with minimal changes
- No JWT secrets shared between providers (follows new secure integration pattern)

---

## 1. Implementation Overview

**Summary:**
Migrate authentication from Supabase Auth to Clerk while maintaining Supabase for database and RLS. Clerk becomes the sole authentication provider, and Supabase validates Clerk session tokens as a third-party auth provider.

**Key Technical Challenges:**
1. **User ID format change**: Supabase uses UUIDs (`auth.users.id`), Clerk uses string IDs (e.g., `user_2abc123xyz`)
2. **Session token management**: Replace Supabase session cookies with Clerk session tokens
3. **RLS policy updates**: Update all RLS policies from `auth.uid()` to `auth.jwt()->>'sub'`
4. **Schema design**: Design database schema from scratch to use Clerk user IDs (TEXT, not UUID)
5. **Anonymous sessions**: Maintain anonymous session tracking for unauthenticated users

**Dependencies on Existing Systems:**
- Supabase database (continues to be used for data storage)
- Profiles table (user_id column needs schema change)
- All RLS policies (need to be rewritten)
- Actor pattern (`getActor()` needs adaptation)
- Repository pattern (no changes needed - abstraction holds)

**New Capabilities Required:**
- Clerk account and API keys
- Clerk SDK for Next.js (`@clerk/nextjs`)
- Supabase third-party auth provider configuration
- Clerk webhook handler for user sync
- User migration script (Supabase Auth → Clerk)

---

## 2. Architecture & Data Model

### Database Changes

#### New Schema (Clean Slate)

**Since the database is being wiped, we'll create a fresh schema with Clerk user IDs from the start.**

**profiles table** - Use Clerk user IDs directly (no UUID column):

```sql
-- Migration: 20260216000000_create_schema_for_clerk.sql

create table profiles (
  id uuid primary key default gen_random_uuid(),
  user_id text not null unique, -- Clerk user ID (e.g., 'user_2abc123xyz')

  -- Subscription tier
  subscription_tier text not null default 'free',
  constraint check_subscription_tier check (subscription_tier in ('free', 'starter', 'pro', 'business')),

  -- Stripe integration
  stripe_customer_id varchar(255),
  stripe_subscription_id varchar(255),

  -- Flex Credits
  flex_credits_remaining integer default 40,
  flex_credits_monthly_allowance integer default 0,
  credits_reset_date timestamptz,

  -- Automation Slots
  daily_slots integer default 0,
  weekly_slots integer default 0,

  -- Email preferences
  email_delivery_enabled boolean not null default true,
  email_send_time varchar(5) default '07:00',
  last_daily_email_sent_date date default null,

  -- Settings
  history_retention_days integer default 14,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index idx_profiles_user_id on profiles(user_id);
create index idx_profiles_subscription_tier on profiles(subscription_tier) where subscription_tier != 'free';
create index idx_profiles_stripe_customer on profiles(stripe_customer_id) where stripe_customer_id is not null;
```

**trackers table** - Use Clerk user IDs directly:

```sql
create table trackers (
  id uuid primary key default gen_random_uuid(),
  owner_user_id text not null, -- Clerk user ID

  title text not null,
  description text not null,
  template_type text not null,
  settings jsonb default '{}',
  is_active boolean default true,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_trackers_owner_user_id on trackers(owner_user_id);
create index idx_trackers_active on trackers(is_active) where is_active = true;
```

**All tables with user_id columns:**
- `user_tracker_subscriptions` - `user_id text not null`
- `credit_transactions` - `user_id text not null`
- `automation_slots` - `user_id text not null`

**No migration or backfill needed** - fresh schema uses Clerk IDs from day 1.

**Performance Impact:**
- TEXT vs UUID comparison: Negligible difference in indexed lookups
- Migration adds indexes on all new Clerk ID columns - maintains O(log n) performance
- No N+1 query risks introduced

#### RLS Policy Changes

**All RLS policies use `auth.jwt()->>'sub'` to match Clerk user IDs from the start.**

**Pattern (Clerk via third-party auth):**
```sql
create policy "Users can view their own trackers"
on trackers for select
to authenticated
using ((auth.jwt()->>'sub') = owner_user_id);

create policy "Users can insert their own trackers"
on trackers for insert
to authenticated
with check ((auth.jwt()->>'sub') = owner_user_id);
```

**Tables requiring RLS updates:**
- `profiles` (3 policies)
- `trackers` (4 policies: select, insert, update, delete)
- `user_tracker_subscriptions` (2 policies)
- `digests` (handled via tracker ownership - indirect)
- `credit_transactions` (2 policies)
- `automation_slots` (2 policies)

**All RLS policies created in:** `20260216000000_create_schema_for_clerk.sql` (single migration file)

### API Changes

#### Modified Supabase Client Initialization

**Current (`src/lib/supabase/server.ts`):**
```typescript
export async function createServerClient() {
  const cookieStore = await cookies();
  return createClient<Database>(supabaseUrl, supabaseKey, {
    cookies: { getAll, setAll }
  });
}
```

**New (with Clerk token injection):**
```typescript
import { auth } from '@clerk/nextjs/server';

export async function createServerClient() {
  return createClient<Database>(supabaseUrl, supabaseKey, {
    global: {
      headers: {
        Authorization: `Bearer ${await (await auth()).getToken()}`
      }
    }
  });
}
```

**Client-side pattern:**
```typescript
// src/lib/supabase/client.ts
import { useAuth } from '@clerk/nextjs';

export function useSupabaseClient() {
  const { getToken } = useAuth();

  return createClient(supabaseUrl, supabaseKey, {
    global: {
      headers: async () => ({
        Authorization: `Bearer ${await getToken()}`
      })
    }
  });
}
```

#### New API Endpoints

**Clerk webhook handler** - `src/app/api/webhooks/clerk/route.ts`:
```typescript
POST /api/webhooks/clerk
- Handles user.created, user.updated, user.deleted events
- Syncs Clerk users to profiles table
- Creates profile on user.created
- Updates profile on user.updated
- Soft-deletes profile on user.deleted
```

**User migration endpoint** - `src/app/api/admin/migrate-user/route.ts`:
```typescript
POST /api/admin/migrate-user
- Migrates existing Supabase Auth user to Clerk
- Creates Clerk user with same email
- Links Clerk user ID to existing profile
- Protected by admin-only access
```

#### Reused Endpoints

All existing API endpoints continue to work with modified actor detection:
- `GET /api/trackers` - Uses Clerk user ID from `getActor()`
- `POST /api/trackers` - Uses Clerk user ID for ownership
- `GET /api/digest/[id]` - RLS automatically enforces Clerk-based access
- All other authenticated endpoints - No changes needed (abstraction via actor pattern)

### Component Hierarchy

#### Replaced Auth Components

**OLD (Supabase Auth):**
- `src/app/login/page.tsx` - Custom login form
- `src/app/signup/page.tsx` - Custom signup form
- `src/app/auth/callback/route.tsx` - OAuth callback handler

**NEW (Clerk):**
- `src/app/sign-in/[[...sign-in]]/page.tsx` - Clerk SignIn component
- `src/app/sign-up/[[...sign-up]]/page.tsx` - Clerk SignUp component
- `src/app/sso-callback/page.tsx` - Clerk OAuth callback (built-in)

#### Modified Components

**Root layout** - `src/app/layout.tsx`:
```tsx
import { ClerkProvider } from '@clerk/nextjs';

export default function RootLayout({ children }) {
  return (
    <ClerkProvider>
      <html>
        <body>{children}</body>
      </html>
    </ClerkProvider>
  );
}
```

**Protected routes** - Wrap with Clerk auth check:
```tsx
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';

export default async function ProtectedPage() {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  // Render protected content
}
```

#### Reused Components

**shadcn/ui components:**
- All existing UI components (buttons, cards, dialogs) - No changes
- Styling via Tailwind - No changes

**Business logic components:**
- Tracker components - No changes (use actor pattern)
- Digest display - No changes
- Share functionality - No changes

### State Management

**Client State:**
- Clerk session state: Managed by `@clerk/nextjs` via `useAuth()` hook
- Anonymous sessions: Keep existing `anon_session` cookie for non-logged-in users
- No changes to localStorage-based preferences

**Server State:**
- Database queries: Use Clerk-authenticated Supabase client
- Session validation: Handled automatically by Clerk middleware
- No changes to caching strategy (still cache-first for digests)

**Caching Strategy:**
- Digest caching: No changes (cached by tracker_id + run_date)
- Session caching: Clerk handles automatically (JWT validation)
- Rate limiting: Continue using Upstash Redis with Clerk user IDs

### Repository & Actor Pattern Compliance

#### Actor Pattern Updates

**Current (`src/lib/auth/get-user.ts`):**
```typescript
export async function getActor(): Promise<Actor> {
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();

  if (data.user) {
    return { actorType: "user", userId: data.user.id };
  }

  const anonId = await getAnonSessionId();
  return { actorType: "anon", anonId };
}
```

**NEW (with Clerk):**
```typescript
import { auth } from '@clerk/nextjs/server';

export async function getActor(): Promise<Actor> {
  const { userId } = await auth();

  if (userId) {
    return { actorType: "user", userId }; // userId is Clerk ID
  }

  const anonId = await getAnonSessionId();
  return { actorType: "anon", anonId };
}
```

**Actor type definition** - No changes needed:
```typescript
// Remains the same - abstraction holds
export type Actor = UserActor | AnonActor;
export interface UserActor {
  actorType: "user";
  userId: string; // Now Clerk ID instead of Supabase UUID
}
```

#### Repository Pattern - No Changes

All repository methods continue to work unchanged because they accept `userId` as a string parameter:

```typescript
// src/lib/db/repositories/tracker-repository.ts
export async function findByUserId(userId: string) {
  // Now userId is Clerk ID - no code changes needed
  return supabase
    .from('trackers')
    .select('*')
    .eq('clerk_owner_user_id', userId); // Column name changes, logic doesn't
}
```

**Key benefit:** Repository pattern abstraction prevents business logic from being tightly coupled to auth provider.

---

## 3. Code Reuse Analysis

### Existing Patterns to Reuse

**✅ Actor pattern (`src/lib/auth/get-user.ts`):**
- Keep discriminated union `Actor` type
- Keep `getActor()` function signature
- Only replace Supabase Auth call with Clerk `auth()` call
- All consuming code (route handlers, services) requires NO changes

**✅ Repository pattern (`src/lib/db/repositories/*.ts`):**
- All repository methods accept `userId: string` - already provider-agnostic
- No changes needed to repository interfaces or implementations
- Only column names change (e.g., `owner_user_id` → `clerk_owner_user_id`)

**✅ Anonymous session management (`src/lib/auth/anonymous.ts`):**
- Keep entire implementation unchanged
- Anonymous sessions independent of auth provider
- Continue using `anon_session` cookie

**✅ API envelope pattern (`src/lib/api-response.ts`):**
- Keep discriminated unions for success/error responses
- Keep error codes (UNAUTHORIZED, RATE_LIMITED, etc.)
- Keep `generateRequestId()` for tracing

**✅ Middleware patterns:**
- Keep route protection logic
- Only replace Supabase session check with Clerk session check

### Existing Components to Reuse

**shadcn/ui components (all reused):**
- `Button`, `Card`, `Dialog`, `Input`, `Badge`, `Skeleton` - No changes
- Clerk provides its own components for sign-in/sign-up (optional)
- Can style Clerk components with Tailwind to match existing design

**Business logic components (all reused):**
- Tracker management components
- Digest display components
- Share functionality
- Settings pages

### What's Net-New

**Auth UI Components:**
- Clerk provides pre-built `<SignIn />` and `<SignUp />` components
- Alternative: Build custom UI using Clerk's headless APIs
- Recommendation: Use Clerk components initially for faster integration

**Webhook Handler:**
- New `POST /api/webhooks/clerk` endpoint to sync user data
- Handles `user.created`, `user.updated`, `user.deleted` events
- Creates/updates profiles table entries

**Migration Script:**
- One-time script to migrate existing Supabase Auth users to Clerk
- Can be manual or automated via admin API endpoint

**Middleware Updates:**
- Replace Supabase session middleware with Clerk middleware
- Use `authMiddleware` from `@clerk/nextjs/server`

### Justification for New Code

**Why new webhook handler?**
- Clerk doesn't auto-sync user data to Supabase (by design)
- Need to maintain profiles table for tier system, credits, settings
- Webhook is the recommended pattern per Clerk docs

**Why new Clerk components instead of existing login/signup pages?**
- Clerk provides bot protection (CAPTCHA) out of the box
- Clerk components handle OAuth flows, MFA, password reset automatically
- Reduces maintenance burden (no need to build/test auth flows)

**Why migration script?**
- Existing users in Supabase Auth can't automatically become Clerk users
- Need controlled migration to preserve user data and prevent duplicates
- Script can run in background or on-demand per user

---

## 4. Database Performance Assessment

### New Queries

**User lookup by Clerk ID:**
```sql
select * from profiles where clerk_user_id = 'user_2abc123xyz';
```
- **Complexity:** O(log n) via unique index
- **Index:** `idx_profiles_clerk_user_id`

**Tracker ownership check:**
```sql
select * from trackers where clerk_owner_user_id = 'user_2abc123xyz';
```
- **Complexity:** O(log n) via index
- **Index:** `idx_trackers_clerk_owner`

### Query Complexity

**No changes to existing query patterns:**
- Digest fetching: Still O(1) lookup by (tracker_id, run_date)
- Tracker listing: Still O(n) scan with user filter via index
- Subscription checks: Still O(log n) via composite index

**RLS policy execution:**
- Current: `auth.uid() = owner_user_id` → UUID comparison
- New: `auth.jwt()->>'sub' = clerk_owner_user_id` → TEXT comparison
- Performance: Negligible difference (both indexed, both O(1) comparison)

### Index Requirements

**New indexes needed:**
```sql
create unique index idx_profiles_clerk_user_id on profiles(clerk_user_id);
create index idx_trackers_clerk_owner on trackers(clerk_owner_user_id);
create index idx_user_tracker_subscriptions_clerk_user on user_tracker_subscriptions(clerk_user_id);
create index idx_credit_transactions_clerk_user on credit_transactions(clerk_user_id);
```

**All indexes are B-tree (default) - optimal for equality lookups.**

### N+1 Query Risks

**None introduced:**
- Actor detection: Single call to `auth()` per request (same as before)
- Profile lookup: Same pattern as before (1 query per user)
- Tracker ownership: RLS handles automatically (no additional queries)

### Schema Optimization Opportunities

**Transition period (dual columns):**
- Keep both `user_id` (UUID) and `clerk_user_id` (TEXT) during migration
- Allows gradual migration without downtime
- Once complete, drop `user_id` column to reduce storage

**No denormalization needed:**
- Clerk user ID stored in profiles table (single source of truth)
- All other tables reference via foreign key pattern
- No redundant user data storage

### Cost Estimate

**Database Load Impact: LOW**

**Reasoning:**
- Same number of queries as before
- Same query patterns (index lookups)
- TEXT comparison vs UUID comparison: negligible difference
- New indexes add minimal storage overhead (~10-20% increase on affected tables)
- No additional joins or aggregations introduced

**Migration impact:**
- One-time bulk update to backfill Clerk IDs: Moderate (can be batched)
- RLS policy updates: Zero runtime impact (policy evaluation unchanged)

---

## 5. Workstream Breakdown

**Dependency Graph:**
```
[T1, T2, T3] → T4 → T5 → [T6, T7] → [T8, T9] → T10
```

**Parallel Execution:**
- T1-T3: Independent setup tasks (can run in parallel)
- T6-T7: Implementation (can run in parallel after T5)
- T8-T9: Testing and UI (can run in parallel after T6-T7)

---

### Task T1: Clerk Setup and Configuration

**Title:** Set up Clerk account and configure third-party auth provider

**Description:**
1. Create Clerk account and application
2. Configure Clerk domain (e.g., `yourapp.clerk.accounts.dev`)
3. Enable bot protection (Smart CAPTCHA) in Clerk dashboard
4. Enable Google OAuth provider in Clerk
5. Configure Clerk as third-party auth provider in Supabase:
   - Go to Supabase Dashboard → Authentication → Sign In / Up
   - Add provider → Select "Clerk"
   - Enter Clerk domain
6. Add environment variables to `.env.local`:
   ```
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
   CLERK_SECRET_KEY=sk_test_xxx
   NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
   NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
   ```

**Dependencies:** None

**Estimated Complexity:** Small

**Files:**
- `.env.local` (update)
- `supabase/config.toml` (update for local dev)

**Verification:**
- Clerk dashboard shows application created
- Supabase dashboard shows Clerk listed as third-party provider
- Environment variables set correctly

---

### Task T2: Install Clerk SDK and Update Dependencies

**Title:** Install @clerk/nextjs and update package.json

**Description:**
1. Install Clerk Next.js SDK:
   ```bash
   pnpm add @clerk/nextjs
   ```
2. Update TypeScript types if needed
3. Verify no dependency conflicts

**Dependencies:** None

**Estimated Complexity:** Small

**Files:**
- `package.json` (updated via install)
- `pnpm-lock.yaml` (updated via install)

**Verification:**
- `pnpm install` completes without errors
- `@clerk/nextjs` appears in `package.json` dependencies
- TypeScript compilation succeeds

---

### Task T3: Update Root Layout with ClerkProvider

**Title:** Wrap app with ClerkProvider in root layout

**Description:**
1. Update `src/app/layout.tsx` to wrap children with `<ClerkProvider>`
2. Add Clerk middleware to `middleware.ts`:
   ```typescript
   import { clerkMiddleware } from '@clerk/nextjs/server';
   export default clerkMiddleware();
   export const config = {
     matcher: [
       '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
       '/(api|trpc)(.*)',
     ],
   };
   ```

**Dependencies:** T2 (Clerk SDK installed)

**Estimated Complexity:** Small

**Files:**
- `src/app/layout.tsx` (modify)
- `middleware.ts` (create or modify)

**Verification:**
- App runs without errors
- Clerk session available in components via `useAuth()`
- Middleware runs on all routes

---

### Task T4: Database Schema - Create Fresh Schema with Clerk User IDs

**Title:** Wipe database and create new schema using Clerk user IDs from the start

**Description:**
1. **Wipe existing database:**
   ```bash
   pnpm supabase db reset
   ```
2. Create migration file: `supabase/migrations/20260216000000_create_schema_for_clerk.sql`
3. Create all tables with `user_id text` (Clerk ID format):
   - `profiles` - user_id TEXT NOT NULL UNIQUE
   - `trackers` - owner_user_id TEXT NOT NULL
   - `user_tracker_subscriptions` - user_id TEXT NOT NULL
   - `credit_transactions` - user_id TEXT NOT NULL
   - `automation_slots` - user_id TEXT NOT NULL
   - `curated_trackers` - no user_id (global)
   - `digests` - no direct user_id (via tracker relationship)
4. Create RLS policies using `auth.jwt()->>'sub'`:
   - `profiles`: SELECT, INSERT, UPDATE for own profile
   - `trackers`: SELECT, INSERT, UPDATE, DELETE for own trackers
   - `user_tracker_subscriptions`: SELECT, INSERT, DELETE for own subscriptions
   - `credit_transactions`: SELECT for own transactions
   - `automation_slots`: SELECT, UPDATE for own slots
5. Create indexes for all user_id columns
6. Add comments documenting Clerk integration

**Dependencies:** T1 (Clerk configured)

**Estimated Complexity:** Medium

**Files:**
- `supabase/migrations/20260216000000_create_schema_for_clerk.sql` (create - single comprehensive migration)
- All old migrations (delete or archive)

**Verification:**
- Run migration: `pnpm supabase db reset`
- Verify schema: `\d+ profiles` shows user_id TEXT
- Verify RLS: `select * from pg_policies;`
- Test with mock Clerk token (create test JWT)
- Verify indexes exist on all user_id columns

---

### Task T5: Update Supabase Client Factory with Clerk Token Injection

**Title:** Modify createServerClient to inject Clerk session tokens

**Description:**
1. Update `src/lib/supabase/server.ts`:
   - Import `auth` from `@clerk/nextjs/server`
   - Modify `createServerClient()` to use Clerk token via `accessToken` callback
   - Keep `createServiceRoleClient()` unchanged (admin access)
2. Create client-side version: `src/lib/supabase/client.ts`
   - Use `useAuth()` hook from Clerk
   - Provide `accessToken` callback for client queries

**Dependencies:** T3 (ClerkProvider available), T4 (RLS created)

**Estimated Complexity:** Medium

**Files:**
- `src/lib/supabase/server.ts` (modify)
- `src/lib/supabase/client.ts` (create)

**Verification:**
- TypeScript compilation succeeds
- Test server query with authenticated Clerk user
- Test client query with `useAuth()` hook
- RLS correctly enforces access

---

### Task T6: Update Actor Pattern for Clerk

**Title:** Modify getActor() to use Clerk auth() instead of Supabase getUser()

**Description:**
1. Update `src/lib/auth/get-user.ts`:
   - Replace `createServerClient()` call with `auth()` from Clerk
   - Use `userId` from Clerk (already a string, matches Actor interface)
   - Keep anonymous session fallback unchanged
2. Update unit tests: `src/lib/auth/__tests__/get-user.test.ts`
   - Mock `auth()` instead of Supabase client
   - Verify actor types still work correctly

**Dependencies:** T5 (Clerk client available)

**Estimated Complexity:** Small

**Files:**
- `src/lib/auth/get-user.ts` (modify)
- `src/lib/auth/__tests__/get-user.test.ts` (modify)

**Verification:**
- Unit tests pass
- `getActor()` returns Clerk user ID for authenticated users
- Anonymous sessions still work

---

### Task T7: Create Clerk Webhook Handler for User Sync

**Title:** Implement webhook endpoint to sync Clerk users to profiles table

**Description:**
1. Create `src/app/api/webhooks/clerk/route.ts`
2. Implement `POST` handler:
   - Verify webhook signature using Clerk webhook secret
   - Handle `user.created` event:
     - Create profile with default free tier settings
     - Set `clerk_user_id` from event data
   - Handle `user.updated` event:
     - Update profile email/metadata if changed
   - Handle `user.deleted` event:
     - Soft-delete or mark profile inactive
3. Use `createServiceRoleClient()` for admin access (bypasses RLS)
4. Add webhook secret to `.env.local`: `CLERK_WEBHOOK_SECRET=whsec_xxx`
5. Configure webhook in Clerk dashboard:
   - URL: `https://yourapp.com/api/webhooks/clerk`
   - Events: `user.created`, `user.updated`, `user.deleted`

**Dependencies:** T5 (Service role client available)

**Estimated Complexity:** Medium

**Files:**
- `src/app/api/webhooks/clerk/route.ts` (create)
- `src/app/api/webhooks/clerk/__tests__/route.test.ts` (create)
- `.env.local` (add CLERK_WEBHOOK_SECRET)

**Verification:**
- Webhook signature verification works
- Create user in Clerk → profile created in DB
- Update user in Clerk → profile updated in DB
- Delete user in Clerk → profile marked inactive
- Unit tests pass

---

### Task T8: Replace Auth UI Components with Clerk

**Title:** Replace custom login/signup pages with Clerk components

**Description:**
1. Create `src/app/sign-in/[[...sign-in]]/page.tsx`:
   ```tsx
   import { SignIn } from '@clerk/nextjs';
   export default function SignInPage() {
     return <SignIn />;
   }
   ```
2. Create `src/app/sign-up/[[...sign-up]]/page.tsx`:
   ```tsx
   import { SignUp } from '@clerk/nextjs';
   export default function SignUpPage() {
     return <SignUp />;
   }
   ```
3. Delete old auth pages:
   - `src/app/login/` (entire directory)
   - `src/app/signup/` (entire directory)
   - `src/app/auth/callback/` (Clerk handles OAuth callback)
   - `src/app/api/auth/signup/route.ts` (replaced by Clerk)
   - `src/app/api/auth/signout/route.ts` (replaced by Clerk)
4. Update navigation links to point to `/sign-in` and `/sign-up`
5. Style Clerk components to match existing design (via Clerk appearance prop)

**Dependencies:** T3 (ClerkProvider available)

**Estimated Complexity:** Medium

**Files:**
- `src/app/sign-in/[[...sign-in]]/page.tsx` (create)
- `src/app/sign-up/[[...sign-up]]/page.tsx` (create)
- `src/app/login/` (delete)
- `src/app/signup/` (delete)
- `src/app/auth/callback/` (delete)
- `src/app/api/auth/signup/route.ts` (delete)
- `src/app/api/auth/signout/route.ts` (delete)
- Navigation components (modify links)

**Verification:**
- Visit `/sign-in` → Clerk sign-in UI loads
- Sign in with Google OAuth works
- Sign up with email/password works
- Bot protection (CAPTCHA) appears when suspected
- Redirect to `/trackers` after successful login

---

### Task T9: Update E2E Tests for Clerk

**Title:** Modify E2E test fixtures to use Clerk auth instead of Supabase

**Description:**
1. Update `e2e/fixtures/index.ts`:
   - Replace Supabase `auth.signUp()` with Clerk user creation
   - Use Clerk test tokens for authenticated user fixture
2. Update `e2e/helpers/auth.ts`:
   - Replace Supabase session creation with Clerk session
   - Update cleanup logic to delete Clerk test users
3. Update affected test files:
   - `e2e/auth.spec.ts` - Test Clerk sign-in/sign-up flows
   - `e2e/trackers.spec.ts` - Verify authenticated requests work
   - `e2e/stripe-integration.spec.ts` - Ensure webhook flow works with Clerk users
4. Add new test: `e2e/clerk-webhook.spec.ts`
   - Test webhook handler receives events
   - Verify profile created on user.created

**Dependencies:** T7 (Webhook handler exists), T8 (Clerk UI components exist)

**Estimated Complexity:** Large

**Files:**
- `e2e/fixtures/index.ts` (modify)
- `e2e/helpers/auth.ts` (modify)
- `e2e/auth.spec.ts` (modify)
- `e2e/trackers.spec.ts` (modify)
- `e2e/stripe-integration.spec.ts` (modify)
- `e2e/clerk-webhook.spec.ts` (create)

**Verification:**
- `pnpm test:e2e` passes all tests
- Authenticated user fixture creates Clerk user
- Cleanup deletes Clerk test users
- Webhook tests verify profile creation

---

### Task T10: Update Documentation and Remove Deprecated Code

**Title:** Clean up deprecated Supabase Auth code and update docs

**Description:**
1. Update `CLAUDE.md`:
   - Replace "Supabase Auth" sections with "Clerk Auth"
   - Update authentication flow description
   - Document Clerk webhook handler
2. Update `docs/technical/tdd/.claude-tdd-reference.md`:
   - Update auth section to reflect Clerk integration
   - Document RLS pattern with `auth.jwt()->>'sub'`
3. Create migration guide: `docs/technical/CLERK_INTEGRATION.md`
   - Document integration architecture
   - Explain third-party auth provider pattern
   - Troubleshooting guide
4. Remove deprecated auth utilities (if any remain)
5. Update README with Clerk setup instructions

**Dependencies:** T9 (E2E tests updated)

**Estimated Complexity:** Small

**Files:**
- `CLAUDE.md` (modify)
- `docs/technical/tdd/.claude-tdd-reference.md` (modify)
- `docs/technical/CLERK_INTEGRATION.md` (create)
- `README.md` (modify)

**Verification:**
- Documentation accurately reflects new auth flow
- All deprecated code removed
- No broken links in docs

---

## 6. Testing Strategy

### Unit Tests

**Coverage Target:** >80% on new code

**What Needs Coverage:**

**1. Clerk webhook handler** (`src/app/api/webhooks/clerk/route.ts`):
- ✅ Valid signature verification passes
- ✅ Invalid signature returns 401
- ✅ `user.created` event creates profile with default tier
- ✅ `user.updated` event updates profile
- ✅ `user.deleted` event marks profile inactive
- ✅ Unknown event types logged and ignored
- ✅ Database errors handled gracefully

**2. Updated actor detection** (`src/lib/auth/get-user.ts`):
- ✅ Authenticated Clerk user returns UserActor
- ✅ Unauthenticated user returns AnonActor
- ✅ Anonymous session ID persists correctly
- ✅ Type guards work correctly

**3. Supabase client with Clerk token** (`src/lib/supabase/server.ts`):
- ✅ Server client injects Clerk token
- ✅ Client queries succeed with valid token
- ✅ Queries fail without token (RLS enforced)

**Pattern:**
- Use `vitest` (existing test framework)
- Mock `auth()` from Clerk using `vi.mock()`
- Mock Clerk webhook events with sample payloads
- Follow existing test patterns in `__tests__/` directories

**Assertions:**
- Test happy path + edge cases + error handling
- Verify database state after mutations
- Check error codes match API contract

**Mocking:**
- Mock `auth()` to return test Clerk user IDs
- Mock Clerk Admin API for migration tests
- Mock webhook signatures for security tests
- Use in-memory Supabase for isolated tests

---

### E2E Tests (Gold Standard - REQUIRED)

**Reference:** `e2e/README.md` - Gold standard pattern with `data-testid` + `waitForComponentLoad()`

**Coverage:** Critical user flows

**REQUIRED Pattern (for ALL tests):**
```typescript
import { waitForComponentLoad } from "./helpers/wait";

test("user can sign up", async ({ page }) => {
  await page.goto("/sign-up");
  await waitForComponentLoad(page, "clerk-signup"); // ✅ GOLD STANDARD

  // Fill Clerk signup form
  await page.fill('input[name="emailAddress"]', "test@example.com");
  await page.fill('input[name="password"]', "SecurePass123!");
  await page.click('button[type="submit"]');

  // Wait for redirect
  await waitForNavigation(page, /\/trackers/);

  // Verify user logged in
  await expect(page.getByText("My Trackers")).toBeVisible();
});
```

**Component `data-testid` Requirements:**
- Clerk components already have testids (e.g., `clerk-signup-form`)
- Add testids to affected pages:
  - `sign-in-loaded` (for `/sign-in` page wrapper)
  - `sign-up-loaded` (for `/sign-up` page wrapper)
  - Keep existing testids for other pages

**Tests to Write:**

**1. Authentication Flow** (`e2e/clerk-auth.spec.ts`):
```typescript
test("user can sign up with email/password", async ({ page }) => {
  // Navigate to sign-up
  await page.goto("/sign-up");
  await waitForComponentLoad(page, "clerk-signup");

  // Fill form
  await page.fill('input[name="emailAddress"]', "newuser@example.com");
  await page.fill('input[name="password"]', "SecurePass123!");
  await page.click('button[type="submit"]');

  // Wait for webhook to process (profile creation)
  await page.waitForTimeout(2000); // Webhook processing delay

  // Verify redirect
  await waitForNavigation(page, /\/trackers/);
  await waitForComponentLoad(page, "trackers");
});

test("bot protection appears for suspicious sign-ups", async ({ page }) => {
  // Simulate bot-like behavior (rapid form submission)
  await page.goto("/sign-up");
  await waitForComponentLoad(page, "clerk-signup");

  // Rapidly submit multiple times
  for (let i = 0; i < 5; i++) {
    await page.fill('input[name="emailAddress"]', `bot${i}@example.com`);
    await page.click('button[type="submit"]');
  }

  // Verify CAPTCHA appears
  await expect(page.getByText("Verify you're human")).toBeVisible();
});
```

**2. Webhook Integration** (`e2e/clerk-webhook.spec.ts`):
```typescript
test("webhook creates profile on user.created event", async ({ db }) => {
  // Simulate webhook event
  const clerkUserId = "user_2test123";
  await fetch("http://localhost:3000/api/webhooks/clerk", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "user.created",
      data: {
        id: clerkUserId,
        email_addresses: [{ email_address: "webhook@example.com" }]
      }
    })
  });

  // Wait for profile creation
  await db.waitForProfileState(
    clerkUserId,
    (profile) => profile?.subscription_tier === "free"
  );

  // Verify profile exists
  const profile = await db.getProfileByClerkId(clerkUserId);
  expect(profile).toBeDefined();
  expect(profile?.clerk_user_id).toBe(clerkUserId);
});
```

**3. Existing Test Updates** (modify existing files):
- `e2e/auth.spec.ts` → Test Clerk sign-in/sign-up instead of Supabase
- `e2e/trackers.spec.ts` → Use Clerk authenticated fixture
- `e2e/stripe-integration.spec.ts` → Verify webhook works with Clerk users

**Execution:**
- Run against production build: `pnpm build && pnpm start`
- Use `authenticatedUser` fixture (updated for Clerk)
- Run in headless mode: `pnpm test:e2e`

**Fixtures:**
- Update `authenticatedUser` fixture to create Clerk test users
- Add `db.getProfileByClerkId()` helper
- Add `db.waitForProfileState()` for webhook tests

---

### Test Data

**Fixtures:**

**Clerk test users:**
```typescript
const testUsers = [
  {
    email: "free@example.com",
    password: "FreeUser123!",
    tier: "free"
  },
  {
    email: "pro@example.com",
    password: "ProUser123!",
    tier: "pro"
  }
];
```

**Mock webhook events:**
```typescript
const userCreatedEvent = {
  type: "user.created",
  data: {
    id: "user_2test123",
    email_addresses: [{ email_address: "test@example.com" }],
    first_name: "Test",
    last_name: "User"
  }
};
```

**Mocks:**

**Clerk Admin API:**
- Mock `clerkClient.users.createUser()` for migration tests
- Return test user IDs

**Webhook signatures:**
- Mock `svix.verify()` to return true for test events
- Test invalid signatures separately

**Cleanup:**

**After each test:**
```typescript
afterEach(async () => {
  // Delete Clerk test users
  await clerkClient.users.deleteUser(testUserId);

  // Delete profiles
  await supabase.from("profiles").delete().eq("clerk_user_id", testUserId);
});
```

---

## 7. Migration & Rollout Plan

### Database Migrations

**Since database is being wiped, migration is straightforward:**

**1. Wipe and recreate** (`20260216000000_create_schema_for_clerk.sql`):
```bash
# Wipe database
pnpm supabase db reset

# Run fresh migration
pnpm supabase db push
```

**Migration contains:**
- All tables with `user_id text` columns (Clerk format)
- All RLS policies using `auth.jwt()->>'sub'`
- All indexes optimized for TEXT user IDs
- All constraints and triggers

**Rollback Strategy:**

**If integration fails, revert to Supabase Auth:**
1. Restore old migration files from git history
2. Run `pnpm supabase db reset`
3. Revert code changes
4. Re-enable Supabase Auth in Supabase dashboard

**No data loss concerns** - database is being wiped intentionally.

---

### Feature Flags

**Not needed** - clean slate deployment.

**Reasoning:**
- Database is being wiped (no existing users to preserve)
- Fresh schema uses Clerk from day 1
- No dual auth system complexity
- All environments start fresh with Clerk

---

### Breaking Changes

**API Changes:**

**1. User ID format change:**
- **Before:** UUIDs (e.g., `550e8400-e29b-41d4-a716-446655440000`)
- **After:** Clerk IDs (e.g., `user_2abc123xyz`)
- **Impact:** Any external integrations expecting UUIDs will break
- **Mitigation:** Document new format, provide migration guide for API consumers

**2. Auth endpoints removed:**
- **Before:** `POST /api/auth/signup`, `POST /api/auth/signout`
- **After:** Handled by Clerk (no custom endpoints)
- **Impact:** Direct API calls to these endpoints will 404
- **Mitigation:** Update API documentation, add deprecation notices

**Schema Changes:**

**Fresh schema - no backward compatibility needed:**
- Database is wiped, so no old data to preserve
- All tables use `user_id text` from day 1
- All RLS policies use `auth.jwt()->>'sub'` from day 1
- No dual columns or transition period

---

### Deployment Steps

**Sequence:**

**1. Staging Deployment (Day 1):**
```bash
# 1. Wipe staging database
pnpm supabase db reset

# 2. Deploy code changes
git checkout feature/clerk-integration
pnpm build
pnpm start

# 3. Configure Clerk staging environment
# (set up in Clerk dashboard)

# 4. Configure webhook
# URL: https://staging.yourapp.com/api/webhooks/clerk

# 5. Run E2E tests
pnpm test:e2e

# 6. Manual testing
# - Sign up new user
# - Verify profile created
# - Test bot protection
# - Verify RLS works
# - Test Google/Facebook/Microsoft OAuth
```

**2. Production Deployment (Day 2):**
```bash
# 1. Maintenance window (1 hour)
# - Notify users that database is being reset
# - Set app to maintenance mode

# 2. Wipe production database
pnpm supabase db reset

# 3. Deploy code
git checkout main
git merge feature/clerk-integration
pnpm build
pnpm start

# 4. Configure Clerk production
# (production Clerk application)

# 5. Configure webhook
# URL: https://yourapp.com/api/webhooks/clerk

# 6. Smoke tests
# - Test sign-up flow
# - Test sign-in flow with email/password
# - Test Google OAuth
# - Test bot protection (CAPTCHA)
# - Verify profile creation via webhook
# - Verify RLS enforcement

# 7. End maintenance mode
```

**Verification:**

**Health Checks:**
```bash
# Check database
psql -c "select count(*) from profiles;"

# Check Clerk dashboard
# - User count matches database
# - Webhook deliveries successful
# - OAuth providers configured (Google, Facebook, Microsoft)

# Check app logs
# - No auth errors
# - No RLS policy violations
# - Webhook events processing successfully
```

**Smoke Tests:**
```bash
# Manual testing
1. Sign up new user with email/password (verify CAPTCHA appears if suspected bot)
2. Sign in with Google OAuth
3. Sign in with Facebook OAuth
4. Sign in with Microsoft OAuth
5. Create tracker (verify ownership via RLS)
6. Upgrade to Pro (verify Stripe webhook + Clerk user ID integration)
7. Trigger digest generation (verify RLS enforces access)
```

**Rollback Plan:**

**If critical issues arise:**
```bash
# 1. Revert code deployment
git revert <commit-hash>
pnpm build
pnpm start

# 2. Restore old database schema
git checkout <previous-commit> -- supabase/migrations/
pnpm supabase db reset

# 3. Re-enable Supabase Auth in dashboard

# 4. Notify users of rollback
# (Note: Since DB was wiped, any new users created during Clerk deployment will be lost)
```

---

## 8. Risk Assessment

### Technical Risks

**1. Data Loss Risk (MITIGATED BY DESIGN)**

**Description:** Database wipe means all existing data will be lost.

**Mitigation:**
- This is intentional per user decision
- Notify users in advance of database reset
- Backup database before wipe (for reference, not restoration)
- No existing users to migrate

**2. Webhook Delivery Failures (MEDIUM)**

**Description:** Clerk webhook events might fail to deliver or process, leaving profiles unsync'd.

**Mitigation:**
- Implement webhook retry logic (Clerk retries 3x automatically)
- Add idempotency keys to prevent duplicate profiles
- Monitor webhook delivery in Clerk dashboard
- Create manual sync endpoint for recovery
- Alert on consecutive webhook failures

**3. First User Experience (LOW)**

**Description:** Since DB is wiped, app starts with zero users and zero data.

**Mitigation:**
- This is expected - fresh start
- Seed curated trackers via migration (if needed)
- First users will create fresh profiles via Clerk webhook
- Test thoroughly in staging first

---

### Security Risks

**1. Webhook Signature Validation (CRITICAL)**

**Description:** If webhook signature verification is weak, attackers could create/modify profiles.

**Mitigation:**
- Always verify Clerk webhook signature using `svix` library
- Use environment variable for webhook secret (never hardcode)
- Return 401 for invalid signatures
- Log all signature verification failures
- Test signature validation in unit tests

**2. JWT Token Validation (CRITICAL)**

**Description:** If Supabase doesn't properly validate Clerk tokens, unauthorized access possible.

**Mitigation:**
- Configure Clerk as third-party auth provider in Supabase dashboard
- Test RLS enforcement with invalid tokens
- Monitor failed authentication attempts
- Use Supabase's built-in JWT validation (auto-configured via third-party provider)

**3. Anonymous Session Hijacking (LOW)**

**Description:** Anonymous session cookies could be stolen/reused for abuse.

**Mitigation:**
- Keep existing httpOnly, secure, sameSite cookie settings
- Anonymous sessions have limited access (rate limited)
- No sensitive data tied to anonymous sessions
- Sessions expire after 7 days

---

### Integration Risks

**1. Clerk API Downtime (MEDIUM)**

**Description:** If Clerk API is down, users can't sign up/sign in.

**Mitigation:**
- Monitor Clerk status page: https://status.clerk.com/
- Set up alerts for Clerk API failures
- Gracefully degrade: Show "Sign-up temporarily unavailable" message
- No impact on existing logged-in users (sessions persist)
- Have support email for urgent access requests

**2. Stripe + Clerk User ID Integration (MEDIUM)**

**Description:** Stripe webhook needs to use Clerk user IDs to update profiles.

**Mitigation:**
- Update Stripe webhook handler to use `user_id` (Clerk ID) instead of Supabase UUID
- Profile should already exist (created by Clerk webhook on sign-up)
- If profile not found, log error and retry
- Test Stripe integration thoroughly in staging

---

### Performance Risks

**1. Clerk Token Fetch Latency (LOW)**

**Description:** Fetching Clerk token on every Supabase query adds latency.

**Mitigation:**
- Clerk SDK caches tokens automatically (valid for 1 hour)
- Minimal overhead after first fetch (~5-10ms)
- Monitor P95 latency for API routes
- No impact on database query performance (RLS execution unchanged)

**2. Webhook Processing Delay (LOW)**

**Description:** Clerk webhook delivery delay could cause race conditions (user created but profile not yet in DB).

**Mitigation:**
- Webhooks typically deliver within 1-2 seconds
- Add retry logic in webhook handler
- Frontend shows loading state until profile ready
- Alert if webhook delay >10 seconds

---

## 9. Verification Checklist

### Code Quality

- [ ] All tasks T1-T12 completed and merged
- [ ] Code follows repository pattern for data access (repositories unchanged ✅)
- [ ] Services use actor pattern for authorization context (actor pattern updated for Clerk)
- [ ] No hard-coded provider dependencies in business logic (Clerk abstracted via `getActor()`)
- [ ] TypeScript strict mode passes (no `any` types)
- [ ] ESLint passes with no warnings

---

### Testing

- [ ] Unit test coverage >80% on new code
  - [ ] Clerk webhook handler tests pass
  - [ ] Actor detection tests pass
  - [ ] Supabase client token injection tests pass
- [ ] E2E tests cover critical user flows (using gold standard pattern)
  - [ ] Sign-up flow with email/password (+ CAPTCHA)
  - [ ] Sign-in flow with Google OAuth
  - [ ] Webhook creates profile on user.created
  - [ ] Authenticated requests use Clerk token
  - [ ] RLS enforces access correctly
- [ ] All tests passing locally and in CI
- [ ] Test data cleanup working correctly

---

### Database

- [ ] Migrations tested (up + down)
  - [ ] Add Clerk ID columns migration succeeds
  - [ ] Update RLS policies migration succeeds
  - [ ] Rollback script tested in staging
- [ ] Indexes created for new query patterns
  - [ ] `idx_profiles_clerk_user_id` created
  - [ ] `idx_trackers_clerk_owner` created
  - [ ] All other Clerk ID indexes created
- [ ] No N+1 query issues
- [ ] Foreign key constraints enforced (via application logic, not DB FK)
- [ ] RLS policies enforce Clerk-based access
  - [ ] Test with valid Clerk token: access granted
  - [ ] Test with no token: access denied
  - [ ] Test with expired token: access denied

---

### Security

- [ ] No new security vulnerabilities introduced
  - [ ] Webhook signature verification enforced
  - [ ] JWT validation via Supabase third-party auth
  - [ ] RLS policies prevent unauthorized access
- [ ] Input validation on all user inputs (Zod schemas)
  - [ ] Webhook event validation
  - [ ] User ID format validation
- [ ] Authorization checks on all API routes
  - [ ] Actor-based access control maintained
  - [ ] RLS as second layer of defense
- [ ] No exposed secrets or API keys
  - [ ] `CLERK_SECRET_KEY` in `.env.local` only
  - [ ] `CLERK_WEBHOOK_SECRET` in `.env.local` only
  - [ ] No secrets in client code

---

### Performance

- [ ] Performance benchmarks met
  - [ ] Token fetch latency <50ms (P95)
  - [ ] Webhook processing <2s (P95)
  - [ ] Database queries unchanged from before
- [ ] No memory leaks (monitor server memory during load test)
- [ ] Caching strategy implemented correctly
  - [ ] Clerk tokens cached by SDK
  - [ ] Digest caching unchanged
- [ ] Database query performance acceptable
  - [ ] Profile lookup by Clerk ID <100ms
  - [ ] Tracker queries <100ms
  - [ ] No full table scans

---

### Documentation

- [ ] Code comments for complex logic (webhook handler, RLS patterns)
- [ ] API documentation updated
  - [ ] User ID format documented (Clerk IDs, not UUIDs)
  - [ ] Webhook endpoint documented
- [ ] README updated
  - [ ] Clerk setup instructions
  - [ ] Environment variables documented
  - [ ] Migration guide linked
- [ ] CLAUDE.md updated
  - [ ] Auth flow reflects Clerk
  - [ ] RLS pattern documented
- [ ] Migration guide created (`docs/technical/CLERK_INTEGRATION.md`)

---

### Deployment Readiness

- [ ] Staging deployment successful
  - [ ] Code deployed without errors
  - [ ] Migrations run successfully
  - [ ] E2E tests pass in staging
  - [ ] Manual smoke tests pass
- [ ] User migration script tested
  - [ ] Test users migrated successfully in staging
  - [ ] Clerk dashboard shows correct user count
  - [ ] Profiles table has `clerk_user_id` populated
- [ ] Production deployment plan reviewed
  - [ ] Maintenance window scheduled
  - [ ] Rollback plan documented
  - [ ] User communication drafted
- [ ] Monitoring configured
  - [ ] Clerk webhook delivery alerts
  - [ ] Auth failure alerts
  - [ ] Performance metrics tracked

---

## Sources

This engineering plan is based on the following official documentation:

### Clerk Integration Guides
- [Clerk + Supabase Integration (Current 2026)](https://clerk.com/docs/guides/development/integrations/databases/supabase) - Third-party auth provider pattern
- [Supabase Third-Party Auth with Clerk](https://supabase.com/docs/guides/auth/third-party/clerk) - Supabase configuration guide
- [Clerk Bot Protection](https://clerk.com/docs/security/bot-protection) - Smart CAPTCHA documentation

### Architecture References
- Current codebase patterns:
  - `src/lib/auth/get-user.ts` - Actor pattern implementation
  - `src/lib/supabase/server.ts` - Supabase client factory
  - `src/lib/db/repositories/` - Repository pattern examples
  - `supabase/migrations/` - Existing schema and RLS patterns
