/**
 * Brief Detail Fields Tests
 * Tests for new optional fields added in Phase 2 (WS1)
 * Validates actionItems, outlook, suggestedFollowUps, and freeFormExample
 */

import { describe, it, expect } from "@jest/globals";
import { SignalSchema, type Signal } from "../digest";

describe("Brief Detail Fields - Phase 2", () => {
  // Base valid signal without new fields (legacy compatibility)
  const baseValidSignal: Signal = {
    id: "dev_123",
    title: "FDA Approves First AI Diagnostic Tool",
    bullets: [
      "FDA granted 510(k) clearance to CardioAI on Jan 28, 2025",
      "First AI diagnostic tool cleared for clinical cardiology use",
    ],
    fullSummary: [
      "The FDA granted 510(k) clearance to CardioAI with 94% accuracy",
      "MedTech Corp plans deployment in 200 US hospitals by Q3 2025",
      "The approval follows a 3-year review process",
    ],
    whyItMatters: [
      "Sets regulatory precedent for AI diagnostics in healthcare",
      "MedTech Corp gains first-mover advantage in $2.3B market",
      "Competing firms face pressure to expedite FDA submissions",
    ],
    sources: [
      {
        url: "https://example.com/article1",
        title: "FDA Approves CardioAI",
        publisher: "TechCrunch",
      },
    ],
    sourceCount: 1,
    importance: "high",
    significance:
      "FDA cleared the first AI diagnostic tool for heart disease, marking a regulatory milestone that could accelerate approvals for similar AI healthcare applications.",
    actionHint:
      "Product teams should evaluate how this regulatory precedent affects our AI diagnostic roadmap.",
  };

  describe("actionItems field", () => {
    it("validates signal with valid actionItems (2 items)", () => {
      const signal: Signal = {
        ...baseValidSignal,
        actionItems: [
          "Engineering: Review API integration requirements for CardioAI compatibility",
          "Product: Evaluate competitive positioning against CardioAI features",
        ],
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.actionItems).toHaveLength(2);
      }
    });

    it("validates signal with maximum actionItems (4 items)", () => {
      const signal: Signal = {
        ...baseValidSignal,
        actionItems: [
          "Engineering: Review API changes",
          "Product: Evaluate positioning",
          "Legal: Assess compliance",
          "Marketing: Update messaging",
        ],
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.actionItems).toHaveLength(4);
      }
    });

    it("rejects actionItems with empty string", () => {
      const signal: Signal = {
        ...baseValidSignal,
        actionItems: [
          "Engineering: Review API changes",
          "", // Empty string not allowed
        ],
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(false);
    });

    it("rejects actionItems exceeding maximum (5 items)", () => {
      const signal: Signal = {
        ...baseValidSignal,
        actionItems: [
          "Item 1",
          "Item 2",
          "Item 3",
          "Item 4",
          "Item 5", // 5th item exceeds max of 4
        ],
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(false);
    });

    it("rejects empty actionItems array", () => {
      const signal: Signal = {
        ...baseValidSignal,
        actionItems: [], // Empty array not allowed
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(false);
    });
  });

  describe("outlook field", () => {
    it("validates signal with valid outlook (2 items)", () => {
      const signal: Signal = {
        ...baseValidSignal,
        outlook: [
          "FDA expected to release final guidance on AI diagnostics by Q2 2025",
          "Three major competitors likely to accelerate FDA submissions",
        ],
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.outlook).toHaveLength(2);
      }
    });

    it("validates signal with maximum outlook (3 items)", () => {
      const signal: Signal = {
        ...baseValidSignal,
        outlook: [
          "FDA guidance expected Q2 2025",
          "Competitors accelerating submissions",
          "Medicare reimbursement rates under review",
        ],
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.outlook).toHaveLength(3);
      }
    });

    it("rejects outlook with empty string", () => {
      const signal: Signal = {
        ...baseValidSignal,
        outlook: [
          "FDA guidance expected Q2 2025",
          "", // Empty string not allowed
        ],
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(false);
    });

    it("rejects outlook exceeding maximum (4 items)", () => {
      const signal: Signal = {
        ...baseValidSignal,
        outlook: [
          "Item 1",
          "Item 2",
          "Item 3",
          "Item 4", // 4th item exceeds max of 3
        ],
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(false);
    });

    it("rejects empty outlook array", () => {
      const signal: Signal = {
        ...baseValidSignal,
        outlook: [], // Empty array not allowed
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(false);
    });
  });

  describe("suggestedFollowUps field", () => {
    it("validates signal with valid suggestedFollowUps (2 items)", () => {
      const signal: Signal = {
        ...baseValidSignal,
        suggestedFollowUps: [
          {
            label: "Which hospitals are partnering for deployment?",
            promptKey: "deployment_hospitals",
            contextAnswerable: true,
          },
          {
            label: "What are the market share implications?",
            promptKey: "market_share_impact",
            contextAnswerable: false,
          },
        ],
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.suggestedFollowUps).toHaveLength(2);
      }
    });

    it("validates signal with maximum suggestedFollowUps (3 items)", () => {
      const signal: Signal = {
        ...baseValidSignal,
        suggestedFollowUps: [
          {
            label: "Question 1",
            promptKey: "key1",
            contextAnswerable: true,
          },
          {
            label: "Question 2",
            promptKey: "key2",
            contextAnswerable: false,
          },
          {
            label: "Question 3",
            promptKey: "key3",
            contextAnswerable: true,
          },
        ],
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.suggestedFollowUps).toHaveLength(3);
      }
    });

    it("rejects suggestedFollowUps missing label", () => {
      const signal: Signal = {
        ...baseValidSignal,
        suggestedFollowUps: [
          {
            label: "",
            promptKey: "key1",
            contextAnswerable: true,
          },
        ],
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(false);
    });

    it("rejects suggestedFollowUps missing promptKey", () => {
      const signal: Signal = {
        ...baseValidSignal,
        suggestedFollowUps: [
          {
            label: "Question",
            promptKey: "",
            contextAnswerable: true,
          },
        ],
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(false);
    });

    it("rejects suggestedFollowUps missing contextAnswerable", () => {
      const signal: Signal = {
        ...baseValidSignal,
        suggestedFollowUps: [
          {
            label: "Question",
            promptKey: "key1",
          } as any, // Missing contextAnswerable
        ],
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(false);
    });

    it("rejects suggestedFollowUps exceeding maximum (4 items)", () => {
      const signal: Signal = {
        ...baseValidSignal,
        suggestedFollowUps: [
          { label: "Q1", promptKey: "k1", contextAnswerable: true },
          { label: "Q2", promptKey: "k2", contextAnswerable: true },
          { label: "Q3", promptKey: "k3", contextAnswerable: true },
          { label: "Q4", promptKey: "k4", contextAnswerable: true }, // 4th item exceeds max of 3
        ],
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(false);
    });
  });

  describe("freeFormExample field", () => {
    it("validates signal with valid freeFormExample", () => {
      const signal: Signal = {
        ...baseValidSignal,
        freeFormExample: "How does this affect mid-cap healthcare companies?",
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.freeFormExample).toBe(
          "How does this affect mid-cap healthcare companies?",
        );
      }
    });

    it("validates signal with empty string freeFormExample", () => {
      // Empty string is allowed (optional field)
      const signal: Signal = {
        ...baseValidSignal,
        freeFormExample: "",
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(true);
    });
  });

  describe("Legacy compatibility", () => {
    it("validates signal without any new fields (backward compatibility)", () => {
      // This tests that existing signals without the new fields still pass validation
      const result = SignalSchema.safeParse(baseValidSignal);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.actionItems).toBeUndefined();
        expect(result.data.outlook).toBeUndefined();
        expect(result.data.suggestedFollowUps).toBeUndefined();
        expect(result.data.freeFormExample).toBeUndefined();
      }
    });

    it("validates signal with all new fields populated", () => {
      const signal: Signal = {
        ...baseValidSignal,
        actionItems: [
          "Engineering: Review integration requirements",
          "Product: Evaluate competitive positioning",
        ],
        outlook: [
          "FDA guidance expected Q2 2025",
          "Competitors accelerating submissions",
        ],
        suggestedFollowUps: [
          {
            label: "Which hospitals are partnering?",
            promptKey: "deployment_hospitals",
            contextAnswerable: true,
          },
          {
            label: "What are market implications?",
            promptKey: "market_impact",
            contextAnswerable: false,
          },
        ],
        freeFormExample: "How does this affect our Q3 product roadmap?",
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.actionItems).toHaveLength(2);
        expect(result.data.outlook).toHaveLength(2);
        expect(result.data.suggestedFollowUps).toHaveLength(2);
        expect(result.data.freeFormExample).toBe(
          "How does this affect our Q3 product roadmap?",
        );
      }
    });

    it("validates signal with only some new fields populated", () => {
      const signal: Signal = {
        ...baseValidSignal,
        actionItems: ["Engineering: Review changes"],
        // outlook, suggestedFollowUps, freeFormExample omitted
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.actionItems).toHaveLength(1);
        expect(result.data.outlook).toBeUndefined();
        expect(result.data.suggestedFollowUps).toBeUndefined();
        expect(result.data.freeFormExample).toBeUndefined();
      }
    });
  });

  describe("Strict mode validation", () => {
    it("rejects signal with unknown fields", () => {
      const signal: any = {
        ...baseValidSignal,
        unknownField: "This should be rejected",
      };

      const result = SignalSchema.safeParse(signal);
      expect(result.success).toBe(false);
    });
  });
});
