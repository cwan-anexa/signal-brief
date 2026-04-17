import { BriefDeliveryResponse } from "@/contracts/digest";

/**
 * View context determines UI chrome for authenticated vs anonymous users
 */
export type BriefViewContext =
  | { mode: "authenticated"; onBack: () => void }
  | { mode: "anonymous" };

/**
 * Data interface for brief page components
 * Includes the digest data plus additional metadata for rendering
 */
export interface BriefPageData {
  digest: BriefDeliveryResponse;
  trackerTitle: string;
  trackerDescription?: string;
  cadence: "Daily" | "Weekly" | "Manual";
  totalSources: number;
}
