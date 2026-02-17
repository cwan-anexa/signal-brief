# Engineering Plan: Fix Stripe Checkout Post-Payment Redirect

## Context

After successful Stripe payment, users always land on `/settings` regardless of where they initiated the upgrade. A user who hits a paywall on `/watch/create` or `/explore/[id]`, navigates to `/pricing`, pays, and then gets dumped on `/settings` — losing their original context. The root cause is a hardcoded `success_url` in the checkout session API.

**Goal:** Thread a `returnUrl` through the entire payment flow so users return to the page that triggered the upgrade.

---

## 1. Architecture & Approach

**Flow after fix:**
```
Originating page (e.g. /watch/create)
  → Link to /pricing?returnUrl=/watch/create
    → PricingTable reads returnUrl from URL, passes to API
      → API validates returnUrl, builds success_url with it
        → Stripe redirects to /watch/create?upgrade_success=true
```

**No new files.** All changes extend existing code. No database changes. No new dependencies.

---

## 2. Security: Open Redirect Prevention

`returnUrl` is a user-controlled redirect target — a classic open redirect vector.

**Validation strategy (server-side, in the API route):**
- Must be a **relative path** starting with `/`
- Must NOT start with `//` (protocol-relative URL bypass)
- Must NOT contain `://` anywhere (absolute URL in path)
- Fallback to `/settings` if invalid or missing

This is sufficient because Stripe prepends `NEXT_PUBLIC_URL` as the origin — the attacker cannot control the host, only the path. Relative-path validation prevents all known open redirect patterns.

---

## 3. Workstream Breakdown

### WS1: API Route — Accept & validate `returnUrl`
**File:** `src/app/api/stripe/create-checkout-session/route.ts`

1. Add `returnUrl` to `CheckoutRequestSchema`:
   ```typescript
   returnUrl: z.string().optional()
   ```

2. Add validation function (inline, no utility file needed):
   ```typescript
   function isValidReturnUrl(url: string): boolean {
     return url.startsWith("/") && !url.startsWith("//") && !url.includes("://");
   }
   ```

3. Use validated `returnUrl` in `success_url` (line 142):
   ```typescript
   const returnPath = validatedData.returnUrl && isValidReturnUrl(validatedData.returnUrl)
     ? validatedData.returnUrl
     : "/settings";
   success_url: `${process.env.NEXT_PUBLIC_URL}${returnPath}?upgrade_success=true`,
   ```

4. Similarly update `cancel_url` (line 143) to return to pricing with `returnUrl` preserved:
   ```typescript
   cancel_url: `${process.env.NEXT_PUBLIC_URL}/pricing?upgrade_cancelled=true${validatedData.returnUrl ? `&returnUrl=${encodeURIComponent(validatedData.returnUrl)}` : ""}`,
   ```

### WS2: PricingTable — Read & forward `returnUrl`
**File:** `src/components/PricingTable.tsx`

1. Add prop: `returnUrl?: string`
2. Include in API call body: `body: JSON.stringify({ tier: tier.tierKey, returnUrl })`

### WS3: Pricing Page — Read `returnUrl` from searchParams
**File:** `src/app/(marketing)/pricing/page.tsx`

1. Add `searchParams` to page props (Promise pattern per App Router convention)
2. Extract `returnUrl` from searchParams
3. Pass to `<PricingTable returnUrl={returnUrl} />`

### WS4: Originating Pages — Append `returnUrl` to `/pricing` links

**App-context upgrade links** (these are the pages where users hit paywalls and need to return after upgrade):

| File | Line | Current | Updated |
|------|------|---------|---------|
| `src/app/(app)/settings/page.tsx` | 90 | `href="/pricing"` | `href="/pricing"` (no change — settings IS the right destination for settings-initiated upgrades) |
| `src/app/(app)/watch/create/CreateWatchContent.tsx` | 203 | `href="/pricing"` | `href="/pricing?returnUrl=/watch/create"` |
| `src/components/tracker/WatchesHeader.tsx` | 136 | `href="/pricing"` | `href="/pricing?returnUrl=/trackers"` |
| `src/components/tracker/GenerateNowButton.tsx` | 127 | `href="/pricing"` | `href="/pricing?returnUrl=/trackers"` |
| `src/components/tracker/TrackerLimits.tsx` | 62 | `href="/pricing"` | `href="/pricing?returnUrl=/trackers"` |
| `src/components/explore/CloneTrackerModal.tsx` | 132 | `href="/pricing"` | Dynamic: `href={"/pricing?returnUrl=" + encodeURIComponent(currentPath)}` (uses `usePathname()`) |
| `src/components/watch/CadencePicker.tsx` | 127, 289 | `href="/pricing"` | `href="/pricing?returnUrl=/watch/create"` |
| `src/components/CreditBalance.tsx` | 148 | `href="/pricing"` | `href="/pricing?returnUrl=/trackers"` |

**Marketing links** (no change — these are navigation, not paywall flows):
- `MarketingHeader.tsx`, `Footer.tsx`, `CredibilityPricing.tsx` — keep as `/pricing`

### WS5: Unit Tests
**File:** `src/app/api/stripe/create-checkout-session/__tests__/route.test.ts`

1. Update existing test assertion (line 78) to still pass with default `/settings`
2. Add test: valid `returnUrl` is used in `success_url`
3. Add test: missing `returnUrl` defaults to `/settings`
4. Add test: malicious `returnUrl` (e.g., `https://evil.com`, `//evil.com`) falls back to `/settings`

---

## 4. Dependency Graph

```
WS1 (API) ──────────┐
                     ├─→ WS5 (Tests)
WS2 (PricingTable) ──┤
                     │
WS3 (Pricing Page) ──┘

WS4 (Originating links) — independent, can be done in parallel with WS1-3
```

WS1-3 form the core chain and should be implemented together. WS4 is independent link updates. WS5 validates WS1.

---

## 5. Files Modified (Summary)

| File | Change |
|------|--------|
| `src/app/api/stripe/create-checkout-session/route.ts` | Add `returnUrl` to schema, validate, use in URLs |
| `src/app/api/stripe/create-checkout-session/__tests__/route.test.ts` | Add tests for returnUrl handling |
| `src/components/PricingTable.tsx` | Accept `returnUrl` prop, forward to API |
| `src/app/(marketing)/pricing/page.tsx` | Read `returnUrl` from searchParams, pass to PricingTable |
| `src/app/(app)/watch/create/CreateWatchContent.tsx` | Add `?returnUrl=/watch/create` |
| `src/components/tracker/WatchesHeader.tsx` | Add `?returnUrl=/trackers` |
| `src/components/tracker/GenerateNowButton.tsx` | Add `?returnUrl=/trackers` |
| `src/components/tracker/TrackerLimits.tsx` | Add `?returnUrl=/trackers` |
| `src/components/explore/CloneTrackerModal.tsx` | Dynamic returnUrl from `usePathname()` |
| `src/components/watch/CadencePicker.tsx` | Add `?returnUrl=/watch/create` |
| `src/components/CreditBalance.tsx` | Add `?returnUrl=/trackers` |

**Existing unit tests that assert `href="/pricing"` need updating:**
- `src/components/watch/__tests__/CadencePicker.test.tsx` (lines 71, 241)
- `src/components/tracker/__tests__/WatchesHeader.test.tsx` (line 321)
- `src/components/tracker/__tests__/GenerateNowButton.test.tsx` (line 226)

---

## 6. What We're NOT Doing

- **No success toast/banner** — that's a separate UX concern, not part of this redirect fix
- **No changes to the Stripe webhook** — the webhook provisions the tier server-side, it doesn't control the redirect
- **No changes to the portal session** — `create-portal-session` returns to `/settings` which is correct for billing management
- **No new E2E tests** — Stripe E2E tests require running `stripe:listen`; unit tests cover the redirect logic sufficiently

---

## 7. Verification

1. `pnpm tsc --noEmit` — no type errors
2. `pnpm test -- --testPathPattern=create-checkout-session` — unit tests pass
3. `pnpm test -- --testPathPattern="CadencePicker|WatchesHeader|GenerateNowButton"` — updated href assertions pass
4. Manual verification:
   - Go to `/watch/create`, hit the watch limit, click "See Plans"
   - Verify URL is `/pricing?returnUrl=/watch/create`
   - Complete Stripe checkout (test card 4242...)
   - Verify redirect lands on `/watch/create?upgrade_success=true` (not `/settings`)
   - Test cancel returns to `/pricing?upgrade_cancelled=true&returnUrl=/watch/create`
5. Security test: manually craft `returnUrl=https://evil.com` — should fall back to `/settings`
