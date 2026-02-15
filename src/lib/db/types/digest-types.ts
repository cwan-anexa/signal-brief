/**
 * Type definitions for database digest and tracker structures
 * Used for safe type casting when reading from JSONB columns
 */

import type { KeyDevelopment } from "@/contracts/digest";

/**
 * Structure of the digest.content JSONB column
 */
export interface DigestContent {
  trackerTitle?: string;
  trackerDescription?: string;
  developments?: KeyDevelopment[];
  generatedAt?: string;
  summary?: {
    bottomLine?: string;
    whyItMatters?: string;
    actionNeeded?: string;
    whatToWatch?: string;
  } | string;
}

/**
 * Legacy tracker settings format (before enriched watch settings)
 * Used for backward compatibility with existing trackers in database
 */
export interface LegacyTrackerSettings {
  topics?: string[];
  locale?: {
    country: string;
    region?: string;
  };
  timeframe?: string;
}

/**
 * Enriched tracker settings format (current)
 * Used for new trackers created with enriched watch settings
 */
export interface EnrichedTrackerSettings {
  watchFor: string;
  whyItMatters: string;
  industry?: string | null;
  actionsFor?: string | null;
  geographicFocus?: string | null;
}

/**
 * Structure of the tracker.settings JSONB column
 * Supports both legacy and enriched formats for backward compatibility
 */
export type TrackerSettings = LegacyTrackerSettings | EnrichedTrackerSettings;

/**
 * Type guard to check if content is valid DigestContent
 */
export function isValidDigestContent(content: unknown): content is DigestContent {
  if (!content || typeof content !== "object") return false;
  return true; // Basic check - Zod validation will catch issues
}

/**
 * Type guard to check if settings is valid TrackerSettings (any format)
 */
export function isValidTrackerSettings(
  settings: unknown
): settings is TrackerSettings {
  if (!settings || typeof settings !== "object") return false;
  return true; // Basic check - accepts both formats
}

/**
 * Type guard to check if settings use enriched format
 */
export function isEnrichedTrackerSettings(
  settings: unknown
): settings is EnrichedTrackerSettings {
  return (
    typeof settings === "object" &&
    settings !== null &&
    typeof (settings as any).watchFor === "string"
  );
}

/**
 * Type guard to check if settings use legacy format
 */
export function isLegacyTrackerSettings(
  settings: unknown
): settings is LegacyTrackerSettings {
  return (
    typeof settings === "object" &&
    settings !== null &&
    typeof (settings as any).watchFor === "undefined" &&
    (Array.isArray((settings as any).topics) || (settings as any).locale !== undefined)
  );
}
