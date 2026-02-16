# Clerk + Supabase Integration Setup Guide

## Current Error
```
PGRST301: No suitable key was found to decode the JWT
```

This means Supabase cannot verify Clerk's JWT tokens because Clerk is not configured as a third-party authentication provider.

## Step-by-Step Fix

### 1. Go to Supabase Dashboard

Open: https://supabase.com/dashboard/project/YOUR_PROJECT_ID/auth/providers

Replace `YOUR_PROJECT_ID` with your actual project ID.

### 2. Navigate to Authentication Settings

- Click **Authentication** in left sidebar
- Click **Providers** tab at the top
- Scroll down to **"Third-Party Auth"** section

### 3. Add Clerk as Provider

Click **"Add Provider"** button (or **"Enable a new provider"**)

In the modal:
- **Provider**: Select **"Clerk"** from dropdown
- **Clerk Domain**: Enter `improved-bluejay-20.clerk.accounts.dev`
  (This is your Clerk frontend API domain)

Click **"Save"** or **"Add Provider"**

### 4. Verify Configuration

After adding, you should see Clerk listed under third-party providers with:
- **Status**: Enabled ✅
- **Domain**: improved-bluejay-20.clerk.accounts.dev
- **JWKS URL**: https://improved-bluejay-20.clerk.accounts.dev/.well-known/jwks.json

### 5. Test the Integration

Restart your dev server and test:
```bash
# Kill current server
lsof -ti:3000 | xargs kill -9

# Start fresh
pnpm dev
```

Visit: http://localhost:3000/trackers

Expected: No JWT errors, profile loads successfully

## Alternative: Temporary Service Role Workaround

If you need the app working immediately while configuring Supabase:

**Option A: Use Service Role Key (bypasses RLS)**

Edit `src/lib/supabase/server.ts` line 70:
```typescript
// TEMPORARY: Use service role key
const supabaseKey = process.env.SUPABASE_SECRET_KEY || clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
```

⚠️ This bypasses Row Level Security - only use temporarily!

## Troubleshooting

### Can't find "Add Provider" button?

You might need to:
1. Update Supabase to latest version
2. Check if your plan supports third-party auth
3. Look for "External Auth Providers" or "Custom Auth"

### Still getting JWT errors after adding Clerk?

1. **Clear browser cache** and cookies
2. **Sign out** from Clerk
3. **Restart dev server**
4. **Sign in again**

### How to verify Clerk is configured?

Run this SQL query in Supabase SQL Editor:
```sql
SELECT * FROM auth.sso_providers WHERE provider = 'clerk';
```

Should return one row with your Clerk configuration.

## Need Help?

Share a screenshot of:
1. Supabase Dashboard → Authentication → Providers page
2. The specific error message from browser console

This will help debug the configuration issue.
