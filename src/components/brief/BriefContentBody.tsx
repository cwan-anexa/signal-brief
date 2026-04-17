"use client";

import { BriefDeliveryResponse } from "@/contracts/digest";
import { BriefViewContext } from "./types";
import { ExecutiveSummary } from "./ExecutiveSummary";
import { BriefSignalList } from "./BriefSignalList";
import { BriefBottomCTA } from "./BriefBottomCTA";
import { BriefEmptyState } from "./BriefEmptyState";

interface BriefContentBodyProps {
  digest: BriefDeliveryResponse;
  viewContext: BriefViewContext;
  trackerDescription?: string;
  totalSources: number;
}

/**
 * Renders just the brief delivery content body (summary + signals) without page header.
 * Used by both BriefContent (full page) and CuratedBriefConfigDetail (embedded).
 */
export function BriefContentBody({
  digest,
  viewContext,
  trackerDescription,
  totalSources,
}: BriefContentBodyProps) {
  const hasSignals = digest.signals.length > 0;

  if (!hasSignals) {
    return <BriefEmptyState viewContext={viewContext} />;
  }

  return (
    <>
      {digest.summary && <ExecutiveSummary summary={digest.summary} />}

      <BriefSignalList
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
