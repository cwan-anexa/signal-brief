/**
 * DigestResponse Factory Module
 *
 * Provides a single factory function for constructing DigestResponse objects
 * from database Digest and Tracker records. Consolidates duplicated logic
 * from 4 locations into one reusable, testable function.
 *
 * Part of Workstream 1: Unified digest generation foundation.
 */

import { DigestResponseSchema, type DigestResponse } from "@/contracts/digest";
import type { Digest } from "@/lib/db/repositories/digest-repository";
import type { Tracker } from "@/lib/db/repositories/tracker-repository";
import { extractDigestSettings } from "@/lib/services/settings-extractor";
import { type DigestContent, isValidDigestContent } from "@/lib/db/types/digest-types";

/**
 * Builds a DigestResponse from database Digest and Tracker records
 *
 * Consolidates the logic for constructing API-ready DigestResponse objects,
 * including settings extraction, content validation, and schema validation.
 *
 * @param digest - Digest record from database with content JSONB
 * @param tracker - Tracker record from database with settings JSONB
 * @returns Validated DigestResponse ready for API consumption
 * @throws {Error} If content is invalid, settings are missing watchFor, or schema validation fails
 *
 * @example
 * const digest = await digestRepository.getById(digestId);
 * const tracker = await trackerRepository.getById(trackerId);
 * const response = buildDigestResponse(digest, tracker);
 * // { id, trackerId, trackerTitle, developments, ... }
 */
export function buildDigestResponse(
  digest: Digest,
  tracker: Tracker
): DigestResponse {
  // Validate digest content structure
  if (!isValidDigestContent(digest.content)) {
    throw new Error(`Invalid digest content structure for digest ${digest.id}`);
  }

  // Cast to DigestContent after validation
  const content = digest.content as DigestContent;

  // Extract and normalize settings (throws if watchFor missing)
  const normalized = extractDigestSettings(tracker.settings);

  // Construct DigestResponse object
  const digestResponse: DigestResponse = {
    id: digest.id,
    trackerId: tracker.id,
    trackerTitle: content?.trackerTitle ?? tracker.title,
    trackerDescription:
      content?.trackerDescription ?? (normalized.trackerDescription || undefined),
    isCuratedTracker: tracker.is_curated ?? false,
    developments: content?.developments ?? [],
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
      | { bottomLine: string; whyItMatters: string; actionNeeded: string; whatToWatch: string }
      | undefined,
  };

  // Validate with schema (throws on failure)
  return DigestResponseSchema.parse(digestResponse);
}
