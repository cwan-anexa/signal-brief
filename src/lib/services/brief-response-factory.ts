/**
 * BriefResponse Factory Module
 *
 * Provides a single factory function for constructing BriefResponse objects
 * from database Brief and BriefConfig records. Consolidates duplicated logic
 * from 4 locations into one reusable, testable function.
 *
 * Part of Workstream 1: Unified brief generation foundation.
 */

import {
  BriefDeliveryResponseSchema,
  type BriefDeliveryResponse,
} from "@/contracts/digest";
import type { Brief } from "@/lib/db/repositories/brief-repository";
import type { BriefConfig } from "@/lib/db/repositories/brief-config-repository";
import { extractBriefSettings } from "@/lib/services/settings-extractor";
import {
  type BriefContent,
  isValidBriefContent,
} from "@/lib/db/types/brief-types";

/**
 * Builds a BriefResponse from database Brief and BriefConfig records
 *
 * Consolidates the logic for constructing API-ready BriefResponse objects,
 * including settings extraction, content validation, and schema validation.
 *
 * @param brief - Brief record from database with content JSONB
 * @param briefConfig - BriefConfig record from database with settings JSONB
 * @returns Validated BriefResponse ready for API consumption
 * @throws {Error} If content is invalid, settings are missing watchFor, or schema validation fails
 *
 * @example
 * const brief = await briefRepository.getById(briefId);
 * const briefConfig = await briefConfigRepository.getById(briefConfigId);
 * const response = buildBriefResponse(brief, briefConfig);
 * // { id, briefConfigId, trackerTitle, signals, ... }
 */
export function buildBriefResponse(
  brief: Brief,
  briefConfig: BriefConfig,
): BriefDeliveryResponse {
  // Validate brief content structure
  if (!isValidBriefContent(brief.content)) {
    throw new Error(
      `Invalid brief delivery content structure for brief ${brief.id}`,
    );
  }

  // Cast to BriefContent after validation
  const content = brief.content as BriefContent;

  // Extract and normalize settings (throws if watchFor missing)
  const normalized = extractBriefSettings(briefConfig.settings);

  // Construct BriefResponse object
  const briefResponse: BriefDeliveryResponse = {
    id: brief.id,
    trackerId: briefConfig.id,
    trackerTitle: content?.trackerTitle ?? briefConfig.title,
    trackerDescription:
      content?.trackerDescription ??
      (normalized.trackerDescription || undefined),
    isCuratedTracker: briefConfig.is_curated ?? false,
    signals: content?.signals ?? [],
    generatedAt: content?.generatedAt ?? brief.created_at,
    topics: normalized.topics,
    locale: normalized.locale,
    geographicFocus:
      normalized.enrichedContext.geographicFocus ??
      (normalized.locale.region
        ? `${normalized.locale.country}:${normalized.locale.region}`
        : normalized.locale.country),
    timeframe: normalized.timeframe,
    summary: content?.summary as
      | string
      | {
          bottomLine: string;
          whyItMatters: string;
          actionNeeded: string;
          whatToWatch: string;
        }
      | undefined,
    generation_cadence:
      (briefConfig.generation_cadence as
        | "daily"
        | "weekly"
        | "manual"
        | null) ?? null,
  };

  // Validate with schema (throws on failure)
  return BriefDeliveryResponseSchema.parse(briefResponse);
}
