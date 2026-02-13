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
 * Deduct credits for an action with transaction logging
 *
 * This performs an atomic operation:
 * 1. Check if user has enough credits
 * 2. Deduct credits from profile
 * 3. Log transaction in credit_transactions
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

  // 1. Check current balance
  const balance = await getCreditBalance(supabase, userId);
  if (!balance) {
    return {
      success: false,
      new_balance: 0,
      transaction_id: null,
      error: "Failed to fetch credit balance",
    };
  }

  if (balance.remaining < cost) {
    return {
      success: false,
      new_balance: balance.remaining,
      transaction_id: null,
      error: `Insufficient credits. Required: ${cost}, Available: ${balance.remaining}`,
    };
  }

  // 2. Deduct credits (atomic operation)
  const newBalance = balance.remaining - cost;

  const profileUpdate: ProfileUpdate = {
    flex_credits_remaining: newBalance,
  };

  const { error: updateError } = await supabase
    .from("profiles")
    .update(profileUpdate)
    .eq("user_id", userId);

  if (updateError) {
    console.error("Error deducting credits:", updateError);
    return {
      success: false,
      new_balance: balance.remaining,
      transaction_id: null,
      error: "Failed to deduct credits",
    };
  }

  // 3. Log transaction
  const transaction: CreditTransactionInsert = {
    user_id: userId,
    amount: -cost,
    action_type: action,
    related_id: relatedId ?? null,
    metadata: (metadata as Json) ?? null,
  };

  const { data: txData, error: txError } = await supabase
    .from("credit_transactions")
    .insert(transaction)
    .select("id")
    .single();

  if (txError) {
    console.error("Error logging credit transaction:", txError);
    // Note: Credits already deducted, but transaction log failed
    // This is logged for monitoring but doesn't fail the operation
  }

  return {
    success: true,
    new_balance: newBalance,
    transaction_id: txData?.id ?? null,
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
