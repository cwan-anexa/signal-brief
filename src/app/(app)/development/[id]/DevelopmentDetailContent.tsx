"use client";

import { useEffect, useState, useRef } from "react";
import { createBrowserClient } from "@/lib/supabase/browser";
import { type KeyDevelopment, type DigestResponse } from "@/contracts/digest";
import { BackNavigation } from "@/components/development/BackNavigation";
import { TitleMetadata } from "@/components/development/TitleMetadata";
import { SignificanceBlock } from "@/components/development/SignificanceBlock";
import { SectionLabel } from "@/components/development/SectionLabel";
import { BulletList } from "@/components/development/BulletList";
import { SourcesSection } from "@/components/development/SourcesSection";
import { IntelligenceAssist } from "@/components/development/intelligence/IntelligenceAssist";

interface DevelopmentDetailContentProps {
  developmentId: string;
  digestId?: string;
}

export function DevelopmentDetailContent({
  developmentId,
  digestId,
}: DevelopmentDetailContentProps) {
  const [development, setDevelopment] = useState<KeyDevelopment | null>(null);
  const [trackerDescription, setTrackerDescription] = useState<
    string | undefined
  >(undefined);
  const [trackerId, setTrackerId] = useState<string | undefined>(undefined);
  const [isCuratedTracker, setIsCuratedTracker] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isRequestInFlightRef = useRef(false);

  useEffect(() => {
    async function loadDevelopment() {
      // Prevent duplicate requests (React 19 Strict Mode double-mount)
      if (isRequestInFlightRef.current) {
        return;
      }
      isRequestInFlightRef.current = true;

      try {
        // Check authentication
        const supabase = createBrowserClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        setIsAuthenticated(!!session);

        if (!digestId) {
          // No digestId provided - cannot load development without digest context
          setError("This development must be accessed from a digest page.");
          setIsLoading(false);
          return;
        }

        // Fetch existing digest by ID
        const response = await fetch(`/api/digest/${digestId}`);
        if (!response.ok) {
          throw new Error("Failed to fetch digest");
        }
        const result = await response.json();
        if (!result.success || !result.data) {
          throw new Error(result.message || "Failed to load digest");
        }

        const digest: DigestResponse = result.data;

        // Extract digest metadata
        setTrackerDescription(digest.trackerDescription);
        setTrackerId(digest.trackerId);
        setIsCuratedTracker(digest.isCuratedTracker ?? false);

        // Find the development in the digest
        const foundDevelopment = digest.developments?.find(
          (d: KeyDevelopment) => d.id === developmentId
        );

        if (!foundDevelopment) {
          setError("Development not found in current digest.");
          setIsLoading(false);
          return;
        }

        setDevelopment(foundDevelopment);
      } catch (err) {
        console.error("Failed to load development:", err);
        setError("Failed to load development. Please try again.");
      } finally {
        setIsLoading(false);
        isRequestInFlightRef.current = false;
      }
    }

    loadDevelopment();
  }, [developmentId, digestId]);

  if (isLoading) {
    return (
      <div data-testid="development-detail-loading" className="py-12">
        <p className="text-muted-foreground text-center">
          Loading development details...
        </p>
      </div>
    );
  }

  if (error || !development) {
    return (
      <div data-testid="development-detail-error" className="py-12">
        <p className="text-muted-foreground text-center">
          {error || "The development you're looking for doesn't exist."}
        </p>
      </div>
    );
  }

  const publishedDate = development.publishedAt
    ? new Date(development.publishedAt)
    : undefined;

  return (
    <div data-testid="development-detail-loaded" className="space-y-6">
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
          developmentId={developmentId}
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
