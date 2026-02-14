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
 */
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
