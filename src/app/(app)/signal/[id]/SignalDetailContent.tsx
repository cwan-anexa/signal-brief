"use client";

import { useEffect, useState, useRef } from "react";
import { useAuth } from "@clerk/nextjs";
import { type KeyDevelopment, type DigestResponse } from "@/contracts/digest";
import { BackNavigation } from "@/components/signal/BackNavigation";
import { TitleMetadata } from "@/components/signal/TitleMetadata";
import { SignificanceBlock } from "@/components/signal/SignificanceBlock";
import { SectionLabel } from "@/components/signal/SectionLabel";
import { BulletList } from "@/components/signal/BulletList";
import { SourcesSection } from "@/components/signal/SourcesSection";
import { IntelligenceAssist } from "@/components/signal/intelligence/IntelligenceAssist";
import { ShareButton } from "@/components/ShareButton";

interface SignalDetailContentProps {
  signalId: string;
  digestId?: string;
}

export function SignalDetailContent({
  signalId,
  digestId,
}: SignalDetailContentProps) {
  const [development, setDevelopment] = useState<KeyDevelopment | null>(null);
  const [trackerDescription, setTrackerDescription] = useState<
    string | undefined
  >(undefined);
  const [trackerId, setTrackerId] = useState<string | undefined>(undefined);
  const [isCuratedTracker, setIsCuratedTracker] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { userId } = useAuth();
  const isAuthenticated = !!userId;
  const isRequestInFlightRef = useRef(false);

  useEffect(() => {
    async function loadSignal() {
      // Prevent duplicate requests (React 19 Strict Mode double-mount)
      if (isRequestInFlightRef.current) {
        return;
      }
      isRequestInFlightRef.current = true;

      try {
        if (!digestId) {
          // No digestId provided - cannot load signal without digest context
          setError("This signal must be accessed from a brief page.");
          setIsLoading(false);
          return;
        }

        // Fetch existing digest by ID
        const response = await fetch(`/api/brief/${digestId}`);
        if (!response.ok) {
          throw new Error("Failed to fetch brief");
        }
        const result = await response.json();
        if (!result.success || !result.data) {
          throw new Error(result.message || "Failed to load brief");
        }

        const digest: DigestResponse = result.data;

        // Extract digest metadata
        setTrackerDescription(digest.trackerDescription);
        setTrackerId(digest.trackerId);
        setIsCuratedTracker(digest.isCuratedTracker ?? false);

        // Find the development in the digest
        const foundDevelopment = digest.signals?.find(
          (d: KeyDevelopment) => d.id === signalId
        );

        if (!foundDevelopment) {
          setError("Signal not found in current brief.");
          setIsLoading(false);
          return;
        }

        setDevelopment(foundDevelopment);
      } catch (err) {
        console.error("Failed to load signal:", err);
        setError("Failed to load signal. Please try again.");
      } finally {
        setIsLoading(false);
        isRequestInFlightRef.current = false;
      }
    }

    loadSignal();
  }, [signalId, digestId]);

  if (isLoading) {
    return (
      <div data-testid="signal-detail-loading" className="py-12">
        <p className="text-muted-foreground text-center">
          Loading signal details...
        </p>
      </div>
    );
  }

  if (error || !development) {
    return (
      <div data-testid="signal-detail-error" className="py-12">
        <p className="text-muted-foreground text-center">
          {error || "The signal you're looking for doesn't exist."}
        </p>
      </div>
    );
  }

  const publishedDate = development.publishedAt
    ? new Date(development.publishedAt)
    : undefined;

  return (
    <div data-testid="signal-detail-loaded" className="space-y-6">
      {/* Back Navigation */}
      {digestId && (
        <BackNavigation
          digestId={digestId}
          trackerId={trackerId}
          isCuratedTracker={isCuratedTracker}
          className="mb-6"
        />
      )}

      {/* Title + Metadata */}
      <TitleMetadata
        title={development.title}
        importance={development.importance}
        sourceCount={development.sourceCount}
        publishedAt={publishedDate}
      />

      {/* Share button (authenticated users only) */}
      {isAuthenticated && digestId && (
        <div className="flex justify-end">
          <ShareButton
            digestId={digestId}
            storyCount={1}
            variant="outline"
            size="sm"
          />
        </div>
      )}

      {/* Significance Block */}
      {development.significance && (
        <SignificanceBlock significance={development.significance} />
      )}

      {/* SITUATION Section - Always shown */}
      <section>
        <SectionLabel label="SITUATION" className="mb-3" />
        <BulletList items={development.fullSummary} />
      </section>

      {/* IMPACT Section - Always shown */}
      <section className="mt-8">
        <SectionLabel label="IMPACT" className="mb-3" />
        <BulletList items={development.whyItMatters} />
      </section>

      {/* ACTION Section - Conditional on field presence */}
      {development.actionItems && development.actionItems.length > 0 && (
        <section className="mt-8">
          <SectionLabel label="ACTION" variant="action" className="mb-3" />
          <BulletList items={development.actionItems} />
        </section>
      )}

      {/* OUTLOOK Section - Conditional on field presence */}
      {development.outlook && development.outlook.length > 0 && (
        <section className="mt-8">
          <SectionLabel label="OUTLOOK" className="mb-3" />
          <BulletList items={development.outlook} />
        </section>
      )}

      {/* Sources Section */}
      <SourcesSection
        sources={development.sources.map((source) => ({
          url: source.url,
          title: source.title ?? undefined,
          publisher: source.publisher ?? undefined,
        }))}
        sourceCount={development.sourceCount}
      />

      {/* Intelligence Assist */}
      {digestId && (
        <IntelligenceAssist
          developmentId={signalId}
          digestId={digestId}
          isCuratedTracker={isCuratedTracker}
          suggestedFollowUps={development.suggestedFollowUps}
          freeFormExample={development.freeFormExample}
          isAuthenticated={isAuthenticated}
        />
      )}
    </div>
  );
}
