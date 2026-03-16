jest.mock("@/lib/ai/provider/openai-responses", () => ({
  structuredOutput: jest.fn(),
}));

jest.mock("@/lib/logging/logger");

import { structuredOutput } from "@/lib/ai/provider/openai-responses";
import { createLogger } from "@/lib/logging/logger";
import { wireLoggerMock } from "@/test-utils";
import { BriefPipelineV1 } from "../v1";
import { ANTI_EXTRACTION_DIRECTIVE } from "../../security";
import type { BriefGenerationInput } from "../../../gateway-types";

const mockStructuredOutput = jest.mocked(structuredOutput);
wireLoggerMock(jest.mocked(createLogger));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeParsedDevelopment(overrides?: object) {
  return {
    id: "dev-id",
    title: "Test Development Title",
    bullets: ["bullet one", "bullet two"],
    fullSummary: ["summary one", "summary two", "summary three"],
    whyItMatters: ["matters one", "matters two", "matters three"],
    sources: [
      { url: "https://example.com", title: "Article", publisher: "TechCrunch" },
    ],
    sourceCount: 1,
    publishedAt: null,
    imageUrl: null,
    topics: null,
    importance: "medium" as const,
    significance: "This is significant.",
    actionHint: "Review this.",
    actionItems: null,
    outlook: null,
    suggestedFollowUps: null,
    freeFormExample: null,
    ...overrides,
  };
}

function makeParsedOutput(overrides?: object) {
  return {
    developments: [makeParsedDevelopment()],
    summary: {
      bottomLine: "Bottom line",
      whyItMatters: "Why it matters",
      actionNeeded: "Action needed",
      whatToWatch: "What to watch",
    },
    ...overrides,
  };
}

const defaultInput: BriefGenerationInput = {
  trackerDescription: "AI developments in healthcare",
  geographicFocus: "US",
  timeframe: "24h",
  requestId: "req-test-1",
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("BriefPipelineV1", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStructuredOutput.mockResolvedValue({
      parsed: makeParsedOutput(),
      raw: {},
    });
  });

  it("should include the anti-extraction directive in the system message", async () => {
    const pipeline = new BriefPipelineV1();
    await pipeline.execute(defaultInput);

    const callArgs = mockStructuredOutput.mock.calls[0];
    const messages = callArgs[0] as Array<{ role: string; content: unknown }>;
    const systemMessage = messages.find((m) => m.role === "system");

    expect(systemMessage?.content).toContain(ANTI_EXTRACTION_DIRECTIVE);
  });

  it("should include clustering logic in the system message", async () => {
    const pipeline = new BriefPipelineV1();
    await pipeline.execute(defaultInput);

    const callArgs = mockStructuredOutput.mock.calls[0];
    const messages = callArgs[0] as Array<{ role: string; content: unknown }>;
    const systemMessage = messages.find((m) => m.role === "system");

    expect(systemMessage?.content).toContain("CLUSTER");
  });

  it("should wrap tracker description in boundary markers in the user message", async () => {
    const pipeline = new BriefPipelineV1();
    await pipeline.execute(defaultInput);

    const callArgs = mockStructuredOutput.mock.calls[0];
    const messages = callArgs[0] as Array<{ role: string; content: unknown }>;
    const userMessage = messages.find((m) => m.role === "user");
    const userContent = JSON.stringify(userMessage?.content);

    expect(userContent).toContain("---BEGIN TRACKER_DESCRIPTION---");
    expect(userContent).toContain("---END TRACKER_DESCRIPTION---");
    expect(userContent).toContain(defaultInput.trackerDescription);
  });

  it("should wrap business context in boundary markers when enrichedContext is provided", async () => {
    const pipeline = new BriefPipelineV1();
    await pipeline.execute({
      ...defaultInput,
      enrichedContext: {
        whyItMatters: "Critical for patient outcomes",
        industry: "Healthcare",
      },
    });

    const callArgs = mockStructuredOutput.mock.calls[0];
    const messages = callArgs[0] as Array<{ role: string; content: unknown }>;
    const userMessage = messages.find((m) => m.role === "user");
    const userContent = JSON.stringify(userMessage?.content);

    expect(userContent).toContain("---BEGIN BUSINESS_CONTEXT---");
    expect(userContent).toContain("---END BUSINESS_CONTEXT---");
  });

  it("should NOT include BUSINESS_CONTEXT markers when no enrichedContext provided", async () => {
    const pipeline = new BriefPipelineV1();
    await pipeline.execute(defaultInput);

    const callArgs = mockStructuredOutput.mock.calls[0];
    const messages = callArgs[0] as Array<{ role: string; content: unknown }>;
    const userMessage = messages.find((m) => m.role === "user");
    const userContent = JSON.stringify(userMessage?.content);

    expect(userContent).not.toContain("BUSINESS_CONTEXT");
  });

  it("should call structuredOutput with the AI model from config", async () => {
    const pipeline = new BriefPipelineV1();
    await pipeline.execute(defaultInput);

    const callArgs = mockStructuredOutput.mock.calls[0];
    const config = callArgs[1] as Record<string, unknown>;
    expect(typeof config.model).toBe("string");
    expect((config.model as string).length).toBeGreaterThan(0);
  });

  it("should call structuredOutput with DigestOutputSchema", async () => {
    const pipeline = new BriefPipelineV1();
    await pipeline.execute(defaultInput);

    const callArgs = mockStructuredOutput.mock.calls[0];
    const schema = callArgs[2];
    // schema is a Zod object
    expect(schema).toBeDefined();
    expect(typeof schema.parse).toBe("function");
  });

  it("should map null publishedAt to undefined in output developments", async () => {
    mockStructuredOutput.mockResolvedValueOnce({
      parsed: makeParsedOutput(),
      raw: {},
    });

    const pipeline = new BriefPipelineV1();
    const result = await pipeline.execute(defaultInput);

    expect(result.developments[0].publishedAt).toBeUndefined();
  });

  it("should map null imageUrl to undefined in output developments", async () => {
    const pipeline = new BriefPipelineV1();
    const result = await pipeline.execute(defaultInput);

    expect(result.developments[0].imageUrl).toBeUndefined();
  });

  it("should map null topics to undefined in output developments", async () => {
    const pipeline = new BriefPipelineV1();
    const result = await pipeline.execute(defaultInput);

    expect(result.developments[0].topics).toBeUndefined();
  });

  it("should map null actionItems to undefined in output developments", async () => {
    const pipeline = new BriefPipelineV1();
    const result = await pipeline.execute(defaultInput);

    expect(result.developments[0].actionItems).toBeUndefined();
  });

  it("should map null outlook to undefined in output developments", async () => {
    const pipeline = new BriefPipelineV1();
    const result = await pipeline.execute(defaultInput);

    expect(result.developments[0].outlook).toBeUndefined();
  });

  it("should map null suggestedFollowUps to undefined in output developments", async () => {
    const pipeline = new BriefPipelineV1();
    const result = await pipeline.execute(defaultInput);

    expect(result.developments[0].suggestedFollowUps).toBeUndefined();
  });

  it("should generate a deterministic digest ID for the same inputs", async () => {
    const pipeline = new BriefPipelineV1();
    const result1 = await pipeline.execute(defaultInput);

    mockStructuredOutput.mockResolvedValueOnce({
      parsed: makeParsedOutput(),
      raw: {},
    });
    const result2 = await pipeline.execute(defaultInput);

    expect(result1.id).toBe(result2.id);
    expect(result1.id).toMatch(/^digest_[a-f0-9]{12}$/);
  });

  it("should generate a different digest ID for different tracker descriptions", async () => {
    const pipeline = new BriefPipelineV1();
    const result1 = await pipeline.execute(defaultInput);

    mockStructuredOutput.mockResolvedValueOnce({
      parsed: makeParsedOutput(),
      raw: {},
    });
    const result2 = await pipeline.execute({
      ...defaultInput,
      trackerDescription: "Something completely different",
    });

    expect(result1.id).not.toBe(result2.id);
  });

  it("should generate deterministic development IDs based on title and sources", async () => {
    const pipeline = new BriefPipelineV1();
    const result = await pipeline.execute(defaultInput);

    const devId = result.developments[0].id;
    expect(devId).toMatch(/^dev_[a-f0-9]{12}$/);
  });

  it("should return the generatedAt timestamp in ISO 8601 format", async () => {
    const pipeline = new BriefPipelineV1();
    const result = await pipeline.execute(defaultInput);
    expect(result.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});
