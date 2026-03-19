/**
 * V2 Assembly — Bridge Layer
 *
 * Merges DevelopmentsCore (B1) + DigestOutput (B2) + evidence sources
 * into Signal[] matching the existing BriefDeliveryContent shape.
 *
 * This is a disposable bridge. To remove once V2 is stable:
 * 1. Modify buildBriefDeliveryResponse() to read from new tables
 * 2. Stop writing to brief_deliveries.content
 * 3. Delete this file
 */

import { createHash } from "crypto";
import type { Signal } from "@/contracts/digest";
import type { BriefDeliveryContent } from "@/lib/db/types/brief-types";
import type { DevelopmentsCoreOutput } from "./schemas/developments-core";
import type { DigestOutputV2 } from "./schemas/digest-output";
import type { EvidenceSourceRow } from "./types";

interface AssemblyInput {
  developmentsCore: DevelopmentsCoreOutput;
  digestOutput: DigestOutputV2;
  sources: EvidenceSourceRow[];
  trackerTitle?: string;
  trackerDescription?: string;
}

/**
 * Assemble V2 pipeline outputs into BriefDeliveryContent
 */
export function assembleV2Output(input: AssemblyInput): BriefDeliveryContent {
  const {
    developmentsCore,
    digestOutput,
    sources,
    trackerTitle,
    trackerDescription,
  } = input;

  // Build source lookup by source_id
  const sourceMap = new Map(sources.map((s) => [s.source_id, s]));

  // Build digest card lookup by developmentId
  const cardMap = new Map(
    digestOutput.developmentCards.map((c) => [c.developmentId, c]),
  );

  // Merge B1 + B2 into Signal[]
  const signals: Signal[] = developmentsCore.developments.map((dev) => {
    const card = cardMap.get(dev.developmentId);

    // Resolve sources for this development
    const devSources = dev.sourceIds
      .map((sid) => sourceMap.get(sid))
      .filter((s): s is EvidenceSourceRow => s != null)
      .map((s) => ({
        url: s.url,
        title: s.title ?? undefined,
        publisher: s.publisher ?? undefined,
      }));

    // Generate deterministic ID from headline + sorted source URLs
    const sortedUrls = devSources
      .map((s) => s.url)
      .sort()
      .join("|");
    const idHash = createHash("sha256")
      .update(`${dev.headlineNeutral}:${sortedUrls}`)
      .digest("hex");

    return {
      id: `dev_${idHash.slice(0, 12)}`,
      title: dev.headlineNeutral,
      bullets: dev.previewBulletsNeutral,
      fullSummary: card?.fullSummary ?? [],
      whyItMatters: card?.whyItMatters ?? [],
      sources:
        devSources.length > 0 ? devSources : [{ url: "https://unknown" }],
      sourceCount: dev.sourceCount,
      importance: card?.importanceTier ?? "medium",
      significance: card?.significance,
      actionHint: card?.actionHint,
      // Detail fields left undefined until Call C
      actionItems: undefined,
      outlook: undefined,
      suggestedFollowUps: undefined,
      freeFormExample: undefined,
    };
  });

  return {
    trackerTitle,
    trackerDescription,
    signals,
    generatedAt: new Date().toISOString(),
    summary: digestOutput.executiveSummary,
  };
}
