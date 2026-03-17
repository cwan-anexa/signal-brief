import { OGImageLayout, createOGImageResponse } from "@/lib/og/og-image-layout";

export const alt =
  "SignalBrief — Decision-ready briefs on what matters to your business";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return createOGImageResponse(
    <OGImageLayout
      title="Decision-ready briefs on what matters to your business"
      badges={["50+ curated briefs", "Free to follow"]}
    />,
  );
}
