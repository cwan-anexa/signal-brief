/**
 * Render Adapters — dev-only, no I/O, no DB.
 *
 * Transforms V2 pipeline outputs into the props the real brief/signal
 * components expect, so the playground "Rendered" tab can show actual UX.
 *
 * Only imported by /dev/pipeline/* and the adapter unit test.
 * Never import this from production code.
 */

import type { BriefDeliveryResponse, Signal } from "@/contracts/digest";
import type { BriefOutputV2 } from "@/lib/ai/pipelines/brief/v2/schemas/brief-output";
import type { DevelopmentDetailOutput } from "@/lib/ai/pipelines/brief/v2/schemas/development-detail";

/**
 * Minimal shape of a source entry from the EvidencePackOutput.
 * Using a local interface avoids importing DB/repository types.
 */
export interface EvidenceSource {
  sourceId: string;
  url: string;
  title?: string | null;
  publisher?: string | null;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Build a placeholder source when the referenced ID is not in evidenceSources. */
function placeholderSource() {
  // URL must be a valid absolute URL to satisfy SourceSchema's z.string().url() constraint
  return {
    url: "https://playground.internal/missing-source",
    title: null,
    publisher: "(missing)",
  };
}

/** Resolve a source ID to a SourceSchema-compatible object. */
function resolveSource(
  sourceId: string,
  sourceMap: Map<string, EvidenceSource>,
): { url: string; title: string | null; publisher: string | null } {
  const found = sourceMap.get(sourceId);
  if (!found) {
    return placeholderSource();
  }
  return {
    url: found.url,
    title: found.title ?? null,
    publisher: found.publisher ?? null,
  };
}

function buildSourceMap(
  evidenceSources: EvidenceSource[] | undefined,
): Map<string, EvidenceSource> {
  const map = new Map<string, EvidenceSource>();
  for (const s of evidenceSources ?? []) {
    map.set(s.sourceId, s);
  }
  return map;
}

// ---------------------------------------------------------------------------
// Exported adapters
// ---------------------------------------------------------------------------

/**
 * Converts a BriefOutputV2 (B2 stage output) into the BriefDeliveryResponse
 * shape expected by <BriefContent>. Uses placeholder IDs and current timestamp
 * since there is no real DB entity.
 */
export function toBriefDeliveryResponse(args: {
  briefOutput: BriefOutputV2;
  evidenceSources?: EvidenceSource[];
}): BriefDeliveryResponse {
  const { briefOutput, evidenceSources } = args;
  const sourceMap = buildSourceMap(evidenceSources);
  const now = new Date().toISOString();

  const signals: Signal[] = briefOutput.developmentCards.map((card) => {
    // The brief-output schema has no sourceIds on the card — we use the full
    // evidenceSources list as a best-effort (at most 5). If none provided we
    // emit a placeholder so the component still renders.
    const resolvedSources =
      evidenceSources && evidenceSources.length > 0
        ? evidenceSources.slice(0, 5).map((s) => ({
            url: s.url,
            title: s.title ?? null,
            publisher: s.publisher ?? null,
          }))
        : [placeholderSource()];

    return {
      id: card.developmentId,
      title: card.developmentId, // B2 has no headline — use ID as fallback
      bullets: card.fullSummary.slice(0, 3), // min 2 bullets
      fullSummary: card.fullSummary,
      whyItMatters: card.whyItMatters,
      sources: resolvedSources,
      sourceCount: resolvedSources.length,
      importance: card.importanceTier ?? "medium",
      significance: card.significance,
      actionHint: card.actionHint,
    };
  });

  // Unused sourceMap variable appeased — it's used in toSignal() below.
  void sourceMap;

  return {
    id: "playground",
    trackerId: "playground",
    trackerTitle: "Playground Preview",
    trackerDescription: undefined,
    isCuratedTracker: false,
    signals,
    generatedAt: now,
    topics: ["playground"],
    locale: { country: "US" },
    geographicFocus: "US",
    timeframe: "24h",
    summary: briefOutput.executiveSummary,
    generation_cadence: null,
  };
}

/**
 * Converts a single developmentCard from BriefOutputV2 into the Signal shape
 * expected by <SignalDetailContent> as `initialSignal`.
 *
 * When paired with a DevelopmentsCoreOutput from B1, the caller can pass the
 * corresponding development's sourceIds and look them up from evidenceSources.
 * If no sourceIds are provided, the full evidenceSources list is used.
 */
export function toSignal(args: {
  developmentCard: BriefOutputV2["developmentCards"][number];
  evidenceSources?: EvidenceSource[];
  /** Optional list of source IDs from the B1 developments-core output for this card */
  sourceIds?: string[];
}): Signal {
  const { developmentCard: card, evidenceSources, sourceIds } = args;
  const sourceMap = buildSourceMap(evidenceSources);

  let resolvedSources: Array<{
    url: string;
    title: string | null;
    publisher: string | null;
  }>;

  if (sourceIds && sourceIds.length > 0) {
    // Resolve named source IDs — missing ones get placeholder
    resolvedSources = sourceIds.map((id) => resolveSource(id, sourceMap));
  } else if (evidenceSources && evidenceSources.length > 0) {
    // No specific IDs — use the full list (best-effort for playground)
    resolvedSources = evidenceSources.slice(0, 5).map((s) => ({
      url: s.url,
      title: s.title ?? null,
      publisher: s.publisher ?? null,
    }));
  } else {
    resolvedSources = [placeholderSource()];
  }

  return {
    id: card.developmentId,
    title: card.developmentId, // B2 schema has no headline; caller can override with B1 headline
    bullets: card.fullSummary.slice(0, 3),
    fullSummary: card.fullSummary,
    whyItMatters: card.whyItMatters,
    sources: resolvedSources,
    sourceCount: resolvedSources.length,
    importance: card.importanceTier ?? "medium",
    significance: card.significance,
    actionHint: card.actionHint,
    // actionItems / outlook intentionally absent here — they come from Call C
    // (DevelopmentDetailOutput). SignalDetailContent's progressive-enhancement
    // logic handles undefined gracefully.
  };
}

/**
 * Pass-through wrapper for DevelopmentDetailOutput.
 * Exists so the playground caller has a single import for all adapters
 * and for schema-safe revalidation if needed.
 */
export function toDevelopmentDetail(
  detailOutput: DevelopmentDetailOutput,
): DevelopmentDetailOutput {
  return detailOutput;
}
