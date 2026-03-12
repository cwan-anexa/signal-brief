/**
 * Credit Repository
 *
 * Database operations for Flex Credits system:
 * - Check credit balance
 * - Deduct credits atomically (primary mechanism)
 * - Refund credits on failure
 * - Record credit transactions (audit log)
 * - Query transaction history
 *
 * ## Deduct → Refund Pattern
 *
 * All credit-consuming operations use:
 * 1. deductCredits() — atomic deduction upfront
 * 2. refundCredits() — restore credits if operation fails
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/db/types";
import type { CreditAction } from "@/lib/tier/limits";
import { CREDIT_COSTS } from "@/lib/tier/limits";

// Use generated database types
type CreditTransaction = Database["public"]["Tables"]["credit_transactions"]["Row"];

// ============================================================================
// Types
// ============================================================================

export interface CreditBalance {
  remaining: number;        // = available (no reservation split)
  monthly_allowance: number;
  reset_date: string | null;
}

export interface DeductCreditsResult {
  success: boolean;
  new_balance: number;
  transaction_id: string | null;
  error?: string;
}

export interface RefundCreditsResult {
  success: boolean;
  new_balance: number;
  refund_transaction_id: string | null;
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
 * Get user's current credit balance
 */
export async function getCreditBalance(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<CreditBalance | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("flex_credits_remaining, flex_credits_monthly_allowance, credits_reset_date")
    .eq("user_id", userId)
    .single();

  if (error) {
    console.error("Error fetching credit balance:", error);
    return null;
  }

  return {
    remaining: data.flex_credits_remaining ?? 0,
    monthly_allowance: data.flex_credits_monthly_allowance ?? 0,
    reset_date: data.credits_reset_date,
  };
}

// ============================================================================
// Credit Deduction (primary mechanism)
// ============================================================================

/**
 * Deduct credits atomically via RPC.
 *
 * This is the PRIMARY mechanism for credit deduction. Uses the
 * atomic_deduct_credits_for_digest RPC to check balance and deduct
 * in a single transaction, preventing race conditions.
 *
 * If the subsequent operation fails, use refundCredits() to restore.
 */
export async function deductCredits(
  supabase: SupabaseClient<Database>,
  userId: string,
  action: CreditAction,
  relatedId?: string,
  metadata?: Record<string, unknown>
): Promise<DeductCreditsResult> {
  const cost = CREDIT_COSTS[action];

  const { data, error } = await supabase.rpc('atomic_deduct_credits_for_digest', {
    p_user_id: userId,
    p_credits_required: cost,
    p_action_type: action,
    p_tracker_id: relatedId ?? '',
    p_metadata: metadata as Json | undefined,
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
// Credit Refund (restore credits on failure)
// ============================================================================

/**
 * Refund credits after a failed operation.
 *
 * Restores previously deducted credits and records a refund transaction
 * for the audit trail. Optionally links to the original transaction.
 */
export async function refundCredits(
  supabase: SupabaseClient<Database>,
  userId: string,
  amount: number,
  action: CreditAction,
  relatedId?: string,
  reason?: string,
  originalTransactionId?: string
): Promise<RefundCreditsResult> {
  const { data, error } = await supabase.rpc("refund_credits", {
    p_user_id: userId,
    p_amount: amount,
    p_action_type: action,
    p_related_id: relatedId,
    p_reason: reason ?? "operation_failed",
    p_original_transaction_id: originalTransactionId,
    p_metadata: null,
  });

  if (error) {
    console.error("Error calling refund_credits:", error);
    return {
      success: false,
      new_balance: 0,
      refund_transaction_id: null,
      error: `Database error: ${error.message}`,
    };
  }

  const result = data as {
    success: boolean;
    new_balance?: number;
    refund_transaction_id?: string;
    error?: string;
  };

  if (!result.success) {
    return {
      success: false,
      new_balance: 0,
      refund_transaction_id: null,
      error: result.error ?? "Failed to refund credits",
    };
  }

  return {
    success: true,
    new_balance: result.new_balance ?? 0,
    refund_transaction_id: result.refund_transaction_id ?? null,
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
  const { data, error } = await supabase.rpc("add_credits_atomic", {
    p_user_id: userId,
    p_amount: amount,
    p_action_type: actionType,
    p_metadata: metadata as Json | undefined,
  });

  if (error) {
    console.error("Error calling add_credits_atomic:", error);
    return false;
  }

  const result = data as { success: boolean; error?: string };
  return result.success;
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
  // Still need to fetch tier and allowance to check for free tier skip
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

  const { data, error } = await supabase.rpc("reset_monthly_credits_atomic", {
    p_user_id: userId,
    p_new_allowance: monthlyAllowance,
  });

  if (error) {
    console.error("Error calling reset_monthly_credits_atomic:", error);
    return false;
  }

  const result = data as { success: boolean; error?: string };
  return result.success;
}
