import { redirect, notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { findById } from "@/lib/db/repositories/brief-config-repository";
import {
  getTrackerSlot,
  countSlotsByType,
} from "@/lib/db/repositories/automation-slot-repository";
import { TIER_LIMITS } from "@/lib/tier/limits";
import type { SubscriptionTier } from "@/lib/tier/limits";
import { EditWatchContent } from "./EditWatchContent";
import { routes } from "@/lib/routing";

export default async function EditBriefPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { userId } = await auth();

  if (!userId) {
    redirect(routes.login());
  }

  const supabase = await createServerClient();
  const { id } = await params;
  const tracker = await findById(supabase, id);

  if (!tracker) {
    notFound();
  }

  if (tracker.owner_user_id !== userId) {
    redirect(routes.briefs());
  }

  // Fetch profile and slot data in parallel
  let profile: {
    industry: string | null;
    role: string | null;
    company_size: string | null;
    primary_market: string | null;
    subscription_tier: string | null;
  } | null = null;
  let slot: { slot_type: string } | null = null;
  let dailyCount = 0;
  let weeklyCount = 0;

  try {
    const [profileResult, slotResult, daily, weekly] = await Promise.all([
      supabase
        .from("profiles")
        .select(
          "industry, role, company_size, primary_market, subscription_tier",
        )
        .eq("user_id", userId)
        .single(),
      getTrackerSlot(supabase, id),
      countSlotsByType(supabase, userId, "daily"),
      countSlotsByType(supabase, userId, "weekly"),
    ]);

    profile = profileResult.data;
    slot = slotResult;
    dailyCount = daily;
    weeklyCount = weekly;
  } catch (error) {
    console.error("Failed to load edit brief data:", error);
    // Continue with defaults — free tier, no slots
  }

  const tier = (profile?.subscription_tier ?? "free") as SubscriptionTier;
  const limits = TIER_LIMITS[tier];
  const currentCadence = slot?.slot_type ?? "manual";

  return (
    <EditWatchContent
      tracker={tracker}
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
        creditsRemaining: 0, // Not needed for edit
      }}
      currentCadence={currentCadence as "daily" | "weekly" | "manual"}
    />
  );
}
