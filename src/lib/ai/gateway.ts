/**
 * AI Gateway — Interface + Factory
 *
 * The single entry point for all AI operations. Callers depend on AIGateway
 * (the interface), not on concrete pipelines. Default v1 pipelines are wired
 * automatically; override via createAIGateway({ brief: customPipeline }).
 *
 * Usage:
 * ```ts
 * const gateway = createAIGateway();
 * const result = await gateway.generateBrief(input);
 * ```
 */

import type {
  BriefGenerationInput,
  BriefGenerationResult,
  DevelopmentDetailInput,
  DevelopmentDetailResult,
  TitleGenerationInput,
  AnalysisInput,
  AnalysisResult,
} from "./gateway-types";
import type {
  BriefPipeline,
  DevelopmentDetailPipeline,
  TitlePipeline,
  AnalysisPipeline,
} from "./pipelines/types";
import { BriefPipelineV1 } from "./pipelines/brief/v1";
import { BriefPipelineV2 } from "./pipelines/brief/v2";
import { TitlePipelineV1 } from "./pipelines/title/v1";
import { AnalysisPipelineV1 } from "./pipelines/intelligence-assist/v1";
import { AI_PIPELINE_VERSION } from "./config";

// ============================================================================
// Gateway interface
// ============================================================================

export interface AIGateway {
  generateBrief(input: BriefGenerationInput): Promise<BriefGenerationResult>;
  generateDevelopmentDetail(
    input: DevelopmentDetailInput,
  ): Promise<DevelopmentDetailResult>;
  generateTitle(input: TitleGenerationInput): Promise<string>;
  generateAnalysis(input: AnalysisInput): Promise<AnalysisResult>;
}

// ============================================================================
// Factory
// ============================================================================

interface PipelineConfig {
  brief: BriefPipeline;
  developmentDetail: DevelopmentDetailPipeline;
  title: TitlePipeline;
  analysis: AnalysisPipeline;
}

/**
 * Create an AIGateway with default v1 pipelines.
 * Override any pipeline by passing it explicitly.
 *
 * @param pipelines - Optional partial set of pipeline overrides
 */
export function createAIGateway(
  pipelines?: Partial<PipelineConfig>,
): AIGateway {
  const config: PipelineConfig = {
    brief:
      pipelines?.brief ??
      (AI_PIPELINE_VERSION === "v2"
        ? new BriefPipelineV2()
        : new BriefPipelineV1()),
    developmentDetail:
      pipelines?.developmentDetail ??
      notConfiguredPipeline("developmentDetail"),
    title: pipelines?.title ?? new TitlePipelineV1(),
    analysis: pipelines?.analysis ?? new AnalysisPipelineV1(),
  };

  return {
    generateBrief: (input) => config.brief.execute(input),
    generateDevelopmentDetail: (input) =>
      config.developmentDetail.execute(input),
    generateTitle: (input) => config.title.execute(input),
    generateAnalysis: (input) => config.analysis.execute(input),
  };
}

// ============================================================================
// Helpers
// ============================================================================

/**
 * Returns a pipeline stub that throws immediately when execute() is called.
 * Used as the default when a pipeline has not been wired in.
 */
function notConfiguredPipeline(
  name: string,
): BriefPipeline &
  DevelopmentDetailPipeline &
  TitlePipeline &
  AnalysisPipeline {
  return {
    execute(): never {
      throw new Error(
        `Pipeline "${name}" not configured. Wire it via createAIGateway({ ${name}: ... }).`,
      );
    },
  };
}
