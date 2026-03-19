/**
 * AI Gateway Domain Types
 *
 * Business-facing input/output types for all 4 AI gateway operations.
 * These are clean abstractions decoupled from any specific provider or SDK type.
 */

import type { KeyDevelopment } from "@/contracts/digest";

// ============================================================================
// Brief Generation
// ============================================================================

export interface BriefGenerationInput {
  /** Natural language description of what to track */
  trackerDescription: string;
  /** Geographic scope (e.g. "US", "GLOBAL", "REGION:North America") */
  geographicFocus: string;
  /** Time window for news recency */
  timeframe: "today" | "24h" | "7d";
  /** Maximum number of key developments to generate (default: 5) */
  maxStories?: number;
  /** Request ID for logging/tracing */
  requestId: string;
  /** Brief UUID — required by V2 pipeline for pipeline_runs tracking */
  briefId?: string;
  /** Optional enriched context for AI-enhanced generation */
  enrichedContext?: {
    whyItMatters: string;
    industry?: string;
    actionsFor?: string;
    geographicFocus?: string;
  };
}

export interface BriefGenerationResult {
  /** Unique digest ID (deterministic hash) */
  id: string;
  /** AI-generated key developments */
  developments: KeyDevelopment[];
  /** Generation timestamp (ISO 8601) */
  generatedAt: string;
  /** Optional executive summary */
  summary?: {
    bottomLine: string;
    whyItMatters: string;
    actionNeeded: string;
    whatToWatch: string;
  };
}

// ============================================================================
// Development Detail (placeholder — for future use)
// ============================================================================

export interface DevelopmentDetailInput {
  developmentId: string;
  trackerDescription: string;
  requestId: string;
}

export interface DevelopmentDetailResult {
  enrichedContent: Record<string, unknown>;
}

// ============================================================================
// Title Generation
// ============================================================================

export interface TitleGenerationInput {
  watchFor: string;
  industry?: string | null;
  geographicFocus?: string | null;
}

// ============================================================================
// Intelligence Assist Analysis
// ============================================================================

export interface AnalysisInput {
  development: {
    id: string;
    title: string;
    fullSummary?: string[];
    whyItMatters?: string[];
    significance?: string;
    actionHint?: string;
    importance?: string;
    sources?: Array<{ name: string; url?: string }>;
  };
  trackerDescription: string;
  query: string;
  tier: "instant" | "deep";
  userProfile?: {
    industry?: string;
    role?: string;
    companySize?: string;
  };
  conversationHistory?: Array<{
    role: "user" | "assistant";
    content: string;
  }>;
}

export interface AnalysisResult {
  analysis: string;
  implications?: string[];
  bottomLine: string;
  webSources?: Array<{ url: string; title: string; publisher?: string }>;
  followUps?: Array<{ question: string; contextAnswerable: boolean }>;
}

// ============================================================================
// V2 Pipeline Q&A (fact-retrieval based)
// ============================================================================

export interface QAInput {
  question: string;
  runId: string;
  scopeType: "digest" | "development";
  scopeId?: string;
  userProfile?: {
    industry?: string;
    role?: string;
    companySize?: string;
  };
  conversationHistory?: Array<{
    role: "user" | "assistant";
    content: string;
  }>;
}

export interface QAResult {
  analysis: string;
  implications?: string[];
  bottomLine: string;
  usedFactIds: string[];
  needsWeb: boolean;
  suggestedWebQueries?: string[];
  followUps: Array<{ question: string; contextAnswerable: boolean }>;
}
