import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { OnboardingFlow } from "./OnboardingFlow";
import { routes } from "@/lib/routing";

export default async function OnboardingPage() {
  const supabase = await createServerClient();

  // Auth check
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(routes.login());
  }

  // Fetch profile
  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "industry, role, company_size, primary_market, has_completed_onboarding"
    )
    .eq("user_id", user.id)
    .single();

  // If already completed onboarding, redirect to trackers
  if (profile?.has_completed_onboarding === true) {
    redirect(routes.trackers());
  }

  return (
    <OnboardingFlow
      initialProfile={{
        industry: profile?.industry ?? null,
        role: profile?.role ?? null,
        companySize: profile?.company_size ?? null,
        primaryMarket: profile?.primary_market ?? null,
      }}
    />
  );
}
