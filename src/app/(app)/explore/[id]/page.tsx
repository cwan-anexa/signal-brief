/**
 * Curated Tracker Detail Page
 *
 * Server-rendered with ISR (6-hour revalidation).
 * Crawlers receive full content — no "Loading brief..." flash.
 *
 * Interactive islands (FollowButton, ShareButton, CloneBriefConfigModal) are
 * isolated in ExploreDetailActions ("use client").
 */

import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { BriefContentBody } from "@/components/brief";
import { getSupabaseServerClient } from "@/lib/db/client";
import { getCuratedBriefConfigWithDelivery } from "@/lib/db/repositories/curated-brief-config-repository";
import { buildBriefResponse } from "@/lib/services/brief-response-factory";
import { ExploreDetailActions } from "./ExploreDetailActions";

// Deduplicate DB call between generateMetadata and page component
const getTracker = cache(async (id: string) => {
  const supabase = getSupabaseServerClient();
  return getCuratedBriefConfigWithDelivery(supabase, id);
});

export const revalidate = 21600; // 6 hours ISR

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ action?: string }>;
}

// ---------------------------------------------------------------------------
// generateMetadata
// ---------------------------------------------------------------------------

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const tracker = await getTracker(id);

  if (!tracker) {
    return { title: "Brief — SignalBrief" };
  }

  const rawSummary = tracker.latestDigest?.content as
    | Record<string, unknown>
    | null
    | undefined;
  const executiveSummary =
    typeof rawSummary?.executive_summary === "string"
      ? rawSummary.executive_summary
      : null;

  const description = executiveSummary
    ? executiveSummary.slice(0, 155)
    : (tracker.description ?? "Explore this curated brief on SignalBrief");

  return {
    title: `${tracker.title} — SignalBrief`,
    description,
    openGraph: {
      type: "article",
      title: `${tracker.title} — SignalBrief`,
      description,
      siteName: "SignalBrief",
    },
    twitter: {
      card: "summary_large_image",
      title: `${tracker.title} — SignalBrief`,
      description,
    },
    alternates: {
      canonical: `https://signalbrief.com/explore/${id}`,
    },
  };
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function CuratedTrackerPage({ params }: PageProps) {
  const { id } = await params;
  const result = await getTracker(id);

  if (!result) {
    notFound();
  }

  const { latestDigest, ...tracker } = result;

  // Build DigestResponse for content rendering
  let digestResponse = null;
  if (latestDigest) {
    try {
      digestResponse = buildBriefResponse(latestDigest, tracker);
    } catch {
      // Digest schema invalid — render "no brief" state below
    }
  }

  const totalSources = digestResponse
    ? digestResponse.signals.reduce((acc, dev) => acc + dev.sources.length, 0)
    : 0;

  const description =
    tracker.template_outcome ?? tracker.description ?? undefined;

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      {/* Article JSON-LD */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: tracker.title,
          description: description ?? "",
          datePublished: latestDigest?.created_at ?? undefined,
          publisher: { "@type": "Organization", name: "SignalBrief" },
        }}
      />

      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: "Explore Briefs", href: "/explore" },
          { name: tracker.title },
        ]}
      />

      <div className="space-y-8" data-testid="curated-brief-detail-loaded">
        {/* Header */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Link href="/explore">
              <Button variant="ghost" size="sm">
                ← Back to Explore
              </Button>
            </Link>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex-1 space-y-2">
              <h1 className="text-3xl font-bold">{tracker.title}</h1>
              <p className="text-lg text-muted-foreground">{description}</p>
            </div>

            {/* Client island — auth-dependent interactive elements */}
            <ExploreDetailActions
              tracker={tracker}
              latestDigestId={latestDigest?.id ?? null}
              signalCount={digestResponse?.signals.length ?? 0}
            />
          </div>
        </div>

        {/* Category badge */}
        {tracker.template_category && (
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{tracker.template_category}</Badge>
          </div>
        )}

        {/* Digest content — fully server-rendered */}
        {digestResponse ? (
          <BriefContentBody
            digest={digestResponse}
            viewContext={{ mode: "anonymous" }}
            trackerDescription={description}
            totalSources={totalSources}
          />
        ) : (
          <Alert data-testid="brief-delivery-content-error">
            <AlertTitle>No brief available</AlertTitle>
            <AlertDescription>
              This brief hasn&apos;t been generated yet. Check back soon!
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}
