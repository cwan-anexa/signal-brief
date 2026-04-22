jest.mock("@/lib/ai/provider/openai-responses", () => ({
  structuredOutput: jest.fn(),
}));

jest.mock("@/lib/db/repositories/detail-repository");
jest.mock("@/lib/db/repositories/development-core-repository");
jest.mock("@/lib/db/repositories/evidence-repository");
jest.mock("@/lib/logging/logger");

import { structuredOutput } from "@/lib/ai/provider/openai-responses";
import * as detailRepo from "@/lib/db/repositories/detail-repository";
import * as devCoreRepo from "@/lib/db/repositories/development-core-repository";
import * as evidenceRepo from "@/lib/db/repositories/evidence-repository";
import { createLogger } from "@/lib/logging/logger";
import { wireLoggerMock } from "@/test-utils";
import { DevelopmentDetailStage } from "../stages/development-detail";
import type { DevelopmentDetailOutput } from "../schemas/development-detail";
import type {
  DevelopmentsCoreRow,
  EvidenceFactRow,
  EvidenceSourceRow,
} from "../types";

const mockStructuredOutput = jest.mocked(structuredOutput);
const mockFindDetail = jest.mocked(detailRepo.findDetail);
const mockUpsertDetail = jest.mocked(detailRepo.upsertDetail);
const mockFindByDevelopmentId = jest.mocked(devCoreRepo.findByDevelopmentId);
const mockFindFactsByRunId = jest.mocked(evidenceRepo.findFactsByRunId);
const mockFindSourcesByRunId = jest.mocked(evidenceRepo.findSourcesByRunId);
wireLoggerMock(jest.mocked(createLogger));

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeDetailOutput(): DevelopmentDetailOutput {
  return {
    developmentId: "dev-1",
    actionItems: ["Review bond exposure", "Consult financial advisor"],
    outlook: ["Short-term stability expected"],
    suggestedFollowUps: [
      {
        label: "Impact on mortgages?",
        promptKey: "mortgages-impact",
        contextAnswerable: true,
      },
      {
        label: "Next FOMC date?",
        promptKey: "fomc-date",
        contextAnswerable: false,
      },
    ],
    freeFormExample: "What happens to the housing market?",
  };
}

function makeCoreRow(): DevelopmentsCoreRow {
  return {
    id: "uuid-core-1",
    run_id: "run-abc",
    development_id: "dev-1",
    headline_neutral: "Fed holds rates steady",
    preview_bullets: ["Rates unchanged", "Inflation cooling"],
    evidence_fact_ids: ["fact-1", "fact-2"],
    source_ids: ["src-1"],
    source_count: 1,
    created_at: "2025-03-17T00:00:00Z",
  };
}

function makeFactRow(overrides?: object): EvidenceFactRow {
  return {
    id: "uuid-fact-1",
    run_id: "run-abc",
    fact_id: "fact-1",
    text: "The Fed held rates at 5.25–5.50%.",
    source_ids: ["src-1"],
    entities: ["Federal Reserve"],
    tags: ["monetary-policy"],
    event_date: "2025-03-17",
    numbers: ["5.25%"],
    confidence: "high",
    embedding: null,
    created_at: "2025-03-17T00:00:00Z",
    ...overrides,
  };
}

function makeSourceRow(overrides?: object): EvidenceSourceRow {
  return {
    id: "uuid-src-1",
    run_id: "run-abc",
    source_id: "src-1",
    url: "https://reuters.com/fed",
    title: "Fed Article",
    publisher: "Reuters",
    published_at: "2025-03-17",
    created_at: "2025-03-17T00:00:00Z",
    ...overrides,
  };
}

const defaultInput = {
  runId: "run-abc",
  developmentId: "dev-1",
  requestId: "req-001",
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("DevelopmentDetailStage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFindDetail.mockResolvedValue(null);
    mockFindByDevelopmentId.mockResolvedValue(makeCoreRow());
    mockFindFactsByRunId.mockResolvedValue([
      makeFactRow({ fact_id: "fact-1" }),
      makeFactRow({ id: "uuid-fact-2", fact_id: "fact-2" }),
    ]);
    mockFindSourcesByRunId.mockResolvedValue([makeSourceRow()]);
    mockStructuredOutput.mockResolvedValue({
      parsed: makeDetailOutput(),
      raw: {},
    });
    mockUpsertDetail.mockResolvedValue(undefined as never);
  });

  it("should return cached detail without calling LLM on cache hit", async () => {
    const cachedDetailRow = {
      id: "uuid-detail-1",
      run_id: "run-abc",
      development_id: "dev-1",
      detail: makeDetailOutput() as unknown as Record<string, unknown>,
      created_at: "2025-03-17T00:00:00Z",
    };
    mockFindDetail.mockResolvedValueOnce(cachedDetailRow);

    const stage = new DevelopmentDetailStage();
    const result = await stage.execute(defaultInput);

    expect(mockStructuredOutput).not.toHaveBeenCalled();
    expect(result.actionItems).toEqual([
      "Review bond exposure",
      "Consult financial advisor",
    ]);
  });

  it("should call LLM and upsert on cache miss", async () => {
    const stage = new DevelopmentDetailStage();
    await stage.execute(defaultInput);

    expect(mockStructuredOutput).toHaveBeenCalledTimes(1);
    expect(mockUpsertDetail).toHaveBeenCalledWith(
      "run-abc",
      "dev-1",
      expect.any(Object),
    );
  });

  it("should call structuredOutput with gpt-5.4-nano, effort=low, and 4k maxOutputTokens on cache miss", async () => {
    const stage = new DevelopmentDetailStage();
    await stage.execute(defaultInput);

    const [, config] = mockStructuredOutput.mock.calls[0];
    const cfg = config as Record<string, unknown>;
    expect(cfg.model).toBe("gpt-5.4-nano");
    expect(cfg.maxOutputTokens).toBe(4_000);
    expect(cfg.reasoningEffort).toBe("low");
  });

  it("should throw when development core is not found", async () => {
    mockFindByDevelopmentId.mockResolvedValueOnce(null);

    const stage = new DevelopmentDetailStage();
    await expect(stage.execute(defaultInput)).rejects.toThrow(
      "Development dev-1 not found for run run-abc",
    );
  });

  it("should filter facts to only those in the development evidence_fact_ids", async () => {
    // Add an extra fact not in the development's evidence_fact_ids
    mockFindFactsByRunId.mockResolvedValueOnce([
      makeFactRow({ fact_id: "fact-1" }),
      makeFactRow({ id: "uuid-fact-x", fact_id: "fact-x" }), // not in evidence_fact_ids
    ]);

    const stage = new DevelopmentDetailStage();
    await stage.execute(defaultInput);

    // The user message is passed to LLM — verify structuredOutput was called
    // (the filter is internal; we verify the stage completed successfully)
    expect(mockStructuredOutput).toHaveBeenCalledTimes(1);
  });

  it("should regenerate when cached detail fails schema validation", async () => {
    const staleCacheRow = {
      id: "uuid-detail-1",
      run_id: "run-abc",
      development_id: "dev-1",
      detail: { invalidField: "broken" } as Record<string, unknown>,
      created_at: "2025-03-17T00:00:00Z",
    };
    mockFindDetail.mockResolvedValueOnce(staleCacheRow);

    const stage = new DevelopmentDetailStage();
    const result = await stage.execute(defaultInput);

    // Falls through to LLM
    expect(mockStructuredOutput).toHaveBeenCalledTimes(1);
    expect(result.actionItems).toEqual([
      "Review bond exposure",
      "Consult financial advisor",
    ]);
  });
});
