"use client";

import { BriefPageData, BriefViewContext } from "@/components/brief/types";
import { BriefPageHeader } from "@/components/brief/BriefPageHeader";
import { DigestContentBodyV2 } from "./DigestContentBodyV2";

interface DigestContentV2Props {
  data: BriefPageData;
  viewContext: BriefViewContext;
  isLoading?: boolean;
  error?: string;
}

export function DigestContentV2({
  data,
  viewContext,
  isLoading = false,
  error,
}: DigestContentV2Props) {
  if (isLoading) {
    return (
      <div
        data-testid="digest-content-loading"
        className="max-w-3xl mx-auto px-4 py-8 flex justify-center items-center min-h-[400px]"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div
        data-testid="digest-content-error"
        className="max-w-3xl mx-auto px-4 py-8"
      >
        <div className="bg-destructive/10 border border-destructive/50 rounded-lg p-6 text-center">
          <h2 className="text-lg font-semibold text-destructive mb-2">
            Failed to load digest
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
      data-testid="digest-content-loaded"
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

      <DigestContentBodyV2
        digest={digest}
        viewContext={viewContext}
        trackerDescription={trackerDescription}
        totalSources={totalSources}
      />
    </div>
  );
}
