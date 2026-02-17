import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { SubscriptionManagement } from "@/components/SubscriptionManagement";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { SignOutButton } from "@/components/SignOutButton";
import { ProfileSection } from "@/components/settings/ProfileSection";
import { ThemeSettings } from "@/components/settings/ThemeSettings";
import { EmailPreferencesSection } from "@/components/settings/EmailPreferencesSection";
import { routes } from "@/lib/routing";

export const metadata = {
  title: "Settings - News Aggregator",
  description: "Manage your account settings and subscription",
};

// Force dynamic rendering since this page requires authentication
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect(routes.login());
  }

  const supabase = await createServerClient();
  const clerkUser = await currentUser();
  const userEmail = clerkUser?.emailAddresses?.[0]?.emailAddress;

  // Get user profile with subscription info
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

  const tierDisplayName = {
    free: "Free",
    starter: "Starter",
    pro: "Pro",
    business: "Business",
  }[profile.subscription_tier] || "Free";

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="mb-8 text-3xl font-bold text-gray-900">Settings</h1>

        <div className="space-y-6">
          {/* Account Section */}
          <section className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-semibold text-gray-900">
              Account
            </h2>
            <div className="space-y-3">
              <div>
                <span className="text-sm text-gray-600">Email:</span>
                <p className="font-medium text-gray-900">{userEmail}</p>
              </div>
              <div>
                <span className="text-sm text-gray-600">Current Plan:</span>
                <p className="font-medium text-gray-900">{tierDisplayName}</p>
              </div>
            </div>
            <div className="mt-4 flex gap-3">
              {profile.subscription_tier === "free" && (
                <Link href="/pricing">
                  <Button>Upgrade Plan</Button>
                </Link>
              )}
              <SignOutButton />
            </div>
          </section>

          {/* Theme & Appearance Section */}
          <section className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-semibold text-gray-900">
              Theme & Appearance
            </h2>
            <ThemeSettings />
          </section>

          {/* Email Preferences Section */}
          <EmailPreferencesSection
            emailDeliveryEnabled={profile.email_delivery_enabled}
            subscriptionTier={profile.subscription_tier}
          />

          {/* Profile Section */}
          <ProfileSection />

          {/* Flex Credits Section */}
          <section className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-semibold text-gray-900">
              Flex Credits
            </h2>
            <div className="space-y-3">
              <div>
                <span className="text-sm text-gray-600">
                  Credits Remaining:
                </span>
                <p className="text-2xl font-bold text-gray-900">
                  {profile.flex_credits_remaining}
                  {(profile.flex_credits_monthly_allowance || 0) > 0 && (
                    <span className="text-base font-normal text-gray-600">
                      {" "}
                      / {profile.flex_credits_monthly_allowance}
                    </span>
                  )}
                </p>
              </div>
              {profile.credits_reset_date && (
                <div>
                  <span className="text-sm text-gray-600">Resets on:</span>
                  <p className="font-medium text-gray-900">
                    {new Date(profile.credits_reset_date).toLocaleDateString(
                      "en-US",
                      { month: "long", day: "numeric", year: "numeric" }
                    )}
                  </p>
                </div>
              )}
              {profile.subscription_tier === "free" && (
                <p className="text-sm text-gray-600">
                  Free tier credits are lifetime and do not reset. Upgrade for
                  monthly credits.
                </p>
              )}
            </div>
          </section>

          {/* Automation Slots Section */}
          <section className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-semibold text-gray-900">
              Automation Slots
            </h2>
            <div className="space-y-3">
              <div>
                <span className="text-sm text-gray-600">Daily Briefings:</span>
                <p className="font-medium text-gray-900">
                  {profile.daily_slots} slot{profile.daily_slots !== 1 ? "s" : ""}
                </p>
              </div>
              <div>
                <span className="text-sm text-gray-600">Weekly Briefings:</span>
                <p className="font-medium text-gray-900">
                  {profile.weekly_slots} slot{profile.weekly_slots !== 1 ? "s" : ""}
                </p>
              </div>
              <Link href="/trackers" className="mt-2 inline-block">
                <Button variant="outline">Manage Trackers →</Button>
              </Link>
            </div>
          </section>

          {/* Subscription Management Section (only for paid tiers) */}
          {profile.stripe_customer_id && (
            <section className="rounded-lg bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-semibold text-gray-900">
                Subscription
              </h2>
              <SubscriptionManagement
                customerId={profile.stripe_customer_id}
                subscriptionId={profile.stripe_subscription_id}
                tier={profile.subscription_tier}
              />
            </section>
          )}

          {/* History Retention */}
          <section className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-semibold text-gray-900">
              Data Retention
            </h2>
            <div>
              <span className="text-sm text-gray-600">
                History Retention:
              </span>
              <p className="font-medium text-gray-900">
                {profile.history_retention_days} days
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
