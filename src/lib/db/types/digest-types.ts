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
 * Enriched tracker settings format
 * Used for all trackers (legacy format has been removed)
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
 */
export type TrackerSettings = EnrichedTrackerSettings;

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
