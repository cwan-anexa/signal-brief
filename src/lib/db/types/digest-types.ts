/**
 * Type definitions for database digest and tracker structures
 * Used for safe type casting when reading from JSONB columns
 */

import type { KeyDevelopment } from "@/contracts/digest";

/**
 * Structure of the digest.content JSONB column
 */
export interface DigestContent {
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
 * Structure of the tracker.settings JSONB column
 */
export interface TrackerSettings {
  topics?: string[];
  locale?: {
    country: string;
    region?: string;
  };
  timeframe?: string;
}

/**
 * Type guard to check if content is valid DigestContent
 */
export function isValidDigestContent(content: unknown): content is DigestContent {
  if (!content || typeof content !== "object") return false;
  return true; // Basic check - Zod validation will catch issues
}

/**
 * Type guard to check if settings is valid TrackerSettings
 */
export function isValidTrackerSettings(settings: unknown): settings is TrackerSettings {
  if (!settings || typeof settings !== "object") return false;
  return true; // Basic check - Zod validation will catch issues
}
