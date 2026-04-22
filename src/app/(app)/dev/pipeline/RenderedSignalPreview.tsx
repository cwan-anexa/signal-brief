"use client";

import { useMemo } from "react";
import { SignalDetailContent } from "@/app/(app)/signal/[id]/SignalDetailContent";
import type { BriefOutputV2 } from "@/lib/ai/pipelines/brief/v2/schemas/brief-output";
import type { DevelopmentDetailOutput } from "@/lib/ai/pipelines/brief/v2/schemas/development-detail";
import {
  toSignal,
  toDevelopmentDetail,
  type EvidenceSource,
} from "@/lib/ai/pipelines/brief/v2/playground/render-adapters";

interface RenderedSignalPreviewProps {
  /** The single development card to preview */
  developmentCard: BriefOutputV2["developmentCards"][number];
  /** Call-C output; provides ACTION / OUTLOOK / follow-ups */
  detailOutput: DevelopmentDetailOutput;
  evidenceSources?: EvidenceSource[];
}

export function RenderedSignalPreview({
  developmentCard,
  detailOutput,
  evidenceSources,
}: RenderedSignalPreviewProps) {
  const initialSignal = useMemo(
    () => toSignal({ developmentCard, evidenceSources }),
    [developmentCard, evidenceSources],
  );

  const initialDetail = useMemo(
    () => toDevelopmentDetail(detailOutput),
    [detailOutput],
  );

  return (
    <div className="rounded-lg border-2 border-dashed border-orange-400 p-4">
      <div className="mb-3 rounded bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 dark:bg-orange-950 dark:text-orange-300">
        RENDERED PREVIEW — seeded from playground output
      </div>
      <SignalDetailContent
        signalId={developmentCard.developmentId}
        briefId="playground"
        initialSignal={initialSignal}
        initialDetail={initialDetail}
      />
    </div>
  );
}
