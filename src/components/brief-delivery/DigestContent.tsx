"use client";

import { DigestPageData, DigestViewContext } from "./types";
import { DigestPageHeader } from "./DigestPageHeader";
import { DigestContentBody } from "./DigestContentBody";

interface DigestContentProps {
  data: DigestPageData;
  viewContext: DigestViewContext;
  isLoading?: boolean;
  error?: string;
}

export function DigestContent({ data, viewContext, isLoading = false, error }: DigestContentProps) {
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
          <h2 className="text-lg font-semibold text-destructive mb-2">Failed to load brief</h2>
          <p className="text-sm text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  const { digest, trackerTitle, trackerDescription, cadence, totalSources } = data;

  return (
    <div data-testid="brief-delivery-content-loaded" className="max-w-3xl mx-auto px-4 py-6">
      <DigestPageHeader
        viewContext={viewContext}
        trackerTitle={trackerTitle}
        generatedAt={digest.generatedAt}
        developmentCount={digest.signals.length}
        sourceCount={totalSources}
        cadence={cadence}
        digestId={digest.id}
      />

      <DigestContentBody
        digest={digest}
        viewContext={viewContext}
        trackerDescription={trackerDescription}
        totalSources={totalSources}
      />
    </div>
  );
}
