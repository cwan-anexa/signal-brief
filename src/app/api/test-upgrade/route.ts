import { NextResponse } from "next/server";
import { createServerClient, createServiceRoleClient } from "@/lib/supabase/server";
import { getTierLimits, getNextResetDate } from "@/lib/stripe/client";

/**
 * Test Manual Upgrade
 * Manually upgrades current user to test tier provisioning
 * GET /api/test-upgrade?tier=starter
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tier = searchParams.get("tier") || "starter";

  try {
    // Get current user
    const supabase = await createServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }

    // Get tier limits
    const tierKey = tier as "starter" | "pro" | "business";
    const limits = getTierLimits(tierKey);

    console.log(`[test-upgrade] Upgrading user ${user.id} to ${tier}`, limits);

    // Update profile using service role client (bypasses RLS)
    const serviceSupabase = createServiceRoleClient();
    const { data: updated, error: updateError } = await serviceSupabase
      .from("profiles")
      .update({
        subscription_tier: tier,
        daily_slots: limits.daily_slots,
        weekly_slots: limits.weekly_slots,
        flex_credits_remaining: limits.flex_credits_remaining,
        flex_credits_monthly_allowance: limits.flex_credits_monthly_allowance,
        history_retention_days: limits.history_retention_days,
        credits_reset_date: getNextResetDate().toISOString(),
      })
      .eq("user_id", user.id)
      .select()
      .single();

    if (updateError) {
      console.error("[test-upgrade] Update failed:", updateError);
      return NextResponse.json(
        {
          error: updateError.message,
          code: updateError.code,
          details: updateError.details,
          hint: updateError.hint,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Upgraded to ${tier}`,
      profile: updated,
    });
  } catch (error) {
    console.error("[test-upgrade] Error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
