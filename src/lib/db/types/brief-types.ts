/**
 * Type definitions for database brief and brief config structures
 * Used for safe type casting when reading from JSONB columns
 */

import type { Signal } from "@/contracts/digest";

/**
 * Structure of the brief_deliveries.content JSONB column
 */
export interface BriefContent {
  trackerTitle?: string;
  trackerDescription?: string;
  signals?: Signal[];
  generatedAt?: string;
  summary?:
    | {
        bottomLine?: string;
        // Array is the new Stage B2 shape (bullets). String is retained for
        // briefs persisted before 2026-04-21.
        whyItMatters?: string | string[];
        actionNeeded?: string;
        whatToWatch?: string;
      }
    | string;
}

/**
 * Enriched brief config settings format
 * Used for all brief configs (legacy format has been removed)
 */
export interface EnrichedBriefSettings {
  watchFor: string;
  whyItMatters: string;
  industry?: string | null;
  actionsFor?: string | null;
  geographicFocus?: string | null;
}

/**
 * Structure of the briefs.settings JSONB column
 */
export type NormalizedBriefSettings = EnrichedBriefSettings;

/**
 * Type guard to check if content is valid BriefContent
 */
export function isValidBriefContent(content: unknown): content is BriefContent {
  if (!content || typeof content !== "object") return false;
  return true; // Basic check - Zod validation will catch issues
}

/**
 * Type guard to check if settings is valid NormalizedBriefSettings (any format)
 */
export function isValidBriefSettings(
  settings: unknown,
): settings is NormalizedBriefSettings {
  if (!settings || typeof settings !== "object") return false;
  return true; // Basic check - accepts both formats
}

/**
 * Type guard to check if settings use enriched format
 */
export function isEnrichedBriefSettings(
  settings: unknown,
): settings is EnrichedBriefSettings {
  return (
    typeof settings === "object" &&
    settings !== null &&
    typeof (settings as any).watchFor === "string"
  );
}
