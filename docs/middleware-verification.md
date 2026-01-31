# Middleware Verification Guide

This document provides step-by-step instructions to verify the auth middleware implementation.

## What Was Implemented

- **File:** `src/middleware.ts`
- **Protected Routes:** `/feed`, `/tracker`, `/settings`
- **Behavior:** Redirects unauthenticated users to `/login?next=<path>`

## Manual Testing Checklist

### 1. Test Protected Route (Logged Out)
```bash
# Start dev server
pnpm dev

# In browser (incognito mode to ensure logged out):
# Visit: http://localhost:3000/feed
```

**Expected:** Redirects to `/login?next=/feed`

### 2. Test Login Page Access
```bash
# In browser:
# Visit: http://localhost:3000/login
```

**Expected:** Login page loads normally (no redirect)

### 3. Test Public Route
```bash
# In browser:
# Visit: http://localhost:3000/
```

**Expected:** Landing page loads normally (no redirect)

### 4. Test Protected Route (Logged In)
```bash
# In browser:
# 1. Log in via /login page
# 2. Visit: http://localhost:3000/feed
```

**Expected:** Feed page loads normally (no redirect)

### 5. Test Session Refresh
```bash
# In browser:
# 1. Log in
# 2. Wait 1 hour (or modify JWT expiry for faster testing)
# 3. Visit any protected route
```

**Expected:** Session refreshes automatically, no redirect to login

## Technical Verification

### Check Middleware is Running
```bash
# Build output should show:
pnpm build | grep Middleware
```

**Expected:** `ƒ Proxy (Middleware)` in the route list

### Check TypeScript Compilation
```bash
pnpm tsc --noEmit
```

**Expected:** No type errors

### Check Matcher Configuration
The middleware matcher excludes:
- `/_next/static/*` - Next.js static files
- `/_next/image/*` - Next.js image optimization
- `/favicon.ico` - Favicon
- Files with extensions: `.svg`, `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`

**Verify:** Static assets load without authentication

## Key Implementation Details

### Edge Runtime Compatibility
- Uses `createServerClient` from `@supabase/ssr` (not the helper from `src/lib/supabase/server.ts`)
- Cookie handling via `request.cookies` and `response.cookies` (Edge-compatible)
- No Node.js-specific APIs used

### Session Refresh
- Calls `supabase.auth.getUser()` on every request
- Automatically refreshes expired tokens
- Updates cookies in both request and response

### Protected Path Logic
```typescript
const PROTECTED_PATHS = ["/feed", "/tracker", "/settings"];

// Uses startsWith() to protect subpaths too
// e.g., /feed/123, /settings/profile
```

## Common Issues & Solutions

### Issue: Infinite redirect loop
**Solution:** Ensure `/login` is NOT in `PROTECTED_PATHS`

### Issue: Session not refreshing
**Solution:** Verify `getUser()` is called and cookies are properly set on response

### Issue: Middleware running on static files
**Solution:** Check `config.matcher` excludes static paths

## Next Steps

After verification:
1. ✅ Middleware protects routes correctly
2. ✅ Session refresh works
3. ✅ Static assets load without auth
4. 🚀 Ready for PR review
