/**
 * Type definitions for database brief and tracker structures
 * Used for safe type casting when reading from JSONB columns
 */

import type { Signal } from "@/contracts/digest";

/**
 * Structure of the digest.content JSONB column
 */
export interface BriefDeliveryContent {
  trackerTitle?: string;
  trackerDescription?: string;
  signals?: Signal[];
  generatedAt?: string;
  summary?: {
    bottomLine?: string;
    whyItMatters?: string;
    actionNeeded?: string;
    whatToWatch?: string;
  } | string;
}

/**
 * Enriched brief settings format
 * Used for all briefs (legacy format has been removed)
 */
export interface EnrichedBriefSettings {
  watchFor: string;
  whyItMatters: string;
  industry?: string | null;
  actionsFor?: string | null;
  geographicFocus?: string | null;
}

/**
 * Structure of the tracker.settings JSONB column
 */
export type BriefSettings = EnrichedBriefSettings;

/**
 * Type guard to check if content is valid BriefDeliveryContent
 */
export function isValidBriefDeliveryContent(content: unknown): content is BriefDeliveryContent {
  if (!content || typeof content !== "object") return false;
  return true; // Basic check - Zod validation will catch issues
}

/**
 * Type guard to check if settings is valid BriefSettings (any format)
 */
export function isValidBriefSettings(
  settings: unknown
): settings is BriefSettings {
  if (!settings || typeof settings !== "object") return false;
  return true; // Basic check - accepts both formats
}

/**
 * Type guard to check if settings use enriched format
 */
export function isEnrichedBriefSettings(
  settings: unknown
): settings is EnrichedBriefSettings {
  return (
    typeof settings === "object" &&
    settings !== null &&
    typeof (settings as any).watchFor === "string"
  );
}

// ============================================================================
// BACKWARD COMPATIBILITY ALIASES
// ============================================================================

/** @deprecated Use BriefDeliveryContent instead */
export type DigestContent = BriefDeliveryContent;

/** @deprecated Use EnrichedBriefSettings instead */
export type EnrichedTrackerSettings = EnrichedBriefSettings;

/** @deprecated Use BriefSettings instead */
export type TrackerSettings = BriefSettings;

/** @deprecated Use isValidBriefDeliveryContent instead */
export const isValidDigestContent = isValidBriefDeliveryContent;

/** @deprecated Use isValidBriefSettings instead */
export const isValidTrackerSettings = isValidBriefSettings;

/** @deprecated Use isEnrichedBriefSettings instead */
export const isEnrichedTrackerSettings = isEnrichedBriefSettings;
