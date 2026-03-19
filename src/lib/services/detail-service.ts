/**
 * Detail Service
 *
 * Orchestrates on-demand generation of development details (Call C).
 * Check cache first → generate if needed → return detail.
 *
 * Note: DevelopmentDetailStage already checks the cache internally.
 * This service is a thin façade that centralises the call so API routes
 * and future callers import from one place.
 */

import { DevelopmentDetailStage } from "@/lib/ai/pipelines/brief/v2/stages/development-detail";
import type { DevelopmentDetailOutput } from "@/lib/ai/pipelines/brief/v2/types";

/**
 * Get or generate detail for a development.
 * Returns cached result if available, otherwise generates via Call C.
 *
 * @param runId - Pipeline run UUID
 * @param developmentId - Pipeline-assigned development ID string
 * @param requestId - Request ID for observability
 * @param userContext - Optional user context for personalisation
 */
export async function getOrGenerateDetail(
  runId: string,
  developmentId: string,
  requestId: string,
  userContext?: {
    industry?: string;
    role?: string;
    companySize?: string;
  },
): Promise<DevelopmentDetailOutput> {
  const stage = new DevelopmentDetailStage();
  return stage.execute({ runId, developmentId, requestId, userContext });
}
