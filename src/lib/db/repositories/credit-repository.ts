/**
 * Credit Repository
 *
 * Database operations for Flex Credits system:
 * - Check credit balance (including reserved credits)
 * - Reserve/Confirm/Release credits (atomic reservation pattern)
 * - Record credit transactions (audit log)
 * - Query transaction history
 *
 * ## Credit Reservation Pattern
 *
 * All credit-consuming operations MUST use the reservation pattern:
 *
 * ```typescript
 * // 1. Reserve credits atomically (fast, ~50ms)
 * const reservation = await reserveCredits(supabase, userId, "manual_refresh", trackerId);
 * if (!reservation.success) return error("Insufficient credits");
 *
 * try {
 *   // 2. Perform the expensive operation (slow, 30-60s)
 *   const result = await doExpensiveWork();
 *
 *   // 3. Confirm reservation on success (converts reserved → deducted)
 *   await confirmReservation(supabase, reservation.reservation_id, { digest_id: result.id });
 * } catch (error) {
 *   // 4. Release reservation on failure (credits become available again)
 *   await releaseReservation(supabase, reservation.reservation_id, error.message);
 *   throw error;
 * }
 * ```
 *
 * This prevents race conditions where concurrent requests see the same
 * balance and all pass the credit check (TOCTOU vulnerability).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/db/types";
import type { CreditAction } from "@/lib/tier/limits";
import { CREDIT_COSTS } from "@/lib/tier/limits";

// Use generated database types
type CreditTransaction = Database["public"]["Tables"]["credit_transactions"]["Row"];
type CreditTransactionInsert = Database["public"]["Tables"]["credit_transactions"]["Insert"];
type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

// ============================================================================
// Types
// ============================================================================

export interface CreditBalance {
  /** Total credits remaining (includes reserved) */
  remaining: number;
  /** Credits currently reserved by in-flight operations */
  reserved: number;
  /** Credits actually available for new operations */
  available: number;
  monthly_allowance: number;
  reset_date: string | null;
}

export interface ReserveCreditsResult {
  success: boolean;
  reservation_id: string | null;
  credits_reserved: number;
  credits_available: number;
  error?: string;
}

export interface ConfirmReservationResult {
  success: boolean;
  transaction_id: string | null;
  new_balance: number;
  credits_deducted: number;
  error?: string;
}

export interface ReleaseReservationResult {
  success: boolean;
  credits_released: number;
  credits_available: number;
  error?: string;
}

export interface TransactionHistoryOptions {
  limit?: number;
  offset?: number;
  action_type?: string;
}

// ============================================================================
// Balance
// ============================================================================

/**
 * Get user's current credit balance (including reservation info)
 */
export async function getCreditBalance(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<CreditBalance | null> {
  // Query known columns; credits_reserved is added by migration and not yet in generated types
  const { data, error } = await supabase
    .from("profiles")
    .select("flex_credits_remaining, flex_credits_monthly_allowance, credits_reset_date")
    .eq("user_id", userId)
    .single();

  if (error) {
    console.error("Error fetching credit balance:", error);
    return null;
  }

  const remaining = data.flex_credits_remaining ?? 0;
  // credits_reserved added by migration, not in generated types yet
  const reserved = (data as unknown as Record<string, unknown>).credits_reserved as number ?? 0;

  return {
    remaining,
    reserved,
    available: remaining - reserved,
    monthly_allowance: data.flex_credits_monthly_allowance ?? 0,
    reset_date: data.credits_reset_date,
  };
}

// ============================================================================
// Credit Reservation Pattern (Reserve → Confirm/Release)
// ============================================================================

/**
 * Reserve credits for an upcoming operation.
 *
 * Atomically checks available balance (remaining - already reserved),
 * locks the row, and increments the reserved counter. Returns a
 * reservation_id to use with confirmReservation or releaseReservation.
 *
 * The reservation expires after `ttlMinutes` (default: 5 minutes).
 * Expired reservations are cleaned up by expire_stale_credit_reservations().
 *
 * @param supabase - Supabase client
 * @param userId - User to reserve credits for
 * @param action - The credit action type (determines cost from CREDIT_COSTS)
 * @param relatedId - Optional related entity ID (e.g., tracker_id)
 * @param metadata - Optional metadata to store with the reservation
 * @param ttlMinutes - Reservation TTL in minutes (default: 5)
 */
export async function reserveCredits(
  supabase: SupabaseClient<Database>,
  userId: string,
  action: CreditAction,
  relatedId?: string,
  metadata?: Record<string, unknown>,
  ttlMinutes = 5
): Promise<ReserveCreditsResult> {
  const cost = CREDIT_COSTS[action];

  // @ts-expect-error - RPC function added by migration, types will be regenerated
  const { data, error } = await supabase.rpc("reserve_credits", {
    p_user_id: userId,
    p_amount: cost,
    p_action_type: action,
    p_related_id: relatedId ?? null,
    p_metadata: (metadata as Json) ?? null,
    p_ttl_minutes: ttlMinutes,
  });

  if (error) {
    console.error("Error calling reserve_credits:", error);
    return {
      success: false,
      reservation_id: null,
      credits_reserved: 0,
      credits_available: 0,
      error: `Database error: ${error.message}`,
    };
  }

  const result = data as {
    success: boolean;
    reservation_id?: string;
    credits_reserved?: number;
    credits_available?: number;
    error?: string;
    credits_required?: number;
  };

  if (!result.success) {
    return {
      success: false,
      reservation_id: null,
      credits_reserved: 0,
      credits_available: result.credits_available ?? 0,
      error: result.error ?? "Failed to reserve credits",
    };
  }

  return {
    success: true,
    reservation_id: result.reservation_id ?? null,
    credits_reserved: result.credits_reserved ?? cost,
    credits_available: result.credits_available ?? 0,
  };
}

/**
 * Confirm a credit reservation after successful operation.
 *
 * Converts reserved credits into an actual deduction:
 * - Decrements flex_credits_remaining
 * - Decrements credits_reserved
 * - Creates credit_transaction record
 * - Marks reservation as confirmed
 *
 * @param supabase - Supabase client
 * @param reservationId - The reservation ID from reserveCredits
 * @param metadata - Optional additional metadata (merged with reservation metadata)
 */
export async function confirmReservation(
  supabase: SupabaseClient<Database>,
  reservationId: string,
  metadata?: Record<string, unknown>
): Promise<ConfirmReservationResult> {
  // @ts-expect-error - RPC function added by migration, types will be regenerated
  const { data, error } = await supabase.rpc("confirm_credit_reservation", {
    p_reservation_id: reservationId,
    p_metadata: (metadata as Json) ?? null,
  });

  if (error) {
    console.error("Error calling confirm_credit_reservation:", error);
    return {
      success: false,
      transaction_id: null,
      new_balance: 0,
      credits_deducted: 0,
      error: `Database error: ${error.message}`,
    };
  }

  const result = data as {
    success: boolean;
    transaction_id?: string;
    new_balance?: number;
    credits_deducted?: number;
    error?: string;
  };

  if (!result.success) {
    return {
      success: false,
      transaction_id: null,
      new_balance: 0,
      credits_deducted: 0,
      error: result.error ?? "Failed to confirm reservation",
    };
  }

  return {
    success: true,
    transaction_id: result.transaction_id ?? null,
    new_balance: result.new_balance ?? 0,
    credits_deducted: result.credits_deducted ?? 0,
  };
}

/**
 * Release a credit reservation after a failed operation.
 *
 * Returns reserved credits back to the available pool:
 * - Decrements credits_reserved (credits become available again)
 * - Does NOT change flex_credits_remaining (was never deducted)
 * - Marks reservation as released with reason
 *
 * @param supabase - Supabase client
 * @param reservationId - The reservation ID from reserveCredits
 * @param reason - Why the reservation was released (for audit trail)
 */
export async function releaseReservation(
  supabase: SupabaseClient<Database>,
  reservationId: string,
  reason = "operation_failed"
): Promise<ReleaseReservationResult> {
  // @ts-expect-error - RPC function added by migration, types will be regenerated
  const { data, error } = await supabase.rpc("release_credit_reservation", {
    p_reservation_id: reservationId,
    p_reason: reason,
  });

  if (error) {
    console.error("Error calling release_credit_reservation:", error);
    return {
      success: false,
      credits_released: 0,
      credits_available: 0,
      error: `Database error: ${error.message}`,
    };
  }

  const result = data as {
    success: boolean;
    credits_released?: number;
    credits_available?: number;
    error?: string;
  };

  if (!result.success) {
    return {
      success: false,
      credits_released: 0,
      credits_available: 0,
      error: result.error ?? "Failed to release reservation",
    };
  }

  return {
    success: true,
    credits_released: result.credits_released ?? 0,
    credits_available: result.credits_available ?? 0,
  };
}

// ============================================================================
// Legacy: Direct deduction (kept for backward compatibility)
// Prefer reserveCredits → confirmReservation for new code.
// ============================================================================

export interface DeductCreditsResult {
  success: boolean;
  new_balance: number;
  transaction_id: string | null;
  error?: string;
}

/**
 * Deduct credits directly (atomic, no reservation).
 *
 * @deprecated Use reserveCredits + confirmReservation for operations that
 * take more than a few milliseconds. This function is only safe for
 * instant operations where there's no gap between check and deduct.
 */
export async function deductCredits(
  supabase: SupabaseClient<Database>,
  userId: string,
  action: CreditAction,
  relatedId?: string,
  metadata?: Record<string, unknown>
): Promise<DeductCreditsResult> {
  const cost = CREDIT_COSTS[action];

  // @ts-expect-error - RPC function added by migration, types will be regenerated after migration
  const { data, error } = await supabase.rpc('atomic_deduct_credits_for_digest', {
    p_user_id: userId,
    p_credits_required: cost,
    p_action_type: action,
    p_tracker_id: relatedId ?? null,
    p_metadata: (metadata as Json) ?? null,
  });

  if (error) {
    console.error("Error calling atomic_deduct_credits_for_digest:", error);
    return {
      success: false,
      new_balance: 0,
      transaction_id: null,
      error: `Database error: ${error.message}`,
    };
  }

  const result = data as {
    success: boolean;
    transaction_id?: string;
    new_balance?: number;
    credits_deducted?: number;
    error?: string;
    credits_required?: number;
    credits_available?: number;
  };

  if (!result.success) {
    return {
      success: false,
      new_balance: result.credits_available ?? 0,
      transaction_id: null,
      error: result.error ?? "Unknown error during credit deduction",
    };
  }

  return {
    success: true,
    new_balance: result.new_balance ?? 0,
    transaction_id: result.transaction_id ?? null,
  };
}

// ============================================================================
// Credit Addition (refills, upgrades, admin adjustments)
// ============================================================================

/**
 * Add credits to user account (for refills, upgrades, admin adjustments)
 */
export async function addCredits(
  supabase: SupabaseClient<Database>,
  userId: string,
  amount: number,
  actionType: "monthly_reset" | "tier_upgrade" | "admin_adjustment",
  metadata?: Record<string, unknown>
): Promise<boolean> {
  const balance = await getCreditBalance(supabase, userId);
  if (!balance) {
    return false;
  }

  const newBalance = balance.remaining + amount;

  const profileUpdate: ProfileUpdate = {
    flex_credits_remaining: newBalance,
  };

  const { error: updateError } = await supabase
    .from("profiles")
    .update(profileUpdate)
    .eq("user_id", userId);

  if (updateError) {
    console.error("Error adding credits:", updateError);
    return false;
  }

  const transaction: CreditTransactionInsert = {
    user_id: userId,
    amount,
    action_type: actionType,
    metadata: (metadata as Json) ?? null,
  };

  const { error: txError } = await supabase
    .from("credit_transactions")
    .insert(transaction);

  if (txError) {
    console.error("Error logging credit addition:", txError);
  }

  return true;
}

// ============================================================================
// Transaction History
// ============================================================================

/**
 * Get user's transaction history
 */
export async function getTransactionHistory(
  supabase: SupabaseClient<Database>,
  userId: string,
  options: TransactionHistoryOptions = {}
): Promise<{ transactions: CreditTransaction[]; total: number }> {
  const { limit = 20, offset = 0, action_type } = options;

  let query = supabase
    .from("credit_transactions")
    .select("*", { count: "exact" })
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (action_type) {
    query = query.eq("action_type", action_type);
  }

  query = query.range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) {
    console.error("Error fetching transaction history:", error);
    return { transactions: [], total: 0 };
  }

  return {
    transactions: data ?? [],
    total: count ?? 0,
  };
}

// ============================================================================
// Monthly Reset
// ============================================================================

/**
 * Reset monthly credits for paid tiers
 * Called by monthly cron job
 */
export async function resetMonthlyCredits(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<boolean> {
  const { data: profile, error: fetchError } = await supabase
    .from("profiles")
    .select("subscription_tier, flex_credits_monthly_allowance")
    .eq("user_id", userId)
    .single();

  if (fetchError || !profile) {
    console.error("Error fetching profile for credit reset:", fetchError);
    return false;
  }

  if (profile.subscription_tier === "free") {
    return true;
  }

  const monthlyAllowance = profile.flex_credits_monthly_allowance ?? 0;

  const profileUpdate: ProfileUpdate = {
    flex_credits_remaining: monthlyAllowance,
    credits_reset_date: new Date(
      new Date().setMonth(new Date().getMonth() + 1)
    ).toISOString(),
  };

  const { error: updateError } = await supabase
    .from("profiles")
    .update(profileUpdate)
    .eq("user_id", userId);

  if (updateError) {
    console.error("Error resetting monthly credits:", updateError);
    return false;
  }

  const transaction: CreditTransactionInsert = {
    user_id: userId,
    amount: monthlyAllowance,
    action_type: "monthly_reset",
    metadata: {
      reset_date: new Date().toISOString(),
    },
  };

  const { error: txError } = await supabase
    .from("credit_transactions")
    .insert(transaction);

  if (txError) {
    console.error("Error logging monthly reset transaction:", txError);
  }

  return true;
}
