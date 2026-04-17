/**
 * Settings Extractor Module
 *
 * Provides unified extraction of brief settings from enriched brief config settings.
 * Normalizes EnrichedBriefSettings (database format) into NormalizedBriefSettings (API format).
 *
 * Part of Workstream 1: Foundation for enriched watch settings ingestion.
 */

import type { EnrichedBriefSettings } from "@/lib/db/types/brief-types";

/**
 * Normalized brief settings extracted from enriched brief config settings
 * Maps database format to API contract format for brief generation
 */
export interface NormalizedBriefSettings {
  /** Primary brief config description (maps to watchFor) */
  trackerDescription: string;

  /** Enriched context fields for AI-enhanced brief generation */
  enrichedContext: {
    whyItMatters: string;
    industry?: string;
    actionsFor?: string;
    geographicFocus?: string;
  };

  /** Topics array for backward compatibility with BriefResponse contract */
  topics: string[];

  /** Locale configuration with country (required) and optional region */
  locale: {
    country: string;
    region?: string;
  };

  /** Timeframe for brief generation */
  timeframe: "today" | "24h" | "7d";

  /** Maximum number of stories to include in brief */
  maxStories: number;
}

/**
 * Derives ISO 3166-1 alpha-2 country code from geographic focus string
 *
 * @param geographicFocus - Geographic focus string from brief config settings
 * @returns ISO 3166-1 alpha-2 country code or undefined if not mappable
 *
 * @example
 * deriveCountryFromGeographicFocus("United States") // "US"
 * deriveCountryFromGeographicFocus("Canada") // "CA"
 * deriveCountryFromGeographicFocus("Global") // undefined
 */
export function deriveCountryFromGeographicFocus(
  geographicFocus?: string | null,
): string | undefined {
  if (!geographicFocus) return undefined;

  const normalized = geographicFocus.toUpperCase().trim();

  // US variations
  if (
    normalized === "US" ||
    normalized === "USA" ||
    normalized === "UNITED STATES"
  ) {
    return "US";
  }

  // Canada
  if (normalized === "CANADA" || normalized === "CA") {
    return "CA";
  }

  // UK variations
  if (
    normalized === "UK" ||
    normalized === "UNITED KINGDOM" ||
    normalized === "GB"
  ) {
    return "GB";
  }

  // Not mappable - return undefined to fall back to default
  return undefined;
}

/**
 * Extracts and normalizes brief settings from enriched brief config settings
 *
 * Transforms BriefConfigSettings (database JSONB format) into NormalizedBriefSettings
 * (API-ready format) for brief generation.
 *
 * @param settings - Raw brief config settings from database
 * @returns Normalized brief settings ready for API consumption
 * @throws {Error} If watchFor field is missing or settings are invalid
 *
 * @example
 * const settings = {
 *   watchFor: "AI regulation developments",
 *   whyItMatters: "Impacts product roadmap",
 *   industry: "Technology",
 *   geographicFocus: "United States"
 * };
 * const normalized = extractBriefSettings(settings);
 * // {
 * //   trackerDescription: "AI regulation developments",
 * //   enrichedContext: { whyItMatters: "Impacts product roadmap", industry: "Technology", ... },
 * //   topics: ["AI regulation developments"],
 * //   locale: { country: "US" },
 * //   timeframe: "today",
 * //   maxStories: 5
 * // }
 */
export function extractBriefSettings(
  settings: unknown,
): NormalizedBriefSettings {
  // Validate settings is an object
  if (!settings || typeof settings !== "object") {
    throw new Error("Invalid settings: must be a non-null object");
  }

  const typedSettings = settings as Partial<EnrichedBriefSettings>;

  // Validate required watchFor field
  if (!typedSettings.watchFor || typeof typedSettings.watchFor !== "string") {
    throw new Error(
      "Invalid settings: 'watchFor' field is required and must be a non-empty string",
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
    typedSettings.geographicFocus,
  );
  const country = derivedCountry || "US";

  // Build normalized settings
  const normalized: NormalizedBriefSettings = {
    trackerDescription: watchFor,
    enrichedContext,
    topics: [watchFor], // For backward compatibility with BriefResponse contract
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
      "Normalized settings must have at least one topic for brief generation",
    );
  }

  return normalized;
}
