"use client";

import { DigestResponse } from "@/contracts/digest";
import { DigestViewContext } from "@/components/digest/types";
import { ExecutiveSummary } from "@/components/digest/ExecutiveSummary";
import { DigestDevelopmentListV2 } from "./DigestDevelopmentListV2";
import { DigestBottomCTA } from "@/components/digest/DigestBottomCTA";
import { DigestEmptyState } from "@/components/digest/DigestEmptyState";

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
  const hasDevelopments = digest.developments.length > 0;

  if (!hasDevelopments) {
    return <DigestEmptyState viewContext={viewContext} />;
  }

  return (
    <>
      {digest.summary && <ExecutiveSummary summary={digest.summary} />}

      <DigestDevelopmentListV2
        developments={digest.developments}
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
