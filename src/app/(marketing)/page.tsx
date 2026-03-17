import type { Metadata } from "next";
import { HeroSection } from "@/components/marketing/HeroSection";
import { RecipeShowcase } from "@/components/marketing/RecipeShowcase";
import { CredibilityPricing } from "@/components/marketing/CredibilityPricing";
import { FinalCTA } from "@/components/marketing/FinalCTA";

export const metadata: Metadata = {
  title: "SignalBrief — Decision-Ready Briefs on What Matters",
  description:
    "Describe what matters to your business. Get daily structured briefs with cited sources — what changed, why it matters, and what to do next.",
  openGraph: {
    title: "SignalBrief — Decision-Ready Briefs",
    description:
      "Structured briefs delivered before your morning meeting. What changed, why it matters, what to do next.",
    type: "website",
    siteName: "SignalBrief",
  },
  twitter: {
    card: "summary_large_image",
    title: "SignalBrief — Decision-Ready Briefs",
    description:
      "Structured briefs delivered before your morning meeting. What changed, why it matters, what to do next.",
  },
};

/**
 * Landing Page
 *
 * Main marketing entry point. Composes all sections to guide visitors
 * through value proposition, examples, pricing, and final conversion.
 *
 * Layout (header/footer) comes from (marketing)/layout.tsx.
 *
 * ISR Configuration:
 * - Revalidates every 12 hours (43200 seconds)
 * - Curated trackers update daily max, so 12-hour cache is optimal
 * - Static HTML served to all visitors for SEO/performance
 *
 * Preview System:
 * - In development with preview enabled, dynamically imports cookies()
 *   to check preview-mode cookie and render V2 components
 * - The NODE_ENV === "development" runtime guard ensures cookies() is
 *   never called in production, preserving ISR static generation
 */
export const revalidate = 43200; // 12 hours

export default async function LandingPage() {
  // Dev-only preview branch: dynamically import to avoid bundling cookies() in production
  if (process.env.NODE_ENV === "development") {
    const { isPreviewMode } = await import("@/lib/preview/server");
    if (await isPreviewMode()) {
      const { HeroSectionV2 } =
        await import("@/components/marketing/preview/HeroSectionV2");
      const { RecipeShowcaseV2 } =
        await import("@/components/marketing/preview/RecipeShowcaseV2");
      const { CredibilityPricingV2 } =
        await import("@/components/marketing/preview/CredibilityPricingV2");
      const { fetchBriefCount } = await import("@/lib/api/fetch-brief-count");
      const { fetchFeaturedWatches } =
        await import("@/lib/api/fetch-featured-watches");

      const [briefCount, watches] = await Promise.all([
        fetchBriefCount(),
        fetchFeaturedWatches(),
      ]);

      return (
        <div data-testid="landing-page-v2">
          <HeroSectionV2 briefCount={briefCount} />
          <RecipeShowcaseV2 watches={watches} />
          <CredibilityPricingV2 briefCount={briefCount} />
          <FinalCTA />
        </div>
      );
    }
  }

  // V1 path (production default)
  return (
    <div data-testid="landing-page">
      <HeroSection />
      <RecipeShowcase />
      <CredibilityPricing />
      <FinalCTA />
    </div>
  );
}
