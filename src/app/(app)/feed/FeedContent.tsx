"use client";

import { useEffect, useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { type DigestRequest, type DigestResponse } from "@/contracts/digest";
import { postJson } from "@/lib/api/client";
import { EmptyState } from "./EmptyState";
import { DigestView } from "./DigestView";
import { trackBriefGenerated } from "@/lib/analytics";

type FeedState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error', message: string }
  | { status: 'success', digest: DigestResponse };

function LoadingSkeleton() {
  return (
    <>
      {/* Page header */}
      <div className="mb-8">
        <div className="h-8 w-48 animate-pulse rounded bg-muted mb-2" />
        <div className="h-4 w-72 animate-pulse rounded bg-muted" />
      </div>

      {/* Digest header card */}
      <div className="mb-8 h-48 animate-pulse rounded-xl border bg-muted" />

      {/* Story cards grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-80 animate-pulse rounded-xl border bg-muted" />
        ))}
      </div>
    </>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mb-8">
      {/* Page header (same as success state) */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Your Feed</h1>
        <p className="mt-2 text-muted-foreground">
          Personalized news digests tailored to your interests
        </p>
      </div>

      {/* Error card */}
      <Card className="border-destructive/50">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <p className="mb-4 text-sm text-destructive">{message}</p>
          <Button onClick={onRetry} variant="outline">
            Retry
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export function FeedContent() {
  const [feedState, setFeedState] = useState<FeedState>({ status: 'idle' });
  const [retryTrigger, setRetryTrigger] = useState(0);
  const isRequestInFlightRef = useRef(false);

  useEffect(() => {
    async function fetchDigest() {
      // Prevent duplicate requests (React 19 dev mode double-execution)
      if (isRequestInFlightRef.current) {
        return;
      }

      isRequestInFlightRef.current = true;

      try {
        setFeedState({ status: 'loading' });

        // Read preferences directly (no migration)
        const prefsData = localStorage.getItem("prefs");
        if (!prefsData) {
          setFeedState({ status: 'idle' });
          return;
        }

        const preferences = JSON.parse(prefsData) as DigestRequest;

        if (!preferences.topics || preferences.topics.length === 0) {
          setFeedState({ status: 'idle' });
          return;
        }

        // Call API using helper
        const result = await postJson<DigestResponse>(
          '/api/digest/generate',
          preferences
        );

        if (result.success) {
          setFeedState({ status: 'success', digest: result.data });

          // Track successful digest generation
          try {
            if (result.data.trackerId) {
              trackBriefGenerated({
                tracker_id: result.data.trackerId,
                digest_id: result.data.id,
                story_count: result.data.developments.length,
                locale: `${result.data.locale.country}-${result.data.locale.region ?? 'US'}`,
                timeframe: result.data.timeframe,
                source_count: result.data.developments.reduce(
                  (acc, dev) => acc + dev.sourceCount,
                  0
                ),
              });
            }
          } catch (error) {
            // Don't let tracking errors break the UI
            console.warn('[Analytics] Failed to track brief_generated:', error);
          }
        } else {
          setFeedState({ status: 'error', message: result.message });
        }
      } catch (error) {
        setFeedState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Failed to load digest'
        });
      } finally {
        // Reset flag when request completes (success or error)
        isRequestInFlightRef.current = false;
      }
    }

    fetchDigest();
  }, [retryTrigger]);

  // Render based on current state
  if (feedState.status === 'loading') {
    return <LoadingSkeleton />;
  }

  if (feedState.status === 'error') {
    return (
      <ErrorState
        message={feedState.message}
        onRetry={() => setRetryTrigger(prev => prev + 1)}
      />
    );
  }

  if (feedState.status === 'idle') {
    return <EmptyState />;
  }

  // Success state - pass digest data to DigestView
  return <DigestView digest={feedState.digest} />;
}
