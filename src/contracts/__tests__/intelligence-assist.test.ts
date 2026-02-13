/**
 * Intelligence Assist Contract Tests
 * Tests for request/response schema validation
 */

import { describe, it, expect } from "@jest/globals";
import {
  IntelligenceAssistRequestSchema,
  IntelligenceAssistResponseSchema,
  type IntelligenceAssistRequest,
  type IntelligenceAssistResponse,
} from "../intelligence-assist";

describe("Intelligence Assist Contracts", () => {
  describe("IntelligenceAssistRequestSchema", () => {
    const validRequest: IntelligenceAssistRequest = {
      developmentId: "dev_123",
      digestId: "digest_456",
      promptKey: "impact",
      query: "What's the competitive impact on our product?",
      tier: "instant",
    };

    it("validates a complete instant tier request", () => {
      const result = IntelligenceAssistRequestSchema.safeParse(validRequest);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(validRequest);
      }
    });

    it("validates a deep tier request", () => {
      const deepRequest = { ...validRequest, tier: "deep" };
      const result = IntelligenceAssistRequestSchema.safeParse(deepRequest);
      expect(result.success).toBe(true);
    });

    it("validates request with conversation history", () => {
      const requestWithHistory = {
        ...validRequest,
        conversationHistory: [
          { role: "user" as const, content: "Previous question" },
          { role: "assistant" as const, content: "Previous answer" },
        ],
      };
      const result = IntelligenceAssistRequestSchema.safeParse(requestWithHistory);
      expect(result.success).toBe(true);
    });

    it("rejects request with empty developmentId", () => {
      const invalidRequest = { ...validRequest, developmentId: "" };
      const result = IntelligenceAssistRequestSchema.safeParse(invalidRequest);
      expect(result.success).toBe(false);
    });

    it("rejects request with empty digestId", () => {
      const invalidRequest = { ...validRequest, digestId: "" };
      const result = IntelligenceAssistRequestSchema.safeParse(invalidRequest);
      expect(result.success).toBe(false);
    });

    it("rejects request with empty promptKey", () => {
      const invalidRequest = { ...validRequest, promptKey: "" };
      const result = IntelligenceAssistRequestSchema.safeParse(invalidRequest);
      expect(result.success).toBe(false);
    });

    it("rejects request with empty query", () => {
      const invalidRequest = { ...validRequest, query: "" };
      const result = IntelligenceAssistRequestSchema.safeParse(invalidRequest);
      expect(result.success).toBe(false);
    });

    it("rejects request with invalid tier", () => {
      const invalidRequest = { ...validRequest, tier: "premium" };
      const result = IntelligenceAssistRequestSchema.safeParse(invalidRequest);
      expect(result.success).toBe(false);
    });

    it("rejects request with missing required fields", () => {
      const { tier, ...incomplete } = validRequest;
      const result = IntelligenceAssistRequestSchema.safeParse(incomplete);
      expect(result.success).toBe(false);
    });

    it("rejects request with unknown fields (strict mode)", () => {
      const requestWithExtra = { ...validRequest, unknownField: "value" };
      const result = IntelligenceAssistRequestSchema.safeParse(requestWithExtra);
      expect(result.success).toBe(false);
    });

    it("rejects conversation history with invalid role", () => {
      const requestWithInvalidHistory = {
        ...validRequest,
        conversationHistory: [{ role: "system", content: "Invalid role" }],
      };
      const result = IntelligenceAssistRequestSchema.safeParse(
        requestWithInvalidHistory
      );
      expect(result.success).toBe(false);
    });

    it("rejects conversation history with empty content", () => {
      const requestWithEmptyContent = {
        ...validRequest,
        conversationHistory: [{ role: "user" as const, content: "" }],
      };
      const result = IntelligenceAssistRequestSchema.safeParse(
        requestWithEmptyContent
      );
      expect(result.success).toBe(false);
    });
  });

  describe("IntelligenceAssistResponseSchema", () => {
    const validInstantResponse: IntelligenceAssistResponse = {
      analysis:
        "MedTech Corp's FDA approval establishes a regulatory precedent that will accelerate review timelines for competing AI diagnostic tools.",
      implications: [
        "Your cardiology AI product will face faster time-to-market pressure from competitors leveraging this precedent.",
        "Consider expediting clinical trial data collection to capitalize on the streamlined approval pathway.",
      ],
      bottomLine:
        "This approval reduces regulatory uncertainty and compresses your competitive window by 6-12 months.",
      creditsUsed: 1,
      creditsRemaining: 299,
    };

    it("validates a complete instant tier response", () => {
      const result = IntelligenceAssistResponseSchema.safeParse(
        validInstantResponse
      );
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(validInstantResponse);
      }
    });

    it("validates response without implications (optional)", () => {
      const { implications, ...responseWithoutImplications } = validInstantResponse;
      const result = IntelligenceAssistResponseSchema.safeParse(
        responseWithoutImplications
      );
      expect(result.success).toBe(true);
    });

    it("validates deep tier response with web sources", () => {
      const deepResponse = {
        ...validInstantResponse,
        webSources: [
          {
            url: "https://techcrunch.com/2025/01/28/fda-approves-cardioai",
            title: "FDA Clears First AI Heart Disease Diagnostic",
            publisher: "TechCrunch",
          },
          {
            url: "https://reuters.com/healthcare/fda-ai-approval-2025",
            title: "MedTech Corp Wins FDA Approval",
          },
        ],
        creditsUsed: 10,
      };
      const result = IntelligenceAssistResponseSchema.safeParse(deepResponse);
      expect(result.success).toBe(true);
    });

    it("validates response with follow-ups", () => {
      const responseWithFollowUps = {
        ...validInstantResponse,
        followUps: [
          {
            question: "How does this compare to EU regulatory requirements?",
            contextAnswerable: false,
          },
          {
            question: "What specific clinical trial requirements were mentioned?",
            contextAnswerable: true,
          },
        ],
      };
      const result = IntelligenceAssistResponseSchema.safeParse(
        responseWithFollowUps
      );
      expect(result.success).toBe(true);
    });

    it("rejects response with empty analysis", () => {
      const invalidResponse = { ...validInstantResponse, analysis: "" };
      const result = IntelligenceAssistResponseSchema.safeParse(invalidResponse);
      expect(result.success).toBe(false);
    });

    it("rejects response with empty bottomLine", () => {
      const invalidResponse = { ...validInstantResponse, bottomLine: "" };
      const result = IntelligenceAssistResponseSchema.safeParse(invalidResponse);
      expect(result.success).toBe(false);
    });

    it("rejects response with empty implications array item", () => {
      const invalidResponse = {
        ...validInstantResponse,
        implications: ["Valid implication", ""],
      };
      const result = IntelligenceAssistResponseSchema.safeParse(invalidResponse);
      expect(result.success).toBe(false);
    });

    it("rejects response with negative creditsUsed", () => {
      const invalidResponse = { ...validInstantResponse, creditsUsed: -1 };
      const result = IntelligenceAssistResponseSchema.safeParse(invalidResponse);
      expect(result.success).toBe(false);
    });

    it("rejects response with negative creditsRemaining", () => {
      const invalidResponse = { ...validInstantResponse, creditsRemaining: -5 };
      const result = IntelligenceAssistResponseSchema.safeParse(invalidResponse);
      expect(result.success).toBe(false);
    });

    it("rejects web source with invalid URL", () => {
      const invalidResponse = {
        ...validInstantResponse,
        webSources: [
          {
            url: "not-a-valid-url",
            title: "Source Title",
          },
        ],
      };
      const result = IntelligenceAssistResponseSchema.safeParse(invalidResponse);
      expect(result.success).toBe(false);
    });

    it("rejects web source with empty title", () => {
      const invalidResponse = {
        ...validInstantResponse,
        webSources: [
          {
            url: "https://example.com",
            title: "",
          },
        ],
      };
      const result = IntelligenceAssistResponseSchema.safeParse(invalidResponse);
      expect(result.success).toBe(false);
    });

    it("rejects follow-up with empty question", () => {
      const invalidResponse = {
        ...validInstantResponse,
        followUps: [
          {
            question: "",
            contextAnswerable: true,
          },
        ],
      };
      const result = IntelligenceAssistResponseSchema.safeParse(invalidResponse);
      expect(result.success).toBe(false);
    });

    it("rejects response with unknown fields (strict mode)", () => {
      const responseWithExtra = {
        ...validInstantResponse,
        unknownField: "value",
      };
      const result = IntelligenceAssistResponseSchema.safeParse(
        responseWithExtra
      );
      expect(result.success).toBe(false);
    });

    it("rejects response missing required fields", () => {
      const { analysis, ...incomplete } = validInstantResponse;
      const result = IntelligenceAssistResponseSchema.safeParse(incomplete);
      expect(result.success).toBe(false);
    });
  });
});
