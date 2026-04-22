import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest } from "next/server";

// Mock env before importing route
jest.mock("@/lib/env", () => ({
  serverEnv: {
    NODE_ENV: "development",
  },
}));

jest.mock("@/lib/logging/logger", () => ({
  createLogger: jest.fn(() => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  })),
}));

jest.mock("@/lib/ai/pipelines/brief/v2/playground/run-stage", () => ({
  runStageDry: jest.fn(),
}));

import { POST } from "../route";
import { runStageDry } from "@/lib/ai/pipelines/brief/v2/playground/run-stage";
import { serverEnv } from "@/lib/env";

const mockRunStageDry = jest.mocked(runStageDry);

const VALID_BODY = {
  stage: "evidence-pack",
  input: {
    trackerDescription: "AI news",
    geographicFocus: "US",
    timeframe: "24h",
  },
};

const MOCK_RESULT = {
  stage: "evidence-pack",
  traceId: "playground-123",
  systemPrompt: "sys",
  userPrompt: "user",
  schemaName: "evidence_pack",
  parsed: { facts: [] },
  raw: {},
  usage: null,
  model: "gpt-4o-mini",
  latencyMs: 100,
};

function makeRequest(body: unknown) {
  return new NextRequest("http://localhost:3000/api/dev/v2/run-stage", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
}

describe("POST /api/dev/v2/run-stage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default: development
    jest.mocked(serverEnv).NODE_ENV = "development";
  });

  describe("production guard", () => {
    it("should return 404 in production", async () => {
      jest.mocked(serverEnv).NODE_ENV = "production";

      const response = await POST(makeRequest(VALID_BODY));

      expect(response.status).toBe(404);
      expect(mockRunStageDry).not.toHaveBeenCalled();
    });
  });

  describe("no auth required", () => {
    it("should succeed without authentication (dev-only tool)", async () => {
      mockRunStageDry.mockResolvedValue(MOCK_RESULT);

      const response = await POST(makeRequest(VALID_BODY));

      expect(response.status).toBe(200);
      expect(mockRunStageDry).toHaveBeenCalled();
    });
  });

  describe("happy path", () => {
    it("should return 200 with success: true and data on valid request", async () => {
      mockRunStageDry.mockResolvedValue(MOCK_RESULT);

      const response = await POST(makeRequest(VALID_BODY));
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toEqual(MOCK_RESULT);
      expect(data.requestId).toBeDefined();
    });

    it("should call runStageDry with stage and input from body", async () => {
      mockRunStageDry.mockResolvedValue(MOCK_RESULT);

      await POST(makeRequest(VALID_BODY));

      expect(mockRunStageDry).toHaveBeenCalledWith(
        VALID_BODY.stage,
        VALID_BODY.input,
        {
          model: undefined,
          systemPrompt: undefined,
          userPrompt: undefined,
          maxOutputTokens: undefined,
        },
      );
    });

    it("should forward model override from body to runStageDry", async () => {
      mockRunStageDry.mockResolvedValue(MOCK_RESULT);

      await POST(makeRequest({ ...VALID_BODY, model: "gpt-4o" }));

      expect(mockRunStageDry).toHaveBeenCalledWith(
        VALID_BODY.stage,
        VALID_BODY.input,
        expect.objectContaining({ model: "gpt-4o" }),
      );
    });

    it("should forward systemPrompt, userPrompt, and maxOutputTokens overrides", async () => {
      mockRunStageDry.mockResolvedValue(MOCK_RESULT);

      await POST(
        makeRequest({
          ...VALID_BODY,
          systemPrompt: "custom sys",
          userPrompt: "custom user",
          maxOutputTokens: 4242,
        }),
      );

      expect(mockRunStageDry).toHaveBeenCalledWith(
        VALID_BODY.stage,
        VALID_BODY.input,
        expect.objectContaining({
          systemPrompt: "custom sys",
          userPrompt: "custom user",
          maxOutputTokens: 4242,
        }),
      );
    });
  });

  describe("input validation", () => {
    it("should return 400 with INVALID_INPUT when stage is missing", async () => {
      const response = await POST(makeRequest({ input: {} }));
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("INVALID_INPUT");
      expect(data.issues).toBeDefined();
    });

    it("should return 400 with INVALID_INPUT for invalid stage value", async () => {
      const response = await POST(
        makeRequest({ stage: "not-a-stage", input: {} }),
      );
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("INVALID_INPUT");
    });

    it("should return 400 when runStageDry throws ZodError (stage input validation)", async () => {
      const { ZodError, z } = await import("zod");
      const zodError = new ZodError([
        {
          code: "invalid_type",
          expected: "string",
          received: "number",
          path: ["trackerDescription"],
          message: "Expected string, received number",
        },
      ]);
      mockRunStageDry.mockRejectedValue(zodError);

      const response = await POST(makeRequest(VALID_BODY));
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("INVALID_INPUT");
    });
  });

  describe("error handling", () => {
    it("should return 500 with INTERNAL_ERROR for generic errors", async () => {
      mockRunStageDry.mockRejectedValue(new Error("Something went wrong"));

      const response = await POST(makeRequest(VALID_BODY));
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.success).toBe(false);
      expect(data.code).toBe("INTERNAL_ERROR");
      expect(data.requestId).toBeDefined();
    });

    it("should return 502 with PROVIDER_ERROR for OpenAI errors", async () => {
      const providerError = new Error("OpenAI rate limit exceeded");
      providerError.name = "APIError";
      mockRunStageDry.mockRejectedValue(providerError);

      const response = await POST(makeRequest(VALID_BODY));
      const data = await response.json();

      expect(response.status).toBe(502);
      expect(data.success).toBe(false);
      expect(data.code).toBe("PROVIDER_ERROR");
    });
  });
});
