/**
 * Pipeline V2 Smoke Tests
 *
 * These tests hit REAL OpenAI APIs to validate that prompts produce
 * schema-compliant output. Run on-demand, not in CI.
 *
 * Usage: RUN_SMOKE=1 npx jest "pipeline-smoke" --testTimeout=120000
 * Cost: ~$0.02 per full run (3 API calls to gpt-4o-mini + 1 web_search call)
 */

// ============================================================================
// Mocks — must be hoisted before imports
// ============================================================================

jest.mock("@/lib/db/client", () => ({
  getSupabaseServerClient: jest.fn(),
}));

jest.mock("@/lib/logging/logger");

jest.mock("@/lib/db/repositories/pipeline-repository");
jest.mock("@/lib/db/repositories/evidence-repository");
jest.mock("@/lib/db/repositories/development-core-repository");
jest.mock("@/lib/db/repositories/digest-output-repository");
jest.mock("@/lib/db/repositories/detail-repository");
jest.mock("@/lib/db/repositories/qa-repository");

// DO NOT mock these — they make real API calls:
// @/lib/ai/provider/openai-responses
// @/lib/ai/provider/openai-embeddings

// ============================================================================
// Imports — after mocks
// ============================================================================

import { createLogger } from "@/lib/logging/logger";
import { wireLoggerMock } from "@/test-utils";
import * as pipelineRepo from "@/lib/db/repositories/pipeline-repository";
import * as evidenceRepo from "@/lib/db/repositories/evidence-repository";
import * as devCoreRepo from "@/lib/db/repositories/development-core-repository";
import * as digestOutputRepo from "@/lib/db/repositories/digest-output-repository";
import * as detailRepo from "@/lib/db/repositories/detail-repository";
import * as qaRepo from "@/lib/db/repositories/qa-repository";

import { EvidencePackStage } from "../stages/evidence-pack";
import { DevelopmentsCoreStage } from "../stages/developments-core";
import { DigestOutputStage } from "../stages/digest-output";
import { DevelopmentDetailStage } from "../stages/development-detail";
import { QAResponseStage } from "../stages/qa-response";
import { assembleV2Output } from "../assembly";

import { EvidencePackOutputSchema } from "../schemas/evidence-pack";
import { DevelopmentsCoreOutputSchema } from "../schemas/developments-core";
import { DigestOutputSchemaV2 } from "../schemas/digest-output";
import { DevelopmentDetailOutputSchema } from "../schemas/development-detail";
import { QAResponseSchema } from "../schemas/qa-response";
import { SignalSchema } from "@/contracts/digest";

import type { EvidencePackOutput } from "../schemas/evidence-pack";
import type { DevelopmentsCoreOutput } from "../schemas/developments-core";
import type { DigestOutputV2 } from "../schemas/digest-output";
import type {
  EvidenceFactRow,
  EvidenceSourceRow,
  DevelopmentsCoreRow,
} from "../types";

// ============================================================================
// Guard — skip unless RUN_SMOKE=1 is explicitly set
// ============================================================================

const SKIP_SMOKE = !process.env.RUN_SMOKE;

// ============================================================================
// Mock wiring
// ============================================================================

wireLoggerMock(jest.mocked(createLogger));

// ============================================================================
// Shared state — passed between sequential tests
// ============================================================================

let evidenceResult: EvidencePackOutput & { runId: string };
let developmentsResult: DevelopmentsCoreOutput;
let digestResult: DigestOutputV2;

// In-memory stores simulating database persistence
let storedSources: EvidenceSourceRow[] = [];
let storedFacts: EvidenceFactRow[] = [];
let storedDevCores: DevelopmentsCoreRow[] = [];

const TEST_RUN_ID = "smoke-test-run-id";
const TEST_BRIEF_ID = "smoke-test-brief-id";
const TRACKER_DESCRIPTION =
  "AI regulation and governance developments in the technology industry";

// ============================================================================
// Repository mock wiring — simulate DB persistence in-memory
// ============================================================================

function wireRepositoryMocks() {
  const mockPipelineRepo = jest.mocked(pipelineRepo);
  const mockEvidenceRepo = jest.mocked(evidenceRepo);
  const mockDevCoreRepo = jest.mocked(devCoreRepo);
  const mockDigestOutputRepo = jest.mocked(digestOutputRepo);
  const mockDetailRepo = jest.mocked(detailRepo);
  const mockQaRepo = jest.mocked(qaRepo);

  // pipeline-repository
  mockPipelineRepo.findOrCreateRun.mockResolvedValue({
    id: TEST_RUN_ID,
    brief_id: TEST_BRIEF_ID,
    run_date: "2026-03-17",
    status: "pending",
    error_message: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  mockPipelineRepo.updateRunStatus.mockResolvedValue({
    id: TEST_RUN_ID,
    brief_id: TEST_BRIEF_ID,
    run_date: "2026-03-17",
    status: "evidence_ready",
    error_message: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  mockPipelineRepo.findRunByBriefAndDate.mockResolvedValue(null);
  mockPipelineRepo.findRunById.mockResolvedValue(null);

  // evidence-repository — capture inserts and serve them back on reads
  mockEvidenceRepo.insertSources.mockImplementation(async (runId, sources) => {
    storedSources = sources.map((s, i) => ({
      id: `src-row-${i}`,
      run_id: runId,
      source_id: s.source_id,
      url: s.url,
      title: s.title ?? null,
      publisher: s.publisher ?? null,
      published_at: s.published_at ?? null,
      created_at: new Date().toISOString(),
    }));
    return storedSources;
  });

  mockEvidenceRepo.insertFacts.mockImplementation(async (runId, facts) => {
    storedFacts = facts.map((f, i) => ({
      id: `fact-row-${i}`,
      run_id: runId,
      fact_id: f.fact_id,
      text: f.text,
      source_ids: f.source_ids,
      entities: f.entities,
      tags: f.tags,
      event_date: f.event_date ?? null,
      numbers: f.numbers ?? null,
      confidence: f.confidence,
      embedding: null,
      created_at: new Date().toISOString(),
    }));
    return storedFacts;
  });

  mockEvidenceRepo.findFactsByRunId.mockImplementation(async () => storedFacts);
  mockEvidenceRepo.findSourcesByRunId.mockImplementation(
    async () => storedSources,
  );
  mockEvidenceRepo.findFactsWithoutEmbeddings.mockResolvedValue([]);
  mockEvidenceRepo.updateFactEmbeddings.mockResolvedValue(undefined);
  mockEvidenceRepo.findSourcesByIds.mockImplementation(async (_runId, ids) =>
    storedSources.filter((s) => ids.includes(s.source_id)),
  );

  // development-core-repository
  mockDevCoreRepo.insertDevelopments.mockImplementation(
    async (runId, developments) => {
      storedDevCores = developments.map((d, i) => ({
        id: `dev-row-${i}`,
        run_id: runId,
        development_id: d.development_id,
        headline_neutral: d.headline_neutral,
        preview_bullets: d.preview_bullets,
        evidence_fact_ids: d.evidence_fact_ids,
        source_ids: d.source_ids,
        source_count: d.source_count,
        created_at: new Date().toISOString(),
      }));
      return storedDevCores;
    },
  );

  mockDevCoreRepo.findByRunId.mockImplementation(async () => storedDevCores);
  mockDevCoreRepo.findByDevelopmentId.mockImplementation(
    async (_runId, developmentId) =>
      storedDevCores.find((d) => d.development_id === developmentId) ?? null,
  );

  // digest-output-repository
  mockDigestOutputRepo.upsertDigestOutput.mockResolvedValue({
    id: "digest-out-row-id",
    run_id: TEST_RUN_ID,
    executive_summary: {},
    development_cards: [],
    created_at: new Date().toISOString(),
  });
  mockDigestOutputRepo.findByRunId.mockResolvedValue(null);

  // detail-repository — no cache (forces real generation)
  mockDetailRepo.findDetail.mockResolvedValue(null);
  mockDetailRepo.upsertDetail.mockResolvedValue({
    id: "detail-row-id",
    run_id: TEST_RUN_ID,
    development_id: "dev-id",
    detail: {},
    created_at: new Date().toISOString(),
  });

  // qa-repository — no cache (forces real generation)
  mockQaRepo.findCachedAnswer.mockResolvedValue(null);
  mockQaRepo.insertQACache.mockResolvedValue({
    id: "qa-row-id",
    run_id: TEST_RUN_ID,
    scope_type: "digest",
    scope_id: null,
    question_hash: "hash",
    answer: {},
    created_at: new Date().toISOString(),
  });
}

// ============================================================================
// Test suite
// ============================================================================

(SKIP_SMOKE ? describe.skip : describe)("Pipeline V2 Smoke Tests", () => {
  beforeAll(() => {
    wireRepositoryMocks();
  });

  // --------------------------------------------------------------------------
  // Call A: EvidencePackStage
  // --------------------------------------------------------------------------

  it("Call A: should extract valid evidence from web search", async () => {
    const stage = new EvidencePackStage();
    const result = await stage.execute({
      briefId: TEST_BRIEF_ID,
      runId: TEST_RUN_ID,
      trackerDescription: TRACKER_DESCRIPTION,
      geographicFocus: "GLOBAL",
      timeframe: "7d",
      requestId: "smoke-test",
    });

    // Validate against schema
    const parsed = EvidencePackOutputSchema.safeParse({
      sources: result.sources,
      facts: result.facts,
    });
    if (!parsed.success) {
      console.error("EvidencePackOutput schema errors:", parsed.error.issues);
    }
    expect(parsed.success).toBe(true);

    // Validate bounds (schema enforces these, but explicit for clarity)
    expect(result.sources.length).toBeGreaterThanOrEqual(3);
    expect(result.sources.length).toBeLessThanOrEqual(25);
    expect(result.facts.length).toBeGreaterThanOrEqual(10);
    expect(result.facts.length).toBeLessThanOrEqual(120);

    // Validate referential integrity: every fact's sourceIds reference a real source
    const sourceIds = new Set(result.sources.map((s) => s.sourceId));
    for (const fact of result.facts) {
      for (const sid of fact.sourceIds) {
        if (!sourceIds.has(sid)) {
          console.error(
            `Fact ${fact.factId} references unknown sourceId: ${sid}`,
          );
        }
        expect(sourceIds.has(sid)).toBe(true);
      }
    }

    // Store for downstream stages
    evidenceResult = { ...result, runId: TEST_RUN_ID };
  }, 30_000);

  // --------------------------------------------------------------------------
  // Call B1: DevelopmentsCoreStage
  // --------------------------------------------------------------------------

  it("Call B1: should cluster facts into valid developments", async () => {
    expect(evidenceResult).toBeDefined(); // depends on Call A

    const stage = new DevelopmentsCoreStage();
    const result = await stage.execute({
      runId: TEST_RUN_ID,
      evidence: {
        sources: evidenceResult.sources,
        facts: evidenceResult.facts,
      },
      requestId: "smoke-test",
    });

    // Validate against schema
    const parsed = DevelopmentsCoreOutputSchema.safeParse(result);
    if (!parsed.success) {
      console.error(
        "DevelopmentsCoreOutput schema errors:",
        parsed.error.issues,
      );
    }
    expect(parsed.success).toBe(true);

    // Validate bounds
    expect(result.developments.length).toBeGreaterThanOrEqual(3);
    expect(result.developments.length).toBeLessThanOrEqual(7);

    // Validate each development references valid fact IDs and meets min evidence requirement
    const factIds = new Set(evidenceResult.facts.map((f) => f.factId));
    for (const dev of result.developments) {
      expect(dev.evidenceFactIds.length).toBeGreaterThanOrEqual(4);
      for (const fid of dev.evidenceFactIds) {
        if (!factIds.has(fid)) {
          console.error(
            `Development ${dev.developmentId} references unknown factId: ${fid}`,
          );
        }
        expect(factIds.has(fid)).toBe(true);
      }
    }

    developmentsResult = result;
  }, 30_000);

  // --------------------------------------------------------------------------
  // Call B2: DigestOutputStage
  // --------------------------------------------------------------------------

  it("Call B2: should generate valid personalized digest", async () => {
    expect(developmentsResult).toBeDefined(); // depends on Call B1

    const stage = new DigestOutputStage();
    const result = await stage.execute({
      runId: TEST_RUN_ID,
      developments: developmentsResult,
      topFacts: evidenceResult.facts,
      userContext: {
        industry: "Technology",
        role: "VP of Engineering",
      },
      requestId: "smoke-test",
    });

    // Validate against schema
    const parsed = DigestOutputSchemaV2.safeParse(result);
    if (!parsed.success) {
      console.error("DigestOutputV2 schema errors:", parsed.error.issues);
    }
    expect(parsed.success).toBe(true);

    // Validate executive summary has all 4 fields with content
    expect(result.executiveSummary.bottomLine.length).toBeGreaterThan(0);
    expect(result.executiveSummary.whyItMatters.length).toBeGreaterThan(0);
    expect(result.executiveSummary.actionNeeded.length).toBeGreaterThan(0);
    expect(result.executiveSummary.whatToWatch.length).toBeGreaterThan(0);

    // Validate cards align with developments from B1
    expect(result.developmentCards.length).toBe(
      developmentsResult.developments.length,
    );
    const devIds = new Set(
      developmentsResult.developments.map((d) => d.developmentId),
    );
    for (const card of result.developmentCards) {
      if (!devIds.has(card.developmentId)) {
        console.error(
          `Digest card references unknown developmentId: ${card.developmentId}`,
        );
      }
      expect(devIds.has(card.developmentId)).toBe(true);
    }

    // At most 2 high-importance cards
    const highCount = result.developmentCards.filter(
      (c) => c.importanceTier === "high",
    ).length;
    expect(highCount).toBeLessThanOrEqual(2);

    digestResult = result;
  }, 30_000);

  // --------------------------------------------------------------------------
  // Assembly: merge B1 + B2 → Signal[]
  // --------------------------------------------------------------------------

  it("Assembly: should produce valid BriefDeliveryContent with schema-valid signals", () => {
    expect(digestResult).toBeDefined(); // depends on Call B2

    const assembled = assembleV2Output({
      developmentsCore: developmentsResult,
      digestOutput: digestResult,
      sources: storedSources,
      trackerTitle: "AI Regulation Tracker",
      trackerDescription: TRACKER_DESCRIPTION,
    });

    // Signals must exist
    expect(assembled.signals).toBeDefined();
    expect(assembled.signals!.length).toBeGreaterThanOrEqual(3);

    // Every signal must validate against SignalSchema
    for (const signal of assembled.signals!) {
      const parsed = SignalSchema.safeParse(signal);
      if (!parsed.success) {
        console.error(
          `Signal ${signal.id} validation failed:`,
          parsed.error.issues,
        );
      }
      expect(parsed.success).toBe(true);
    }

    // Executive summary must be present
    expect(assembled.summary).toBeDefined();
    expect(
      (assembled.summary as { bottomLine: string }).bottomLine,
    ).toBeDefined();
    expect(assembled.generatedAt).toBeDefined();
  });

  // --------------------------------------------------------------------------
  // Call C: DevelopmentDetailStage (on-demand deep-dive)
  // --------------------------------------------------------------------------

  it("Call C: should generate valid development detail for first development", async () => {
    expect(storedDevCores.length).toBeGreaterThan(0); // depends on B1

    const firstDev = storedDevCores[0];
    const stage = new DevelopmentDetailStage();
    const result = await stage.execute({
      runId: TEST_RUN_ID,
      developmentId: firstDev.development_id,
      requestId: "smoke-test",
      userContext: {
        industry: "Technology",
        role: "VP of Engineering",
      },
    });

    // Validate against schema
    const parsed = DevelopmentDetailOutputSchema.safeParse(result);
    if (!parsed.success) {
      console.error(
        "DevelopmentDetailOutput schema errors:",
        parsed.error.issues,
      );
    }
    expect(parsed.success).toBe(true);

    // Structural bounds
    expect(result.actionItems.length).toBeGreaterThanOrEqual(2);
    expect(result.actionItems.length).toBeLessThanOrEqual(4);
    expect(result.outlook.length).toBeGreaterThanOrEqual(1);
    expect(result.outlook.length).toBeLessThanOrEqual(3);
    expect(result.suggestedFollowUps.length).toBeGreaterThanOrEqual(2);
    expect(result.suggestedFollowUps.length).toBeLessThanOrEqual(3);
    expect(result.freeFormExample.length).toBeGreaterThan(0);
  }, 30_000);

  // --------------------------------------------------------------------------
  // Call Q: QAResponseStage (digest-scoped question)
  // --------------------------------------------------------------------------

  it("Call Q: should generate valid QA response for a digest-scoped question", async () => {
    expect(storedFacts.length).toBeGreaterThan(0); // depends on Call A

    // QAResponseStage calls retrieveRelevantFacts which calls embed() + Supabase RPC.
    // We mock the Supabase rpc to return stored facts (no real vector DB needed).
    const { getSupabaseServerClient } = jest.requireMock("@/lib/db/client");
    const mockRpc = jest.fn().mockResolvedValue({
      data: storedFacts.slice(0, 10).map((f) => ({
        id: f.id,
        fact_id: f.fact_id,
        text: f.text,
        source_ids: f.source_ids,
        entities: f.entities,
        tags: f.tags,
        confidence: f.confidence,
        score: 0.85,
      })),
      error: null,
    });
    getSupabaseServerClient.mockReturnValue({ rpc: mockRpc });

    const stage = new QAResponseStage();
    const result = await stage.execute({
      question: "What are the main AI regulation trends being tracked?",
      runId: TEST_RUN_ID,
      scopeType: "digest",
      scopeId: null,
      conversationHistory: [],
    });

    // Validate against schema
    const parsed = QAResponseSchema.safeParse(result);
    if (!parsed.success) {
      console.error("QAResponse schema errors:", parsed.error.issues);
    }
    expect(parsed.success).toBe(true);

    // Structural bounds
    expect(result.analysis.length).toBeGreaterThan(0);
    expect(result.bottomLine.length).toBeGreaterThan(0);
    expect(result.followUps.length).toBeGreaterThanOrEqual(2);
    expect(result.followUps.length).toBeLessThanOrEqual(3);
    expect(typeof result.needsWeb).toBe("boolean");
  }, 30_000);
});
