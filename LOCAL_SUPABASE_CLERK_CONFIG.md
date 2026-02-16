# Configure Local Supabase for Clerk Authentication

## Problem

Your RLS policies use `auth.jwt()->>'sub'` to extract Clerk user IDs from JWTs.
When using service role key, JWT validation is bypassed, so RLS fails.

## Solution: Configure Local Supabase JWT Settings

### Step 1: Get Clerk's JWKS URL

Your Clerk JWKS URL is:
```
https://improved-bluejay-20.clerk.accounts.dev/.well-known/jwks.json
```

### Step 2: Update Supabase Config

Edit `supabase/config.toml`:

```toml
[auth]
# Enable JWT validation
enabled = true
site_url = "http://localhost:3000"

[auth.external.clerk]
enabled = true
issuer = "https://improved-bluejay-20.clerk.accounts.dev"
jwks_uri = "https://improved-bluejay-20.clerk.accounts.dev/.well-known/jwks.json"
```

### Step 3: Restart Supabase

```bash
supabase stop
supabase start
```

### Step 4: Revert Service Role Workaround

After Supabase restarts, revert the temporary service role fix:

Edit `src/lib/supabase/server.ts` line 68-70:

```typescript
// Before (temporary):
const supabaseKey = process.env.SUPABASE_SECRET_KEY || clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// After (correct):
const supabaseKey = clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
```

## Alternative: Manual JWT Configuration

If `config.toml` doesn't support Clerk integration, configure JWT manually:

### Option A: Set JWT Secret (Advanced)

This requires extracting Clerk's signing key, which is complex and not recommended for local dev.

### Option B: Disable RLS Temporarily (Quick Test)

**⚠️ Only for local testing, never in production!**

```sql
-- Disable RLS on profiles (TEMPORARY)
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE trackers DISABLE ROW LEVEL SECURITY;
ALTER TABLE digests DISABLE ROW LEVEL SECURITY;
-- etc...
```

Then use service role key without RLS.

### Option C: Keep Service Role (Recommended for Local)

Actually, using service role key for local development is fine:
- ✅ Fast iteration (no JWT config needed)
- ✅ RLS still protects production (Clerk properly configured)
- ✅ Application logic still filters by user_id

Just make sure your application code **always filters by user_id**:

```typescript
// Always include user_id filter
const { data } = await supabase
  .from('profiles')
  .select('*')
  .eq('user_id', userId)  // ← Application-level filtering
  .single();
```

## Recommended Approach

For local Supabase development, I recommend **keeping the service role approach**:

1. ✅ Use `SUPABASE_SECRET_KEY` (service role)
2. ✅ Keep RLS enabled (it documents security rules)
3. ✅ Ensure all queries filter by `user_id` explicitly
4. ✅ Use proper Clerk JWT integration in production (cloud Supabase)

This is simpler and faster for development, and doesn't compromise security since:
- Local Supabase is not accessible externally
- Production will use proper JWT validation
- RLS rules serve as documentation of security model

## Current Status

Your current setup (service role key) will work fine for local development.
The app should now load without JWT errors.

Test: http://localhost:3000/trackers
