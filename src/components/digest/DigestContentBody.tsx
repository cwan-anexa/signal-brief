"use client";

import { DigestResponse } from "@/contracts/digest";
import { DigestViewContext } from "./types";
import { ExecutiveSummary } from "./ExecutiveSummary";
import { DigestDevelopmentList } from "./DigestDevelopmentList";
import { DigestBottomCTA } from "./DigestBottomCTA";
import { DigestEmptyState } from "./DigestEmptyState";

interface DigestContentBodyProps {
  digest: DigestResponse;
  viewContext: DigestViewContext;
  trackerDescription?: string;
  totalSources: number;
}

/**
 * Renders just the digest content body (summary + developments) without page header.
 * Used by both DigestContent (full page) and CuratedTrackerDetail (embedded).
 */
export function DigestContentBody({
  digest,
  viewContext,
  trackerDescription,
  totalSources,
}: DigestContentBodyProps) {
  const hasDevelopments = digest.developments.length > 0;

  if (!hasDevelopments) {
    return <DigestEmptyState viewContext={viewContext} />;
  }

  return (
    <>
      {digest.summary && <ExecutiveSummary summary={digest.summary} />}

      <DigestDevelopmentList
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
