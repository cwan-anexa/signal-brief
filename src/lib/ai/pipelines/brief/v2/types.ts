/**
 * V2 Pipeline Intermediate Types
 *
 * Types used between pipeline stages and for database storage.
 * These are the runtime types - Zod schemas validate the AI output,
 * these types are used for passing data between stages.
 */

import type { EvidencePackOutput } from "./schemas/evidence-pack";
import type { DevelopmentsCoreOutput } from "./schemas/developments-core";
import type { DigestOutputV2 } from "./schemas/digest-output";
import type { DevelopmentDetailOutput } from "./schemas/development-detail";
import type { QAResponse } from "./schemas/qa-response";

// Re-export schema output types for convenience
export type { EvidencePackOutput } from "./schemas/evidence-pack";
export type { DevelopmentsCoreOutput } from "./schemas/developments-core";
export type { DigestOutputV2 } from "./schemas/digest-output";
export type { DevelopmentDetailOutput } from "./schemas/development-detail";
export type { QAResponse } from "./schemas/qa-response";

/** Pipeline run status transitions */
export type PipelineStatus =
  | "pending"
  | "evidence_ready"
  | "core_ready"
  | "digest_ready"
  | "error";

/** Input for the V2 pipeline orchestrator */
export interface PipelineV2Input {
  briefId: string;
  trackerDescription: string;
  geographicFocus: string;
  timeframe: "today" | "24h" | "7d";
  maxDevelopments?: number;
  requestId: string;
  userContext?: UserContext;
  enrichedContext?: {
    whyItMatters: string;
    industry?: string;
    actionsFor?: string;
    geographicFocus?: string;
  };
}

/** User context for personalization in B2 and C stages */
export interface UserContext {
  industry?: string;
  role?: string;
  companySize?: string;
  interests?: string[];
}

/** Evidence data passed between stages */
export interface EvidenceData {
  sources: EvidencePackOutput["sources"];
  facts: EvidencePackOutput["facts"];
  runId: string;
}

/** Development core data with linked evidence */
export interface DevelopmentCoreData {
  developmentId: string;
  headlineNeutral: string;
  previewBulletsNeutral: string[];
  evidenceFactIds: string[];
  sourceIds: string[];
  sourceCount: number;
}

/** Assembled development card combining B1 + B2 outputs */
export interface AssembledDevelopmentCard {
  developmentId: string;
  headlineNeutral: string;
  previewBulletsNeutral: string[];
  evidenceFactIds: string[];
  sourceIds: string[];
  sourceCount: number;
  importanceTier: "high" | "medium" | "low";
  significance: string;
  actionHint: string;
  fullSummary: string[];
  whyItMatters: string[];
}

/** Database row types for pipeline tables (manual definitions until Supabase types are regenerated) */
export interface PipelineRunRow {
  id: string;
  brief_id: string;
  run_date: string;
  status: PipelineStatus;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface EvidenceSourceRow {
  id: string;
  run_id: string;
  source_id: string;
  url: string;
  title: string | null;
  publisher: string | null;
  published_at: string | null;
  created_at: string;
}

export interface EvidenceFactRow {
  id: string;
  run_id: string;
  fact_id: string;
  text: string;
  source_ids: string[];
  entities: string[];
  tags: string[];
  event_date: string | null;
  numbers: string[] | null;
  confidence: "high" | "medium" | "low";
  embedding: number[] | null;
  created_at: string;
}

export interface DevelopmentsCoreRow {
  id: string;
  run_id: string;
  development_id: string;
  headline_neutral: string;
  preview_bullets: string[];
  evidence_fact_ids: string[];
  source_ids: string[];
  source_count: number;
  created_at: string;
}

export interface DigestOutputRow {
  id: string;
  run_id: string;
  executive_summary: Record<string, unknown>;
  development_cards: Record<string, unknown>[];
  created_at: string;
}

export interface DevelopmentDetailRow {
  id: string;
  run_id: string;
  development_id: string;
  detail: Record<string, unknown>;
  created_at: string;
}

export interface QaCacheRow {
  id: string;
  run_id: string;
  scope_type: "digest" | "development";
  scope_id: string | null;
  question_hash: string;
  answer: Record<string, unknown>;
  created_at: string;
}

// Suppress unused import warnings — these imports anchor re-exports to the module graph
void (0 as unknown as DevelopmentsCoreOutput);
void (0 as unknown as DigestOutputV2);
void (0 as unknown as DevelopmentDetailOutput);
void (0 as unknown as QAResponse);
