import { HeroSection } from "@/components/marketing/HeroSection";
import { RecipeShowcase } from "@/components/marketing/RecipeShowcase";
import { CredibilityPricing } from "@/components/marketing/CredibilityPricing";
import { FinalCTA } from "@/components/marketing/FinalCTA";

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
 */
export const revalidate = 43200; // 12 hours

export default function LandingPage() {
  return (
    <div data-testid="landing-page">
      <HeroSection />
      <RecipeShowcase />
      <CredibilityPricing />
      <FinalCTA />
    </div>
  );
}
