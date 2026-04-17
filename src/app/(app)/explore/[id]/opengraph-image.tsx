import { OGImageLayout, createOGImageResponse } from "@/lib/og/og-image-layout";
import { getCuratedBriefConfigWithDelivery } from "@/lib/db/repositories/curated-brief-config-repository";
import { getSupabaseServerClient } from "@/lib/db/client";

export const alt = "Brief — SignalBrief";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let title = "Brief — SignalBrief";
  const badges: string[] = [];

  try {
    const supabase = getSupabaseServerClient();
    const tracker = await getCuratedBriefConfigWithDelivery(supabase, id);

    if (tracker) {
      title = tracker.title;

      // Add signal count from latest digest content
      const content = tracker.latestDigest?.content as
        | { signals?: unknown[] }
        | null
        | undefined;
      const signalCount = Array.isArray(content?.signals)
        ? content.signals.length
        : 0;
      if (signalCount > 0) {
        badges.push(`${signalCount} signals`);
      }

      // Add category badge — format "competitive_intel" → "Competitive Intel"
      if (tracker.template_category) {
        const formatted = tracker.template_category
          .split("_")
          .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");
        badges.push(formatted);
      }
    }
  } catch {
    // Fall through with defaults
  }

  return createOGImageResponse(<OGImageLayout title={title} badges={badges} />);
}
