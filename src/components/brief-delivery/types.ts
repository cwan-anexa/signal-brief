import { DigestResponse } from "@/contracts/digest";

/**
 * View context determines UI chrome for authenticated vs anonymous users
 */
export type DigestViewContext =
  | { mode: "authenticated"; onBack: () => void }
  | { mode: "anonymous" };

/**
 * Data interface for brief delivery page components
 * Includes the digest data plus additional metadata for rendering
 */
export interface DigestPageData {
  digest: DigestResponse;
  trackerTitle: string;
  trackerDescription?: string;
  cadence: "Daily" | "Weekly" | "Manual";
  totalSources: number;
}
