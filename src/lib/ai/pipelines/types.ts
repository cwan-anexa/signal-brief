/**
 * AI Pipeline Interfaces
 *
 * Defines the execute() contract for all 4 AI operations.
 * Concrete pipeline classes (T3) will implement these interfaces.
 */

import type {
  BriefGenerationInput,
  BriefGenerationResult,
  DevelopmentDetailInput,
  DevelopmentDetailResult,
  TitleGenerationInput,
  AnalysisInput,
  AnalysisResult,
  QAInput,
  QAResult,
} from "../gateway-types";

export interface BriefPipeline {
  execute(input: BriefGenerationInput): Promise<BriefGenerationResult>;
}

export interface DevelopmentDetailPipeline {
  execute(input: DevelopmentDetailInput): Promise<DevelopmentDetailResult>;
}

export interface TitlePipeline {
  execute(input: TitleGenerationInput): Promise<string>;
}

export interface AnalysisPipeline {
  execute(input: AnalysisInput): Promise<AnalysisResult>;
}

export interface QAPipeline {
  execute(input: QAInput): Promise<QAResult>;
}
