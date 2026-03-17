import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { PricingTableWithCurrentPlan } from "@/components/PricingCurrentPlanBadge";

export const metadata: Metadata = {
  title: "Pricing — SignalBrief",
  description:
    "Start free with 50+ curated briefs. Upgrade for custom briefs and daily automation. Plans from $7.99/month.",
  openGraph: {
    title: "Pricing — SignalBrief",
    description:
      "Start free with 50+ curated briefs. Upgrade for custom briefs and daily automation. Plans from $7.99/month.",
    type: "website",
    siteName: "SignalBrief",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pricing — SignalBrief",
    description:
      "Start free with 50+ curated briefs. Upgrade for custom briefs and daily automation. Plans from $7.99/month.",
  },
  alternates: {
    canonical: "https://signalbrief.com/pricing",
  },
};

// Revalidate every 24 hours — pricing rarely changes
export const revalidate = 86400;

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ returnUrl?: string }>;
}) {
  const params = await searchParams;
  const returnUrl = params.returnUrl;

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "Is SignalBrief free?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Yes. The Free plan gives you access to 50+ curated briefs at no cost. You can follow, read, and share any curated brief without a subscription.",
              },
            },
            {
              "@type": "Question",
              name: "What do I get with a paid plan?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Paid plans let you create custom briefs tailored to your specific business needs, with automated daily delivery via email. Pro users also get higher usage limits and priority support.",
              },
            },
            {
              "@type": "Question",
              name: "Can I cancel anytime?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Yes. All paid plans are month-to-month with no long-term commitment. Cancel anytime from your Settings page and you'll retain access through the end of your billing period.",
              },
            },
            {
              "@type": "Question",
              name: "What are Flex Credits?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Flex Credits let you generate briefs on demand beyond your plan's included runs. Each credit equals one brief generation. Unused credits roll over month to month.",
              },
            },
          ],
        }}
      />

      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          Choose Your Plan
        </h1>
        <p className="mt-4 text-xl text-muted-foreground">
          Start free. Upgrade for automation.
        </p>
      </div>

      {/* Pricing Table — client component fetches current tier for logged-in users */}
      <div className="mt-16">
        <PricingTableWithCurrentPlan returnUrl={returnUrl} />
      </div>

      {/* FAQ Section */}
      <div className="mt-24">
        <h2 className="text-center text-3xl font-bold text-foreground">
          Frequently Asked Questions
        </h2>
        <dl className="mx-auto mt-12 max-w-3xl space-y-8">
          <div>
            <dt className="text-lg font-semibold text-foreground">
              Is SignalBrief free?
            </dt>
            <dd className="mt-2 text-muted-foreground">
              Yes. The Free plan gives you access to 50+ curated briefs at no
              cost. You can follow, read, and share any curated brief without a
              subscription.
            </dd>
          </div>
          <div>
            <dt className="text-lg font-semibold text-foreground">
              What do I get with a paid plan?
            </dt>
            <dd className="mt-2 text-muted-foreground">
              Paid plans let you create custom briefs tailored to your specific
              business needs, with automated daily delivery via email. Pro users
              also get higher usage limits and priority support.
            </dd>
          </div>
          <div>
            <dt className="text-lg font-semibold text-foreground">
              Can I cancel anytime?
            </dt>
            <dd className="mt-2 text-muted-foreground">
              Yes. All paid plans are month-to-month with no long-term
              commitment. Cancel anytime from your Settings page and you&apos;ll
              retain access through the end of your billing period.
            </dd>
          </div>
          <div>
            <dt className="text-lg font-semibold text-foreground">
              What are Flex Credits?
            </dt>
            <dd className="mt-2 text-muted-foreground">
              Flex Credits let you generate briefs on demand beyond your
              plan&apos;s included runs. Each credit equals one brief
              generation. Unused credits roll over month to month.
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
