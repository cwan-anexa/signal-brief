"use client";

import { useEffect, useState, useRef } from "react";
import { useAuth } from "@clerk/nextjs";
import { type Signal, type BriefDeliveryResponse } from "@/contracts/digest";
import type { DevelopmentDetailOutput } from "@/lib/ai/pipelines/brief/v2/types";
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
  briefId?: string;
  // Playground-only: when provided, skips the internal fetch and renders from
  // these values directly. Production callers never set these props.
  initialSignal?: Signal;
  initialDetail?: DevelopmentDetailOutput;
}

/** Skeleton row shown while detail is loading */
function DetailSkeleton() {
  return (
    <div
      data-testid="signal-detail-skeleton"
      className="space-y-2 animate-pulse"
      aria-busy="true"
      aria-label="Loading additional detail"
    >
      <div className="h-4 bg-muted rounded w-3/4" />
      <div className="h-4 bg-muted rounded w-5/6" />
      <div className="h-4 bg-muted rounded w-2/3" />
    </div>
  );
}

export function SignalDetailContent({
  signalId,
  briefId,
  initialSignal,
  initialDetail,
}: SignalDetailContentProps) {
  const [development, setDevelopment] = useState<Signal | null>(
    initialSignal ?? null,
  );
  const [trackerDescription, setTrackerDescription] = useState<
    string | undefined
  >(undefined);
  const [briefConfigId, setBriefConfigId] = useState<string | undefined>(
    undefined,
  );
  const [isCuratedTracker, setIsCuratedTracker] = useState(false);
  const [isLoading, setIsLoading] = useState(!initialSignal);
  const [error, setError] = useState<string | null>(null);

  // Progressive detail state (ACTION / OUTLOOK / FOLLOW-UPS — Call C)
  const [detail, setDetail] = useState<DevelopmentDetailOutput | null>(
    initialDetail ?? null,
  );
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const isDetailRequestInFlightRef = useRef(false);

  const { userId } = useAuth();
  const isAuthenticated = !!userId;
  const isRequestInFlightRef = useRef(false);

  useEffect(() => {
    // Playground fast-path: skip network fetch when signal is pre-seeded
    if (initialSignal) {
      setIsLoading(false);
      return;
    }

    async function loadSignal() {
      // Prevent duplicate requests (React 19 Strict Mode double-mount)
      if (isRequestInFlightRef.current) {
        return;
      }
      isRequestInFlightRef.current = true;

      try {
        if (!briefId) {
          // No briefId provided - cannot load signal without digest context
          setError("This signal must be accessed from a brief page.");
          setIsLoading(false);
          return;
        }

        // Fetch existing digest by ID
        const response = await fetch(`/api/brief/${briefId}`);
        if (!response.ok) {
          throw new Error("Failed to fetch brief");
        }
        const result = await response.json();
        if (!result.success || !result.data) {
          throw new Error(result.message || "Failed to load brief");
        }

        const digest: BriefDeliveryResponse = result.data;

        // Extract digest metadata
        setTrackerDescription(digest.trackerDescription);
        setBriefConfigId(digest.trackerId);
        setIsCuratedTracker(digest.isCuratedTracker ?? false);

        // Find the development in the digest
        const foundDevelopment = digest.signals?.find(
          (d: Signal) => d.id === signalId,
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
    // initialSignal is a one-time mount seed; intentionally omitted from deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signalId, briefId]);

  // Once the B2 development is loaded, fetch Call C detail if action fields are absent
  useEffect(() => {
    // Playground fast-path: detail pre-seeded, skip Call C fetch
    if (initialDetail) return;

    if (!development || !briefId || !isAuthenticated) {
      return;
    }

    // Skip if the B2 data already includes Call C fields
    if (development.actionItems && development.actionItems.length > 0) {
      return;
    }

    // Prevent duplicate in-flight requests (React 19 Strict Mode double-mount)
    if (isDetailRequestInFlightRef.current) {
      return;
    }
    isDetailRequestInFlightRef.current = true;

    async function fetchDetail() {
      setIsDetailLoading(true);
      try {
        const response = await fetch(`/api/signal/${briefId}/detail`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ developmentId: signalId }),
        });

        if (!response.ok) {
          // Non-blocking: silently fail — sections just stay hidden
          return;
        }

        const result = await response.json();
        if (result.success && result.data) {
          setDetail(result.data as DevelopmentDetailOutput);
        }
      } catch {
        // Non-blocking: progressive enhancement — core content already shown
      } finally {
        setIsDetailLoading(false);
        isDetailRequestInFlightRef.current = false;
      }
    }

    fetchDetail();
    // initialDetail is a one-time mount seed; intentionally omitted from deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [development, briefId, signalId, isAuthenticated]);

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
      {briefId && (
        <BackNavigation
          briefId={briefId}
          briefConfigId={briefConfigId}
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
      {isAuthenticated && briefId && (
        <div className="flex justify-end">
          <ShareButton
            briefId={briefId}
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

      {/* ACTION Section - uses Call C detail if B2 field absent */}
      {(() => {
        const actionItems = development.actionItems ?? detail?.actionItems;
        if (actionItems && actionItems.length > 0) {
          return (
            <section className="mt-8">
              <SectionLabel label="ACTION" variant="action" className="mb-3" />
              <BulletList items={actionItems} />
            </section>
          );
        }
        if (isDetailLoading) {
          return (
            <section className="mt-8">
              <SectionLabel label="ACTION" variant="action" className="mb-3" />
              <DetailSkeleton />
            </section>
          );
        }
        return null;
      })()}

      {/* OUTLOOK Section - uses Call C detail if B2 field absent */}
      {(() => {
        const outlook = development.outlook ?? detail?.outlook;
        if (outlook && outlook.length > 0) {
          return (
            <section className="mt-8">
              <SectionLabel label="OUTLOOK" className="mb-3" />
              <BulletList items={outlook} />
            </section>
          );
        }
        if (isDetailLoading) {
          return (
            <section className="mt-8">
              <SectionLabel label="OUTLOOK" className="mb-3" />
              <DetailSkeleton />
            </section>
          );
        }
        return null;
      })()}

      {/* Sources Section */}
      <SourcesSection
        sources={development.sources.map((source) => ({
          url: source.url,
          title: source.title ?? undefined,
          publisher: source.publisher ?? undefined,
        }))}
        sourceCount={development.sourceCount}
      />

      {/* Intelligence Assist — merges B2 + Call C suggested follow-ups */}
      {briefId && (
        <IntelligenceAssist
          developmentId={signalId}
          briefId={briefId}
          isCuratedTracker={isCuratedTracker}
          suggestedFollowUps={
            development.suggestedFollowUps ?? detail?.suggestedFollowUps
          }
          freeFormExample={
            development.freeFormExample ?? detail?.freeFormExample
          }
          isAuthenticated={isAuthenticated}
        />
      )}
    </div>
  );
}
