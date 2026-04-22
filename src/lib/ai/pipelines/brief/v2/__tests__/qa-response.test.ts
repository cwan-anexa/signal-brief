jest.mock("@/lib/ai/provider/openai-responses", () => ({
  structuredOutput: jest.fn(),
}));

jest.mock("@/lib/db/repositories/qa-repository");
jest.mock("@/lib/services/fact-retrieval-service");
jest.mock("@/lib/logging/logger");

import { structuredOutput } from "@/lib/ai/provider/openai-responses";
import * as qaRepo from "@/lib/db/repositories/qa-repository";
import { retrieveRelevantFacts } from "@/lib/services/fact-retrieval-service";
import { createLogger } from "@/lib/logging/logger";
import { wireLoggerMock } from "@/test-utils";
import { QAResponseStage } from "../stages/qa-response";
import type { QAResponse } from "../schemas/qa-response";
import type { QAInput } from "@/lib/ai/gateway-types";

const mockStructuredOutput = jest.mocked(structuredOutput);
const mockFindCachedAnswer = jest.mocked(qaRepo.findCachedAnswer);
const mockInsertQACache = jest.mocked(qaRepo.insertQACache);
const mockRetrieveRelevantFacts = jest.mocked(retrieveRelevantFacts);
wireLoggerMock(jest.mocked(createLogger));

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeQAResponse(): QAResponse {
  return {
    analysis:
      "The Fed held rates steady signaling a pause in the tightening cycle.",
    implications: ["Bond prices may rise", "Dollar may soften"],
    bottomLine: "No immediate rate changes expected in the near term.",
    usedFactIds: ["fact-1", "fact-2"],
    needsWeb: false,
    suggestedWebQueries: null,
    followUps: [
      { question: "When is the next FOMC meeting?", contextAnswerable: true },
      {
        question: "How does this affect mortgage rates?",
        contextAnswerable: false,
      },
    ],
  };
}

function makeRetrievedFacts() {
  return [
    {
      id: "uuid-1",
      factId: "fact-1",
      text: "The Fed held rates at 5.25–5.50%.",
      sourceIds: ["src-1"],
      entities: ["Federal Reserve"],
      tags: ["monetary-policy"],
      confidence: "high",
      score: 0.92,
    },
    {
      id: "uuid-2",
      factId: "fact-2",
      text: "Inflation fell to 3.2% in February.",
      sourceIds: ["src-2"],
      entities: ["CPI"],
      tags: ["inflation"],
      confidence: "high",
      score: 0.85,
    },
  ];
}

const defaultInput: QAInput = {
  question: "What does this mean for interest rates?",
  runId: "run-abc",
  scopeType: "digest",
  scopeId: undefined,
  conversationHistory: [],
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("QAResponseStage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFindCachedAnswer.mockResolvedValue(null);
    mockRetrieveRelevantFacts.mockResolvedValue(makeRetrievedFacts());
    mockStructuredOutput.mockResolvedValue({
      parsed: makeQAResponse(),
      raw: {},
    });
    mockInsertQACache.mockResolvedValue(undefined as never);
  });

  it("should return cached answer without calling LLM on cache hit", async () => {
    const cachedRow = {
      id: "uuid-cache-1",
      run_id: "run-abc",
      scope_type: "digest" as const,
      scope_id: null,
      question_hash: "abc123",
      answer: makeQAResponse() as unknown as Record<string, unknown>,
      created_at: "2025-03-17T00:00:00Z",
    };
    mockFindCachedAnswer.mockResolvedValueOnce(cachedRow);

    const stage = new QAResponseStage();
    const result = await stage.execute(defaultInput);

    expect(mockStructuredOutput).not.toHaveBeenCalled();
    expect(result.bottomLine).toBe(
      "No immediate rate changes expected in the near term.",
    );
  });

  it("should retrieve facts, call LLM, and cache on cache miss", async () => {
    const stage = new QAResponseStage();
    await stage.execute(defaultInput);

    expect(mockRetrieveRelevantFacts).toHaveBeenCalledTimes(1);
    expect(mockStructuredOutput).toHaveBeenCalledTimes(1);
    expect(mockInsertQACache).toHaveBeenCalledTimes(1);
  });

  it("should call structuredOutput with gpt-5.4-nano, effort=high, and 8.5k maxOutputTokens", async () => {
    const stage = new QAResponseStage();
    await stage.execute(defaultInput);

    const [, config] = mockStructuredOutput.mock.calls[0];
    const cfg = config as Record<string, unknown>;
    expect(cfg.model).toBe("gpt-5.4-nano");
    expect(cfg.maxOutputTokens).toBe(8_500);
    expect(cfg.reasoningEffort).toBe("high");
  });

  it("should include scopeType and scopeId in the cache key (different scope → different hash)", async () => {
    const stage = new QAResponseStage();

    // Call with digest scope
    await stage.execute(defaultInput);

    // Call with development scope for same question
    await stage.execute({
      ...defaultInput,
      scopeType: "development",
      scopeId: "dev-1",
    });

    // Both calls should query the cache — the hash differs by scope
    const hashes = mockFindCachedAnswer.mock.calls.map((call) => call[1]);
    expect(hashes[0]).not.toBe(hashes[1]);
  });

  it("should scope fact retrieval to developmentId when scopeType is development", async () => {
    const stage = new QAResponseStage();
    await stage.execute({
      ...defaultInput,
      scopeType: "development",
      scopeId: "dev-1",
    });

    const [, , options] = mockRetrieveRelevantFacts.mock.calls[0];
    expect((options as Record<string, unknown>).developmentId).toBe("dev-1");
  });

  it("should cache the result with the correct scopeType and scopeId", async () => {
    const stage = new QAResponseStage();
    await stage.execute({
      ...defaultInput,
      scopeType: "development",
      scopeId: "dev-2",
    });

    const [runId, scopeType, scopeId] = mockInsertQACache.mock.calls[0];
    expect(runId).toBe("run-abc");
    expect(scopeType).toBe("development");
    expect(scopeId).toBe("dev-2");
  });

  it("should return null scopeId to cache for digest-scoped questions", async () => {
    const stage = new QAResponseStage();
    await stage.execute(defaultInput); // scopeType: "digest", scopeId: undefined

    const [, , scopeId] = mockInsertQACache.mock.calls[0];
    expect(scopeId).toBeNull();
  });

  it("should regenerate when cached answer fails schema validation", async () => {
    const staleCacheRow = {
      id: "uuid-cache-stale",
      run_id: "run-abc",
      scope_type: "digest" as const,
      scope_id: null,
      question_hash: "abc123",
      answer: { badShape: true } as Record<string, unknown>,
      created_at: "2025-03-17T00:00:00Z",
    };
    mockFindCachedAnswer.mockResolvedValueOnce(staleCacheRow);

    const stage = new QAResponseStage();
    const result = await stage.execute(defaultInput);

    expect(mockStructuredOutput).toHaveBeenCalledTimes(1);
    expect(result.analysis).toContain("Fed held rates steady");
  });
});
