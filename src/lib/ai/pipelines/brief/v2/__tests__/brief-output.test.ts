jest.mock("@/lib/ai/provider/openai-responses", () => ({
  structuredOutput: jest.fn(),
}));

jest.mock("@/lib/db/repositories/brief-output-repository");
jest.mock("@/lib/db/repositories/pipeline-repository");
jest.mock("@/lib/logging/logger");

import { structuredOutput } from "@/lib/ai/provider/openai-responses";
import * as briefOutputRepo from "@/lib/db/repositories/brief-output-repository";
import * as pipelineRepo from "@/lib/db/repositories/pipeline-repository";
import { createLogger } from "@/lib/logging/logger";
import { wireLoggerMock } from "@/test-utils";
import { BriefOutputStage } from "../stages/brief-output";
import type { DevelopmentsCoreOutput } from "../schemas/developments-core";
import type { BriefOutputV2 } from "../schemas/brief-output";
import type { EvidencePackOutput } from "../schemas/evidence-pack";

const mockStructuredOutput = jest.mocked(structuredOutput);
const mockUpsertBriefOutput = jest.mocked(briefOutputRepo.upsertBriefOutput);
const mockUpdateRunStatus = jest.mocked(pipelineRepo.updateRunStatus);
wireLoggerMock(jest.mocked(createLogger));

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeDevelopmentsCore(): DevelopmentsCoreOutput {
  return {
    developments: Array.from({ length: 3 }, (_, i) => ({
      developmentId: `dev-${i + 1}`,
      headlineNeutral: `Headline ${i + 1}`,
      evidenceFactIds: ["fact-1", "fact-2", "fact-3", "fact-4"],
      sourceIds: ["src-1"],
      sourceCount: 1,
    })),
  };
}

function makeTopFacts(): EvidencePackOutput["facts"] {
  return Array.from({ length: 5 }, (_, i) => ({
    factId: `fact-${i + 1}`,
    text: `Key fact ${i + 1}.`,
    sourceIds: ["src-1"],
    entities: [],
    tags: [],
    eventDate: null,
    numbers: null,
    confidence: "high" as const,
  }));
}

function makeBriefOutputV2(): BriefOutputV2 {
  return {
    executiveSummary: {
      bottomLine: "Macro environment stable.",
      whyItMatters: "Affects investment strategy.",
      actionNeeded: "Review allocations.",
      whatToWatch: "Next quarter earnings.",
    },
    developmentCards: Array.from({ length: 3 }, (_, i) => ({
      developmentId: `dev-${i + 1}`,
      importanceTier: "medium" as const,
      significance: `Significance ${i + 1}.`,
      actionHint: `Action ${i + 1}.`,
      fullSummary: ["Point one", "Point two", "Point three"],
      whyItMatters: ["Reason one", "Reason two", "Reason three"],
    })),
  };
}

const defaultInput = {
  runId: "run-abc",
  developments: makeDevelopmentsCore(),
  topFacts: makeTopFacts(),
  requestId: "req-001",
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("BriefOutputStage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStructuredOutput.mockResolvedValue({
      parsed: makeBriefOutputV2(),
      raw: {},
    });
    mockUpsertBriefOutput.mockResolvedValue(undefined as never);
    mockUpdateRunStatus.mockResolvedValue(undefined as never);
  });

  it("should call structuredOutput with gpt-5.4-nano, effort=low, and 20k maxOutputTokens", async () => {
    const stage = new BriefOutputStage();
    await stage.execute(defaultInput);

    const [, config] = mockStructuredOutput.mock.calls[0];
    const cfg = config as Record<string, unknown>;
    expect(cfg.model).toBe("gpt-5.4-nano");
    expect(cfg.maxOutputTokens).toBe(20_000);
    expect(cfg.reasoningEffort).toBe("low");
  });

  it("should call structuredOutput with no tools", async () => {
    const stage = new BriefOutputStage();
    await stage.execute(defaultInput);

    const [, config] = mockStructuredOutput.mock.calls[0];
    expect((config as Record<string, unknown>).tools).toBeUndefined();
  });

  it("should persist brief output via briefOutputRepo.upsertBriefOutput", async () => {
    const stage = new BriefOutputStage();
    await stage.execute(defaultInput);

    expect(mockUpsertBriefOutput).toHaveBeenCalledTimes(1);
    const [runId] = mockUpsertBriefOutput.mock.calls[0];
    expect(runId).toBe("run-abc");
  });

  it("should update run status to brief_ready", async () => {
    const stage = new BriefOutputStage();
    await stage.execute(defaultInput);

    expect(mockUpdateRunStatus).toHaveBeenCalledWith("run-abc", "brief_ready");
  });

  it("should return the parsed brief output", async () => {
    const stage = new BriefOutputStage();
    const result = await stage.execute(defaultInput);

    expect(result.executiveSummary.bottomLine).toBe(
      "Macro environment stable.",
    );
    expect(result.developmentCards).toHaveLength(3);
  });

  it("should propagate errors from structuredOutput", async () => {
    mockStructuredOutput.mockRejectedValueOnce(
      new Error("Schema parse failed"),
    );

    const stage = new BriefOutputStage();
    await expect(stage.execute(defaultInput)).rejects.toThrow(
      "Schema parse failed",
    );
  });
});
