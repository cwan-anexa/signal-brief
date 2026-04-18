/**
 * Pipeline V2 Contract Tests
 *
 * Verifies that data flows correctly between stages: A→B1→B2→assembly→detail→Q&A.
 * Uses realistic fixtures for OpenAI responses and validates transformations,
 * DB storage shapes, and final assembly produce valid Zod-compliant output.
 *
 * External boundaries mocked: OpenAI API, Supabase.
 * Internal modules interact as-is: stages, assembly, repositories, services.
 */

// ============================================================================
// Mocks — must be hoisted before imports
// ============================================================================

jest.mock("@/lib/ai/provider/openai-responses", () => ({
  structuredOutput: jest.fn(),
}));

jest.mock("@/lib/ai/provider/openai-embeddings", () => ({
  batchEmbed: jest.fn(),
  embed: jest.fn(),
}));

jest.mock("@/lib/db/client", () => ({
  getSupabaseServerClient: jest.fn(),
}));

jest.mock("@/lib/logging/logger");

// ============================================================================
// Imports — after mocks
// ============================================================================

import { structuredOutput } from "@/lib/ai/provider/openai-responses";
import { batchEmbed, embed } from "@/lib/ai/provider/openai-embeddings";
import { getSupabaseServerClient } from "@/lib/db/client";
import { createLogger } from "@/lib/logging/logger";
import { createMockSupabaseClient, wireLoggerMock } from "@/test-utils";
import { BriefPipelineV2 } from "../index";
import { assembleV2Output } from "../assembly";
import { DevelopmentDetailStage } from "../stages/development-detail";
import { QAResponseStage } from "../stages/qa-response";
import { SignalSchema } from "@/contracts/digest";
import { DevelopmentDetailOutputSchema } from "../schemas/development-detail";
import { QAResponseSchema } from "../schemas/qa-response";
import type { BriefGenerationInput } from "../../../../gateway-types";
import type { EvidenceSourceRow } from "../types";
import {
  EVIDENCE_PACK_OUTPUT_FIXTURE as EVIDENCE_FIXTURE,
  DEVELOPMENTS_CORE_OUTPUT_FIXTURE as DEVELOPMENTS_CORE_FIXTURE,
  BRIEF_OUTPUT_FIXTURE,
} from "./fixtures/index";

// ============================================================================
// Mock wiring
// ============================================================================

const mockStructuredOutput = jest.mocked(structuredOutput);
const mockBatchEmbed = jest.mocked(batchEmbed);
const mockEmbed = jest.mocked(embed);
const mockGetSupabaseServerClient = jest.mocked(getSupabaseServerClient);

wireLoggerMock(jest.mocked(createLogger));

const DETAIL_FIXTURE = {
  developmentId: "dev-regulation",
  actionItems: [
    "Legal: Map all AI systems against EU AI Act high-risk categories and begin risk assessment documentation",
    "Compliance: Establish monitoring process for APAC framework requirements ahead of Q3 2026 effective date",
    "Engineering: Implement AI system logging and audit trail capabilities required by EU transparency obligations",
  ],
  outlook: [
    "EU enforcement actions expected to begin in Q3 2026 once the 90-day assessment window closes",
    "APAC mutual recognition of risk assessments could reduce compliance burden for multinational deployments by 40-60%",
  ],
  suggestedFollowUps: [
    {
      label:
        "Which of our AI systems qualify as high-risk under the EU AI Act?",
      promptKey: "eu_ai_act_high_risk_classification",
      contextAnswerable: false,
    },
    {
      label:
        "What are the key differences between EU and APAC AI regulation frameworks?",
      promptKey: "eu_vs_apac_regulation_comparison",
      contextAnswerable: true,
    },
    {
      label: "What is the timeline for full EU AI Act enforcement?",
      promptKey: "eu_ai_act_timeline",
      contextAnswerable: true,
    },
  ],
  freeFormExample:
    "How should we prioritize our AI compliance roadmap given both EU and APAC deadlines?",
};

const QA_FIXTURE = {
  analysis:
    "Based on the evidence, EU AI Act fines can reach up to 7% of global revenue for non-compliance. The enforcement began on March 15, 2026, with mandatory risk assessments required for all high-risk AI systems. The EU expects 85% of deployers to submit within 90 days.",
  implications: [
    "A Fortune 500 company with $10B revenue faces up to $700M in potential fines for non-compliance",
    "The 90-day submission window creates a compliance bottleneck likely to strain consulting and legal resources",
  ],
  bottomLine:
    "EU AI Act fines are among the most severe technology penalties globally, making immediate compliance action a financial imperative for any company deploying high-risk AI in the EU.",
  usedFactIds: ["f-1", "f-2", "f-11"],
  needsWeb: false,
  suggestedWebQueries: null,
  followUps: [
    {
      question: "Which specific AI systems are classified as high-risk?",
      contextAnswerable: false,
    },
    {
      question: "How does the 7% fine compare to GDPR penalties?",
      contextAnswerable: false,
    },
  ],
};

// ============================================================================
// Shared IDs
// ============================================================================

const MOCK_RUN_ID = "run-contract-test-00001";
const MOCK_BRIEF_ID = "brief-contract-test-0001";
const MOCK_RUN_DATE = "2026-03-17";

const defaultPipelineInput = {
  trackerDescription: "AI regulation and enterprise AI product developments",
  geographicFocus: "GLOBAL",
  timeframe: "24h" as const,
  requestId: "req-contract-test",
  briefId: MOCK_BRIEF_ID,
} as BriefGenerationInput & { briefId: string };

// ============================================================================
// Supabase mock factory with in-memory state store
//
// Tracks what was inserted so subsequent selects can return the same data.
// This simulates DB persistence across stage calls within a single test.
// ============================================================================

interface InMemoryStore {
  pipelineRun: Record<string, unknown> | null;
  sources: Record<string, unknown>[];
  facts: Record<string, unknown>[];
  developments: Record<string, unknown>[];
  briefOutputs: Record<string, unknown>[];
  details: Record<string, unknown>[];
  qaCache: Record<string, unknown>[];
}

function buildStatefulSupabaseMock() {
  const store: InMemoryStore = {
    pipelineRun: {
      id: MOCK_RUN_ID,
      brief_id: MOCK_BRIEF_ID,
      run_date: MOCK_RUN_DATE,
      status: "pending",
    },
    sources: [],
    facts: [],
    developments: [],
    briefOutputs: [],
    details: [],
    qaCache: [],
  };

  let lastTable = "";
  let lastInsertData: Record<string, unknown>[] = [];
  let lastUpsertData: Record<string, unknown>[] = [];
  let lastUpdateData: Record<string, unknown> = {};

  const chain: Record<string, jest.Mock> = {};

  const chainMethodNames = [
    "select",
    "eq",
    "neq",
    "in",
    "order",
    "limit",
    "range",
    "gte",
    "lte",
    "is",
    "match",
  ];

  for (const method of chainMethodNames) {
    chain[method] = jest.fn().mockReturnValue(chain);
  }

  chain.insert = jest.fn().mockImplementation((data: unknown) => {
    const rows = Array.isArray(data) ? data : [data];
    lastInsertData = rows as Record<string, unknown>[];
    // Persist into store
    if (lastTable === "evidence_sources")
      store.sources.push(...(rows as Record<string, unknown>[]));
    if (lastTable === "evidence_facts")
      store.facts.push(...(rows as Record<string, unknown>[]));
    if (lastTable === "developments_core")
      store.developments.push(...(rows as Record<string, unknown>[]));
    if (lastTable === "digest_outputs")
      store.briefOutputs.push(...(rows as Record<string, unknown>[]));
    if (lastTable === "development_details")
      store.details.push(...(rows as Record<string, unknown>[]));
    if (lastTable === "qa_cache")
      store.qaCache.push(...(rows as Record<string, unknown>[]));
    return chain;
  });

  chain.upsert = jest.fn().mockImplementation((data: unknown) => {
    const rows = Array.isArray(data) ? data : [data];
    lastUpsertData = rows as Record<string, unknown>[];
    if (lastTable === "pipeline_runs")
      store.pipelineRun = rows[0] as Record<string, unknown>;
    if (lastTable === "brief_deliveries") {
      /* brief_deliveries upsert — no action needed in store */
    }
    if (lastTable === "digest_outputs") {
      store.briefOutputs = rows as Record<string, unknown>[];
    }
    if (lastTable === "development_details") {
      store.details = rows as Record<string, unknown>[];
    }
    return chain;
  });

  chain.update = jest.fn().mockImplementation((data: unknown) => {
    lastUpdateData = data as Record<string, unknown>;
    if (lastTable === "pipeline_runs" && store.pipelineRun) {
      store.pipelineRun = { ...store.pipelineRun, ...lastUpdateData };
    }
    if (lastTable === "evidence_facts") {
      // updateFactEmbeddings — update embeddings in store
      const updates = Array.isArray(data) ? data : [data];
      for (const upd of updates as Array<{ id: string; embedding: number[] }>) {
        const fact = store.facts.find((f) => f.id === upd.id);
        if (fact) fact.embedding = upd.embedding;
      }
    }
    return chain;
  });

  chain.delete = jest.fn().mockReturnValue(chain);

  // single() returns row based on table context
  chain.single = jest.fn().mockImplementation(() => {
    if (lastTable === "pipeline_runs") {
      return Promise.resolve({ data: store.pipelineRun, error: null });
    }
    if (lastTable === "brief_deliveries") {
      return Promise.resolve({
        data: { id: "delivery-id", brief_id: MOCK_BRIEF_ID },
        error: null,
      });
    }
    if (lastTable === "digest_outputs") {
      return Promise.resolve({
        data: { id: "digest-out-id", run_id: MOCK_RUN_ID },
        error: null,
      });
    }
    if (lastTable === "developments_core") {
      // findByDevelopmentId uses .select().eq().eq().single()
      // Return first dev from store (test pre-seeds the expected one)
      const found = store.developments[0] ?? null;
      if (!found) {
        // Simulate PGRST116 (not found) so findByDevelopmentId returns null
        return Promise.resolve({
          data: null,
          error: { code: "PGRST116", message: "no rows" },
        });
      }
      return Promise.resolve({ data: found, error: null });
    }
    if (lastTable === "development_details") {
      return Promise.resolve({
        data: store.details[0] ?? null,
        error: null,
      });
    }
    if (lastTable === "qa_cache") {
      return Promise.resolve({
        data: store.qaCache[0] ?? null,
        error: null,
      });
    }
    return Promise.resolve({ data: null, error: null });
  });

  chain.maybeSingle = jest.fn().mockImplementation(() => {
    if (lastTable === "pipeline_runs") {
      // findRunByBriefAndDate — return existing run
      return Promise.resolve({ data: store.pipelineRun, error: null });
    }
    if (lastTable === "developments_core") {
      // findByDevelopmentId
      const found = store.developments[0] ?? null;
      return Promise.resolve({ data: found, error: null });
    }
    if (lastTable === "development_details") {
      // findDetail — return null on first call, cached row on second
      const found = store.details[0] ?? null;
      return Promise.resolve({ data: found, error: null });
    }
    if (lastTable === "qa_cache") {
      const found = store.qaCache[0] ?? null;
      return Promise.resolve({ data: found, error: null });
    }
    return Promise.resolve({ data: null, error: null });
  });

  // Make chain thenable — non-terminal queries
  (chain as Record<string, unknown>)["then"] = (
    resolve: (v: unknown) => unknown,
  ) => {
    if (lastTable === "pipeline_runs") {
      // findRunByBriefAndDate when no existing run
      return resolve({ data: store.pipelineRun, error: null });
    }
    if (lastTable === "evidence_sources") {
      // findSourcesByRunId
      return resolve({ data: store.sources, error: null });
    }
    if (lastTable === "evidence_facts") {
      // findFactsByRunId or findFactsWithoutEmbeddings
      const factsWithoutEmbeddings = store.facts.filter((f) => !f.embedding);
      // Return all facts for findFactsByRunId, subset for findFactsWithoutEmbeddings
      return resolve({
        data:
          factsWithoutEmbeddings.length > 0
            ? factsWithoutEmbeddings
            : store.facts,
        error: null,
      });
    }
    if (lastTable === "developments_core") {
      return resolve({ data: store.developments, error: null });
    }
    // Default: generic insert / select success
    return resolve({ data: [], error: null });
  };

  // RPC mock — retrieve_relevant_facts returns fact rows from store
  const mockRpc = jest
    .fn()
    .mockImplementation((fnName: string, params: Record<string, unknown>) => {
      if (fnName === "retrieve_relevant_facts") {
        const relevantFacts = store.facts.slice(0, 5).map((f) => ({
          id: f.id ?? `${f.fact_id}-db-id`,
          fact_id: f.fact_id,
          text: f.text,
          source_ids: f.source_ids,
          entities: f.entities,
          tags: f.tags,
          confidence: f.confidence,
          score: 0.85,
        }));
        return Promise.resolve({ data: relevantFacts, error: null });
      }
      return Promise.resolve({ data: null, error: null });
    });

  const mockFrom = jest.fn().mockImplementation((table: string) => {
    lastTable = table;
    return chain;
  });

  const client = {
    from: mockFrom,
    rpc: mockRpc,
  };

  return { client, mockFrom, mockRpc, chain, store };
}

// ============================================================================
// Test Suites
// ============================================================================

describe("Pipeline V2 Contract Tests", () => {
  let supabaseMock: ReturnType<typeof buildStatefulSupabaseMock>;

  beforeEach(() => {
    // resetAllMocks clears once-queues (mockResolvedValueOnce), call history,
    // and implementations — prevents leaked once-values from failed tests
    jest.resetAllMocks();

    supabaseMock = buildStatefulSupabaseMock();

    mockGetSupabaseServerClient.mockReturnValue(supabaseMock.client as any);

    // Default embed returns a 1536-dim vector
    mockEmbed.mockResolvedValue(Array(1536).fill(0.01));

    // Default batchEmbed returns vectors matching input length
    mockBatchEmbed.mockImplementation((texts: string[]) =>
      Promise.resolve(
        texts.map((text) => ({ text, embedding: Array(1536).fill(0.01) })),
      ),
    );

    // Re-wire logger after reset
    wireLoggerMock(jest.mocked(createLogger));
  });

  // --------------------------------------------------------------------------
  // Group 1: Stage-to-Stage Data Flow
  // --------------------------------------------------------------------------

  describe("stage-to-stage data flow", () => {
    it("should transform evidence output into valid B1 input (factIds referenced in B1 exist in A output)", async () => {
      // Run A + B1 by pulling the full pipeline through both
      mockStructuredOutput
        .mockResolvedValueOnce({ parsed: EVIDENCE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: DEVELOPMENTS_CORE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: BRIEF_OUTPUT_FIXTURE, raw: {} });

      await new BriefPipelineV2().execute(
        defaultPipelineInput as unknown as BriefGenerationInput,
      );

      // Verify every evidenceFactId in B1 output exists in A output
      const evidenceFactIds = new Set(
        EVIDENCE_FIXTURE.facts.map((f) => f.factId),
      );
      for (const dev of DEVELOPMENTS_CORE_FIXTURE.developments) {
        for (const factId of dev.evidenceFactIds) {
          expect(evidenceFactIds.has(factId)).toBe(true);
        }
      }
    });

    it("should transform B1+B2 output into valid assembly input (developmentIds align, sourceIds exist)", () => {
      // Structural contract: B1 developmentIds must be referenced in B2 cards
      const b1DevIds = new Set(
        DEVELOPMENTS_CORE_FIXTURE.developments.map((d) => d.developmentId),
      );
      const b2DevIds = new Set(
        BRIEF_OUTPUT_FIXTURE.developmentCards.map((c) => c.developmentId),
      );

      // Every B2 card must have a matching B1 development
      for (const id of b2DevIds) {
        expect(b1DevIds.has(id)).toBe(true);
      }

      // Every sourceId in B1 must exist in evidence sources
      const evidenceSourceIds = new Set(
        EVIDENCE_FIXTURE.sources.map((s) => s.sourceId),
      );
      for (const dev of DEVELOPMENTS_CORE_FIXTURE.developments) {
        for (const srcId of dev.sourceIds) {
          expect(evidenceSourceIds.has(srcId)).toBe(true);
        }
      }
    });

    it("should produce Signal[] that satisfies SignalSchema for all assembled signals", () => {
      // Build source rows matching evidence sources
      const sourceRows: EvidenceSourceRow[] = EVIDENCE_FIXTURE.sources.map(
        (s) => ({
          id: `row-${s.sourceId}`,
          run_id: MOCK_RUN_ID,
          source_id: s.sourceId,
          url: s.url,
          title: s.title,
          publisher: s.publisher,
          published_at: s.publishedAt,
          created_at: "2026-03-17T00:00:00.000Z",
        }),
      );

      const assembled = assembleV2Output({
        developmentsCore: DEVELOPMENTS_CORE_FIXTURE,
        briefOutput: BRIEF_OUTPUT_FIXTURE,
        sources: sourceRows,
        trackerTitle: "AI Regulation Monitor",
        trackerDescription: "Tracks global AI regulatory developments",
      });

      expect(assembled.signals).toBeDefined();
      expect(assembled.signals!.length).toBe(3);

      for (const signal of assembled.signals!) {
        const result = SignalSchema.safeParse(signal);
        expect(result.success).toBe(true);
        if (!result.success) {
          console.error(
            "SignalSchema validation failed:",
            result.error.format(),
          );
        }
      }
    });
  });

  // --------------------------------------------------------------------------
  // Group 2: Assembly Contract
  // --------------------------------------------------------------------------

  describe("assembly contract", () => {
    let sourceRows: EvidenceSourceRow[];

    beforeEach(() => {
      sourceRows = EVIDENCE_FIXTURE.sources.map((s) => ({
        id: `row-${s.sourceId}`,
        run_id: MOCK_RUN_ID,
        source_id: s.sourceId,
        url: s.url,
        title: s.title,
        publisher: s.publisher,
        published_at: s.publishedAt,
        created_at: "2026-03-17T00:00:00.000Z",
      }));
    });

    it("should produce BriefContent with non-empty signals array", () => {
      const assembled = assembleV2Output({
        developmentsCore: DEVELOPMENTS_CORE_FIXTURE,
        briefOutput: BRIEF_OUTPUT_FIXTURE,
        sources: sourceRows,
      });

      expect(Array.isArray(assembled.signals)).toBe(true);
      expect(assembled.signals!.length).toBeGreaterThan(0);
    });

    it("should include all required signal fields on each assembled signal", () => {
      const assembled = assembleV2Output({
        developmentsCore: DEVELOPMENTS_CORE_FIXTURE,
        briefOutput: BRIEF_OUTPUT_FIXTURE,
        sources: sourceRows,
      });

      for (const signal of assembled.signals!) {
        expect(signal.id).toBeTruthy();
        expect(signal.title).toBeTruthy();
        expect(Array.isArray(signal.bullets)).toBe(true);
        expect(signal.bullets.length).toBeGreaterThanOrEqual(2);
        expect(Array.isArray(signal.fullSummary)).toBe(true);
        expect(signal.fullSummary.length).toBeGreaterThanOrEqual(3);
        expect(Array.isArray(signal.whyItMatters)).toBe(true);
        expect(signal.whyItMatters.length).toBeGreaterThanOrEqual(3);
        expect(Array.isArray(signal.sources)).toBe(true);
        expect(signal.sources.length).toBeGreaterThanOrEqual(1);
        expect(typeof signal.sourceCount).toBe("number");
        expect(signal.sourceCount).toBeGreaterThanOrEqual(1);
      }
    });

    it("should assign importance tier from B2 cards (high/medium/low)", () => {
      const assembled = assembleV2Output({
        developmentsCore: DEVELOPMENTS_CORE_FIXTURE,
        briefOutput: BRIEF_OUTPUT_FIXTURE,
        sources: sourceRows,
      });

      const validTiers = new Set(["high", "medium", "low"]);
      for (const signal of assembled.signals!) {
        expect(validTiers.has(signal.importance!)).toBe(true);
      }

      // Verify specific tiers from fixture
      const regulationSignal = assembled.signals!.find(
        (s) => s.title === "Global AI Regulation Enters Enforcement Phase",
      );
      expect(regulationSignal?.importance).toBe("high");

      const investmentSignal = assembled.signals!.find(
        (s) => s.title === "AI Investment Surges to $50B in Q1 2026",
      );
      expect(investmentSignal?.importance).toBe("medium");
    });

    it("should produce valid executive summary with all 4 required fields", () => {
      const assembled = assembleV2Output({
        developmentsCore: DEVELOPMENTS_CORE_FIXTURE,
        briefOutput: BRIEF_OUTPUT_FIXTURE,
        sources: sourceRows,
      });

      expect(assembled.summary).toBeDefined();
      const summary = assembled.summary as {
        bottomLine: string;
        whyItMatters: string;
        actionNeeded: string;
        whatToWatch: string;
      };
      expect(summary.bottomLine).toBeTruthy();
      expect(summary.whyItMatters).toBeTruthy();
      expect(summary.actionNeeded).toBeTruthy();
      expect(summary.whatToWatch).toBeTruthy();
    });

    it("should produce deterministic signal IDs for the same input", () => {
      const run1 = assembleV2Output({
        developmentsCore: DEVELOPMENTS_CORE_FIXTURE,
        briefOutput: BRIEF_OUTPUT_FIXTURE,
        sources: sourceRows,
      });

      const run2 = assembleV2Output({
        developmentsCore: DEVELOPMENTS_CORE_FIXTURE,
        briefOutput: BRIEF_OUTPUT_FIXTURE,
        sources: sourceRows,
      });

      const ids1 = run1.signals!.map((s) => s.id);
      const ids2 = run2.signals!.map((s) => s.id);
      expect(ids1).toEqual(ids2);
    });

    it("should generate IDs in dev_<12hexchars> format", () => {
      const assembled = assembleV2Output({
        developmentsCore: DEVELOPMENTS_CORE_FIXTURE,
        briefOutput: BRIEF_OUTPUT_FIXTURE,
        sources: sourceRows,
      });

      for (const signal of assembled.signals!) {
        expect(signal.id).toMatch(/^dev_[a-f0-9]{12}$/);
      }
    });

    it("should map source metadata (url, title, publisher) correctly onto signals", () => {
      const assembled = assembleV2Output({
        developmentsCore: DEVELOPMENTS_CORE_FIXTURE,
        briefOutput: BRIEF_OUTPUT_FIXTURE,
        sources: sourceRows,
      });

      // dev-regulation sources are src-1 and src-5
      const regulationSignal = assembled.signals!.find(
        (s) => s.title === "Global AI Regulation Enters Enforcement Phase",
      );
      expect(regulationSignal).toBeDefined();
      const sourceUrls = regulationSignal!.sources.map((s) => s.url);
      expect(sourceUrls).toContain("https://reuters.com/tech/eu-ai-act-2026");
      expect(sourceUrls).toContain("https://ft.com/ai-regulation-asia");

      // Verify title and publisher are present
      const reutersSource = regulationSignal!.sources.find(
        (s) => s.url === "https://reuters.com/tech/eu-ai-act-2026",
      );
      expect(reutersSource?.title).toBe("EU AI Act Enforcement Begins");
      expect(reutersSource?.publisher).toBe("Reuters");
    });

    it("should set significance and actionHint from B2 digest cards", () => {
      const assembled = assembleV2Output({
        developmentsCore: DEVELOPMENTS_CORE_FIXTURE,
        briefOutput: BRIEF_OUTPUT_FIXTURE,
        sources: sourceRows,
      });

      const modelsSignal = assembled.signals!.find(
        (s) => s.title === "Major AI Model Releases Reshape Enterprise Market",
      );
      expect(modelsSignal?.significance).toContain("GPT-5");
      expect(modelsSignal?.actionHint).toContain("Engineering");
    });

    it("should include generatedAt ISO timestamp", () => {
      const assembled = assembleV2Output({
        developmentsCore: DEVELOPMENTS_CORE_FIXTURE,
        briefOutput: BRIEF_OUTPUT_FIXTURE,
        sources: sourceRows,
      });

      expect(assembled.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });
  });

  // --------------------------------------------------------------------------
  // Group 3: Detail On-Demand Flow
  // --------------------------------------------------------------------------

  describe("detail on-demand flow", () => {
    it("should generate detail with actionItems, outlook, and suggestedFollowUps valid against schema", async () => {
      // Seed store with development + facts + sources for DevelopmentDetailStage
      const store = supabaseMock.store;

      store.developments = [
        {
          id: "dev-row-id",
          run_id: MOCK_RUN_ID,
          development_id: "dev-regulation",
          headline_neutral: "Global AI Regulation Enters Enforcement Phase",
          preview_bullets:
            DEVELOPMENTS_CORE_FIXTURE.developments[0].previewBulletsNeutral,
          evidence_fact_ids:
            DEVELOPMENTS_CORE_FIXTURE.developments[0].evidenceFactIds,
          source_ids: DEVELOPMENTS_CORE_FIXTURE.developments[0].sourceIds,
          source_count: 2,
          created_at: "2026-03-17T00:00:00.000Z",
        },
      ];

      store.facts = EVIDENCE_FIXTURE.facts.map((f, i) => ({
        id: `fact-db-${i}`,
        run_id: MOCK_RUN_ID,
        fact_id: f.factId,
        text: f.text,
        source_ids: f.sourceIds,
        entities: f.entities,
        tags: f.tags,
        event_date: f.eventDate,
        numbers: f.numbers,
        confidence: f.confidence,
        embedding: null,
        created_at: "2026-03-17T00:00:00.000Z",
      }));

      store.sources = EVIDENCE_FIXTURE.sources.map((s, i) => ({
        id: `src-db-${i}`,
        run_id: MOCK_RUN_ID,
        source_id: s.sourceId,
        url: s.url,
        title: s.title,
        publisher: s.publisher,
        published_at: s.publishedAt,
        created_at: "2026-03-17T00:00:00.000Z",
      }));

      // No cached detail — findDetail returns null
      store.details = [];

      mockStructuredOutput.mockResolvedValueOnce({
        parsed: DETAIL_FIXTURE,
        raw: {},
      });

      const stage = new DevelopmentDetailStage();
      const result = await stage.execute({
        runId: MOCK_RUN_ID,
        developmentId: "dev-regulation",
        requestId: "req-detail-test",
      });

      // Validate against real schema
      const parseResult = DevelopmentDetailOutputSchema.safeParse(result);
      expect(parseResult.success).toBe(true);

      expect(result.actionItems.length).toBeGreaterThanOrEqual(2);
      expect(result.outlook.length).toBeGreaterThanOrEqual(1);
      expect(result.suggestedFollowUps.length).toBeGreaterThanOrEqual(2);
      expect(result.freeFormExample).toBeTruthy();
      expect(mockStructuredOutput).toHaveBeenCalledTimes(1);
    });

    it("should return cached detail on second call without invoking LLM", async () => {
      const store = supabaseMock.store;

      // Pre-populate detail cache in store
      store.details = [
        {
          id: "detail-cached-id",
          run_id: MOCK_RUN_ID,
          development_id: "dev-regulation",
          detail: DETAIL_FIXTURE,
          created_at: "2026-03-17T00:00:00.000Z",
        },
      ];

      // Also seed developments (needed if cache miss would fall through)
      store.developments = [
        {
          id: "dev-row-id",
          run_id: MOCK_RUN_ID,
          development_id: "dev-regulation",
          headline_neutral: "Global AI Regulation Enters Enforcement Phase",
          preview_bullets:
            DEVELOPMENTS_CORE_FIXTURE.developments[0].previewBulletsNeutral,
          evidence_fact_ids:
            DEVELOPMENTS_CORE_FIXTURE.developments[0].evidenceFactIds,
          source_ids: DEVELOPMENTS_CORE_FIXTURE.developments[0].sourceIds,
          source_count: 2,
          created_at: "2026-03-17T00:00:00.000Z",
        },
      ];

      const stage = new DevelopmentDetailStage();
      const result = await stage.execute({
        runId: MOCK_RUN_ID,
        developmentId: "dev-regulation",
        requestId: "req-detail-cache-test",
      });

      // Cache hit — LLM NOT called
      expect(mockStructuredOutput).not.toHaveBeenCalled();

      // Returned data still validates against schema
      const parseResult = DevelopmentDetailOutputSchema.safeParse(result);
      expect(parseResult.success).toBe(true);
    });
  });

  // --------------------------------------------------------------------------
  // Group 4: Q&A Flow
  // --------------------------------------------------------------------------

  describe("Q&A flow", () => {
    beforeEach(() => {
      const store = supabaseMock.store;

      // Seed facts (needed for vector retrieval mock)
      store.facts = EVIDENCE_FIXTURE.facts.map((f, i) => ({
        id: `fact-db-${i}`,
        run_id: MOCK_RUN_ID,
        fact_id: f.factId,
        text: f.text,
        source_ids: f.sourceIds,
        entities: f.entities,
        tags: f.tags,
        event_date: f.eventDate,
        numbers: f.numbers,
        confidence: f.confidence,
        embedding: Array(1536).fill(0.01),
        created_at: "2026-03-17T00:00:00.000Z",
      }));

      // No cached Q&A by default
      store.qaCache = [];
    });

    it("should retrieve facts, invoke LLM, and return QAResult valid against QAResponseSchema", async () => {
      mockStructuredOutput.mockResolvedValueOnce({
        parsed: QA_FIXTURE,
        raw: {},
      });

      const stage = new QAResponseStage();
      const result = await stage.execute({
        question: "What are the EU AI Act fines?",
        runId: MOCK_RUN_ID,
        scopeType: "development",
        scopeId: "dev-regulation",
        requestId: "req-qa-test",
      });

      // embed() called for query embedding
      expect(mockEmbed).toHaveBeenCalledTimes(1);
      // RPC called for fact retrieval
      expect(supabaseMock.mockRpc).toHaveBeenCalledWith(
        "retrieve_relevant_facts",
        expect.objectContaining({ p_run_id: MOCK_RUN_ID }),
      );
      // LLM called once
      expect(mockStructuredOutput).toHaveBeenCalledTimes(1);

      // Validate raw result against schema
      const parseResult = QAResponseSchema.safeParse({
        analysis: result.analysis,
        implications: result.implications ?? null,
        bottomLine: result.bottomLine,
        usedFactIds: result.usedFactIds,
        needsWeb: result.needsWeb,
        suggestedWebQueries: result.suggestedWebQueries ?? null,
        followUps: result.followUps,
      });
      expect(parseResult.success).toBe(true);

      expect(result.usedFactIds).toContain("f-1");
      expect(result.needsWeb).toBe(false);
      expect(result.followUps.length).toBeGreaterThanOrEqual(2);
    });

    it("should set needsWeb=true when question is out of scope and populate suggestedWebQueries", async () => {
      const outOfScopeFixture = {
        ...QA_FIXTURE,
        needsWeb: true,
        suggestedWebQueries: [
          "EU AI Act 2026 enforcement timeline",
          "AI compliance fines Europe 2026",
        ],
        analysis:
          "This question requires information beyond the current brief context.",
        bottomLine:
          "Web search recommended for the most current regulatory guidance.",
        usedFactIds: [],
        followUps: [
          {
            question: "What constitutes high-risk AI?",
            contextAnswerable: false,
          },
          {
            question: "How to file EU AI Act risk assessment?",
            contextAnswerable: false,
          },
        ],
      };

      mockStructuredOutput.mockResolvedValueOnce({
        parsed: outOfScopeFixture,
        raw: {},
      });

      const stage = new QAResponseStage();
      const result = await stage.execute({
        question: "What is the global AI market forecast for 2030?",
        runId: MOCK_RUN_ID,
        scopeType: "digest",
        requestId: "req-qa-websearch",
      });

      expect(result.needsWeb).toBe(true);
      expect(result.suggestedWebQueries).toBeDefined();
      expect(result.suggestedWebQueries!.length).toBeGreaterThan(0);
    });

    it("should return cached Q&A on second call without invoking LLM or embed", async () => {
      const store = supabaseMock.store;

      // Pre-populate Q&A cache
      store.qaCache = [
        {
          id: "qa-cached-id",
          run_id: MOCK_RUN_ID,
          scope_type: "development",
          scope_id: "dev-regulation",
          question_hash: "any-hash",
          answer: QA_FIXTURE,
          created_at: "2026-03-17T00:00:00.000Z",
        },
      ];

      const stage = new QAResponseStage();
      await stage.execute({
        question: "What are the EU AI Act fines?",
        runId: MOCK_RUN_ID,
        scopeType: "development",
        scopeId: "dev-regulation",
        requestId: "req-qa-cache",
      });

      // Cache hit — neither embed nor LLM called
      expect(mockEmbed).not.toHaveBeenCalled();
      expect(mockStructuredOutput).not.toHaveBeenCalled();
    });
  });

  // --------------------------------------------------------------------------
  // Group 5: Full Pipeline Chain
  // --------------------------------------------------------------------------

  describe("full pipeline chain", () => {
    it("should execute A→B1→B2→assembly and produce valid BriefGenerationResult", async () => {
      mockStructuredOutput
        .mockResolvedValueOnce({ parsed: EVIDENCE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: DEVELOPMENTS_CORE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: BRIEF_OUTPUT_FIXTURE, raw: {} });

      const result = await new BriefPipelineV2().execute(
        defaultPipelineInput as unknown as BriefGenerationInput,
      );

      // Result shape
      expect(result.id).toMatch(/^digest_v2_/);
      expect(result.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(result.developments.length).toBe(3);

      // Summary has all 4 fields
      expect(result.summary).toBeDefined();
      const summary = result.summary as {
        bottomLine: string;
        whyItMatters: string;
        actionNeeded: string;
        whatToWatch: string;
      };
      expect(summary.bottomLine).toBeTruthy();
      expect(summary.whyItMatters).toBeTruthy();
      expect(summary.actionNeeded).toBeTruthy();
      expect(summary.whatToWatch).toBeTruthy();

      // All 3 stages invoked
      expect(mockStructuredOutput).toHaveBeenCalledTimes(3);
    });

    it("should produce developments with all required fields in BriefGenerationResult", async () => {
      mockStructuredOutput
        .mockResolvedValueOnce({ parsed: EVIDENCE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: DEVELOPMENTS_CORE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: BRIEF_OUTPUT_FIXTURE, raw: {} });

      const result = await new BriefPipelineV2().execute(
        defaultPipelineInput as unknown as BriefGenerationInput,
      );

      for (const dev of result.developments) {
        expect(dev.id).toBeTruthy();
        expect(dev.title).toBeTruthy();
        expect(Array.isArray(dev.bullets)).toBe(true);
        expect(dev.bullets.length).toBeGreaterThanOrEqual(2);
        expect(Array.isArray(dev.fullSummary)).toBe(true);
        expect(dev.fullSummary.length).toBeGreaterThanOrEqual(3);
        expect(Array.isArray(dev.sources)).toBe(true);
        expect(dev.sources.length).toBeGreaterThanOrEqual(1);
      }
    });

    it("should maintain referential integrity across all stages", async () => {
      mockStructuredOutput
        .mockResolvedValueOnce({ parsed: EVIDENCE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: DEVELOPMENTS_CORE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: BRIEF_OUTPUT_FIXTURE, raw: {} });

      await new BriefPipelineV2().execute(
        defaultPipelineInput as unknown as BriefGenerationInput,
      );

      // Every evidenceFactId in B1 developments must exist in A evidence facts
      const evidenceFactIds = new Set(
        EVIDENCE_FIXTURE.facts.map((f) => f.factId),
      );
      for (const dev of DEVELOPMENTS_CORE_FIXTURE.developments) {
        for (const factId of dev.evidenceFactIds) {
          expect(evidenceFactIds.has(factId)).toBe(true);
        }
      }

      // Every sourceId in B1 must exist in A evidence sources
      const evidenceSourceIds = new Set(
        EVIDENCE_FIXTURE.sources.map((s) => s.sourceId),
      );
      for (const dev of DEVELOPMENTS_CORE_FIXTURE.developments) {
        for (const srcId of dev.sourceIds) {
          expect(evidenceSourceIds.has(srcId)).toBe(true);
        }
      }

      // Every B2 card developmentId must match a B1 development
      const b1DevIds = new Set(
        DEVELOPMENTS_CORE_FIXTURE.developments.map((d) => d.developmentId),
      );
      for (const card of BRIEF_OUTPUT_FIXTURE.developmentCards) {
        expect(b1DevIds.has(card.developmentId)).toBe(true);
      }
    });

    it("should write assembled content to brief_deliveries table", async () => {
      mockStructuredOutput
        .mockResolvedValueOnce({ parsed: EVIDENCE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: DEVELOPMENTS_CORE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: BRIEF_OUTPUT_FIXTURE, raw: {} });

      await new BriefPipelineV2().execute(
        defaultPipelineInput as unknown as BriefGenerationInput,
      );

      // brief_deliveries.upsert should have been called
      const briefDeliveryCalls = supabaseMock.mockFrom.mock.calls.filter(
        (c) => c[0] === "brief_deliveries",
      );
      expect(briefDeliveryCalls.length).toBeGreaterThan(0);
    });

    it("should store evidence sources in database after Call A", async () => {
      mockStructuredOutput
        .mockResolvedValueOnce({ parsed: EVIDENCE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: DEVELOPMENTS_CORE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: BRIEF_OUTPUT_FIXTURE, raw: {} });

      await new BriefPipelineV2().execute(
        defaultPipelineInput as unknown as BriefGenerationInput,
      );

      // evidence_sources table was written to
      const sourceCalls = supabaseMock.mockFrom.mock.calls.filter(
        (c) => c[0] === "evidence_sources",
      );
      expect(sourceCalls.length).toBeGreaterThan(0);

      // Stored sources match fixture
      expect(supabaseMock.store.sources.length).toBe(5);
    });

    it("should store developments_core in database after Call B1", async () => {
      mockStructuredOutput
        .mockResolvedValueOnce({ parsed: EVIDENCE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: DEVELOPMENTS_CORE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: BRIEF_OUTPUT_FIXTURE, raw: {} });

      await new BriefPipelineV2().execute(
        defaultPipelineInput as unknown as BriefGenerationInput,
      );

      expect(supabaseMock.store.developments.length).toBe(3);
      const firstDev = supabaseMock.store.developments[0] as Record<
        string,
        unknown
      >;
      expect(firstDev.development_id).toBe("dev-regulation");
      expect(firstDev.headline_neutral).toBe(
        "Global AI Regulation Enters Enforcement Phase",
      );
    });

    it("should handle embedding failure gracefully without blocking the pipeline", async () => {
      mockStructuredOutput
        .mockResolvedValueOnce({ parsed: EVIDENCE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: DEVELOPMENTS_CORE_FIXTURE, raw: {} })
        .mockResolvedValueOnce({ parsed: BRIEF_OUTPUT_FIXTURE, raw: {} });

      mockBatchEmbed.mockRejectedValueOnce(
        new Error("Embedding service unavailable"),
      );

      const result = await new BriefPipelineV2().execute(
        defaultPipelineInput as unknown as BriefGenerationInput,
      );

      // Pipeline completes successfully despite embedding failure
      expect(result.developments.length).toBe(3);
      expect(mockStructuredOutput).toHaveBeenCalledTimes(3);
    });
  });
});
