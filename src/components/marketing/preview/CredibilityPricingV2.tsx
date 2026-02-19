import Link from "next/link";
import { PricingTable } from "@/components/PricingTable";
import { Eye, Mail, Filter, UnlockKeyhole } from "lucide-react";

interface CredibilityPricingV2Props {
  briefCount: number;
}

function formatBriefCount(count: number): string {
  const rounded = Math.floor(count / 100) * 100;
  return `${rounded.toLocaleString()}+`;
}

export function CredibilityPricingV2({ briefCount }: CredibilityPricingV2Props) {
  const deliveryLabel =
    briefCount >= 100
      ? `${formatBriefCount(briefCount)} briefs delivered`
      : "Daily briefs, delivered";

  const metrics = [
    {
      icon: Eye,
      label: "50+ curated watches",
      description: "Watches",
    },
    {
      icon: Mail,
      label: deliveryLabel,
      description: "Delivery",
    },
    {
      icon: Filter,
      label: "Distilled, not aggregated",
      description: "Quality",
    },
    {
      icon: UnlockKeyhole,
      label: "Free to explore, no card required",
      description: "Access",
    },
  ];

  return (
    <section className="py-16 lg:py-24" data-testid="credibility-pricing-v2">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Metrics strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {metrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <div
                key={metric.description}
                className="flex flex-col items-center text-center"
                data-testid={`credibility-metric-${metric.description.toLowerCase()}`}
              >
                <div className="mb-3 rounded-md bg-muted/50 p-3">
                  <Icon className="h-6 w-6 text-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  {metric.label}
                </p>
              </div>
            );
          })}
        </div>

        {/* Pricing section */}
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold mb-3">
            Start free. Scale when ready.
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            All curated watches are free to follow. Pay only for custom watches
            and automation.
          </p>
        </div>

        {/* Pricing table */}
        <div data-testid="pricing-table-wrapper">
          <PricingTable currentTier={null} />
        </div>

        {/* Link to full pricing page */}
        <div className="text-center mt-8">
          <Link
            href="/pricing"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors underline underline-offset-4"
          >
            See full pricing details →
          </Link>
        </div>
      </div>
    </section>
  );
}
