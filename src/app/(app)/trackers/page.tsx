/**
 * Trackers Management Page
 *
 * Displays user's trackers with automation slot assignments.
 * Allows creating, editing, and scheduling trackers.
 */

import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { routes } from "@/lib/routing";
import { TrackersContent } from "./TrackersContent";

export const metadata = {
  title: "My Watches",
  description: "Manage your watches and automation schedules",
};

export default async function TrackersPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect(routes.login());
  }

  const supabase = await createServerClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("has_completed_onboarding")
    .eq("user_id", userId)
    .single();

  if (!profile?.has_completed_onboarding) {
    redirect(routes.onboarding());
  }

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <TrackersContent />
    </div>
  );
}
