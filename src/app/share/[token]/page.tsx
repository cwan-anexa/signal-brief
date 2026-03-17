import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { DigestContent } from "@/components/brief-delivery";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import * as shareRepo from "@/lib/db/repositories/share-repository";
import {
  KeyDevelopmentSchema,
  DigestResponse,
  ExecutiveSummarySchema,
} from "@/contracts/digest";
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
  signals: z.array(KeyDevelopmentSchema),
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
  props: SharePageProps,
): Promise<Metadata> {
  const params = await props.params;
  const { token } = params;

  // Fetch share to get digest content for metadata
  const share = await shareRepo.findByToken(token);

  if (!share || !share.digest) {
    return {
      title: "Shared Brief",
      description: "View shared brief",
      twitter: {
        card: "summary_large_image",
        title: "Shared Brief",
        description: "View shared brief",
      },
      alternates: {
        canonical: `https://signalbrief.com/share/${token}`,
      },
    };
  }

  // Parse digest content
  const parsed = DigestContentSchema.safeParse(share.digest.content);

  if (!parsed.success || parsed.data.signals.length === 0) {
    return {
      title: "Shared Brief",
      description: "View shared brief",
      twitter: {
        card: "summary_large_image",
        title: "Shared Brief",
        description: "View shared brief",
      },
      alternates: {
        canonical: `https://signalbrief.com/share/${token}`,
      },
    };
  }

  const firstDevelopment = parsed.data.signals[0];
  const trackerTitle = parsed.data.trackerTitle ?? "Shared Brief";

  return {
    title: trackerTitle,
    description: firstDevelopment.title,
    openGraph: {
      title: trackerTitle,
      description: firstDevelopment.title,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: trackerTitle,
      description: firstDevelopment.title,
    },
    alternates: {
      canonical: `https://signalbrief.com/share/${token}`,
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
            Create your own brief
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
            Create your own brief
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
            The brief content could not be found.
          </p>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Create your own brief
          </Link>
        </div>
      </div>
    );
  }

  // Authenticated user — redirect to full app view
  // Validate IDs are safe UUID format before redirecting
  const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const { userId } = await auth();
  if (userId) {
    if (
      share.signal_id &&
      UUID_REGEX.test(share.signal_id) &&
      UUID_REGEX.test(share.digest.id)
    ) {
      redirect(`/signal/${share.signal_id}?digestId=${share.digest.id}`);
    } else if (UUID_REGEX.test(share.digest.brief_id)) {
      redirect(`/brief/${share.digest.brief_id}`);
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
            The brief content could not be parsed.
          </p>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Create your own brief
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
    trackerId: share.digest.brief_id,
    trackerTitle: digestContent.trackerTitle,
    trackerDescription: digestContent.trackerDescription,
    signals: digestContent.signals,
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
    trackerTitle: digestContent.trackerTitle ?? "Shared Brief",
    trackerDescription: digestContent.trackerDescription,
    cadence: "Manual" as const,
    totalSources: digestContent.signals.reduce(
      (acc, dev) => acc + dev.sources.length,
      0,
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
              href="/sign-up"
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Sign Up
            </Link>
            <Link
              href="/sign-in"
              className="inline-flex h-9 items-center justify-center rounded-md px-4 text-sm font-medium hover:bg-accent"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="container mx-auto py-8">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Shared Brief" },
            { name: data.trackerTitle },
          ]}
        />
        <DigestContent viewContext={{ mode: "anonymous" }} data={data} />
      </main>
    </div>
  );
}
