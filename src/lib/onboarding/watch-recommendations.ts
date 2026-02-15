/**
 * Industry-to-watch-category mapping for filtering curated watches
 * during onboarding recommendations
 */

export const INDUSTRY_WATCH_CATEGORIES: Record<string, string[]> = {
  Technology: ["Technology", "Security", "Market Intelligence"],
  Finance: ["Business Intelligence", "Market Signals", "Regulation Watch"],
  Healthcare: ["Healthcare", "Regulation Watch", "Technology"],
  Manufacturing: ["Operations", "Technology", "Market Intelligence"],
  Retail: ["Consumer", "Market Intelligence", "Business Intelligence"],
  Education: ["Education", "Technology", "Regulation Watch"],
  Government: ["Regulation Watch", "Security", "Technology"],
  Media: ["Technology", "Market Signals", "Consumer"],
  Energy: ["Energy", "Climate", "Regulation Watch"],
  Other: ["Technology", "Market Intelligence", "Business Intelligence"],
};

/**
 * Returns recommended watch categories based on user's industry
 * Falls back to "Other" categories if industry is null or not found
 */
export function getRecommendedCategories(industry: string | null): string[] {
  return (
    INDUSTRY_WATCH_CATEGORIES[industry ?? "Other"] ??
    INDUSTRY_WATCH_CATEGORIES["Other"]
  );
}
