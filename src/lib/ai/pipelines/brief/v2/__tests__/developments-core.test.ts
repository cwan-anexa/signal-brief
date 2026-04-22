jest.mock("@/lib/ai/provider/openai-responses", () => ({
  structuredOutput: jest.fn(),
}));

jest.mock("@/lib/db/repositories/development-core-repository");
jest.mock("@/lib/logging/logger");

import { structuredOutput } from "@/lib/ai/provider/openai-responses";
import * as devCoreRepo from "@/lib/db/repositories/development-core-repository";
import { createLogger } from "@/lib/logging/logger";
import { wireLoggerMock } from "@/test-utils";
import { DevelopmentsCoreStage } from "../stages/developments-core";
import type { EvidencePackOutput } from "../schemas/evidence-pack";
import type { DevelopmentsCoreOutput } from "../schemas/developments-core";

const mockStructuredOutput = jest.mocked(structuredOutput);
const mockInsertDevelopments = jest.mocked(devCoreRepo.insertDevelopments);
wireLoggerMock(jest.mocked(createLogger));

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeEvidence(): EvidencePackOutput {
  return {
    sources: Array.from({ length: 3 }, (_, i) => ({
      sourceId: `src-${i + 1}`,
      url: `https://example.com/${i + 1}`,
      title: `Article ${i + 1}`,
      publisher: "Publisher",
      publishedAt: null,
    })),
    facts: Array.from({ length: 10 }, (_, i) => ({
      factId: `fact-${i + 1}`,
      text: `Atomic fact ${i + 1}.`,
      sourceIds: ["src-1"],
      entities: [],
      tags: [],
      eventDate: null,
      numbers: null,
      confidence: "medium" as const,
    })),
  };
}

function makeDevelopmentsCoreOutput(): DevelopmentsCoreOutput {
  return {
    developments: Array.from({ length: 3 }, (_, i) => ({
      developmentId: `dev-${i + 1}`,
      headlineNeutral: `Development ${i + 1}`,
      evidenceFactIds: ["fact-1", "fact-2", "fact-3", "fact-4"],
      sourceIds: ["src-1"],
      sourceCount: 1,
    })),
  };
}

const defaultInput = {
  runId: "run-abc",
  evidence: makeEvidence(),
  requestId: "req-001",
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("DevelopmentsCoreStage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStructuredOutput.mockResolvedValue({
      parsed: makeDevelopmentsCoreOutput(),
      raw: {},
    });
    mockInsertDevelopments.mockResolvedValue(undefined as never);
  });

  it("should call structuredOutput with gpt-5.4-nano, effort=medium, and 6k maxOutputTokens", async () => {
    const stage = new DevelopmentsCoreStage();
    await stage.execute(defaultInput);

    const [, config] = mockStructuredOutput.mock.calls[0];
    const cfg = config as Record<string, unknown>;
    expect(cfg.model).toBe("gpt-5.4-nano");
    expect(cfg.maxOutputTokens).toBe(6_000);
    expect(cfg.reasoningEffort).toBe("medium");
  });

  it("should call structuredOutput with no tools (pure text call)", async () => {
    const stage = new DevelopmentsCoreStage();
    await stage.execute(defaultInput);

    const [, config] = mockStructuredOutput.mock.calls[0];
    const cfg = config as Record<string, unknown>;
    expect(cfg.tools).toBeUndefined();
  });

  it("should store all developments in the database via devCoreRepo", async () => {
    const stage = new DevelopmentsCoreStage();
    await stage.execute(defaultInput);

    expect(mockInsertDevelopments).toHaveBeenCalledTimes(1);
    const [runId, rows] = mockInsertDevelopments.mock.calls[0];
    expect(runId).toBe("run-abc");
    expect(rows).toHaveLength(3);
    expect(rows[0].development_id).toBe("dev-1");
    expect(rows[0].headline_neutral).toBe("Development 1");
  });

  it("should return the parsed developments core output", async () => {
    const stage = new DevelopmentsCoreStage();
    const result = await stage.execute(defaultInput);

    expect(result.developments).toHaveLength(3);
    expect(result.developments[0].developmentId).toBe("dev-1");
  });

  it("should propagate errors from structuredOutput", async () => {
    mockStructuredOutput.mockRejectedValueOnce(
      new Error("Rate limit exceeded"),
    );

    const stage = new DevelopmentsCoreStage();
    await expect(stage.execute(defaultInput)).rejects.toThrow(
      "Rate limit exceeded",
    );
  });
});
