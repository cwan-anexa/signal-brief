/**
 * Unit tests for runStageDry.
 *
 * Mocks structuredOutput to avoid real OpenAI calls.
 * Verifies that each stage:
 *   - validates input via PlaygroundStageInputSchemas
 *   - builds system + user prompts via the prompt builder functions
 *   - passes the correct schemaName to structuredOutput
 *   - sets process.env.PIPELINE_TRACE = "1" during the call
 *   - restores process.env.PIPELINE_TRACE to its prior value after
 *   - returns a well-shaped PlaygroundResult
 */

// ============================================================================
// Mocks — hoisted before imports
// ============================================================================

jest.mock("@/lib/ai/provider/openai-responses", () => ({
  structuredOutput: jest.fn(),
}));

jest.mock("@/lib/logging/logger");

// ============================================================================
// Imports — after mocks
// ============================================================================

import { structuredOutput } from "@/lib/ai/provider/openai-responses";
import { runStageDry } from "../run-stage";
import type { PlaygroundResult } from "../run-stage";
import { PLAYGROUND_MODEL } from "../stage-configs";
import {
  EVIDENCE_PACK_OUTPUT_FIXTURE,
  DEVELOPMENTS_CORE_OUTPUT_FIXTURE,
  BRIEF_OUTPUT_FIXTURE,
  USER_CONTEXT_SAMPLE,
  DEVELOPMENT_DETAIL_INPUT_FIXTURE,
  QA_RESPONSE_INPUT_FIXTURE,
} from "../../__tests__/fixtures/index";

// ============================================================================
// Helpers
// ============================================================================

const mockStructuredOutput = jest.mocked(structuredOutput);

/** Canned OpenAI Responses API raw payload — shape used across all stages in tests. */
function makeMockRaw(parsedPayload: unknown) {
  return {
    usage: {
      input_tokens: 100,
      output_tokens: 50,
      total_tokens: 150,
    },
    model: "gpt-4o-mini",
    output_parsed: parsedPayload,
  };
}

/**
 * Wire structuredOutput mock to:
 * 1. Capture process.env.PIPELINE_TRACE at call time.
 * 2. Return canned { parsed, raw }.
 */
function wireStructuredOutput(
  parsedPayload: unknown,
  envCapture: { value?: string },
) {
  mockStructuredOutput.mockImplementation(async () => {
    envCapture.value = process.env.PIPELINE_TRACE;
    return { parsed: parsedPayload, raw: makeMockRaw(parsedPayload) };
  });
}

// ============================================================================
// Setup
// ============================================================================

beforeEach(() => {
  jest.clearAllMocks();
  // Ensure PIPELINE_TRACE is unset at the start of each test
  delete process.env.PIPELINE_TRACE;
});

afterEach(() => {
  delete process.env.PIPELINE_TRACE;
});

// ============================================================================
// Tests
// ============================================================================

describe("runStageDry", () => {
  describe("evidence-pack", () => {
    const validInput = {
      trackerDescription: "AI regulation developments",
      geographicFocus: "Global",
      timeframe: "24h",
      maxSources: 10,
      maxFacts: 50,
    };

    it("should call structuredOutput with schemaName 'evidence_pack'", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(EVIDENCE_PACK_OUTPUT_FIXTURE, envCapture);

      await runStageDry("evidence-pack", validInput);

      expect(mockStructuredOutput).toHaveBeenCalledTimes(1);
      const [, , , schemaName] = mockStructuredOutput.mock.calls[0];
      expect(schemaName).toBe("evidence_pack");
    });

    it("should set PIPELINE_TRACE='1' during structuredOutput call", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(EVIDENCE_PACK_OUTPUT_FIXTURE, envCapture);

      await runStageDry("evidence-pack", validInput);

      expect(envCapture.value).toBe("1");
    });

    it("should restore PIPELINE_TRACE to undefined after call", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(EVIDENCE_PACK_OUTPUT_FIXTURE, envCapture);

      await runStageDry("evidence-pack", validInput);

      expect(process.env.PIPELINE_TRACE).toBeUndefined();
    });

    it("should restore PIPELINE_TRACE to prior value when it was set before call", async () => {
      process.env.PIPELINE_TRACE = "0";
      const envCapture: { value?: string } = {};
      wireStructuredOutput(EVIDENCE_PACK_OUTPUT_FIXTURE, envCapture);

      await runStageDry("evidence-pack", validInput);

      expect(process.env.PIPELINE_TRACE).toBe("0");
    });

    it("should return a well-shaped PlaygroundResult", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(EVIDENCE_PACK_OUTPUT_FIXTURE, envCapture);

      const result = await runStageDry("evidence-pack", validInput);

      expect(result.stage).toBe("evidence-pack");
      expect(result.traceId).toMatch(/^playground-\d+$/);
      expect(typeof result.systemPrompt).toBe("string");
      expect(result.systemPrompt.length).toBeGreaterThan(0);
      expect(typeof result.userPrompt).toBe("string");
      expect(result.userPrompt.length).toBeGreaterThan(0);
      expect(result.schemaName).toBe("evidence_pack");
      expect(result.parsed).toEqual(EVIDENCE_PACK_OUTPUT_FIXTURE);
      expect(result.usage).toEqual({
        inputTokens: 100,
        outputTokens: 50,
        totalTokens: 150,
      });
      expect(typeof result.latencyMs).toBe("number");
      expect(result.latencyMs).toBeGreaterThanOrEqual(0);
    });

    it("should include traceId in the config passed to structuredOutput", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(EVIDENCE_PACK_OUTPUT_FIXTURE, envCapture);

      await runStageDry("evidence-pack", validInput);

      const [, config] = mockStructuredOutput.mock.calls[0];
      expect((config as { traceId?: string }).traceId).toMatch(
        /^playground-\d+$/,
      );
    });

    it("should throw ZodError on invalid input", async () => {
      await expect(
        runStageDry("evidence-pack", { trackerDescription: 123 }),
      ).rejects.toThrow();
      expect(mockStructuredOutput).not.toHaveBeenCalled();
    });

    describe("override options", () => {
      it("should send systemPrompt + userPrompt verbatim when both supplied", async () => {
        const envCapture: { value?: string } = {};
        wireStructuredOutput(EVIDENCE_PACK_OUTPUT_FIXTURE, envCapture);

        await runStageDry("evidence-pack", validInput, {
          systemPrompt: "OVERRIDE_SYS",
          userPrompt: "OVERRIDE_USER",
        });

        const [messages] = mockStructuredOutput.mock.calls[0] as [
          Array<{ role: string; content: unknown }>,
        ];
        expect(messages[0].content).toBe("OVERRIDE_SYS");
        const userContent = messages[1].content as Array<{ text: string }>;
        expect(userContent[0].text).toBe("OVERRIDE_USER");
      });

      it("should skip input validation when both prompt overrides are supplied", async () => {
        const envCapture: { value?: string } = {};
        wireStructuredOutput(EVIDENCE_PACK_OUTPUT_FIXTURE, envCapture);

        await runStageDry(
          "evidence-pack",
          { trackerDescription: 123 }, // would normally throw ZodError
          { systemPrompt: "S", userPrompt: "U" },
        );

        expect(mockStructuredOutput).toHaveBeenCalledTimes(1);
      });

      it("should pass model override into config", async () => {
        const envCapture: { value?: string } = {};
        wireStructuredOutput(EVIDENCE_PACK_OUTPUT_FIXTURE, envCapture);

        const result = await runStageDry("evidence-pack", validInput, {
          model: "gpt-4o",
        });

        expect(result.model).toBe("gpt-4o");
        const [, config] = mockStructuredOutput.mock.calls[0] as [
          unknown,
          { model: string },
        ];
        expect(config.model).toBe("gpt-4o");
      });

      it("should pass maxOutputTokens override into config", async () => {
        const envCapture: { value?: string } = {};
        wireStructuredOutput(EVIDENCE_PACK_OUTPUT_FIXTURE, envCapture);

        await runStageDry("evidence-pack", validInput, {
          maxOutputTokens: 1234,
        });

        const [, config] = mockStructuredOutput.mock.calls[0] as [
          unknown,
          { maxOutputTokens: number },
        ];
        expect(config.maxOutputTokens).toBe(1234);
      });
    });
  });

  describe("developments-core", () => {
    const validInput = { evidence: EVIDENCE_PACK_OUTPUT_FIXTURE };

    it("should call structuredOutput with schemaName 'developments_core'", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(DEVELOPMENTS_CORE_OUTPUT_FIXTURE, envCapture);

      await runStageDry("developments-core", validInput);

      const [, , , schemaName] = mockStructuredOutput.mock.calls[0];
      expect(schemaName).toBe("developments_core");
    });

    it("should set PIPELINE_TRACE='1' during call and restore after", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(DEVELOPMENTS_CORE_OUTPUT_FIXTURE, envCapture);

      await runStageDry("developments-core", validInput);

      expect(envCapture.value).toBe("1");
      expect(process.env.PIPELINE_TRACE).toBeUndefined();
    });

    it("should return correct stage and schemaName in result", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(DEVELOPMENTS_CORE_OUTPUT_FIXTURE, envCapture);

      const result = await runStageDry("developments-core", validInput);

      assertBaseResultShape(result, "developments-core", "developments_core");
    });
  });

  describe("brief-output", () => {
    const validInput = {
      developments: DEVELOPMENTS_CORE_OUTPUT_FIXTURE,
      topFacts: EVIDENCE_PACK_OUTPUT_FIXTURE.facts,
      userContext: USER_CONTEXT_SAMPLE,
    };

    it("should call structuredOutput with schemaName 'brief_output'", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(BRIEF_OUTPUT_FIXTURE, envCapture);

      await runStageDry("brief-output", validInput);

      const [, , , schemaName] = mockStructuredOutput.mock.calls[0];
      expect(schemaName).toBe("brief_output");
    });

    it("should set PIPELINE_TRACE='1' during call and restore after", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(BRIEF_OUTPUT_FIXTURE, envCapture);

      await runStageDry("brief-output", validInput);

      expect(envCapture.value).toBe("1");
      expect(process.env.PIPELINE_TRACE).toBeUndefined();
    });

    it("should return correct stage and schemaName in result", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(BRIEF_OUTPUT_FIXTURE, envCapture);

      const result = await runStageDry("brief-output", validInput);

      assertBaseResultShape(result, "brief-output", "brief_output");
    });

    it("should work without optional userContext", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(BRIEF_OUTPUT_FIXTURE, envCapture);

      const inputWithoutContext = {
        developments: DEVELOPMENTS_CORE_OUTPUT_FIXTURE,
        topFacts: EVIDENCE_PACK_OUTPUT_FIXTURE.facts,
      };

      await expect(
        runStageDry("brief-output", inputWithoutContext),
      ).resolves.toBeDefined();
    });
  });

  describe("development-detail", () => {
    it("should call structuredOutput with schemaName 'development_detail'", async () => {
      const parsedPayload = {
        developmentId: "dev-regulation",
        actionItems: ["Engineering: Review API changes", "Legal: Assess fines"],
        outlook: ["Regulatory expansion likely in Q3"],
        suggestedFollowUps: [
          {
            label: "What are the specific penalties?",
            promptKey: "eu-ai-penalties",
            contextAnswerable: true,
          },
          {
            label: "Which jurisdictions are affected?",
            promptKey: "eu-ai-scope",
            contextAnswerable: false,
          },
        ],
        freeFormExample: "What exemptions exist for small enterprises?",
      };
      const envCapture: { value?: string } = {};
      wireStructuredOutput(parsedPayload, envCapture);

      await runStageDry("development-detail", DEVELOPMENT_DETAIL_INPUT_FIXTURE);

      const [, , , schemaName] = mockStructuredOutput.mock.calls[0];
      expect(schemaName).toBe("development_detail");
    });

    it("should set PIPELINE_TRACE='1' during call and restore after", async () => {
      const parsedPayload = {
        developmentId: "dev-regulation",
        actionItems: ["Engineering: Review API changes", "Legal: Assess fines"],
        outlook: ["Regulatory expansion likely in Q3"],
        suggestedFollowUps: [
          {
            label: "What are the specific penalties?",
            promptKey: "eu-ai-penalties",
            contextAnswerable: true,
          },
          {
            label: "Which jurisdictions are affected?",
            promptKey: "eu-ai-scope",
            contextAnswerable: false,
          },
        ],
        freeFormExample: "What exemptions exist for small enterprises?",
      };
      const envCapture: { value?: string } = {};
      wireStructuredOutput(parsedPayload, envCapture);

      await runStageDry("development-detail", DEVELOPMENT_DETAIL_INPUT_FIXTURE);

      expect(envCapture.value).toBe("1");
      expect(process.env.PIPELINE_TRACE).toBeUndefined();
    });

    it("should return correct stage and schemaName in result", async () => {
      const parsedPayload = {
        developmentId: "dev-regulation",
        actionItems: ["Engineering: Review API changes", "Legal: Assess fines"],
        outlook: ["Regulatory expansion likely in Q3"],
        suggestedFollowUps: [
          {
            label: "What are the specific penalties?",
            promptKey: "eu-ai-penalties",
            contextAnswerable: true,
          },
          {
            label: "Which jurisdictions are affected?",
            promptKey: "eu-ai-scope",
            contextAnswerable: false,
          },
        ],
        freeFormExample: "What exemptions exist for small enterprises?",
      };
      const envCapture: { value?: string } = {};
      wireStructuredOutput(parsedPayload, envCapture);

      const result = await runStageDry(
        "development-detail",
        DEVELOPMENT_DETAIL_INPUT_FIXTURE,
      );

      assertBaseResultShape(result, "development-detail", "development_detail");
    });
  });

  describe("qa-response", () => {
    const parsedPayload = {
      analysis:
        "The EU AI Act imposes fines up to 7% of global annual revenue.",
      implications: ["Companies must invest in compliance tooling"],
      bottomLine:
        "Non-compliance with EU AI Act risks fines up to 7% of global revenue.",
      usedFactIds: ["f-2"],
      needsWeb: false,
      suggestedWebQueries: null,
      followUps: [
        {
          question: "What is the enforcement timeline?",
          contextAnswerable: true,
        },
        {
          question: "Are there exemptions for startups?",
          contextAnswerable: false,
        },
      ],
    };

    it("should call structuredOutput with schemaName 'qa_response'", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(parsedPayload, envCapture);

      await runStageDry("qa-response", QA_RESPONSE_INPUT_FIXTURE);

      const [, , , schemaName] = mockStructuredOutput.mock.calls[0];
      expect(schemaName).toBe("qa_response");
    });

    it("should set PIPELINE_TRACE='1' during call and restore after", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(parsedPayload, envCapture);

      await runStageDry("qa-response", QA_RESPONSE_INPUT_FIXTURE);

      expect(envCapture.value).toBe("1");
      expect(process.env.PIPELINE_TRACE).toBeUndefined();
    });

    it("should return correct stage and schemaName in result", async () => {
      const envCapture: { value?: string } = {};
      wireStructuredOutput(parsedPayload, envCapture);

      const result = await runStageDry(
        "qa-response",
        QA_RESPONSE_INPUT_FIXTURE,
      );

      assertBaseResultShape(result, "qa-response", "qa_response");
    });
  });

  describe("PIPELINE_TRACE restoration on error", () => {
    it("should restore PIPELINE_TRACE even when structuredOutput throws", async () => {
      delete process.env.PIPELINE_TRACE;
      mockStructuredOutput.mockRejectedValueOnce(new Error("OpenAI error"));

      const validInput = {
        trackerDescription: "AI regulation",
        geographicFocus: "Global",
        timeframe: "24h",
      };

      await expect(runStageDry("evidence-pack", validInput)).rejects.toThrow(
        "OpenAI error",
      );

      expect(process.env.PIPELINE_TRACE).toBeUndefined();
    });
  });

  describe("usage extraction", () => {
    it("should return null usage when raw response has no usage field", async () => {
      mockStructuredOutput.mockResolvedValueOnce({
        parsed: EVIDENCE_PACK_OUTPUT_FIXTURE,
        raw: { model: "gpt-4o-mini" }, // no usage field
      });

      const result = await runStageDry("evidence-pack", {
        trackerDescription: "AI regulation",
        geographicFocus: "Global",
        timeframe: "24h",
      });

      expect(result.usage).toBeNull();
    });

    it("should extract usage tokens from raw response", async () => {
      mockStructuredOutput.mockResolvedValueOnce({
        parsed: EVIDENCE_PACK_OUTPUT_FIXTURE,
        raw: {
          model: "gpt-4o-mini",
          usage: { input_tokens: 200, output_tokens: 80, total_tokens: 280 },
        },
      });

      const result = await runStageDry("evidence-pack", {
        trackerDescription: "AI regulation",
        geographicFocus: "Global",
        timeframe: "24h",
      });

      expect(result.usage).toEqual({
        inputTokens: 200,
        outputTokens: 80,
        totalTokens: 280,
      });
    });
  });
});

// ============================================================================
// Assertion helpers
// ============================================================================

function assertBaseResultShape(
  result: PlaygroundResult,
  expectedStage: PlaygroundResult["stage"],
  expectedSchemaName: string,
) {
  expect(result.stage).toBe(expectedStage);
  expect(result.schemaName).toBe(expectedSchemaName);
  expect(result.traceId).toMatch(/^playground-\d+$/);
  expect(typeof result.systemPrompt).toBe("string");
  expect(result.systemPrompt.length).toBeGreaterThan(0);
  expect(typeof result.userPrompt).toBe("string");
  expect(result.userPrompt.length).toBeGreaterThan(0);
  expect(typeof result.latencyMs).toBe("number");
  expect(result.latencyMs).toBeGreaterThanOrEqual(0);
  expect(result.model).toBe(PLAYGROUND_MODEL);
}
