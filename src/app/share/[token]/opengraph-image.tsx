import { OGImageLayout, createOGImageResponse } from "@/lib/og/og-image-layout";
import { findByToken } from "@/lib/db/repositories/share-repository";
import { isValidBriefDeliveryContent } from "@/lib/db/types/brief-types";

export const alt = "Shared Brief — SignalBrief";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  let title = "Shared via SignalBrief";
  const badges: string[] = [];

  try {
    const share = await findByToken(token);

    if (share?.digest) {
      const content = share.digest.content;
      if (isValidBriefDeliveryContent(content)) {
        title = content.trackerTitle ?? "Shared Brief";

        if (content.signals && content.signals.length > 0) {
          badges.push(`${content.signals.length} signals`);
        }
      }

      if (share.digest.run_date) {
        const date = new Date(share.digest.run_date);
        badges.push(
          date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
        );
      }
    }
  } catch {
    // Fall through with defaults
  }

  return createOGImageResponse(<OGImageLayout title={title} badges={badges} />);
}
