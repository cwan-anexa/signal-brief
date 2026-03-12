# Credit System Simplification — Engineering Plan

**Date:** 2026-03-11
**Status:** Approved
**Scope:** Replace reservation pattern with deduct→refund pattern

---

## 1. Implementation Overview

**What:** Replace the 4-function reservation pattern (reserve → confirm/release + expire cron) with a 2-function deduct → refund pattern. Remove the `credit_reservations` table and `credits_reserved` column.

**Why:** The reservation pattern introduces unnecessary complexity (4 SQL functions, 1 table, 1 cron job, TTL management, orphan handling) for a problem that deduct-first-refund-on-failure solves with 2 SQL functions and zero state management.

**Key technical insight:** `atomic_deduct_credits_for_digest()` already exists and does the right thing — `FOR UPDATE` row lock, balance check, deduct, log transaction. We only need to add its inverse (`refund_credits`) and rewire the callers.

**Dependencies:** No new external services. Builds on existing `atomic_deduct_credits_for_digest` function.

### Audit Findings Addressed

| # | Finding | Severity | How This Plan Fixes It |
|---|---------|----------|----------------------|
| 1 | `getCreditBalance` never reads `credits_reserved` | Medium | Remove `credits_reserved` entirely — single counter model |
| 2 | `addCredits` TOCTOU race condition | High | New atomic `add_credits_atomic` RPC (T2) |
| 3 | `resetMonthlyCredits` ignores in-flight reservations | High | New atomic `reset_monthly_credits_atomic` RPC (T2) + no reservations to worry about |
| 4 | Profile update + transaction insert not atomic | Medium | All operations via atomic RPC functions |
| 5 | Missing indexes on `credit_reservations` | Medium | Table dropped entirely |
| 6 | Expired reservation = free digest | Low | No expiry concept — deducted upfront, refunded on failure |
| 7 | `GREATEST(0)` masks counter drift | Low | Single counter, no reserved/remaining split to drift |

---

## 2. Architecture & Data Model

### Database Changes

**New SQL functions:**
- `refund_credits(p_user_id, p_amount, p_action_type, p_related_id, p_reason, p_original_transaction_id, p_metadata)` — atomically adds credits back + logs refund transaction
- `add_credits_atomic(p_user_id, p_amount, p_action_type, p_metadata)` — replaces non-atomic `addCredits`
- `reset_monthly_credits_atomic(p_user_id, p_new_allowance)` — replaces non-atomic `resetMonthlyCredits`

**Removed:**
- `reserve_credits()` SQL function
- `confirm_credit_reservation()` SQL function
- `release_credit_reservation()` SQL function
- `expire_stale_credit_reservations()` SQL function
- `credit_reservations` table
- `credits_reserved` column from `profiles`

### New Flow

```
Digest Generation:
  1. Auth + rate limit + cache check (unchanged)
  2. deductCredits(userId, "manual_refresh", trackerId)
     ├─ Insufficient → return error (no work done)
     └─ Success → transaction_id + new_balance
  3. generateDigest(...)
     ├─ Success → return digest + credits info
     └─ Failure → refundCredits(userId, amount, transaction_id, reason)
                  return error

Intelligence Assist:
  1. Auth + rate limit + validation (unchanged)
  2. deductCredits(userId, "ask"/"ask_live_web", developmentId)
     ├─ Insufficient → return error
     └─ Success → transaction_id
  3. callOpenAI(...)
     ├─ Success → return response + credits info
     └─ Failure → refundCredits(userId, amount, transaction_id, reason)
                  return error
```

### Repository Changes

**`credit-repository.ts` — simplified API:**

```typescript
// KEEP (simplified — remove credits_reserved logic)
export async function getCreditBalance(supabase, userId): Promise<CreditBalance>
export async function getTransactionHistory(supabase, userId, options): Promise<...>

// KEEP (remove @deprecated — this is now the primary mechanism)
export async function deductCredits(supabase, userId, action, relatedId?, metadata?): Promise<DeductCreditsResult>

// NEW
export async function refundCredits(supabase, userId, amount, action, relatedId?, reason?, originalTransactionId?): Promise<RefundCreditsResult>

// REPLACE (now calls atomic RPCs)
export async function addCredits(supabase, userId, amount, actionType, metadata?): Promise<boolean>
export async function resetMonthlyCredits(supabase, userId): Promise<boolean>

// DELETE
export async function reserveCredits(...)
export async function confirmReservation(...)
export async function releaseReservation(...)
```

### State Management

**Before:** Two counters (`flex_credits_remaining` + `credits_reserved`) with derived `available`
**After:** One counter (`flex_credits_remaining`) — what you see is what you have

**`CreditBalance` interface simplified:**
```typescript
export interface CreditBalance {
  remaining: number;        // = available (no reservation split)
  monthly_allowance: number;
  reset_date: string | null;
}
```

---

## 3. Code Reuse Analysis

| What | Reuse? | Notes |
|------|--------|-------|
| `atomic_deduct_credits_for_digest()` | **Reuse as-is** | Already correct: FOR UPDATE, check, deduct, log |
| `deductCredits()` in repository | **Keep** | Already wraps the RPC correctly, just remove `@deprecated` |
| `getCreditBalance()` | **Simplify** | Remove `credits_reserved` logic |
| `credit_transactions` table | **Reuse** | Refunds logged as positive-amount transactions |
| Rate limit logic | **Unchanged** | Already runs before credit operations |
| Cache check logic | **Unchanged** | Already prevents unnecessary deductions |

**Net-new code:** 1 SQL function (`refund_credits`), 1 repository wrapper, 2 atomic SQL functions for `addCredits`/`resetMonthlyCredits` fixes.

---

## 4. Database Performance Assessment

**Queries removed:** All `credit_reservations` queries (insert, select, update × 3 per operation) + cron scan every 2 min

**Queries changed:** None — `atomic_deduct_credits_for_digest` is already the query

**Queries added:** `refund_credits` — only on failure path (rare), same performance as deduct (single row lock + update + insert)

**Net impact:** Fewer queries per successful operation (1 deduct vs 3 reserve+confirm+cleanup). Significant reduction in write amplification.

**Indexes removed:** 2 indexes on `credit_reservations` (table being dropped)

---

## 5. Workstream Breakdown

### Task T1: Create `refund_credits` SQL function
**Description:** New SQL function that atomically adds credits back and logs a refund transaction. Mirrors `atomic_deduct_credits_for_digest` but in reverse.
**Dependencies:** None
**Estimated Complexity:** Small
**Files:**
  - `supabase/migrations/YYYYMMDD_fn_refund_credits.sql` (create)
  - `supabase/migrations/YYYYMMDD_grant_refund_credits.sql` (create)

**SQL spec:**
```sql
refund_credits(
  p_user_id TEXT,
  p_amount INTEGER,
  p_action_type TEXT,
  p_related_id UUID DEFAULT NULL,
  p_reason TEXT DEFAULT 'operation_failed',
  p_original_transaction_id UUID DEFAULT NULL,
  p_metadata JSONB DEFAULT NULL
) RETURNS JSONB
-- FOR UPDATE on profiles
-- SET flex_credits_remaining = flex_credits_remaining + p_amount
-- INSERT credit_transaction with positive amount, action_type = 'refund_' || p_action_type
-- Include original_transaction_id in metadata for audit linkage
-- Return { success, new_balance, refund_transaction_id }
```

**Verification:** Deploy migration, test via `supabase.rpc("refund_credits", ...)` locally

---

### Task T2: Create atomic `add_credits` and `reset_monthly_credits` SQL functions
**Description:** Fix the TOCTOU race conditions identified in audit by moving `addCredits` and `resetMonthlyCredits` to atomic RPC functions.
**Dependencies:** None
**Estimated Complexity:** Small
**Files:**
  - `supabase/migrations/YYYYMMDD_fn_add_credits_atomic.sql` (create)
  - `supabase/migrations/YYYYMMDD_fn_reset_monthly_credits.sql` (create)
  - `supabase/migrations/YYYYMMDD_grant_add_reset_credits.sql` (create)

**SQL spec for `add_credits_atomic`:**
```sql
-- FOR UPDATE on profiles
-- SET flex_credits_remaining = flex_credits_remaining + p_amount
-- INSERT credit_transaction
-- Return { success, new_balance }
```

**SQL spec for `reset_monthly_credits_atomic`:**
```sql
-- FOR UPDATE on profiles
-- SET flex_credits_remaining = p_new_allowance, credits_reset_date = next month
-- INSERT credit_transaction (action_type = 'monthly_reset')
-- Return { success, new_balance }
```

**Verification:** Deploy migration, test via RPC locally

---

### Task T3: Simplify `credit-repository.ts`
**Description:** Remove reservation functions, add `refundCredits` wrapper, update `addCredits`/`resetMonthlyCredits` to use atomic RPCs, simplify `getCreditBalance`.
**Dependencies:** T1, T2
**Estimated Complexity:** Medium
**Files:**
  - `src/lib/db/repositories/credit-repository.ts` (modify)
  - `src/lib/db/types.ts` (modify — remove `credit_reservations` types, add new RPC types)

**Changes:**
- Delete: `reserveCredits`, `confirmReservation`, `releaseReservation`, and their type interfaces (`ReserveCreditsResult`, `ConfirmReservationResult`, `ReleaseReservationResult`)
- Add: `refundCredits(supabase, userId, amount, action, relatedId?, reason?, originalTransactionId?)` calling `refund_credits` RPC
- Add: `RefundCreditsResult` interface
- Update: `deductCredits` — remove `@deprecated` tag, this is now the primary mechanism
- Update: `addCredits` — call `add_credits_atomic` RPC instead of read-compute-write
- Update: `resetMonthlyCredits` — call `reset_monthly_credits_atomic` RPC
- Update: `getCreditBalance` — remove `credits_reserved` cast hack, simplify interface (remove `reserved`/`available` split)

**Verification:** Unit tests pass

---

### Task T4: Rewire `digest-actions.ts`
**Description:** Replace reserve→confirm/release with deduct→refund pattern.
**Dependencies:** T3
**Estimated Complexity:** Medium
**Files:**
  - `src/app/actions/digest-actions.ts` (modify)

**Changes:**
- Replace imports: `reserveCredits, confirmReservation, releaseReservation` → `deductCredits, refundCredits`
- Remove `reservationId` variable and all reservation orchestration (lines 283-343)
- New flow:
  1. After cache miss + tracker load + first-brief check (unchanged)
  2. If credits required: `deductResult = await deductCredits(supabase, userId, "manual_refresh", trackerId, metadata)`
  3. If `!deductResult.success`: return INSUFFICIENT_CREDITS
  4. Store `deductResult.transaction_id` and `deductResult.new_balance`
  5. Try generate → on success: return digest with `credits_deducted` and `new_balance` from deduct result
  6. Catch → `await refundCredits(supabase, userId, cost, "manual_refresh", trackerId, error.message, deductResult.transaction_id)` → return error
- Remove confirm failure handling (no more confirm)
- Simplify final balance computation (use `deductResult.new_balance` directly)

**Verification:** Unit tests pass, manual test of generation + failure path

---

### Task T5: Rewire `intelligence-assist-actions.ts`
**Description:** Same deduct→refund pattern for Intelligence Assist.
**Dependencies:** T3
**Estimated Complexity:** Medium
**Files:**
  - `src/app/actions/intelligence-assist-actions.ts` (modify)

**Changes:**
- Replace imports: `reserveCredits, confirmReservation, releaseReservation` → `deductCredits, refundCredits`
- Lines 338-350: Replace `reserveCredits` → `deductCredits`
- Line 438: Remove `confirmReservation` call (credits already deducted)
- Lines 481-485: Replace `releaseReservation` → `refundCredits`
- Update response to use `deductResult.new_balance` instead of `confirmResult.new_balance`

**Verification:** Unit tests pass, manual test

---

### Task T6: Update tests
**Description:** Update all test files to reflect the simplified API.
**Dependencies:** T3, T4, T5
**Estimated Complexity:** Medium
**Files:**
  - `src/lib/db/repositories/__tests__/credit-repository.test.ts` (modify)
  - `src/app/actions/__tests__/digest-actions.test.ts` (modify)
  - `src/app/actions/__tests__/first-brief-free.test.ts` (modify)

**Changes:**
- Remove `reserveCredits`, `confirmReservation`, `releaseReservation` test suites
- Add `refundCredits` test suite (success, DB error, with/without original transaction ID)
- Update `deductCredits` tests (remove `@deprecated` references)
- Update `addCredits` tests (verify RPC call instead of read-update pattern)
- Update `resetMonthlyCredits` tests (verify RPC call)
- Update digest-actions tests: mock `deductCredits`/`refundCredits` instead of reservation functions
- Update first-brief-free tests: same mock replacement

**Verification:** All tests pass, coverage >80%

---

### Task T7: Remove reservation infrastructure (migration)
**Description:** Drop the reservation table, column, functions, and grants.
**Dependencies:** T4, T5, T6 (all callers migrated first)
**Estimated Complexity:** Small
**Files:**
  - `supabase/migrations/YYYYMMDD_drop_credit_reservations.sql` (create)

**SQL:**
```sql
-- Drop functions first (they reference the table)
DROP FUNCTION IF EXISTS reserve_credits;
DROP FUNCTION IF EXISTS confirm_credit_reservation;
DROP FUNCTION IF EXISTS release_credit_reservation;
DROP FUNCTION IF EXISTS expire_stale_credit_reservations;

-- Drop table
DROP TABLE IF EXISTS credit_reservations;

-- Remove credits_reserved column from profiles
ALTER TABLE profiles DROP COLUMN IF EXISTS credits_reserved;
```

**Verification:** Migration runs cleanly, `pnpm tsc --noEmit` passes

---

### Task T8: Update DB types
**Description:** Regenerate Supabase types or manually remove reservation-related types.
**Dependencies:** T7
**Estimated Complexity:** Small
**Files:**
  - `src/lib/db/types.ts` (modify)

**Changes:**
- Remove `credit_reservations` table type definitions
- Remove `credits_reserved` from profiles type
- Remove `reserve_credits`, `confirm_credit_reservation`, `release_credit_reservation`, `expire_stale_credit_reservations` from RPC function types
- Add `refund_credits`, `add_credits_atomic`, `reset_monthly_credits_atomic` to RPC types

**Verification:** `pnpm tsc --noEmit` passes

---

### Dependency Graph

```
[T1, T2] → T3 → [T4, T5] → T6 → T7 → T8
```

- T1 + T2: Independent SQL migrations (parallel)
- T3: Repository layer (needs T1+T2 RPCs to exist)
- T4 + T5: Server action rewiring (parallel, both need T3)
- T6: Tests (needs T4+T5 to know final API shape)
- T7: Drop old infrastructure (all callers must be migrated)
- T8: Type cleanup (needs T7 migration applied)

---

## 6. Testing Strategy

### Unit Tests

| What | Test |
|------|------|
| `deductCredits` | Success, insufficient balance, DB error |
| `refundCredits` | Success, DB error, with/without original transaction ID |
| `addCredits` (atomic) | Success, user not found, DB error |
| `resetMonthlyCredits` (atomic) | Success, free tier skip, DB error |
| `getCreditBalance` (simplified) | Success, null fields, user not found |
| `digest-actions` deduct flow | Deduct success → generate success, deduct success → generate fail → refund, insufficient credits |
| `first-brief-free` | First brief skips deduction, subsequent brief deducts |
| `intelligence-assist` deduct flow | Deduct → OpenAI success, deduct → OpenAI fail → refund |

### E2E Tests

Existing E2E tests for digest generation and Intelligence Assist should continue to pass unchanged — the user-visible behavior is identical. No new E2E tests needed for this refactor.

---

## 7. Migration & Rollout Plan

**Order:**
1. Deploy new SQL functions (T1, T2) — additive, no breaking changes
2. Deploy TypeScript changes (T3, T4, T5, T6) — switches callers to new pattern
3. Deploy drop migration (T7, T8) — removes old infrastructure

**Rollback:**
- T1/T2: `DROP FUNCTION` for new functions
- T3-T6: Git revert to reservation-based code
- T7: Cannot easily undo table drop — recommend backing up `credit_reservations` data before dropping

**Zero-downtime:** Yes. Steps 1 and 2 are additive. Step 3 removes unused code. No period where both old and new patterns need to coexist.

---

## 8. Risk Assessment

| Risk | Severity | Mitigation |
|------|----------|------------|
| Refund fails silently (credits lost) | High | Log + Sentry alert on refund failure. Refund function returns success/error — caller must handle |
| Double refund on retry | Medium | `refund_credits` uses `p_original_transaction_id` to check if refund already exists. Also, refund only called in catch blocks (no retry) |
| User sees reduced balance during generation | Low | Correct behavior — credits are committed. If generation fails, refund brings them back. Same pattern as credit card holds |
| Monthly reset during generation | Low | `FOR UPDATE` serializes the operations. Deduct locks row, reset waits (or vice versa) |

---

## 9. Verification Checklist

### Code Quality
- [ ] All reservation code removed (no `reserveCredits`/`confirmReservation`/`releaseReservation` references)
- [ ] `deductCredits` no longer marked `@deprecated`
- [ ] `addCredits` and `resetMonthlyCredits` use atomic RPCs (no read-compute-write)
- [ ] `getCreditBalance` no longer has unsafe type cast for `credits_reserved`
- [ ] TypeScript strict mode passes (`pnpm tsc --noEmit`)
- [ ] ESLint passes (`pnpm lint`)

### Testing
- [ ] All unit tests updated and passing
- [ ] Existing E2E tests still passing (no behavior change)
- [ ] Refund path tested (simulate generation failure)

### Database
- [ ] New RPC functions deployed and GRANTed
- [ ] `credit_reservations` table dropped
- [ ] `credits_reserved` column dropped from `profiles`
- [ ] Old SQL functions dropped
- [ ] No orphaned grants or policies

### What's Deleted (completeness check)
- [ ] 4 SQL functions (reserve, confirm, release, expire)
- [ ] 8 grant/RLS/policy/index migrations (superseded by drop migration)
- [ ] `credit_reservations` table + types
- [ ] `credits_reserved` column + type references
- [ ] 3 repository functions + 3 type interfaces
- [ ] All reservation orchestration in digest-actions.ts (~60 lines)
- [ ] All reservation orchestration in intelligence-assist-actions.ts (~30 lines)
