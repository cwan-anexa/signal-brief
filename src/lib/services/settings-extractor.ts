/**
 * Settings Extractor Module
 *
 * Provides unified extraction of digest settings from enriched tracker settings.
 * Normalizes EnrichedTrackerSettings (database format) into NormalizedDigestSettings (API format).
 *
 * Part of Workstream 1: Foundation for enriched watch settings ingestion.
 */

import type { EnrichedBriefSettings as EnrichedTrackerSettings } from "@/lib/db/types/brief-types";

/**
 * Normalized digest settings extracted from enriched tracker settings
 * Maps database format to API contract format for digest generation
 */
export interface NormalizedDigestSettings {
  /** Primary tracker description (maps to watchFor) */
  trackerDescription: string;

  /** Enriched context fields for AI-enhanced digest generation */
  enrichedContext: {
    whyItMatters: string;
    industry?: string;
    actionsFor?: string;
    geographicFocus?: string;
  };

  /** Topics array for backward compatibility with DigestResponse contract */
  topics: string[];

  /** Locale configuration with country (required) and optional region */
  locale: {
    country: string;
    region?: string;
  };

  /** Timeframe for digest generation */
  timeframe: "today" | "24h" | "7d";

  /** Maximum number of stories to include in digest */
  maxStories: number;
}

/**
 * Derives ISO 3166-1 alpha-2 country code from geographic focus string
 *
 * @param geographicFocus - Geographic focus string from tracker settings
 * @returns ISO 3166-1 alpha-2 country code or undefined if not mappable
 *
 * @example
 * deriveCountryFromGeographicFocus("United States") // "US"
 * deriveCountryFromGeographicFocus("Canada") // "CA"
 * deriveCountryFromGeographicFocus("Global") // undefined
 */
export function deriveCountryFromGeographicFocus(
  geographicFocus?: string | null
): string | undefined {
  if (!geographicFocus) return undefined;

  const normalized = geographicFocus.toUpperCase().trim();

  // US variations
  if (normalized === "US" || normalized === "USA" || normalized === "UNITED STATES") {
    return "US";
  }

  // Canada
  if (normalized === "CANADA" || normalized === "CA") {
    return "CA";
  }

  // UK variations
  if (normalized === "UK" || normalized === "UNITED KINGDOM" || normalized === "GB") {
    return "GB";
  }

  // Not mappable - return undefined to fall back to default
  return undefined;
}

/**
 * Extracts and normalizes digest settings from enriched tracker settings
 *
 * Transforms TrackerSettings (database JSONB format) into NormalizedDigestSettings
 * (API-ready format) for digest generation.
 *
 * @param settings - Raw tracker settings from database
 * @returns Normalized digest settings ready for API consumption
 * @throws {Error} If watchFor field is missing or settings are invalid
 *
 * @example
 * const settings = {
 *   watchFor: "AI regulation developments",
 *   whyItMatters: "Impacts product roadmap",
 *   industry: "Technology",
 *   geographicFocus: "United States"
 * };
 * const normalized = extractDigestSettings(settings);
 * // {
 * //   trackerDescription: "AI regulation developments",
 * //   enrichedContext: { whyItMatters: "Impacts product roadmap", industry: "Technology", ... },
 * //   topics: ["AI regulation developments"],
 * //   locale: { country: "US" },
 * //   timeframe: "today",
 * //   maxStories: 5
 * // }
 */
export function extractDigestSettings(
  settings: unknown
): NormalizedDigestSettings {
  // Validate settings is an object
  if (!settings || typeof settings !== "object") {
    throw new Error("Invalid settings: must be a non-null object");
  }

  const typedSettings = settings as Partial<EnrichedTrackerSettings>;

  // Validate required watchFor field
  if (!typedSettings.watchFor || typeof typedSettings.watchFor !== "string") {
    throw new Error(
      "Invalid settings: 'watchFor' field is required and must be a non-empty string"
    );
  }

  const watchFor = typedSettings.watchFor;

  // Extract enriched context fields
  const enrichedContext = {
    whyItMatters: typedSettings.whyItMatters || "",
    industry: typedSettings.industry || undefined,
    actionsFor: typedSettings.actionsFor || undefined,
    geographicFocus: typedSettings.geographicFocus || undefined,
  };

  // Derive country from geographic focus with fallback to US
  const derivedCountry = deriveCountryFromGeographicFocus(
    typedSettings.geographicFocus
  );
  const country = derivedCountry || "US";

  // Build normalized settings
  const normalized: NormalizedDigestSettings = {
    trackerDescription: watchFor,
    enrichedContext,
    topics: [watchFor], // For backward compatibility with DigestResponse contract
    locale: {
      country,
      // No region mapping currently - can be extended in future
    },
    timeframe: "today", // Default timeframe
    maxStories: 5, // Default max stories
  };

  // Validate that topics array is not empty (data integrity check)
  if (normalized.topics.length === 0) {
    throw new Error(
      "Normalized settings must have at least one topic for digest generation"
    );
  }

  return normalized;
}
