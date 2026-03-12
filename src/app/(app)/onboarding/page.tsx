import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { OnboardingFlow } from "./OnboardingFlow";
import { routes } from "@/lib/routing";

export default async function OnboardingPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect(routes.login());
  }

  const supabase = await createServerClient();

  // Fetch profile
  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "industry, role, company_size, primary_market, has_completed_onboarding"
    )
    .eq("user_id", userId)
    .single();

  // If already completed onboarding, redirect to briefs
  if (profile?.has_completed_onboarding === true) {
    // Cookie recovery: redirect through API route that restores the
    // onboarding-complete cookie before sending to /briefs
    redirect("/api/auth/onboarding-recovery");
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
