import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { routes } from "@/lib/routing";
import { SettingsContent } from "@/components/settings/SettingsContent";

export const metadata = {
  title: "Settings - SignalBrief",
  description: "Manage your account settings and subscription",
};

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect(routes.login());
  }

  const supabase = await createServerClient();
  const clerkUser = await currentUser();
  const userEmail = clerkUser?.emailAddresses?.[0]?.emailAddress;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select(
      `
      subscription_tier,
      stripe_customer_id,
      stripe_subscription_id,
      flex_credits_remaining,
      flex_credits_monthly_allowance,
      credits_reset_date,
      daily_slots,
      weekly_slots,
      email_delivery_enabled,
      history_retention_days
    `
    )
    .eq("user_id", userId)
    .single();

  if (profileError || !profile) {
    console.error("Failed to load profile:", profileError);
    return (
      <div className="p-8">
        <p className="text-destructive">Failed to load profile settings</p>
      </div>
    );
  }

  const tierDisplayName =
    {
      free: "Free",
      starter: "Starter",
      pro: "Pro",
      business: "Business",
    }[profile.subscription_tier] ?? "Free";

  return (
    <SettingsContent
      userEmail={userEmail}
      tierDisplayName={tierDisplayName}
      profile={profile}
    />
  );
}
