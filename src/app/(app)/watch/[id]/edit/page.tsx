import { redirect, notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { findById } from "@/lib/db/repositories/tracker-repository";
import {
  getTrackerSlot,
  countSlotsByType,
} from "@/lib/db/repositories/automation-slot-repository";
import { TIER_LIMITS } from "@/lib/tier/limits";
import type { SubscriptionTier } from "@/lib/tier/limits";
import { EditWatchContent } from "./EditWatchContent";
import { routes } from "@/lib/routing";

export default async function EditWatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const supabase = await createServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect(routes.login());
  }

  const { id } = await params;
  const tracker = await findById(supabase, id);

  if (!tracker) {
    notFound();
  }

  if (tracker.owner_user_id !== user.id) {
    redirect(routes.trackers());
  }

  // Fetch profile and slot data in parallel
  const [profileResult, slot, dailyCount, weeklyCount] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "industry, role, company_size, primary_market, subscription_tier"
      )
      .eq("user_id", user.id)
      .single(),
    getTrackerSlot(supabase, id),
    countSlotsByType(supabase, user.id, "daily"),
    countSlotsByType(supabase, user.id, "weekly"),
  ]);

  const profile = profileResult.data;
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
