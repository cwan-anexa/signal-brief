import { createServerClient } from "@/lib/supabase/server";
import { PricingTable } from "@/components/PricingTable";

export const metadata = {
  title: "Pricing - SignalBrief",
  description: "Choose your plan. Start free. Upgrade for automation.",
};

// Force dynamic rendering to check user authentication state
export const dynamic = "force-dynamic";

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ returnUrl?: string }>;
}) {
  // Get current user and tier if logged in
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let currentTier: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("subscription_tier")
      .eq("user_id", user.id)
      .single();

    currentTier = profile?.subscription_tier || null;
  }

  const params = await searchParams;
  const returnUrl = params.returnUrl;

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          Choose Your Plan
        </h1>
        <p className="mt-4 text-xl text-muted-foreground">
          Start free. Upgrade for automation.
        </p>
      </div>

      {/* Pricing Table */}
      <div className="mt-16">
        <PricingTable currentTier={currentTier} returnUrl={returnUrl} />
      </div>

      {/* FAQ Section */}
      <div className="mt-24">
        <h2 className="text-center text-3xl font-bold text-foreground">
          Frequently Asked Questions
        </h2>
        <dl className="mx-auto mt-12 max-w-3xl space-y-8">
          <div>
            <dt className="text-lg font-semibold text-foreground">
              What are Flex Credits?
            </dt>
            <dd className="mt-2 text-muted-foreground">
              Flex Credits are currency for manual actions like asking questions
              (~1 credit) or manual refresh (~8 credits). Free tier gets 40
              lifetime credits, paid tiers get monthly allowances.
            </dd>
          </div>
          <div>
            <dt className="text-lg font-semibold text-foreground">
              What&apos;s the difference between daily and weekly briefings?
            </dt>
            <dd className="mt-2 text-muted-foreground">
              Automation slots let you set trackers to generate automatically
              without consuming credits. Daily briefings run every morning,
              weekly briefings run once per week.
            </dd>
          </div>
          <div>
            <dt className="text-lg font-semibold text-foreground">
              Can I cancel anytime?
            </dt>
            <dd className="mt-2 text-muted-foreground">
              Yes, you can cancel your subscription at any time. You&apos;ll
              retain access to paid features until the end of your billing
              period.
            </dd>
          </div>
          <div>
            <dt className="text-lg font-semibold text-foreground">
              Can I upgrade or downgrade my plan?
            </dt>
            <dd className="mt-2 text-muted-foreground">
              Yes, you can change your plan at any time. Upgrades take effect
              immediately, downgrades take effect at the end of your current
              billing period.
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
