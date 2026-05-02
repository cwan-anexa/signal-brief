import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { countSlotsByType } from "@/lib/db/repositories/automation-slot-repository";
import { TIER_LIMITS } from "@/lib/tier/limits";
import type { SubscriptionTier } from "@/lib/tier/limits";
import { CreateWatchContent } from "./CreateWatchContent";
import { routes } from "@/lib/routing";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Create Brief",
};

export default async function CreateBriefPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect(routes.login());
  }

  const supabase = await createServerClient();

  // Fetch profile and slot data in parallel
  let profile: {
    industry: string | null;
    role: string | null;
    company_size: string | null;
    primary_market: string | null;
    subscription_tier: string | null;
  } | null = null;
  let weeklyCount = 0;
  let watchCount = 0;

  try {
    const [profileResult, weekly, trackerCountResult] = await Promise.all([
      supabase
        .from("profiles")
        .select(
          "industry, role, company_size, primary_market, subscription_tier",
        )
        .eq("user_id", userId)
        .single(),
      countSlotsByType(supabase, userId, "weekly"),
      supabase
        .from("briefs")
        .select("id", { count: "exact", head: true })
        .eq("owner_user_id", userId),
    ]);

    profile = profileResult.data;
    weeklyCount = weekly;
    watchCount = trackerCountResult.count ?? 0;
  } catch (error) {
    console.error("Failed to load brief creation data:", error);
    // Continue with defaults — free tier, no slots, no briefs
  }

  const tier = (profile?.subscription_tier ?? "free") as SubscriptionTier;
  const limits = TIER_LIMITS[tier];
  // Brief configs are now unlimited (v3.1: brief count is not capped by tier)
  const atLimit = false;

  return (
    <CreateWatchContent
      profileDefaults={{
        industry: profile?.industry ?? null,
        role: profile?.role ?? null,
        primaryMarket: profile?.primary_market ?? null,
      }}
      tierContext={{
        tier,
        dailySlotsUsed: 0,
        dailySlotsMax: 0, // v3.1: daily slots removed
        weeklySlotsUsed: weeklyCount,
        weeklySlotsMax: limits.weekly_slots,
        creditsRemaining: 0,
      }}
      watchCount={watchCount}
      watchMax={Infinity}
      atLimit={atLimit}
    />
  );
}
