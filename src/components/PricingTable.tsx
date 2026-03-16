"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

interface Tier {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  cta: string;
  ctaHref: string | null;
  highlight: boolean;
  tierKey: "free" | "starter" | "pro" | "business";
}

interface PricingTableProps {
  currentTier: string | null;
  returnUrl?: string;
}

const tiers: Tier[] = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Create one brief + explore templates",
    features: [
      "1 brief",
      "No scheduled briefings",
      "40 lifetime Flex Credits",
      "Browse curated briefs (free)",
      "Ask about briefs (1 credit)",
      "14 days history",
      "Share links",
    ],
    cta: "Start Free",
    ctaHref: "/sign-up",
    highlight: false,
    tierKey: "free",
  },
  {
    name: "Starter",
    price: "$7.99",
    period: "per month",
    description: "Autopilot for your top priority",
    features: [
      "5 briefs",
      "1 daily + 4 weekly briefings",
      "300 Flex Credits / month",
      "Email delivery",
      "90 days history",
      "All Free features",
    ],
    cta: "Upgrade to Starter",
    ctaHref: null,
    highlight: true,
    tierKey: "starter",
  },
  {
    name: "Pro",
    price: "$19.99",
    period: "per month",
    description: "Your daily research stack",
    features: [
      "25 briefs",
      "5 daily + 20 weekly briefings",
      "1,500 Flex Credits / month",
      "Priority generation queue",
      "1 year history",
      "All Starter features",
    ],
    cta: "Upgrade to Pro",
    ctaHref: null,
    highlight: false,
    tierKey: "pro",
  },
  {
    name: "Business",
    price: "$49.99",
    period: "per month",
    description: "Team intelligence at scale",
    features: [
      "100 briefs",
      "15 daily + 85 weekly briefings",
      "5,000 Flex Credits / month",
      "Shared workspaces",
      "2 years history",
      "All Pro features",
    ],
    cta: "Contact Sales",
    ctaHref: "/contact",
    highlight: false,
    tierKey: "business",
  },
];

export function PricingTable({ currentTier, returnUrl }: PricingTableProps) {
  const handleCTAClick = async (tier: Tier) => {
    // For paid tiers (starter/pro), create checkout session via API
    if (tier.tierKey === "starter" || tier.tierKey === "pro") {
      try {
        const response = await fetch("/api/stripe/create-checkout-session", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ tier: tier.tierKey, returnUrl }),
        });

        const data = await response.json();

        if (data.success && data.url) {
          window.location.assign(data.url);
        } else {
          console.error("Failed to create checkout session:", data.message);
          alert("Failed to start checkout. Please try again.");
        }
      } catch (error) {
        console.error("Error creating checkout session:", error);
        alert("Failed to start checkout. Please try again.");
      }
    } else if (tier.ctaHref) {
      // For free tier or contact sales, navigate normally
      window.location.assign(tier.ctaHref);
    }
  };

  return (
    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
      {tiers.map((tier) => {
        const isCurrentTier = currentTier === tier.tierKey;
        const isDisabled = isCurrentTier;

        return (
          <div
            key={tier.name}
            data-testid={`pricing-tier-${tier.tierKey}`}
            className={cn(
              "relative flex flex-col rounded-md border bg-card p-8 shadow-sm",
              tier.highlight && "border-2 border-primary shadow-md",
              !tier.highlight && "border-border",
            )}
          >
            {tier.highlight && (
              <div className="absolute -top-4 left-0 right-0 mx-auto w-fit rounded-full bg-primary px-4 py-1 text-sm font-semibold text-primary-foreground">
                Recommended
              </div>
            )}

            <div className="mb-6">
              <h3 className="text-2xl font-bold text-card-foreground">
                {tier.name}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {tier.description}
              </p>
            </div>

            <div className="mb-6">
              <div className="flex items-baseline">
                <span className="text-4xl font-bold text-card-foreground">
                  {tier.price}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {tier.period}
              </p>
            </div>

            <ul className="mb-8 flex-1 space-y-3">
              {tier.features.map((feature) => (
                <li key={feature} className="flex items-start">
                  <Check className="mr-3 h-5 w-5 flex-shrink-0 text-accent" />
                  <span className="text-sm text-foreground">{feature}</span>
                </li>
              ))}
            </ul>

            <Button
              onClick={() => handleCTAClick(tier)}
              disabled={isDisabled}
              variant={tier.highlight ? "default" : "outline"}
              className={cn(
                "w-full",
                tier.highlight &&
                  "bg-primary text-primary-foreground hover:bg-primary/90",
                isDisabled && "cursor-not-allowed opacity-50",
              )}
            >
              {isCurrentTier ? "Current Plan" : tier.cta}
            </Button>
          </div>
        );
      })}
    </div>
  );
}
