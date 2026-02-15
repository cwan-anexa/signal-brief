/**
 * Geographic focus options for onboarding
 * Organized in three tiers: Global, Regions, and Top 25 Economies
 */

export interface GeographicOption {
  value: string;
  label: string;
  group: "global" | "region" | "country";
}

export const GEOGRAPHIC_FOCUS_OPTIONS: GeographicOption[] = [
  // Global Tier
  {
    value: "GLOBAL",
    label: "Global (all markets)",
    group: "global",
  },

  // Regional Tier
  {
    value: "REGION:NORTH_AMERICA",
    label: "North America",
    group: "region",
  },
  {
    value: "REGION:EUROPE",
    label: "Europe",
    group: "region",
  },
  {
    value: "REGION:ASIA_PACIFIC",
    label: "Asia Pacific",
    group: "region",
  },
  {
    value: "REGION:LATIN_AMERICA",
    label: "Latin America",
    group: "region",
  },
  {
    value: "REGION:MIDDLE_EAST_AFRICA",
    label: "Middle East & Africa",
    group: "region",
  },

  // Top 25 Economies (by GDP and relevance)
  {
    value: "US",
    label: "United States",
    group: "country",
  },
  {
    value: "CN",
    label: "China",
    group: "country",
  },
  {
    value: "JP",
    label: "Japan",
    group: "country",
  },
  {
    value: "DE",
    label: "Germany",
    group: "country",
  },
  {
    value: "GB",
    label: "United Kingdom",
    group: "country",
  },
  {
    value: "IN",
    label: "India",
    group: "country",
  },
  {
    value: "FR",
    label: "France",
    group: "country",
  },
  {
    value: "IT",
    label: "Italy",
    group: "country",
  },
  {
    value: "CA",
    label: "Canada",
    group: "country",
  },
  {
    value: "KR",
    label: "South Korea",
    group: "country",
  },
  {
    value: "BR",
    label: "Brazil",
    group: "country",
  },
  {
    value: "AU",
    label: "Australia",
    group: "country",
  },
  {
    value: "ES",
    label: "Spain",
    group: "country",
  },
  {
    value: "MX",
    label: "Mexico",
    group: "country",
  },
  {
    value: "ID",
    label: "Indonesia",
    group: "country",
  },
  {
    value: "NL",
    label: "Netherlands",
    group: "country",
  },
  {
    value: "SA",
    label: "Saudi Arabia",
    group: "country",
  },
  {
    value: "CH",
    label: "Switzerland",
    group: "country",
  },
  {
    value: "TR",
    label: "Turkey",
    group: "country",
  },
  {
    value: "PL",
    label: "Poland",
    group: "country",
  },
  {
    value: "SE",
    label: "Sweden",
    group: "country",
  },
  {
    value: "BE",
    label: "Belgium",
    group: "country",
  },
  {
    value: "AR",
    label: "Argentina",
    group: "country",
  },
  {
    value: "SG",
    label: "Singapore",
    group: "country",
  },
  {
    value: "AE",
    label: "United Arab Emirates",
    group: "country",
  },
];
