/**
 * Preview: Watches Page v3
 *
 * Toggle with preview toolbar to compare:
 * - Production (main): Original v2 design
 * - Preview: v3 design with dynamic status line, unread sorting, compact metrics
 */

import { Metadata } from "next";
import { BriefConfigsContentV3 } from "@/components/preview/brief-config/BriefConfigsContentV3";

export const metadata: Metadata = {
  title: "My Watches — v3 Preview",
  description: "Preview of the v3 watches dashboard redesign",
};

export default function TrackersPreviewPage() {
  return <BriefConfigsContentV3 />;
}
