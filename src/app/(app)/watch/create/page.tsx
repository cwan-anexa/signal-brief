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
  title: "Create Watch",
};

export default async function CreateWatchPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect(routes.login());
  }

  const supabase = await createServerClient();

  // Fetch profile and slot data in parallel
  let profile: { industry: string | null; role: string | null; company_size: string | null; primary_market: string | null; subscription_tier: string | null } | null = null;
  let dailyCount = 0;
  let weeklyCount = 0;
  let watchCount = 0;

  try {
    const [profileResult, daily, weekly, trackerCountResult] = await Promise.all([
      supabase
        .from("profiles")
        .select(
          "industry, role, company_size, primary_market, subscription_tier"
        )
        .eq("user_id", userId)
        .single(),
      countSlotsByType(supabase, userId, "daily"),
      countSlotsByType(supabase, userId, "weekly"),
      supabase
        .from("trackers")
        .select("id", { count: "exact", head: true })
        .eq("owner_user_id", userId),
    ]);

    profile = profileResult.data;
    dailyCount = daily;
    weeklyCount = weekly;
    watchCount = trackerCountResult.count ?? 0;
  } catch (error) {
    console.error("Failed to load watch creation data:", error);
    // Continue with defaults — free tier, no slots, no watches
  }

  const tier = (profile?.subscription_tier ?? "free") as SubscriptionTier;
  const limits = TIER_LIMITS[tier];
  const atLimit = watchCount >= limits.trackers_max;

  return (
    <CreateWatchContent
      profileDefaults={{
        industry: profile?.industry ?? null,
        role: profile?.role ?? null,
        primaryMarket: profile?.primary_market ?? null,
      }}
      tierContext={{
        tier,
        dailySlotsUsed: dailyCount,
        dailySlotsMax: limits.daily_slots,
        weeklySlotsUsed: weeklyCount,
        weeklySlotsMax: limits.weekly_slots,
        creditsRemaining: 0,
      }}
      watchCount={watchCount}
      watchMax={limits.trackers_max}
      atLimit={atLimit}
    />
  );
}
