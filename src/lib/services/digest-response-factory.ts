/**
 * BriefDeliveryResponse Factory Module
 *
 * Provides a single factory function for constructing BriefDeliveryResponse objects
 * from database BriefDelivery and Brief records. Consolidates duplicated logic
 * from 4 locations into one reusable, testable function.
 *
 * Part of Workstream 1: Unified digest generation foundation.
 */

import {
  BriefDeliveryResponseSchema,
  type BriefDeliveryResponse,
} from "@/contracts/digest";
import type { BriefDelivery } from "@/lib/db/repositories/digest-repository";
import type { Brief } from "@/lib/db/repositories/tracker-repository";
import { extractDigestSettings } from "@/lib/services/settings-extractor";
import {
  type BriefDeliveryContent,
  isValidBriefDeliveryContent,
} from "@/lib/db/types/brief-types";

/**
 * Builds a BriefDeliveryResponse from database BriefDelivery and Brief records
 *
 * Consolidates the logic for constructing API-ready BriefDeliveryResponse objects,
 * including settings extraction, content validation, and schema validation.
 *
 * @param digest - BriefDelivery record from database with content JSONB
 * @param tracker - Brief record from database with settings JSONB
 * @returns Validated BriefDeliveryResponse ready for API consumption
 * @throws {Error} If content is invalid, settings are missing watchFor, or schema validation fails
 *
 * @example
 * const delivery = await digestRepository.getById(deliveryId);
 * const brief = await trackerRepository.getById(briefId);
 * const response = buildBriefDeliveryResponse(delivery, brief);
 * // { id, trackerId, trackerTitle, signals, ... }
 */
export function buildBriefDeliveryResponse(
  digest: BriefDelivery,
  tracker: Brief,
): BriefDeliveryResponse {
  // Validate brief delivery content structure
  if (!isValidBriefDeliveryContent(digest.content)) {
    throw new Error(
      `Invalid brief delivery content structure for delivery ${digest.id}`,
    );
  }

  // Cast to BriefDeliveryContent after validation
  const content = digest.content as BriefDeliveryContent;

  // Extract and normalize settings (throws if watchFor missing)
  const normalized = extractDigestSettings(tracker.settings);

  // Construct BriefDeliveryResponse object
  const deliveryResponse: BriefDeliveryResponse = {
    id: digest.id,
    trackerId: tracker.id,
    trackerTitle: content?.trackerTitle ?? tracker.title,
    trackerDescription:
      content?.trackerDescription ??
      (normalized.trackerDescription || undefined),
    isCuratedTracker: tracker.is_curated ?? false,
    signals: content?.signals ?? [],
    generatedAt: content?.generatedAt ?? digest.created_at,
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
      (tracker.generation_cadence as "daily" | "weekly" | "manual" | null) ??
      null,
  };

  // Validate with schema (throws on failure)
  return BriefDeliveryResponseSchema.parse(deliveryResponse);
}

// ---------------------------------------------------------------------------
// Backward-compatibility alias
// ---------------------------------------------------------------------------

/** @deprecated Use buildBriefDeliveryResponse instead */
export { buildBriefDeliveryResponse as buildDigestResponse };
