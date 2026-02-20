"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { type DigestResponse } from "@/contracts/digest";
import { DigestContent } from "@/components/digest";
import { routes } from "@/lib/routing";

type PageState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "not_found" }
  | { status: "success"; digest: DigestResponse };

function LoadingSkeleton() {
  return (
    <div data-testid="digest-page-loading">
      <div className="mb-8">
        <div className="h-8 w-48 animate-pulse rounded bg-muted mb-2" />
        <div className="h-4 w-72 animate-pulse rounded bg-muted" />
      </div>
      <div className="mb-8 h-48 animate-pulse rounded-xl border bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-80 animate-pulse rounded-xl border bg-muted"
          />
        ))}
      </div>
    </div>
  );
}

export default function DigestPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { userId } = useAuth();
  const [state, setState] = useState<PageState>({ status: "loading" });

  useEffect(() => {
    async function fetchDigest() {
      try {
        const response = await fetch(`/api/digest/${params.id}`);

        if (response.status === 404) {
          setState({ status: "not_found" });
          return;
        }

        if (!response.ok) {
          throw new Error("Failed to fetch digest");
        }

        const result = await response.json();

        if (result.success) {
          setState({ status: "success", digest: result.data });
        } else {
          throw new Error(result.message || "Failed to load digest");
        }
      } catch (error) {
        setState({
          status: "error",
          message:
            error instanceof Error ? error.message : "Failed to load digest",
        });
      }
    }

    fetchDigest();
  }, [params.id]);

  if (state.status === "loading") {
    return <LoadingSkeleton />;
  }

  if (state.status === "not_found") {
    return (
      <Card data-testid="digest-page-not-found">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <p className="mb-2 text-lg font-semibold">Digest Not Found</p>
          <p className="mb-4 text-sm text-muted-foreground">
            This digest may have been removed or the link is invalid.
          </p>
          <Button variant="outline" asChild>
            <a href="/trackers">Back to Trackers</a>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (state.status === "error") {
    return (
      <Card className="border-destructive/50" data-testid="digest-page-error">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <p className="mb-4 text-sm text-destructive">{state.message}</p>
          <Button
            variant="outline"
            onClick={() => {
              setState({ status: "loading" });
              window.location.reload();
            }}
          >
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Construct DigestPageData from DigestResponse
  const data = {
    digest: state.digest,
    trackerTitle: state.digest.trackerTitle ?? "Tracker",
    trackerDescription: state.digest.trackerDescription,
    cadence: "Manual" as const, // TODO: Add cadence to DigestResponse schema
    totalSources: state.digest.developments.reduce(
      (acc, dev) => acc + dev.sources.length,
      0
    ),
  };

  return (
    <DigestContent
      viewContext={
        userId
          ? { mode: "authenticated", onBack: () => router.push(routes.trackers()) }
          : { mode: "anonymous" }
      }
      data={data}
    />
  );
}
