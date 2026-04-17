"use client";

import { BriefPageData, BriefViewContext } from "./types";
import { BriefPageHeader } from "./BriefPageHeader";
import { BriefContentBody } from "./BriefContentBody";

interface BriefContentProps {
  data: BriefPageData;
  viewContext: BriefViewContext;
  isLoading?: boolean;
  error?: string;
}

export function BriefContent({
  data,
  viewContext,
  isLoading = false,
  error,
}: BriefContentProps) {
  if (isLoading) {
    return (
      <div
        data-testid="brief-delivery-content-loading"
        className="max-w-3xl mx-auto px-4 py-8 flex justify-center items-center min-h-[400px]"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div
        data-testid="brief-delivery-content-error"
        className="max-w-3xl mx-auto px-4 py-8"
      >
        <div className="bg-destructive/10 border border-destructive/50 rounded-lg p-6 text-center">
          <h2 className="text-lg font-semibold text-destructive mb-2">
            Failed to load brief
          </h2>
          <p className="text-sm text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  const { digest, trackerTitle, trackerDescription, cadence, totalSources } =
    data;

  return (
    <div
      data-testid="brief-delivery-content-loaded"
      className="max-w-3xl mx-auto px-4 py-6"
    >
      <BriefPageHeader
        viewContext={viewContext}
        trackerTitle={trackerTitle}
        generatedAt={digest.generatedAt}
        developmentCount={digest.signals.length}
        sourceCount={totalSources}
        cadence={cadence}
        briefId={digest.id}
      />

      <BriefContentBody
        digest={digest}
        viewContext={viewContext}
        trackerDescription={trackerDescription}
        totalSources={totalSources}
      />
    </div>
  );
}
