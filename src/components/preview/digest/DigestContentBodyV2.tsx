"use client";

import { BriefDeliveryResponse } from "@/contracts/digest";
import { BriefViewContext } from "@/components/brief/types";
import { ExecutiveSummary } from "@/components/brief/ExecutiveSummary";
import { DigestDevelopmentListV2 } from "./DigestDevelopmentListV2";
import { BriefBottomCTA } from "@/components/brief/BriefBottomCTA";
import { BriefEmptyState } from "@/components/brief/BriefEmptyState";

interface DigestContentBodyV2Props {
  digest: BriefDeliveryResponse;
  viewContext: BriefViewContext;
  trackerDescription?: string;
  totalSources: number;
}

export function DigestContentBodyV2({
  digest,
  viewContext,
  trackerDescription,
  totalSources,
}: DigestContentBodyV2Props) {
  const hasDevelopments = digest.signals.length > 0;

  if (!hasDevelopments) {
    return <BriefEmptyState viewContext={viewContext} />;
  }

  return (
    <>
      {digest.summary && <ExecutiveSummary summary={digest.summary} />}

      <DigestDevelopmentListV2
        developments={digest.signals}
        briefId={digest.id}
        viewContext={viewContext}
        totalSources={totalSources}
      />

      {viewContext.mode === "anonymous" && trackerDescription && (
        <BriefBottomCTA trackerDescription={trackerDescription} />
      )}
    </>
  );
}
