/**
 * Credit Repository
 *
 * Database operations for Flex Credits system:
 * - Check credit balance
 * - Deduct credits for actions
 * - Record credit transactions (audit log)
 * - Query transaction history
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/db/types";
import type { CreditAction } from "@/lib/tier/limits";
import { CREDIT_COSTS } from "@/lib/tier/limits";

// Use generated database types
type CreditTransaction = Database["public"]["Tables"]["credit_transactions"]["Row"];
type CreditTransactionInsert = Database["public"]["Tables"]["credit_transactions"]["Insert"];
type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

export interface CreditBalance {
  remaining: number;
  monthly_allowance: number;
  reset_date: string | null;
}

export interface DeductCreditsResult {
  success: boolean;
  new_balance: number;
  transaction_id: string | null;
  error?: string;
}

export interface TransactionHistoryOptions {
  limit?: number;
  offset?: number;
  action_type?: string;
}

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

/**
 * Deduct credits for an action with transaction logging (ATOMIC)
 *
 * Uses database-level transaction to ensure atomicity:
 * 1. Check if user has enough credits (with row lock)
 * 2. Deduct credits from profile
 * 3. Log transaction in credit_transactions
 *
 * All operations succeed or fail together.
 *
 * Returns success status and new balance.
 */
export async function deductCredits(
  supabase: SupabaseClient<Database>,
  userId: string,
  action: CreditAction,
  relatedId?: string,
  metadata?: Record<string, unknown>
): Promise<DeductCreditsResult> {
  const cost = CREDIT_COSTS[action];

  // Call the atomic PostgreSQL function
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

  // Parse the JSONB result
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
  // 1. Get current balance
  const balance = await getCreditBalance(supabase, userId);
  if (!balance) {
    return false;
  }

  // 2. Add credits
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

  // 3. Log transaction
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

/**
 * Get user's transaction history
 */
export async function getTransactionHistory(
  supabase: SupabaseClient<Database>,
  userId: string,
  options: TransactionHistoryOptions = {}
): Promise<{ transactions: CreditTransaction[]; total: number }> {
  const { limit = 20, offset = 0, action_type } = options;

  // Build query
  let query = supabase
    .from("credit_transactions")
    .select("*", { count: "exact" })
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  // Filter by action type if provided
  if (action_type) {
    query = query.eq("action_type", action_type);
  }

  // Apply pagination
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

/**
 * Reset monthly credits for paid tiers
 * Called by monthly cron job
 */
export async function resetMonthlyCredits(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<boolean> {
  // Get user profile
  const { data: profile, error: fetchError } = await supabase
    .from("profiles")
    .select("subscription_tier, flex_credits_monthly_allowance")
    .eq("user_id", userId)
    .single();

  if (fetchError || !profile) {
    console.error("Error fetching profile for credit reset:", fetchError);
    return false;
  }

  // Skip free tier (they don't get monthly resets)
  if (profile.subscription_tier === "free") {
    return true;
  }

  const monthlyAllowance = profile.flex_credits_monthly_allowance ?? 0;

  // Reset credits to monthly allowance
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

  // Log transaction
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
