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
  const [profileResult, dailyCount, weeklyCount, trackerCountResult] =
    await Promise.all([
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

  const profile = profileResult.data;
  const tier = (profile?.subscription_tier ?? "free") as SubscriptionTier;
  const limits = TIER_LIMITS[tier];
  const watchCount = trackerCountResult.count ?? 0;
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
