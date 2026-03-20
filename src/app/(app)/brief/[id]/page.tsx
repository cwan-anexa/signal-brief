"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { type BriefDeliveryResponse } from "@/contracts/digest";
import { BriefContent } from "@/components/brief";
import { routes } from "@/lib/routing";

type PageState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "not_found" }
  | { status: "success"; digest: BriefDeliveryResponse };

function LoadingSkeleton() {
  return (
    <div data-testid="brief-page-loading">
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

export default function BriefPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { userId } = useAuth();
  const [state, setState] = useState<PageState>({ status: "loading" });

  useEffect(() => {
    async function fetchDigest() {
      try {
        const response = await fetch(`/api/brief/${params.id}`);

        if (response.status === 404) {
          setState({ status: "not_found" });
          return;
        }

        if (!response.ok) {
          throw new Error("Failed to fetch brief");
        }

        const result = await response.json();

        if (result.success) {
          setState({ status: "success", digest: result.data });
        } else {
          throw new Error(result.message || "Failed to load brief");
        }
      } catch (error) {
        setState({
          status: "error",
          message:
            error instanceof Error ? error.message : "Failed to load brief",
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
      <Card data-testid="brief-page-not-found">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <p className="mb-2 text-lg font-semibold">Brief Not Found</p>
          <p className="mb-4 text-sm text-muted-foreground">
            This brief may have been removed or the link is invalid.
          </p>
          <Button variant="outline" asChild>
            <a href="/briefs">Back to Briefs</a>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (state.status === "error") {
    return (
      <Card className="border-destructive/50" data-testid="brief-page-error">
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

  // Construct BriefPageData from DigestResponse
  const data = {
    digest: state.digest,
    trackerTitle: state.digest.trackerTitle ?? "Brief",
    trackerDescription: state.digest.trackerDescription,
    cadence: (state.digest.generation_cadence === "daily"
      ? "Daily"
      : state.digest.generation_cadence === "weekly"
        ? "Weekly"
        : "Manual") as "Daily" | "Weekly" | "Manual",
    totalSources: state.digest.signals.reduce(
      (acc, dev) => acc + dev.sources.length,
      0,
    ),
  };

  return (
    <BriefContent
      viewContext={
        userId
          ? {
              mode: "authenticated",
              onBack: () => router.push(routes.briefs()),
            }
          : { mode: "anonymous" }
      }
      data={data}
    />
  );
}
