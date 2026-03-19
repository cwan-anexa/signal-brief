/**
 * BriefPipelineV2 Integration Test
 *
 * Verifies the end-to-end pipeline flow: A → embed → B1 → B2 → assembly → write.
 * Mocks external boundaries (OpenAI, Supabase) but lets internal modules interact.
 */

// ============================================================================
// Mocks — must be hoisted before imports
// ============================================================================

jest.mock("@/lib/ai/provider/openai-responses", () => ({
  structuredOutput: jest.fn(),
}));

jest.mock("@/lib/ai/provider/openai-embeddings", () => ({
  batchEmbed: jest.fn(),
}));

jest.mock("@/lib/db/client", () => ({
  getSupabaseServerClient: jest.fn(),
}));

jest.mock("@/lib/logging/logger");

// ============================================================================
// Imports — after mocks
// ============================================================================

import { structuredOutput } from "@/lib/ai/provider/openai-responses";
import { batchEmbed } from "@/lib/ai/provider/openai-embeddings";
import { getSupabaseServerClient } from "@/lib/db/client";
import { createLogger } from "@/lib/logging/logger";
import { createMockSupabaseClient, wireLoggerMock } from "@/test-utils";
import { BriefPipelineV2 } from "../index";
import type { BriefGenerationInput } from "../../../../gateway-types";

// ============================================================================
// Mock wiring
// ============================================================================

const mockStructuredOutput = jest.mocked(structuredOutput);
const mockBatchEmbed = jest.mocked(batchEmbed);
const mockGetSupabaseServerClient = jest.mocked(getSupabaseServerClient);

wireLoggerMock(jest.mocked(createLogger));

// ============================================================================
// Fixtures
// ============================================================================

const mockEvidenceOutput = {
  sources: [
    {
      sourceId: "src-1",
      url: "https://example.com/1",
      title: "Article 1",
      publisher: "Publisher 1",
      publishedAt: "2026-03-17",
    },
    {
      sourceId: "src-2",
      url: "https://example.com/2",
      title: "Article 2",
      publisher: "Publisher 2",
      publishedAt: "2026-03-17",
    },
    {
      sourceId: "src-3",
      url: "https://example.com/3",
      title: "Article 3",
      publisher: "Publisher 3",
      publishedAt: null,
    },
  ],
  facts: Array.from({ length: 12 }, (_, i) => ({
    factId: `fact-${i + 1}`,
    text: `Fact number ${i + 1} about the topic`,
    sourceIds: [`src-${(i % 3) + 1}`],
    entities: ["Entity1"],
    tags: ["tag1"],
    eventDate: null,
    numbers: null,
    confidence: "high" as const,
  })),
};

const mockDevelopmentsOutput = {
  developments: [
    {
      developmentId: "dev-1",
      headlineNeutral: "Major Development One",
      previewBulletsNeutral: ["Bullet 1", "Bullet 2"],
      evidenceFactIds: ["fact-1", "fact-2", "fact-3", "fact-4"],
      sourceIds: ["src-1", "src-2"],
      sourceCount: 2,
    },
    {
      developmentId: "dev-2",
      headlineNeutral: "Major Development Two",
      previewBulletsNeutral: ["Bullet A", "Bullet B"],
      evidenceFactIds: ["fact-5", "fact-6", "fact-7", "fact-8"],
      sourceIds: ["src-2", "src-3"],
      sourceCount: 2,
    },
    {
      developmentId: "dev-3",
      headlineNeutral: "Minor Development Three",
      previewBulletsNeutral: ["Bullet X", "Bullet Y"],
      evidenceFactIds: ["fact-9", "fact-10", "fact-11", "fact-12"],
      sourceIds: ["src-1", "src-3"],
      sourceCount: 2,
    },
  ],
};

const mockDigestOutput = {
  executiveSummary: {
    bottomLine: "Key takeaway",
    whyItMatters: "Business impact",
    actionNeeded: "Next steps",
    whatToWatch: "Signals to monitor",
  },
  developmentCards: [
    {
      developmentId: "dev-1",
      importanceTier: "high" as const,
      significance: "Very significant development",
      actionHint: "Review immediately",
      fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
      whyItMatters: ["Matters 1", "Matters 2", "Matters 3"],
    },
    {
      developmentId: "dev-2",
      importanceTier: "medium" as const,
      significance: "Moderate significance",
      actionHint: "Monitor closely",
      fullSummary: ["Summary A", "Summary B", "Summary C"],
      whyItMatters: ["Matters A", "Matters B", "Matters C"],
    },
    {
      developmentId: "dev-3",
      importanceTier: "low" as const,
      significance: "Minor significance",
      actionHint: "Note for reference",
      fullSummary: ["Summary X", "Summary Y", "Summary Z"],
      whyItMatters: ["Matters X", "Matters Y", "Matters Z"],
    },
  ],
};

const MOCK_RUN_ID = "run-uuid-00000001";
const MOCK_BRIEF_ID = "brief-uuid-00000001";

const defaultInput = {
  trackerDescription: "AI developments in healthcare",
  geographicFocus: "US",
  timeframe: "24h" as const,
  requestId: "req-integration-test",
  briefId: MOCK_BRIEF_ID,
} as BriefGenerationInput & { briefId: string };

// ============================================================================
// Supabase mock factory
//
// The pipeline calls getSupabaseServerClient() in multiple repositories.
// Each call must return a working mock. We share one mock client across all
// calls — the chain is re-used and the terminal `.single()` / thenable
// default resolves with { data: null, error: null } unless overridden.
// ============================================================================

function buildSupabaseMock() {
  const { client, chain, resolveWith } = createMockSupabaseClient({
    data: null,
    error: null,
  });

  // pipeline_runs: findRunByBriefAndDate returns null (no existing run)
  // then insert returns a new run row
  // subsequent .single() calls for updateRunStatus return the run row
  const mockRunRow = {
    id: MOCK_RUN_ID,
    brief_id: MOCK_BRIEF_ID,
    run_date: "2026-03-17",
    status: "pending",
  };

  // Override single() to context-sensitively return run row or generic data.
  // We track which table .from() was last called with.
  let lastTable = "";
  const mockFrom = jest.fn().mockImplementation((table: string) => {
    lastTable = table;
    return chain;
  });

  (chain.single as jest.Mock).mockImplementation(() => {
    if (lastTable === "pipeline_runs") {
      return Promise.resolve({ data: mockRunRow, error: null });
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
    return Promise.resolve({ data: null, error: null });
  });

  // Make chain thenable use same logic
  (chain as Record<string, unknown>)["then"] = (
    resolve: (v: unknown) => unknown,
  ) => {
    if (lastTable === "pipeline_runs") {
      // findRunByBriefAndDate — first call returns null (no existing run)
      return resolve({ data: null, error: { code: "PGRST116" } });
    }
    // Generic: inserts for evidence_sources, evidence_facts, developments_core
    return resolve({ data: [], error: null });
  };

  (client as unknown as Record<string, unknown>)["from"] = mockFrom;

  return { client, mockFrom, chain, resolveWith };
}

// ============================================================================
// Test suite
// ============================================================================

describe("BriefPipelineV2", () => {
  let supabaseMock: ReturnType<typeof buildSupabaseMock>;

  beforeEach(() => {
    jest.clearAllMocks();

    supabaseMock = buildSupabaseMock();
    mockGetSupabaseServerClient.mockReturnValue(supabaseMock.client);

    // Default: batchEmbed returns fake embeddings matching input length
    mockBatchEmbed.mockImplementation((texts: string[]) =>
      Promise.resolve(
        texts.map((text) => ({ text, embedding: Array(1536).fill(0.1) })),
      ),
    );
  });

  // --------------------------------------------------------------------------

  it("should execute full pipeline A→B1→B2 and return BriefGenerationResult", async () => {
    // Arrange: 3 sequential structuredOutput calls (A, B1, B2)
    mockStructuredOutput
      .mockResolvedValueOnce({ parsed: mockEvidenceOutput, raw: {} })
      .mockResolvedValueOnce({ parsed: mockDevelopmentsOutput, raw: {} })
      .mockResolvedValueOnce({ parsed: mockDigestOutput, raw: {} });

    // Act
    const result = await new BriefPipelineV2().execute(
      defaultInput as unknown as BriefGenerationInput,
    );

    // Assert result shape
    expect(result).toMatchObject({
      id: expect.stringMatching(/^digest_v2_/),
      generatedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      developments: expect.arrayContaining([
        expect.objectContaining({ title: "Major Development One" }),
        expect.objectContaining({ title: "Major Development Two" }),
        expect.objectContaining({ title: "Minor Development Three" }),
      ]),
      summary: {
        bottomLine: "Key takeaway",
        whyItMatters: "Business impact",
        actionNeeded: "Next steps",
        whatToWatch: "Signals to monitor",
      },
    });

    // Assert all 3 stages called structuredOutput
    expect(mockStructuredOutput).toHaveBeenCalledTimes(3);

    // Assert development IDs are deterministic hashes
    result.developments.forEach((dev) => {
      expect(dev.id).toMatch(/^dev_[a-f0-9]{12}$/);
    });
  });

  // --------------------------------------------------------------------------

  it("should update pipeline status to error on stage failure", async () => {
    // Arrange: first call (EvidencePackStage) throws
    mockStructuredOutput.mockRejectedValueOnce(
      new Error("OpenAI rate limit exceeded"),
    );

    // Act
    await expect(
      new BriefPipelineV2().execute(
        defaultInput as unknown as BriefGenerationInput,
      ),
    ).rejects.toThrow("OpenAI rate limit exceeded");

    // Assert: updateRunStatus("error") was called — check .from("pipeline_runs") and .update()
    const pipelineRunCalls = supabaseMock.mockFrom.mock.calls.filter(
      (c) => c[0] === "pipeline_runs",
    );
    expect(pipelineRunCalls.length).toBeGreaterThan(0);

    // The update chain for error path must have been invoked
    expect(supabaseMock.chain.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: "error" }),
    );
  });

  // --------------------------------------------------------------------------

  it("should handle embedding failure gracefully without blocking pipeline", async () => {
    // Arrange: all 3 stages succeed, but batchEmbed throws
    mockStructuredOutput
      .mockResolvedValueOnce({ parsed: mockEvidenceOutput, raw: {} })
      .mockResolvedValueOnce({ parsed: mockDevelopmentsOutput, raw: {} })
      .mockResolvedValueOnce({ parsed: mockDigestOutput, raw: {} });

    mockBatchEmbed.mockRejectedValueOnce(new Error("Embedding service down"));

    // Act — should NOT reject
    const result = await new BriefPipelineV2().execute(
      defaultInput as unknown as BriefGenerationInput,
    );

    // Assert: pipeline completed successfully despite embedding failure
    expect(result).toMatchObject({
      id: expect.stringMatching(/^digest_v2_/),
      developments: expect.arrayContaining([
        expect.objectContaining({ title: "Major Development One" }),
      ]),
    });

    // All 3 AI stages still ran
    expect(mockStructuredOutput).toHaveBeenCalledTimes(3);
  });

  // --------------------------------------------------------------------------

  it("should require briefId in input", async () => {
    const inputWithoutBriefId: BriefGenerationInput = {
      trackerDescription: "Some tracker",
      geographicFocus: "US",
      timeframe: "24h",
      requestId: "req-no-brief",
    };

    await expect(
      new BriefPipelineV2().execute(inputWithoutBriefId),
    ).rejects.toThrow("requires briefId");
  });
});
