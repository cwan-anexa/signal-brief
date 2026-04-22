"use client";

import { useMemo } from "react";
import { BriefContent } from "@/components/brief/BriefContent";
import type { BriefPageData, BriefViewContext } from "@/components/brief/types";
import type { BriefOutputV2 } from "@/lib/ai/pipelines/brief/v2/schemas/brief-output";
import {
  toBriefDeliveryResponse,
  type EvidenceSource,
} from "@/lib/ai/pipelines/brief/v2/playground/render-adapters";

interface RenderedBriefPreviewProps {
  briefOutput: BriefOutputV2;
  evidenceSources?: EvidenceSource[];
}

const VIEW_CONTEXT: BriefViewContext = { mode: "anonymous" };

export function RenderedBriefPreview({
  briefOutput,
  evidenceSources,
}: RenderedBriefPreviewProps) {
  const data: BriefPageData = useMemo(() => {
    const digest = toBriefDeliveryResponse({ briefOutput, evidenceSources });
    return {
      digest,
      trackerTitle: digest.trackerTitle ?? "Playground Preview",
      trackerDescription: digest.trackerDescription,
      cadence: "Manual",
      totalSources: digest.signals.reduce((n, s) => n + s.sourceCount, 0),
    };
  }, [briefOutput, evidenceSources]);

  return (
    <div className="rounded-lg border-2 border-dashed border-orange-400 p-4">
      <div className="mb-3 rounded bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 dark:bg-orange-950 dark:text-orange-300">
        RENDERED PREVIEW — seeded from playground output
      </div>
      <BriefContent data={data} viewContext={VIEW_CONTEXT} />
    </div>
  );
}
