# Environment Setup Guide

This guide walks you through setting up environment variables for local development.

## Quick Start

1. **Copy the template:**
   ```bash
   cp .env.local.example .env.local
   ```

2. **Fill in Supabase credentials:**

   For **local development** (Supabase CLI running):
   ```bash
   # In .env.local
   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH
   SUPABASE_SECRET_KEY=sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz
   ```

   For **production** (connecting to cloud Supabase):
   ```bash
   # In .env.local
   NEXT_PUBLIC_SUPABASE_URL=https://vhxnxqrtoirpvplorqrl.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_h9QejqklUClbJw6mOOj3iw_doOW0Hpg
   SUPABASE_SECRET_KEY=sb_secret_T7CzOWkT9QjcoW0ScMY7Qg_UNaVGAQq
   ```

   > 💡 **Tip:** See `docs/technical/supabase_keys.md` for all keys

3. **Verify setup:**
   ```bash
   # Start dev server
   pnpm dev

   # In another terminal, run verification script
   ./scripts/verify-env.sh
   ```

   You should see:
   ```
   [SUPABASE]
     url: ✅ Present
     publishableKey: ✅ Present
     secretKey: ✅ Present
   [OPENAI]
     apiKey: ✅ Present
   ```

## Manual Verification

### Option 1: Health Check Endpoint

```bash
# Start dev server
pnpm dev

# Check health endpoint (shows presence, not values)
curl http://localhost:3000/api/health | jq '.data.env'
```

Expected output:
```json
{
  "supabase": {
    "url": true,
    "publishableKey": true,
    "secretKey": true
  },
  "openai": {
    "apiKey": true
  }
}
```

### Option 2: Check at Boot

The app validates environment variables using Zod schemas at startup. If required vars are missing, you'll see:

```
ZodError: Invalid environment variables:
  NEXT_PUBLIC_SUPABASE_URL: Required
```

**No error = vars are valid** ✅

## Troubleshooting

### ❌ Health check shows `false` for Supabase vars

**Cause:** Variables not set in `.env.local`

**Fix:**
1. Open `.env.local`
2. Add the three Supabase variables (see Quick Start above)
3. Restart dev server: `Ctrl+C` then `pnpm dev`
4. Run `./scripts/verify-env.sh` again

### ❌ "Cannot find module '@/lib/env'"

**Cause:** TypeScript path alias not resolved

**Fix:**
```bash
# Clean Next.js cache
rm -rf .next
pnpm dev
```

### ❌ Different keys needed for local vs production

**Expected behavior!**

You'll maintain **two sets** of keys:
- **Local:** Points to `http://127.0.0.1:54321` (Supabase CLI)
- **Production:** Points to `https://vhxnxqrtoirpvplorqrl.supabase.co` (Supabase Cloud)

Just swap the values in `.env.local` when you want to switch environments.

## Security Reminders

🚨 **NEVER commit `.env.local` to git** - it's already in `.gitignore`

✅ **DO commit `.env.local.example`** - it only has placeholders

🔒 **Server-only secrets:**
- `SUPABASE_SECRET_KEY` (no `NEXT_PUBLIC_` prefix)
- `OPENAI_API_KEY` (no `NEXT_PUBLIC_` prefix)

These are **never** sent to the browser.

🌐 **Client-safe vars:**
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

These are **bundled** into browser JavaScript. Only use for public, safe values.

## Next Steps

Once environment variables are verified:
1. ✅ M3.1 - Environment setup complete
2. → M3.2 - Install Supabase client library
3. → M3.3 - Create database schema
4. → M3.4 - Set up Supabase client factory
