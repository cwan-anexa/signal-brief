# Auth Routing Architecture - Unified Design Plan

**Date:** 2026-02-15
**Status:** Planning Complete - Ready for Implementation
**Type:** Architecture Redesign

---

## Executive Summary

**Problem:** Auth routing has 4 critical issues causing user experience bugs and architectural inconsistencies.

**Root Cause:** Cookie session-scoping and distributed routing responsibilities without proper cleanup on sign-out.

**Solution:** Centralize auth routing decisions in a dedicated routing service with proper cookie lifecycle management and destination preservation.

**Impact:** Fixes cross-account cookie pollution bug, preserves user intent across auth flows, and establishes clean separation of concerns.

---

## Current Architecture Analysis

### Flow Mapping

```
┌─────────────────────────────────────────────────────────────────┐
│ Current Auth Flows (Inconsistent Patterns)                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│ Email Login:                                                     │
│   LoginForm → signInWithPassword() → window.location.href = "/" │
│   → Proxy Flow 2 → check onboarding cookie → redirect           │
│                                                                  │
│ Email Signup:                                                    │
│   SignupForm → /api/auth/signup → signInWithPassword()          │
│   → window.location.href = "/" → Proxy Flow 2 → redirect        │
│                                                                  │
│ OAuth (Google/Facebook):                                         │
│   LoginForm → signInWithOAuth() → Provider → /auth/callback     │
│   → NextResponse.redirect("/") → Proxy Flow 2 → redirect        │
│                                                                  │
│ Sign Out:                                                        │
│   SignOutButton → /api/auth/signout → supabase.auth.signOut()  │
│   → window.location.href = "/login"                            │
│   ⚠️  onboarding-complete cookie NOT cleared                    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Issue 1: Cross-Account Cookie Pollution (BUG)

**Symptom:** After signing out and creating new account in same browser, new user redirected to `/trackers` instead of `/onboarding`.

**Root Cause:**
- `onboarding-complete` cookie is session-scoped (no `maxAge`)
- Session cookies persist until browser close OR explicit deletion
- Sign-out flow (`/api/auth/signout/route.ts`) only calls `supabase.auth.signOut()`
- This clears Supabase auth cookies but NOT application cookies
- New user signs in → cookie still exists → proxy thinks onboarding complete

**Code Evidence:**
```typescript
// src/proxy.ts:206-211
supabaseResponse.cookies.set("onboarding-complete", "true", {
  path: "/",
  httpOnly: false,
  sameSite: "lax",
  // No maxAge = session cookie (auto-clears on browser close)
});

// src/app/api/auth/signout/route.ts:14-23
const { error } = await supabase.auth.signOut(); // Only clears Supabase cookies
if (error) { /* ... */ }
return NextResponse.json({ success: true }, { status: 200 });
// ⚠️  Does NOT clear "onboarding-complete" cookie
```

**Test Scenario:**
1. User A signs up → completes onboarding → cookie set
2. User A signs out → Supabase cookies cleared, onboarding cookie PERSISTS
3. User B signs up in same browser → proxy sees onboarding cookie → `/trackers` ❌

### Issue 2: Routing Pattern Inconsistency

**Problem:** Three different navigation methods across auth flows.

| Flow | Method | Location |
|------|--------|----------|
| Email Login | `window.location.href = "/"` | `login-form.tsx:66` |
| Email Signup | `window.location.href = "/"` | `signup-form.tsx:88` |
| OAuth Callback | `NextResponse.redirect("/")` | `auth/callback/route.ts:96` |
| Sign Out | `window.location.href = "/login"` | `SignOutButton.tsx:30` |

**Why This Matters:**
- Mixing client-side hard nav (`window.location`) with server redirects (`NextResponse.redirect`)
- Hard to reason about cache invalidation behavior
- Inconsistent error handling patterns
- Difficult to add cross-cutting concerns (analytics, error tracking)

### Issue 3: Duplicate Onboarding Logic

**Redundancy:**
1. **Proxy checks onboarding** (Flow 2b, lines 192-223):
   - Check `onboarding-complete` cookie
   - If missing → query `profiles.has_completed_onboarding`
   - Redirect to `/onboarding` if incomplete

2. **Onboarding page also checks** (`onboarding/page.tsx:27-29`):
   ```typescript
   if (profile?.has_completed_onboarding === true) {
     redirect("/trackers");
   }
   ```

**Problem:**
- Violates DRY (Don't Repeat Yourself)
- Race condition potential: cookie vs DB state mismatch
- Two sources of truth for same decision

### Issue 4: Ignored User Intent (`next` Parameter)

**Current State:**
- Proxy sets `?next=/feed` when redirecting unauthenticated users (line 234)
- Login/signup forms do NOT read this parameter
- After auth → always go to `/trackers`, never preserve original destination

**Evidence from Docs:**
```markdown
# docs/technical/explore-page-implementation.md:51
2. **`?next` param ignored**: `proxy.ts` sets `?next=/path` when redirecting 
   to login, but neither `login-form.tsx` nor `signup-form.tsx` reads it. 
   Users always land at `/trackers` after auth, never back where they came from.
```

**User Impact:**
- User visits `/explore` → clicks "Follow" → redirected to `/login?next=/explore`
- After login → lands on `/trackers` instead of `/explore`
- User must manually navigate back to original page

### Issue 5: Unclear Responsibility Boundaries

**Current Split:**

| Component | Responsibility | Problem |
|-----------|----------------|---------|
| Proxy (`src/proxy.ts`) | Routing decisions, onboarding checks | Middleware shouldn't do business logic |
| Auth Forms | Trigger navigation (`window.location.href`) | Forms shouldn't know where to go |
| OAuth Callback | Server-side redirects | Inconsistent with client-side flows |
| Onboarding Page | Duplicate onboarding check | Redundant with proxy |

**Architectural Concern:**
- Proxy (middleware) should focus on **protection** (auth gate)
- Pages should handle **access control** (self-protection)
- Auth flows should **delegate** routing decisions to centralized service

---

## Proposed Architecture

### Design Principles

1. **Single Responsibility Principle (SRP)**
   - Proxy: Session refresh + protection enforcement
   - Pages: Self-protection only (redirect if shouldn't be here)
   - Auth Routing Service: All routing decisions centralized

2. **DRY (Don't Repeat Yourself)**
   - One place decides "where should user go after auth?"
   - One place manages onboarding cookie lifecycle

3. **Defensive Coding**
   - Always clear application cookies on sign-out
   - Validate destination (`next` param) against allow-list
   - Graceful degradation if routing service fails

4. **Preservation of Intent**
   - Track original destination across auth flows
   - Respect user's journey, minimize friction

### New Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│ Proposed Auth Routing Architecture                                     │
├────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌──────────────────────────────────────────────────────────────────┐ │
│  │ 1. Auth Routing Service (NEW)                                    │ │
│  │    src/lib/auth/routing.ts                                       │ │
│  │                                                                  │ │
│  │    - getPostAuthDestination(user, next?)                        │ │
│  │    - isAllowedDestination(path)                                 │ │
│  │    - setOnboardingCookie(response)                              │ │
│  │    - clearOnboardingCookie(response)                            │ │
│  └──────────────────────────────────────────────────────────────────┘ │
│                             ▲                                          │
│                             │ Used by                                  │
│  ┌──────────────────────────┴───────────────────────────────────────┐ │
│  │ 2. Simplified Proxy (MODIFIED)                                   │ │
│  │    src/proxy.ts                                                  │ │
│  │                                                                  │ │
│  │    ✅ Session refresh (existing)                                 │ │
│  │    ✅ Protection enforcement (existing)                          │ │
│  │    ✅ Delegate routing to auth routing service                   │ │
│  │    ❌ Remove onboarding DB query (Flow 2b)                       │ │
│  │    ❌ Remove duplicate onboarding logic                          │ │
│  └──────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  ┌──────────────────────────────────────────────────────────────────┐ │
│  │ 3. Auth Flows (MODIFIED)                                         │ │
│  │                                                                  │ │
│  │    Email Login (login-form.tsx):                                │ │
│  │      → signInWithPassword()                                     │ │
│  │      → Read `?next` param from URL                              │ │
│  │      → window.location.href = `/?next=${encodeURIComponent()}`  │ │
│  │                                                                  │ │
│  │    Email Signup (signup-form.tsx):                              │ │
│  │      → /api/auth/signup → signInWithPassword()                  │ │
│  │      → Read `?next` param from URL                              │ │
│  │      → window.location.href = `/?next=${encodeURIComponent()}`  │ │
│  │                                                                  │ │
│  │    OAuth Callback (auth/callback/route.ts):                     │ │
│  │      → exchangeCodeForSession()                                 │ │
│  │      → Read `state` param (OAuth state preservation)            │ │
│  │      → NextResponse.redirect(`/?next=${encodeURIComponent()}`)  │ │
│  │                                                                  │ │
│  │    Sign Out (/api/auth/signout/route.ts):                       │ │
│  │      → supabase.auth.signOut()                                  │ │
│  │      → clearOnboardingCookie(response) ⭐ NEW                    │ │
│  │      → Return success (client navigates to /login)              │ │
│  └──────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  ┌──────────────────────────────────────────────────────────────────┐ │
│  │ 4. Pages Self-Protection (MODIFIED)                              │ │
│  │                                                                  │ │
│  │    Onboarding Page (onboarding/page.tsx):                       │ │
│  │      ✅ Keep self-protection (if onboarded → redirect /trackers) │ │
│  │      ✅ Proxy ensures only incomplete users reach here           │ │
│  │                                                                  │ │
│  │    OnboardingFlow (OnboardingFlow.tsx):                         │ │
│  │      → After completion, mark DB + set cookie                   │ │
│  │      → Read `?next` from URL, pass to routing service           │ │
│  │      → router.push(destination)                                 │ │
│  └──────────────────────────────────────────────────────────────────┘ │
│                                                                         │
└────────────────────────────────────────────────────────────────────────┘
```

### Flow Examples

#### Flow A: Email Login with Destination Preservation

```
1. User visits /explore (unauthenticated)
   → Clicks "Follow" button
   → Proxy redirects: /login?next=/explore

2. User enters credentials
   → LoginForm reads ?next=/explore from URL
   → signInWithPassword() succeeds
   → window.location.href = "/?next=%2Fexplore"

3. Proxy receives request to /?next=/explore
   → User authenticated ✅
   → Check onboarding cookie: MISSING
   → Query DB: has_completed_onboarding = false
   → Redirect: /onboarding?next=/explore ⭐ Preserve destination

4. User completes onboarding
   → FirstWatchStep calls /api/profile (mark complete)
   → OnboardingFlow reads ?next=/explore
   → Calls getPostAuthDestination(user, "/explore")
   → Returns "/explore" (allowed destination)
   → router.push("/explore") ✅ User lands where intended
```

#### Flow B: New User Signup → Cross-Account Bug Fixed

```
1. User A signs up, completes onboarding
   → Cookie set: onboarding-complete=true

2. User A signs out
   → SignOutButton → /api/auth/signout
   → supabase.auth.signOut()
   → clearOnboardingCookie(response) ⭐ NEW
   → Cookie deleted ✅

3. User B signs up in same browser
   → OAuth callback → create profile (has_completed_onboarding=false)
   → Redirect: /?next=undefined (no preserved destination)

4. Proxy receives request to /
   → User authenticated ✅
   → Check onboarding cookie: NOT FOUND ✅ (cleared on sign-out)
   → Query DB: has_completed_onboarding = false
   → Redirect: /onboarding ✅ Correct destination
```

#### Flow C: OAuth Login (Google)

```
1. User clicks "Sign in with Google" on /login?next=/explore
   → LoginForm calls signInWithOAuth()
   → OAuth redirectTo = /auth/callback
   → ⚠️  Problem: How to preserve ?next through OAuth flow?

   Solution: Use OAuth `state` parameter
   → state = encodeURIComponent("/explore")
   → Provider redirects back with state preserved

2. OAuth Callback receives code + state
   → state = "/explore"
   → exchangeCodeForSession()
   → Validate state against allowed destinations
   → NextResponse.redirect(`/?next=%2Fexplore`)

3. Proxy handles rest (same as Flow A)
```

---

## Implementation Plan

### Step 1: Create Auth Routing Service

**File:** `src/lib/auth/routing.ts`

**Responsibilities:**
1. Centralize all "where should user go?" decisions
2. Manage onboarding cookie lifecycle
3. Validate allowed destinations (security)
4. Provide helpers for reading/setting cookies

**Interface:**

```typescript
/**
 * Auth Routing Service
 * 
 * Centralized routing decisions for all auth flows.
 * Ensures consistent behavior and preserves user intent.
 */

import type { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";

/**
 * Cookie name for onboarding status
 */
export const ONBOARDING_COOKIE_NAME = "onboarding-complete";

/**
 * Allowed post-auth destinations (security: prevent open redirect)
 */
const ALLOWED_DESTINATIONS = [
  "/trackers",
  "/explore",
  "/feed",
  "/settings",
  "/onboarding",
] as const;

/**
 * Default destination for authenticated users (onboarding complete)
 */
const DEFAULT_DESTINATION = "/trackers";

/**
 * Default destination for users who need onboarding
 */
const ONBOARDING_DESTINATION = "/onboarding";

/**
 * Check if a path is an allowed post-auth destination
 * Prevents open redirect vulnerabilities
 * 
 * @param path - Path to validate (e.g., "/explore")
 * @returns true if allowed, false otherwise
 */
export function isAllowedDestination(path: string | null): boolean {
  if (!path) return false;
  
  // Exact match or starts with allowed path
  return ALLOWED_DESTINATIONS.some(
    (allowed) => path === allowed || path.startsWith(`${allowed}/`)
  );
}

/**
 * Get post-authentication destination for user
 * 
 * Decision tree:
 * 1. If user needs onboarding → /onboarding (preserve ?next)
 * 2. If ?next param valid → use it
 * 3. Otherwise → /trackers (default)
 * 
 * @param hasCompletedOnboarding - User onboarding status from DB
 * @param next - Requested destination (e.g., "/explore")
 * @returns Destination path
 */
export function getPostAuthDestination(
  hasCompletedOnboarding: boolean,
  next?: string | null
): string {
  // Users who need onboarding always go there first
  // (preserve ?next so we can redirect after onboarding)
  if (!hasCompletedOnboarding) {
    if (next && isAllowedDestination(next)) {
      return `${ONBOARDING_DESTINATION}?next=${encodeURIComponent(next)}`;
    }
    return ONBOARDING_DESTINATION;
  }

  // Onboarded users: respect ?next if valid
  if (next && isAllowedDestination(next)) {
    return next;
  }

  // Default to trackers
  return DEFAULT_DESTINATION;
}

/**
 * Get post-onboarding destination
 * Called after user completes onboarding flow
 * 
 * @param next - Preserved destination from ?next param
 * @returns Destination path
 */
export function getPostOnboardingDestination(
  next?: string | null
): string {
  if (next && isAllowedDestination(next)) {
    return next;
  }
  return DEFAULT_DESTINATION;
}

/**
 * Set onboarding-complete cookie on response
 * 
 * Session-scoped: Clears on browser close OR sign-out.
 * Optimization: Avoids DB query on every request.
 * 
 * @param response - NextResponse to set cookie on
 */
export function setOnboardingCookie(response: NextResponse): void {
  response.cookies.set(ONBOARDING_COOKIE_NAME, "true", {
    path: "/",
    httpOnly: false, // Accessible to client (read-only)
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    // No maxAge = session cookie (clears on browser close)
  });
}

/**
 * Clear onboarding-complete cookie on response
 * 
 * CRITICAL: Must be called on sign-out to prevent cross-account pollution.
 * Without this, cookie persists across sign-out/sign-in in same browser.
 * 
 * @param response - NextResponse to clear cookie from
 */
export function clearOnboardingCookie(response: NextResponse): void {
  response.cookies.delete(ONBOARDING_COOKIE_NAME);
}

/**
 * Check if onboarding cookie exists (Edge runtime)
 * Used by proxy to optimize DB queries
 * 
 * @param request - NextRequest to read cookie from
 * @returns true if cookie exists
 */
export function hasOnboardingCookie(request: NextRequest): boolean {
  return request.cookies.has(ONBOARDING_COOKIE_NAME);
}
```

**Design Rationale:**

1. **Allow-list for destinations** - Prevents open redirect vulnerabilities
   - Attacker can't craft `/login?next=https://evil.com`
   - Only internal paths allowed

2. **Session-scoped cookie** - Balances performance and correctness
   - Avoids DB query on every request (optimization)
   - Clears on browser close (privacy)
   - MUST clear on sign-out (prevents cross-account bug)

3. **Preserve `?next` through onboarding** - Maintains user intent
   - User visits `/explore` → login → onboarding → `/explore` ✅

4. **Single source of truth** - All routing logic here
   - Easy to test (pure functions)
   - Easy to extend (add new destinations)
   - Easy to audit (security review one file)

---

### Step 2: Update Sign-Out Flow

**File:** `src/app/api/auth/signout/route.ts`

**Changes:**

```typescript
import { createServerClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { clearOnboardingCookie } from "@/lib/auth/routing"; // ⭐ NEW

/**
 * Sign out API endpoint
 *
 * Handles user logout and clears ALL auth-related cookies.
 */
export async function POST() {
  try {
    const supabase = await createServerClient();

    // Sign out the user (clears Supabase auth cookies)
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Sign out error:", error);
      return NextResponse.json(
        { error: "Failed to sign out" },
        { status: 500 }
      );
    }

    // ⭐ NEW: Clear application cookies to prevent cross-account pollution
    const response = NextResponse.json({ success: true }, { status: 200 });
    clearOnboardingCookie(response);

    return response;
  } catch (error) {
    console.error("Signout endpoint error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
```

**Why This Fixes Issue #1:**
- Before: Only Supabase cookies cleared → onboarding cookie persists
- After: Both Supabase + application cookies cleared → clean slate
- New user signs in → no stale cookie → correct onboarding flow

---

### Step 3: Update Proxy (Simplify)

**File:** `src/proxy.ts`

**Changes:**

```typescript
// Add import
import {
  getPostAuthDestination,
  setOnboardingCookie,
  hasOnboardingCookie,
} from "@/lib/auth/routing";

// ── Flow 2: Valid cookie → auto-redirect to destination ──
// BEFORE:
if (user && shouldRedirectAuthenticated(pathname)) {
  const onboardingCookie = request.cookies.get("onboarding-complete");
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = onboardingCookie ? "/trackers" : "/onboarding";
  const redirectResponse = NextResponse.redirect(redirectUrl);
  supabaseResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  return redirectResponse;
}

// AFTER:
if (user && shouldRedirectAuthenticated(pathname)) {
  const next = request.nextUrl.searchParams.get("next"); // ⭐ NEW: Read ?next
  
  // Check cookie first (optimization)
  const cookieExists = hasOnboardingCookie(request);
  
  // If cookie exists, assume onboarded (skip DB query)
  if (cookieExists) {
    const destination = getPostAuthDestination(true, next);
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = destination;
    redirectUrl.search = ""; // Clear ?next after reading
    const redirectResponse = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }
  
  // No cookie - query DB to determine onboarding status
  const { data: profile } = await supabase
    .from("profiles")
    .select("has_completed_onboarding")
    .eq("user_id", user.id)
    .single();
  
  const hasCompleted = profile?.has_completed_onboarding ?? false;
  const destination = getPostAuthDestination(hasCompleted, next);
  
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = destination.split("?")[0]; // Path only
  redirectUrl.search = destination.includes("?") 
    ? destination.split("?")[1] 
    : ""; // Preserve ?next if returned
  
  const redirectResponse = NextResponse.redirect(redirectUrl);
  supabaseResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  
  // Set cookie if onboarded (optimization for next request)
  if (hasCompleted) {
    setOnboardingCookie(redirectResponse);
  }
  
  return redirectResponse;
}

// ── Flow 2b: REMOVE ENTIRELY ──
// This flow is now handled by Flow 2 above
// No need for separate "check onboarding on every route" logic
```

**Simplification:**
- **Before:** Two separate flows (Flow 2 + Flow 2b) with duplicate logic
- **After:** One flow that handles both cases
- **Benefit:** Single decision point, easier to reason about

---

### Step 4: Update Email Login Form

**File:** `src/app/login/login-form.tsx`

**Changes:**

```typescript
const handleEmailLogin = async (e: React.FormEvent) => {
  e.preventDefault();
  setLoadingProvider("email");
  setError(null);

  try {
    const supabase = createBrowserClient();

    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      throw authError;
    }

    // ⭐ NEW: Preserve ?next parameter if present
    const next = searchParams.get("next");
    const destination = next 
      ? `/?next=${encodeURIComponent(next)}` 
      : "/";

    // Hard navigation to home - proxy will handle routing
    window.location.href = destination;
  } catch (err) {
    // ... error handling unchanged
  }
};
```

**Why:**
- Read `?next` from URL (set by proxy when redirecting to login)
- Pass it to `/` so proxy can use it for routing decision
- Proxy will validate and use it (via `getPostAuthDestination()`)

---

### Step 5: Update Email Signup Form

**File:** `src/app/signup/signup-form.tsx`

**Changes:** Identical to login form

```typescript
const handleEmailSignup = async (e: React.FormEvent) => {
  // ... validation unchanged

  try {
    // Step 1: Create user server-side (atomic with profile)
    const response = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || "Signup failed");
    }

    // Step 2: Sign in with newly created credentials
    const supabase = createBrowserClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      throw signInError;
    }

    // ⭐ NEW: Preserve ?next parameter if present
    const next = searchParams.get("next");
    const destination = next 
      ? `/?next=${encodeURIComponent(next)}` 
      : "/";

    // Hard navigation to home - proxy will handle onboarding redirect
    console.log("[Signup] Sign-in successful, navigating to", destination);
    window.location.href = destination;
  } catch (err) {
    // ... error handling unchanged
  }
};
```

---

### Step 6: Update OAuth Callback

**File:** `src/app/auth/callback/route.ts`

**Changes:**

```typescript
export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const errorDescription = requestUrl.searchParams.get("error_description");
  const state = requestUrl.searchParams.get("state"); // ⭐ NEW: OAuth state
  const origin = requestUrl.origin;

  // Check for OAuth provider errors first
  if (errorDescription) {
    console.error("OAuth provider error:", errorDescription);
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(errorDescription)}`
    );
  }

  // If there's a code, exchange it for a session
  if (code) {
    const supabase = await createServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // Get authenticated user
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return NextResponse.redirect(
          `${origin}/login?error=${encodeURIComponent("No user found")}`
        );
      }

      // Check if profile exists (for existing OAuth users)
      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      // Create profile if missing (new OAuth signup)
      if (!profile) {
        const serviceSupabase = createServiceRoleClient();
        const { error: profileError } = await serviceSupabase
          .from("profiles")
          .insert({
            user_id: user.id,
            subscription_tier: "free",
            flex_credits_remaining: 40,
            flex_credits_monthly_allowance: 0,
            daily_slots: 0,
            weekly_slots: 0,
            history_retention_days: 14,
            email_delivery_enabled: false,
            has_completed_onboarding: false,
            first_brief_used: false,
          });

        if (profileError) {
          console.error("Failed to create profile for OAuth user:", profileError);
          return NextResponse.redirect(
            `${origin}/login?error=${encodeURIComponent("Profile creation failed")}`
          );
        }
      }

      // ⭐ NEW: Preserve destination from OAuth state
      // State contains the original ?next param (URL-encoded)
      let destination = "/";
      if (state) {
        try {
          const decodedState = decodeURIComponent(state);
          // Security: Validate against allowed destinations
          if (isAllowedDestination(decodedState)) {
            destination = `/?next=${encodeURIComponent(decodedState)}`;
          }
        } catch (e) {
          console.error("Failed to decode OAuth state:", e);
          // Fall back to default destination
        }
      }

      // Success - delete anonymous session cookie to prevent dual identity
      // Redirect to destination - proxy will handle onboarding check
      const response = NextResponse.redirect(`${origin}${destination}`);
      deleteAnonSessionCookie(response);
      return response;
    }

    // If there's an error during code exchange, redirect to login with error message
    console.error("Auth callback error:", error);
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error.message)}`
    );
  }

  // No code provided - redirect to login
  return NextResponse.redirect(`${origin}/login`);
}
```

**Note:** OAuth `state` parameter preservation requires also updating login/signup forms:

```typescript
// In handleSocialLogin/handleSocialSignup:
const next = searchParams.get("next");
const { error: authError } = await supabase.auth.signInWithOAuth({
  provider,
  options: {
    redirectTo,
    queryParams: {
      // ⭐ NEW: Preserve ?next in OAuth state
      state: next ? encodeURIComponent(next) : undefined,
    },
  },
});
```

**Security Note:** OAuth state is visible to provider. Only pass internal paths, never sensitive data.

---

### Step 7: Update Onboarding Completion

**File:** `src/app/(app)/onboarding/OnboardingFlow.tsx`

**Changes:**

```typescript
"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation"; // ⭐ NEW: Add useSearchParams
import { OnboardingHeader } from "./OnboardingHeader";
import { ProfileStep, type ProfileData } from "./ProfileStep";
import { FirstWatchStep } from "./FirstWatchStep";
import { getPostOnboardingDestination } from "@/lib/auth/routing"; // ⭐ NEW

export function OnboardingFlow({ initialProfile }: OnboardingFlowProps) {
  const router = useRouter();
  const searchParams = useSearchParams(); // ⭐ NEW
  const [step, setStep] = useState<1 | 2>(1);
  const [profileData, setProfileData] = useState(initialProfile);

  // ... handleProfileContinue, handleSkip unchanged

  const handleComplete = () => {
    // ⭐ NEW: Read preserved destination and validate
    const next = searchParams.get("next");
    const destination = getPostOnboardingDestination(next);
    
    console.log("[Onboarding] Complete - navigating to", destination);
    router.push(destination);
  };

  // ... rest unchanged
}
```

**Why:**
- After onboarding → go to preserved destination (e.g., `/explore`)
- Falls back to `/trackers` if no valid destination
- Security: Uses `getPostOnboardingDestination()` for validation

---

### Step 8: Update Tests

**Files to Update:**

1. **`src/app/api/auth/signout/__tests__/route.test.ts`**
   - Add test: "should clear onboarding-complete cookie"
   - Mock `clearOnboardingCookie()`
   - Verify cookie deletion

2. **`src/__tests__/middleware.test.ts`** (if exists)
   - Test `?next` parameter preservation
   - Test allowed destination validation
   - Test onboarding + destination flow

3. **`e2e/auth.spec.ts`** (if exists)
   - E2E test: Sign in → preserve destination
   - E2E test: Sign out → sign up → onboarding (no pollution)
   - E2E test: OAuth → preserve destination

4. **NEW: `src/lib/auth/__tests__/routing.test.ts`**
   - Unit tests for routing service
   - Test `isAllowedDestination()`
   - Test `getPostAuthDestination()`
   - Test `getPostOnboardingDestination()`
   - Test cookie helpers

---

## Trade-Offs and Alternatives Considered

### Trade-Off 1: OAuth State Parameter vs. Session Storage

**Chosen:** OAuth state parameter

**Alternative:** Store `?next` in server-side session before OAuth redirect

**Rationale:**
- State parameter is built for this use case
- No server-side session needed (stateless)
- Works with Edge runtime (middleware compatible)

**Downside:**
- State visible to OAuth provider (not sensitive data)
- Slightly more complex (encode/decode)

---

### Trade-Off 2: Session-Scoped Cookie vs. Persistent Cookie

**Chosen:** Session-scoped (no `maxAge`)

**Alternative:** Persistent cookie with maxAge (e.g., 30 days)

**Rationale:**
- Session-scoped is more privacy-friendly
- Clears automatically on browser close
- Easier to reason about: "Cookie lifetime = logged-in session lifetime"

**Downside:**
- Requires DB query after browser close/reopen (first request)
- Must explicitly clear on sign-out (easy to forget)

**Mitigation:**
- Centralized cookie management in routing service
- Clear separation: `setOnboardingCookie()` / `clearOnboardingCookie()`
- Tests enforce correct usage

---

### Trade-Off 3: Proxy Business Logic vs. API Route

**Chosen:** Keep minimal logic in proxy, delegate to routing service

**Alternative:** Move ALL routing to API route (e.g., `/api/auth/redirect`)

**Rationale:**
- Proxy (middleware) is already in request path (no extra round-trip)
- Edge runtime performance (faster than serverless cold start)
- Simpler for users: One redirect, not two

**Downside:**
- Proxy can't use Node.js APIs (Edge runtime limitations)
- Harder to test (requires mocking NextRequest/NextResponse)

**Mitigation:**
- Extract pure functions to routing service (testable)
- Proxy only handles HTTP concerns (cookies, redirects)

---

### Alternative Architecture: Client-Side Routing Decision

**Not Chosen:** Make client decide where to go after auth

**Why Rejected:**
- Requires exposing onboarding status to client (security concern)
- Race condition: Client reads stale data, navigates wrong
- Hard to keep in sync with server-side protection

---

## Security Considerations

### 1. Open Redirect Prevention

**Risk:** Attacker crafts URL `/login?next=https://evil.com`

**Mitigation:**
- Allow-list in `isAllowedDestination()`
- Only internal paths allowed
- Reject absolute URLs, protocol-relative URLs

**Code:**
```typescript
const ALLOWED_DESTINATIONS = [
  "/trackers",
  "/explore",
  "/feed",
  "/settings",
  "/onboarding",
] as const;

export function isAllowedDestination(path: string | null): boolean {
  if (!path) return false;
  
  // Reject absolute URLs
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return false;
  }
  
  // Reject protocol-relative URLs
  if (path.startsWith("//")) {
    return false;
  }
  
  // Must start with /
  if (!path.startsWith("/")) {
    return false;
  }
  
  // Check against allow-list
  return ALLOWED_DESTINATIONS.some(
    (allowed) => path === allowed || path.startsWith(`${allowed}/`)
  );
}
```

---

### 2. Cookie Security

**Attributes:**
- `httpOnly: false` - Readable by client (for debugging, analytics)
  - **Trade-off:** Less secure, but onboarding status is not sensitive
  - Attacker gaining onboarding cookie can't access data (still needs auth)
  
- `sameSite: "lax"` - CSRF protection
  - Allows normal navigation (GET requests)
  - Blocks CSRF attacks (POST from different site)

- `secure: true` (production) - HTTPS only
  - Prevents cookie theft over HTTP

- `path: "/"` - Available across entire site
  - Proxy needs to read on any route

---

### 3. OAuth State Validation

**Risk:** Attacker manipulates OAuth state to redirect victim

**Mitigation:**
- Validate state against allow-list (same as `?next`)
- Reject if not in allowed destinations
- Log suspicious attempts (monitoring)

---

## Performance Impact

### Before: DB Query on Every Request (Flow 2b)

```
User visits /trackers (no cookie)
  → Proxy checks cookie: NOT FOUND
  → Query DB: has_completed_onboarding
  → Set cookie
  → Proceed

User visits /feed (cookie exists)
  → Proxy checks cookie: FOUND
  → Skip DB query ✅
  → Proceed
```

**Problem:** First request after browser close triggers DB query

---

### After: Same Performance, Better Correctness

```
User visits /trackers (no cookie, just signed in)
  → Proxy Flow 2: Check cookie: NOT FOUND
  → Query DB: has_completed_onboarding
  → Set cookie
  → Proceed

User visits /feed (cookie exists)
  → Proxy Flow 2: Check cookie: FOUND
  → Skip DB query ✅
  → Proceed

User signs out
  → Cookie cleared ✅
  
New user signs in
  → No stale cookie ✅
  → Correct onboarding flow
```

**No regression:** Same DB query frequency, but now correct behavior.

---

## Migration Strategy

### Phase 1: Add Routing Service (Non-Breaking)

1. Create `src/lib/auth/routing.ts` (new file)
2. Write unit tests (`src/lib/auth/__tests__/routing.test.ts`)
3. Deploy - no usage yet, no risk

**Validation:** Tests pass, bundle size impact minimal

---

### Phase 2: Update Sign-Out (Critical Bug Fix)

1. Update `/api/auth/signout/route.ts` to call `clearOnboardingCookie()`
2. Update tests
3. Deploy - fixes cross-account cookie pollution immediately

**Validation:**
- E2E test: Sign out → sign up → verify onboarding required
- Manual test: Same browser, different accounts

**Risk:** LOW - Only adds cookie deletion, no breaking changes

---

### Phase 3: Update Proxy (Routing Delegation)

1. Update `src/proxy.ts` to use routing service
2. Simplify Flow 2 + remove Flow 2b
3. Update middleware tests
4. Deploy

**Validation:**
- E2E tests: All auth flows work
- Monitor error rate (Sentry)
- Monitor redirect counts (analytics)

**Risk:** MEDIUM - Core routing logic change
**Mitigation:** Feature flag if needed, rollback plan

---

### Phase 4: Update Auth Forms (Destination Preservation)

1. Update `login-form.tsx`, `signup-form.tsx`, `auth/callback/route.ts`
2. Add `?next` parameter passing
3. Update OAuth to use state parameter
4. Update `OnboardingFlow.tsx`
5. Deploy

**Validation:**
- E2E test: Visit `/explore` → login → lands back on `/explore`
- Monitor conversion funnel (PostHog)

**Risk:** LOW - Additive change, degrades gracefully

---

### Phase 5: Cleanup & Documentation

1. Remove comments referencing old flows
2. Update inline docs
3. Add architecture decision record (ADR)
4. Update `CLAUDE.md` with new patterns

---

## Success Criteria

### Functional Requirements

- ✅ **Issue #1 Fixed:** New account in same browser → onboarding required
- ✅ **Issue #2 Fixed:** All auth flows use consistent routing pattern
- ✅ **Issue #3 Fixed:** No duplicate onboarding checks
- ✅ **Issue #4 Fixed:** `?next` parameter preserved and respected
- ✅ **Issue #5 Fixed:** Clear separation of concerns

### Non-Functional Requirements

- ✅ **Performance:** No regression in DB query frequency
- ✅ **Security:** Open redirect prevented via allow-list
- ✅ **Testability:** Pure functions, 100% unit test coverage
- ✅ **Maintainability:** Single source of truth for routing

### Test Coverage

- ✅ Unit tests: `src/lib/auth/__tests__/routing.test.ts` (15+ tests)
- ✅ API tests: Sign-out clears cookie
- ✅ E2E tests: Cross-account flow, destination preservation

---

## Rollback Plan

### If Phase 2 (Sign-Out) Breaks

**Symptom:** Users can't sign out, or errors on sign-out

**Rollback:**
```typescript
// Remove clearOnboardingCookie() call
const response = NextResponse.json({ success: true }, { status: 200 });
// clearOnboardingCookie(response); // ⬅️ Comment out
return response;
```

**Impact:** Cross-account bug returns, but sign-out works

---

### If Phase 3 (Proxy) Breaks

**Symptom:** Redirect loops, users stuck on login

**Rollback:**
```typescript
// Revert proxy.ts to previous version
git revert <commit-hash>
git push
```

**Impact:** Old routing logic returns, but stable

---

### If Phase 4 (Destination Preservation) Breaks

**Symptom:** Users land on wrong page after login

**Rollback:**
```typescript
// In login-form.tsx, remove ?next passing
window.location.href = "/"; // ⬅️ Back to hardcoded
```

**Impact:** Destination preservation lost, but auth works

---

## Future Enhancements

### 1. Analytics Events

Add tracking for routing decisions:

```typescript
export function getPostAuthDestination(
  hasCompletedOnboarding: boolean,
  next?: string | null
): string {
  const destination = /* ... logic ... */;
  
  // Track routing decision
  trackAuthRouting({
    has_completed_onboarding: hasCompletedOnboarding,
    requested_destination: next,
    final_destination: destination,
  });
  
  return destination;
}
```

**Use Case:** Understand user journeys, optimize conversion funnel

---

### 2. Smart Defaults Based on Context

```typescript
// If user was on /explore/tech → preserve category
// After login → /explore/tech, not just /explore
export function getPostAuthDestination(
  hasCompletedOnboarding: boolean,
  next?: string | null
): string {
  // ... existing logic
  
  // Smart default: If no ?next, infer from referer
  if (!next && referer) {
    const refererPath = new URL(referer).pathname;
    if (isAllowedDestination(refererPath)) {
      return refererPath;
    }
  }
  
  return DEFAULT_DESTINATION;
}
```

---

### 3. Multi-Step Onboarding with Checkpoints

```typescript
// Track onboarding progress: profile_complete, first_watch_created
export function getPostAuthDestination(
  onboardingStatus: {
    profileComplete: boolean;
    firstWatchCreated: boolean;
  },
  next?: string | null
): string {
  if (!onboardingStatus.profileComplete) {
    return "/onboarding/profile";
  }
  if (!onboardingStatus.firstWatchCreated) {
    return "/onboarding/watch";
  }
  // ... rest
}
```

---

## Appendix: File Change Summary

| File | Change Type | Lines Changed | Risk Level |
|------|-------------|---------------|------------|
| `src/lib/auth/routing.ts` | NEW | ~200 | LOW (new file) |
| `src/lib/auth/__tests__/routing.test.ts` | NEW | ~300 | LOW (tests) |
| `src/app/api/auth/signout/route.ts` | MODIFY | +3 | LOW (add cookie clear) |
| `src/proxy.ts` | MODIFY | ~50 | MEDIUM (core logic) |
| `src/app/login/login-form.tsx` | MODIFY | +5 | LOW (read param) |
| `src/app/signup/signup-form.tsx` | MODIFY | +5 | LOW (read param) |
| `src/app/auth/callback/route.ts` | MODIFY | +20 | MEDIUM (OAuth state) |
| `src/app/(app)/onboarding/OnboardingFlow.tsx` | MODIFY | +5 | LOW (read param) |

**Total:** 8 files, ~600 lines (including tests)

---

## References

### Related Documentation

- **Proxy Architecture:** `src/proxy.ts` (lines 1-29 - header comments)
- **Anonymous Session:** `src/lib/auth/anonymous.ts` (full file)
- **Explore Page UX:** `docs/technical/explore-page-implementation.md:51` (issue #4 documented)
- **Middleware Tests:** `docs/middleware-test-coverage.md` (redirect patterns)

### Security Resources

- OWASP: Open Redirect Vulnerability
- Next.js Security Best Practices: Middleware
- Supabase Auth: Server-Side Patterns

---

## Implementation Checklist

### Phase 1: Routing Service
- [ ] Create `src/lib/auth/routing.ts`
- [ ] Write unit tests (15+ test cases)
- [ ] Verify tests pass
- [ ] Review security (allow-list, validation)

### Phase 2: Sign-Out Fix
- [ ] Update `src/app/api/auth/signout/route.ts`
- [ ] Update sign-out tests
- [ ] E2E test: cross-account flow
- [ ] Deploy to staging
- [ ] Manual QA: sign out → sign up
- [ ] Deploy to production
- [ ] Monitor error rates (24h)

### Phase 3: Proxy Simplification
- [ ] Update `src/proxy.ts` (Flow 2 + remove Flow 2b)
- [ ] Update middleware tests
- [ ] E2E tests: all auth flows
- [ ] Deploy to staging
- [ ] Load test (if applicable)
- [ ] Deploy to production
- [ ] Monitor redirect metrics (24h)

### Phase 4: Destination Preservation
- [ ] Update `login-form.tsx`
- [ ] Update `signup-form.tsx`
- [ ] Update `auth/callback/route.ts` (OAuth state)
- [ ] Update `OnboardingFlow.tsx`
- [ ] E2E test: destination preservation
- [ ] Deploy to staging
- [ ] Manual QA: `/explore` → login → `/explore`
- [ ] Deploy to production
- [ ] Monitor conversion funnel (7d)

### Phase 5: Documentation
- [ ] Update `CLAUDE.md` (auth patterns)
- [ ] Write ADR (architecture decision record)
- [ ] Update inline comments
- [ ] Create migration guide for team

---

**END OF PLAN**
