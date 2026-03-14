"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { PageHeader } from "@/components/PageHeader";
import { routes } from "@/lib/routing";
import { SubscriptionManagement } from "@/components/SubscriptionManagement";
import { SignOutButton } from "@/components/SignOutButton";
import { ProfileSection } from "@/components/settings/ProfileSection";
import { ThemeSettings } from "@/components/settings/ThemeSettings";
import { EmailPreferencesSection } from "@/components/settings/EmailPreferencesSection";
import { PrivacySection } from "@/components/settings/PrivacySection";

interface SettingsContentProps {
  userEmail: string | undefined;
  tierDisplayName: string;
  profile: {
    subscription_tier: string;
    stripe_customer_id: string | null;
    stripe_subscription_id: string | null;
    flex_credits_remaining: number | null;
    flex_credits_monthly_allowance: number | null;
    credits_reset_date: string | null;
    daily_slots: number | null;
    weekly_slots: number | null;
    email_delivery_enabled: boolean | null;
    history_retention_days: number | null;
  };
}

const VALID_TABS = ["account", "preferences", "usage"] as const;
type TabValue = (typeof VALID_TABS)[number];

function isValidTab(value: string | null): value is TabValue {
  return VALID_TABS.includes(value as TabValue);
}

export function SettingsContent({
  userEmail,
  tierDisplayName,
  profile,
}: SettingsContentProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const tabParam = searchParams.get("tab");
  const activeTab: TabValue = isValidTab(tabParam) ? tabParam : "account";

  function handleTabChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", value);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <div
      className="min-h-screen bg-background"
      data-testid="settings-loaded"
    >
      <div className="mx-auto max-w-3xl px-4 py-8">
        <PageHeader title="Settings" borderBottom />

        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList variant="line">
            <TabsTrigger value="account">Account</TabsTrigger>
            <TabsTrigger value="preferences">Preferences</TabsTrigger>
            <TabsTrigger value="usage">Usage</TabsTrigger>
          </TabsList>

          {/* Account Tab */}
          <TabsContent value="account">
            <div className="space-y-6 pt-6">
              {/* Account Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Account Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <span className="text-sm text-muted-foreground">Email</span>
                    <p className="font-medium text-foreground">{userEmail}</p>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground">
                      Current Plan
                    </span>
                    <p className="font-medium text-foreground">
                      {tierDisplayName}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Plan & Billing */}
              <Card>
                <CardHeader>
                  <CardTitle>Plan &amp; Billing</CardTitle>
                </CardHeader>
                <CardContent>
                  {profile.stripe_customer_id ? (
                    <SubscriptionManagement
                      customerId={profile.stripe_customer_id}
                      subscriptionId={profile.stripe_subscription_id}
                      tier={profile.subscription_tier}
                    />
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground">
                        You are on the{" "}
                        <span className="font-medium text-foreground">
                          {tierDisplayName}
                        </span>{" "}
                        plan.
                      </p>
                      {profile.subscription_tier === "free" && (
                        <Link href={routes.pricing()}>
                          <Button>Upgrade Plan</Button>
                        </Link>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Sign Out */}
              <Card>
                <CardHeader>
                  <CardTitle>Sign Out</CardTitle>
                </CardHeader>
                <CardContent>
                  <SignOutButton />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Preferences Tab */}
          <TabsContent value="preferences">
            <div className="space-y-6 pt-6">
              {/* Theme */}
              <Card>
                <CardHeader>
                  <CardTitle>Theme &amp; Appearance</CardTitle>
                </CardHeader>
                <CardContent>
                  <ThemeSettings />
                </CardContent>
              </Card>

              {/* Email Preferences */}
              <Card>
                <CardHeader>
                  <CardTitle>Email Preferences</CardTitle>
                </CardHeader>
                <CardContent>
                  <EmailPreferencesSection
                    emailDeliveryEnabled={profile.email_delivery_enabled ?? false}
                    subscriptionTier={profile.subscription_tier}
                  />
                </CardContent>
              </Card>

              {/* Privacy */}
              <Card>
                <CardHeader>
                  <CardTitle>Privacy</CardTitle>
                </CardHeader>
                <CardContent>
                  <PrivacySection />
                </CardContent>
              </Card>

              {/* Profile */}
              <Card>
                <CardHeader>
                  <CardTitle>Profile</CardTitle>
                </CardHeader>
                <CardContent>
                  <ProfileSection />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Usage Tab */}
          <TabsContent value="usage">
            <div className="space-y-6 pt-6">
              {/* Flex Credits */}
              <Card>
                <CardHeader>
                  <CardTitle>Flex Credits</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <span className="text-sm text-muted-foreground">
                      Credits Remaining
                    </span>
                    <p className="text-2xl font-bold text-foreground">
                      {profile.flex_credits_remaining ?? 0}
                      {(profile.flex_credits_monthly_allowance ?? 0) > 0 && (
                        <span className="text-base font-normal text-muted-foreground">
                          {" "}
                          / {profile.flex_credits_monthly_allowance}
                        </span>
                      )}
                    </p>
                  </div>
                  {profile.credits_reset_date && (
                    <div>
                      <span className="text-sm text-muted-foreground">
                        Resets on
                      </span>
                      <p className="font-medium text-foreground">
                        {new Date(
                          profile.credits_reset_date
                        ).toLocaleDateString("en-US", {
                          month: "long",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  )}
                  {profile.subscription_tier === "free" && (
                    <p className="text-sm text-muted-foreground">
                      Free tier credits are lifetime and do not reset. Upgrade
                      for monthly credits.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Automation Slots */}
              <Card>
                <CardHeader>
                  <CardTitle>Automation</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <span className="text-sm text-muted-foreground">
                      Daily Briefings
                    </span>
                    <p className="font-medium text-foreground">
                      {profile.daily_slots ?? 0}{" "}
                      {(profile.daily_slots ?? 0) !== 1 ? "briefings" : "briefing"}
                    </p>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground">
                      Weekly Briefings
                    </span>
                    <p className="font-medium text-foreground">
                      {profile.weekly_slots ?? 0}{" "}
                      {(profile.weekly_slots ?? 0) !== 1 ? "briefings" : "briefing"}
                    </p>
                  </div>
                  <Link href="/briefs" className="inline-block pt-1">
                    <Button variant="outline">Manage Briefs &rarr;</Button>
                  </Link>
                </CardContent>
              </Card>

              {/* Data Retention */}
              <Card>
                <CardHeader>
                  <CardTitle>Data Retention</CardTitle>
                </CardHeader>
                <CardContent>
                  <div>
                    <span className="text-sm text-muted-foreground">
                      History Retention
                    </span>
                    <p className="font-medium text-foreground">
                      {profile.history_retention_days ?? 0} days
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
