import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { DigestContent } from "@/components/digest";
import * as shareRepo from "@/lib/db/repositories/share-repository";
import { KeyDevelopmentSchema, DigestResponse, ExecutiveSummarySchema } from "@/contracts/digest";
import { z } from "zod";
import type { Metadata } from "next";

/**
 * Force dynamic rendering to ensure revocation takes effect immediately
 * This prevents Next.js from caching the page
 */
export const dynamic = "force-dynamic";

/**
 * Page params type (Next.js 16 App Router)
 */
interface SharePageProps {
  params: Promise<{ token: string }>;
}

/**
 * Digest content schema for parsing stored digest data
 */
const DigestContentSchema = z.object({
  developments: z.array(KeyDevelopmentSchema),
  generatedAt: z.string().optional(),
  trackerTitle: z.string().optional(),
  trackerDescription: z.string().optional(),
  summary: z.union([z.string(), ExecutiveSummarySchema]).optional(),
});

type DigestContent = z.infer<typeof DigestContentSchema>;

/**
 * Generate metadata for OpenGraph sharing preview
 */
export async function generateMetadata(
  props: SharePageProps
): Promise<Metadata> {
  const params = await props.params;
  const { token } = params;

  // Fetch share to get digest content for metadata
  const share = await shareRepo.findByToken(token);

  if (!share || !share.digest) {
    return {
      title: "Shared Brief",
      description: "View shared news digest",
    };
  }

  // Parse digest content
  const parsed = DigestContentSchema.safeParse(share.digest.content);

  if (!parsed.success || parsed.data.developments.length === 0) {
    return {
      title: "Shared Brief",
      description: "View shared news digest",
    };
  }

  const firstDevelopment = parsed.data.developments[0];
  const trackerTitle = parsed.data.trackerTitle ?? "Shared Brief";

  return {
    title: trackerTitle,
    description: firstDevelopment.title,
    openGraph: {
      title: trackerTitle,
      description: firstDevelopment.title,
      type: "article",
    },
  };
}

/**
 * Public share page - no authentication required
 *
 * Displays a shared digest with edge state handling:
 * - Not found (invalid token or revoked)
 * - Expired (past expiry date)
 * - Valid (show digest content)
 */
export default async function SharePage(props: SharePageProps) {
  const params = await props.params;
  const { token } = params;

  // Fetch share with digest data
  const share = await shareRepo.findByToken(token);

  // Not found or revoked (findByToken excludes revoked shares)
  if (!share) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-16">
        <div className="text-center">
          <h1 className="mb-4 text-4xl font-bold">Share Not Found</h1>
          <p className="mb-8 text-lg text-muted-foreground">
            This link is no longer available. It may have been revoked or never
            existed.
          </p>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Create your own tracker
          </Link>
        </div>
      </div>
    );
  }

  // Check if expired
  const now = new Date();
  const expiresAt = share.expires_at ? new Date(share.expires_at) : null;

  if (expiresAt && expiresAt < now) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-16">
        <div className="text-center">
          <h1 className="mb-4 text-4xl font-bold">Link Expired</h1>
          <p className="mb-8 text-lg text-muted-foreground">
            This link has expired. Ask the sender for a new link.
          </p>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Create your own tracker
          </Link>
        </div>
      </div>
    );
  }

  // No digest data
  if (!share.digest) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-16">
        <div className="text-center">
          <h1 className="mb-4 text-4xl font-bold">Content Not Available</h1>
          <p className="mb-8 text-lg text-muted-foreground">
            The digest content could not be found.
          </p>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Create your own tracker
          </Link>
        </div>
      </div>
    );
  }

  // Authenticated user — redirect to full app view
  // Validate IDs are safe UUID format before redirecting
  const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const { userId } = await auth();
  if (userId) {
    if (share.development_id && UUID_REGEX.test(share.development_id) && UUID_REGEX.test(share.digest.id)) {
      redirect(`/development/${share.development_id}?digestId=${share.digest.id}`);
    } else if (UUID_REGEX.test(share.digest.tracker_id)) {
      redirect(`/digest/${share.digest.tracker_id}`);
    }
    // If IDs don't validate, fall through to anonymous view
  }

  // Parse digest content
  const parsed = DigestContentSchema.safeParse(share.digest.content);

  if (!parsed.success) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-16">
        <div className="text-center">
          <h1 className="mb-4 text-4xl font-bold">Invalid Content Format</h1>
          <p className="mb-8 text-lg text-muted-foreground">
            The digest content could not be parsed.
          </p>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Create your own tracker
          </Link>
        </div>
      </div>
    );
  }

  const digestContent: DigestContent = parsed.data;
  const generatedDate = share.digest.run_date
    ? new Date(share.digest.run_date)
    : new Date();

  // Construct DigestResponse from stored content
  const digestResponse: DigestResponse = {
    id: share.digest.id,
    trackerId: share.digest.tracker_id,
    trackerTitle: digestContent.trackerTitle,
    trackerDescription: digestContent.trackerDescription,
    developments: digestContent.developments,
    generatedAt: digestContent.generatedAt ?? generatedDate.toISOString(),
    topics: [], // Topics not stored in share content
    locale: { country: "US" }, // Locale not stored in share content (default to US)
    geographicFocus: "GLOBAL", // Geographic focus not stored in share content
    timeframe: "24h", // Timeframe not stored in share content
    summary: digestContent.summary,
  };

  // Construct DigestPageData
  const data = {
    digest: digestResponse,
    trackerTitle: digestContent.trackerTitle ?? "News Digest",
    trackerDescription: digestContent.trackerDescription,
    cadence: "Manual" as const,
    totalSources: digestContent.developments.reduce(
      (acc, dev) => acc + dev.sources.length,
      0
    ),
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Minimal header with sign up/sign in buttons */}
      <header className="border-b">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/" className="text-xl font-bold">
            SignalBrief
          </Link>
          <div className="flex gap-3">
            <Link
              href="/auth/sign-up"
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Sign Up
            </Link>
            <Link
              href="/auth/sign-in"
              className="inline-flex h-9 items-center justify-center rounded-md px-4 text-sm font-medium hover:bg-accent"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="container mx-auto py-8">
        <DigestContent viewContext={{ mode: "anonymous" }} data={data} />
      </main>
    </div>
  );
}
