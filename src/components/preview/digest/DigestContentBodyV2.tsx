"use client";

import { DigestResponse } from "@/contracts/digest";
import { DigestViewContext } from "@/components/brief-delivery/types";
import { ExecutiveSummary } from "@/components/brief-delivery/ExecutiveSummary";
import { DigestDevelopmentListV2 } from "./DigestDevelopmentListV2";
import { DigestBottomCTA } from "@/components/brief-delivery/DigestBottomCTA";
import { DigestEmptyState } from "@/components/brief-delivery/DigestEmptyState";

interface DigestContentBodyV2Props {
  digest: DigestResponse;
  viewContext: DigestViewContext;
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
    return <DigestEmptyState viewContext={viewContext} />;
  }

  return (
    <>
      {digest.summary && <ExecutiveSummary summary={digest.summary} />}

      <DigestDevelopmentListV2
        developments={digest.signals}
        digestId={digest.id}
        viewContext={viewContext}
        totalSources={totalSources}
      />

      {viewContext.mode === "anonymous" && trackerDescription && (
        <DigestBottomCTA trackerDescription={trackerDescription} />
      )}
    </>
  );
}
