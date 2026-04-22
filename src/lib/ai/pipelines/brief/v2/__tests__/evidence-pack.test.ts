jest.mock("@/lib/ai/provider/openai-responses", () => ({
  structuredOutput: jest.fn(),
}));

jest.mock("@/lib/db/repositories/pipeline-repository");
jest.mock("@/lib/db/repositories/evidence-repository");
jest.mock("@/lib/logging/logger");

import { structuredOutput } from "@/lib/ai/provider/openai-responses";
import * as pipelineRepo from "@/lib/db/repositories/pipeline-repository";
import * as evidenceRepo from "@/lib/db/repositories/evidence-repository";
import { createLogger } from "@/lib/logging/logger";
import { wireLoggerMock } from "@/test-utils";
import { EvidencePackStage } from "../stages/evidence-pack";
import type { EvidencePackOutput } from "../schemas/evidence-pack";

const mockStructuredOutput = jest.mocked(structuredOutput);
const mockInsertSources = jest.mocked(evidenceRepo.insertSources);
const mockInsertFacts = jest.mocked(evidenceRepo.insertFacts);
const mockUpdateRunStatus = jest.mocked(pipelineRepo.updateRunStatus);
wireLoggerMock(jest.mocked(createLogger));

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeEvidencePackOutput(): EvidencePackOutput {
  return {
    sources: [
      {
        sourceId: "src-1",
        url: "https://reuters.com/article",
        title: "Reuters Article",
        publisher: "Reuters",
        publishedAt: "2025-03-17",
      },
      {
        sourceId: "src-2",
        url: "https://ft.com/article",
        title: "FT Article",
        publisher: "Financial Times",
        publishedAt: null,
      },
      {
        sourceId: "src-3",
        url: "https://bloomberg.com/article",
        title: "Bloomberg Article",
        publisher: "Bloomberg",
        publishedAt: "2025-03-16",
      },
    ],
    facts: Array.from({ length: 10 }, (_, i) => ({
      factId: `fact-${i + 1}`,
      text: `Fact text ${i + 1}.`,
      sourceIds: ["src-1"],
      entities: ["Entity A"],
      tags: ["tag-a"],
      eventDate: "2025-03-17",
      numbers: ["42%"],
      confidence: "high" as const,
    })),
  };
}

const defaultInput = {
  briefId: "brief-abc",
  runId: "run-abc",
  trackerDescription: "Federal Reserve monetary policy",
  geographicFocus: "US",
  timeframe: "24h",
  requestId: "req-001",
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("EvidencePackStage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStructuredOutput.mockResolvedValue({
      parsed: makeEvidencePackOutput(),
      raw: {},
    });
    mockInsertSources.mockResolvedValue([]);
    mockInsertFacts.mockResolvedValue([]);
    mockUpdateRunStatus.mockResolvedValue(undefined as never);
  });

  it("should call structuredOutput with web_search tool and evidence_pack label", async () => {
    const stage = new EvidencePackStage();
    await stage.execute(defaultInput);

    const [, config, , label] = mockStructuredOutput.mock.calls[0];
    expect(label).toBe("evidence_pack");
    expect((config as Record<string, unknown>).tools).toEqual([
      { type: "web_search", search_context_size: "high" },
    ]);
  });

  it("should call structuredOutput with gpt-5.4-nano, effort=medium, and 24k maxOutputTokens", async () => {
    const stage = new EvidencePackStage();
    await stage.execute(defaultInput);

    const [, config] = mockStructuredOutput.mock.calls[0];
    const cfg = config as Record<string, unknown>;
    expect(cfg.model).toBe("gpt-5.4-nano");
    expect(cfg.maxOutputTokens).toBe(24_000);
    expect(cfg.reasoningEffort).toBe("medium");
  });

  it("should store sources via evidenceRepo.insertSources", async () => {
    const stage = new EvidencePackStage();
    await stage.execute(defaultInput);

    expect(mockInsertSources).toHaveBeenCalledTimes(1);
    const [runId, sources] = mockInsertSources.mock.calls[0];
    expect(runId).toBe("run-abc");
    expect(sources).toHaveLength(3);
    expect(sources[0].source_id).toBe("src-1");
  });

  it("should store facts via evidenceRepo.insertFacts", async () => {
    const stage = new EvidencePackStage();
    await stage.execute(defaultInput);

    expect(mockInsertFacts).toHaveBeenCalledTimes(1);
    const [runId, facts] = mockInsertFacts.mock.calls[0];
    expect(runId).toBe("run-abc");
    expect(facts).toHaveLength(10);
  });

  it("should update run status to evidence_ready", async () => {
    const stage = new EvidencePackStage();
    await stage.execute(defaultInput);

    expect(mockUpdateRunStatus).toHaveBeenCalledWith(
      "run-abc",
      "evidence_ready",
    );
  });

  it("should return sources and facts in the EvidenceData result", async () => {
    const stage = new EvidencePackStage();
    const result = await stage.execute(defaultInput);

    expect(result.runId).toBe("run-abc");
    expect(result.sources).toHaveLength(3);
    expect(result.facts).toHaveLength(10);
  });

  it("should propagate errors thrown by structuredOutput", async () => {
    mockStructuredOutput.mockRejectedValueOnce(new Error("OpenAI timeout"));

    const stage = new EvidencePackStage();
    await expect(stage.execute(defaultInput)).rejects.toThrow("OpenAI timeout");
  });
});
