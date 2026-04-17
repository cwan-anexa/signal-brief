/**
 * Brief Contract Tests
 * Tests for Signal schema and BriefDeliveryResponse validation
 */

import { describe, it, expect } from "@jest/globals";
import {
  SignalSchema,
  BriefDeliveryResponseSchema,
  SourceSchema,
  ExecutiveSummarySchema,
  type Signal,
  type BriefDeliveryResponse,
  type ExecutiveSummary,
} from "../digest";

describe("Brief Contracts", () => {
  describe("ExecutiveSummarySchema", () => {
    const validSummary: ExecutiveSummary = {
      bottomLine:
        "AI adoption accelerates across enterprise sectors with major regulatory shifts.",
      whyItMatters:
        "This represents a fundamental transformation in how companies approach automation and decision-making, requiring strategic investment in AI infrastructure.",
      actionNeeded:
        "IT and strategy teams should evaluate current AI capabilities and prioritize integration roadmaps.",
      whatToWatch:
        "Monitor upcoming EU AI Act compliance deadlines and potential US regulatory frameworks in Q2 2026.",
    };

    it("validates a complete structured summary with all 4 fields", () => {
      const result = ExecutiveSummarySchema.safeParse(validSummary);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(validSummary);
      }
    });

    it("rejects summary missing bottomLine field", () => {
      const { bottomLine, ...incomplete } = validSummary;
      const result = ExecutiveSummarySchema.safeParse(incomplete);
      expect(result.success).toBe(false);
    });

    it("rejects summary missing whyItMatters field", () => {
      const { whyItMatters, ...incomplete } = validSummary;
      const result = ExecutiveSummarySchema.safeParse(incomplete);
      expect(result.success).toBe(false);
    });

    it("rejects summary missing actionNeeded field", () => {
      const { actionNeeded, ...incomplete } = validSummary;
      const result = ExecutiveSummarySchema.safeParse(incomplete);
      expect(result.success).toBe(false);
    });

    it("rejects summary missing whatToWatch field", () => {
      const { whatToWatch, ...incomplete } = validSummary;
      const result = ExecutiveSummarySchema.safeParse(incomplete);
      expect(result.success).toBe(false);
    });

    it("rejects summary with empty string fields", () => {
      const emptySummary = {
        bottomLine: "",
        whyItMatters: "Valid content",
        actionNeeded: "Valid content",
        whatToWatch: "Valid content",
      };
      const result = ExecutiveSummarySchema.safeParse(emptySummary);
      expect(result.success).toBe(false);
    });
  });

  describe("SourceSchema", () => {
    it("validates a complete source", () => {
      const validSource = {
        url: "https://example.com/article",
        title: "Example Article",
        publisher: "Example Publisher",
      };

      const result = SourceSchema.safeParse(validSource);
      expect(result.success).toBe(true);
    });

    it("requires a valid URL", () => {
      const invalidSource = {
        url: "not-a-url",
        title: "Example Article",
        publisher: "Example Publisher",
      };

      const result = SourceSchema.safeParse(invalidSource);
      expect(result.success).toBe(false);
    });

    it("allows nullable title and publisher", () => {
      const validSource = {
        url: "https://example.com/article",
        title: null,
        publisher: null,
      };

      const result = SourceSchema.safeParse(validSource);
      expect(result.success).toBe(true);
    });
  });

  describe("SignalSchema", () => {
    const validSignal: Signal = {
      id: "dev_abc123",
      title: "Major AI Breakthrough in Healthcare",
      bullets: [
        "AI model achieves 95% accuracy in early cancer detection",
        "FDA approves first AI diagnostic tool for clinical use",
      ],
      fullSummary: [
        "Researchers have developed an AI system that can detect early-stage cancer with unprecedented accuracy.",
        "The FDA has granted approval for the first AI-powered diagnostic tool to be used in clinical settings.",
        "This breakthrough could revolutionize early cancer detection and save thousands of lives annually.",
      ],
      whyItMatters: [
        "Could reduce cancer mortality rates by enabling earlier intervention",
        "Sets precedent for AI adoption in critical healthcare decisions",
        "May accelerate regulatory approval for other AI medical tools",
      ],
      sources: [
        {
          url: "https://techcrunch.com/ai-cancer-detection",
          title: "AI System Achieves Breakthrough in Cancer Detection",
          publisher: "TechCrunch",
        },
        {
          url: "https://reuters.com/healthcare/fda-approval",
          title: "FDA Approves First AI Diagnostic Tool",
          publisher: "Reuters",
        },
      ],
      sourceCount: 2,
      publishedAt: "2026-02-09T10:00:00Z",
      imageUrl: "https://example.com/image.jpg",
      topics: ["AI", "Healthcare", "FDA"],
    };

    it("validates a complete Signal", () => {
      const result = SignalSchema.safeParse(validSignal);
      expect(result.success).toBe(true);
      if (result.success) {
        // importance defaults to "medium" when not provided
        expect(result.data).toEqual({ ...validSignal, importance: "medium" });
      }
    });

    it("requires id, title, bullets, fullSummary, whyItMatters, sources, sourceCount", () => {
      const incomplete = {
        id: "dev_abc123",
        title: "Title",
        // Missing required fields
      };

      const result = SignalSchema.safeParse(incomplete);
      expect(result.success).toBe(false);
    });

    it("validates bullets array (2-4 items)", () => {
      // Too few bullets
      const tooFew = {
        ...validSignal,
        bullets: ["Only one bullet"],
      };
      expect(SignalSchema.safeParse(tooFew).success).toBe(false);

      // Valid range
      const twoItems = { ...validSignal, bullets: ["One", "Two"] };
      expect(SignalSchema.safeParse(twoItems).success).toBe(true);

      const fourItems = {
        ...validSignal,
        bullets: ["One", "Two", "Three", "Four"],
      };
      expect(SignalSchema.safeParse(fourItems).success).toBe(true);

      // Too many bullets
      const tooMany = {
        ...validSignal,
        bullets: ["One", "Two", "Three", "Four", "Five"],
      };
      expect(SignalSchema.safeParse(tooMany).success).toBe(false);
    });

    it("validates fullSummary array (min 3 items)", () => {
      // Too few
      const tooFew = {
        ...validSignal,
        fullSummary: ["One", "Two"],
      };
      expect(SignalSchema.safeParse(tooFew).success).toBe(false);

      // Valid
      const valid = {
        ...validSignal,
        fullSummary: ["One", "Two", "Three"],
      };
      expect(SignalSchema.safeParse(valid).success).toBe(true);
    });

    it("validates whyItMatters array (min 3 items)", () => {
      const tooFew = {
        ...validSignal,
        whyItMatters: ["One", "Two"],
      };
      expect(SignalSchema.safeParse(tooFew).success).toBe(false);

      const valid = {
        ...validSignal,
        whyItMatters: ["One", "Two", "Three"],
      };
      expect(SignalSchema.safeParse(valid).success).toBe(true);
    });

    it("requires at least one source", () => {
      const noSources = {
        ...validSignal,
        sources: [],
        sourceCount: 0,
      };
      expect(SignalSchema.safeParse(noSources).success).toBe(false);
    });

    it("validates sourceCount matches sources array length", () => {
      // This validation happens at the application level, not schema level
      // But we can verify the schema allows the field
      const signal = {
        ...validSignal,
        sources: [validSignal.sources[0]],
        sourceCount: 1,
      };
      expect(SignalSchema.safeParse(signal).success).toBe(true);
    });

    it("allows optional fields (publishedAt, imageUrl, topics)", () => {
      const minimal: Signal = {
        id: "dev_abc123",
        title: "Title",
        bullets: ["One", "Two"],
        fullSummary: ["One", "Two", "Three"],
        whyItMatters: ["One", "Two", "Three"],
        sources: [
          {
            url: "https://example.com",
            title: null,
            publisher: null,
          },
        ],
        sourceCount: 1,
      };

      const result = SignalSchema.safeParse(minimal);
      expect(result.success).toBe(true);
    });

    it("validates publishedAt as ISO datetime", () => {
      const invalidDate = {
        ...validSignal,
        publishedAt: "2026-02-09", // Missing time
      };
      expect(SignalSchema.safeParse(invalidDate).success).toBe(false);

      const validDate = {
        ...validSignal,
        publishedAt: "2026-02-09T10:00:00Z",
      };
      expect(SignalSchema.safeParse(validDate).success).toBe(true);
    });

    it("validates imageUrl as valid URL", () => {
      const invalidUrl = {
        ...validSignal,
        imageUrl: "not-a-url",
      };
      expect(SignalSchema.safeParse(invalidUrl).success).toBe(false);

      const validUrl = {
        ...validSignal,
        imageUrl: "https://example.com/image.jpg",
      };
      expect(SignalSchema.safeParse(validUrl).success).toBe(true);
    });

    it("rejects extra fields (strict mode)", () => {
      const withExtra = {
        ...validSignal,
        extraField: "should not be here",
      };
      const result = SignalSchema.safeParse(withExtra);
      expect(result.success).toBe(false);
    });

    it("validates importance field with valid values", () => {
      const highImportance = {
        ...validSignal,
        importance: "high" as const,
      };
      expect(SignalSchema.safeParse(highImportance).success).toBe(true);

      const mediumImportance = {
        ...validSignal,
        importance: "medium" as const,
      };
      expect(SignalSchema.safeParse(mediumImportance).success).toBe(true);

      const lowImportance = {
        ...validSignal,
        importance: "low" as const,
      };
      expect(SignalSchema.safeParse(lowImportance).success).toBe(true);
    });

    it("rejects invalid importance values", () => {
      const invalidImportance = {
        ...validSignal,
        importance: "critical",
      };
      expect(SignalSchema.safeParse(invalidImportance).success).toBe(false);
    });

    it("allows missing importance field (backwards compatibility)", () => {
      const noImportance = {
        ...validSignal,
        importance: undefined,
      };
      const result = SignalSchema.safeParse(noImportance);
      expect(result.success).toBe(true);
    });

    it("defaults importance to medium when missing", () => {
      const noImportance = {
        id: "dev_abc123",
        title: "Title",
        bullets: ["One", "Two"],
        fullSummary: ["One", "Two", "Three"],
        whyItMatters: ["One", "Two", "Three"],
        sources: [
          {
            url: "https://example.com",
            title: "Article",
            publisher: "Publisher",
          },
        ],
        sourceCount: 1,
      };
      const result = SignalSchema.safeParse(noImportance);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.importance).toBe("medium");
      }
    });

    it("accepts signal with significance field", () => {
      const withSignificance = {
        ...validSignal,
        significance:
          "This breakthrough combines unprecedented accuracy with FDA approval, potentially revolutionizing cancer detection and saving thousands of lives annually.",
      };
      const result = SignalSchema.safeParse(withSignificance);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.significance).toBe(withSignificance.significance);
      }
    });

    it("accepts signal with actionHint field", () => {
      const withActionHint = {
        ...validSignal,
        actionHint:
          "Healthcare IT teams should evaluate integration capabilities for AI diagnostic tools in existing clinical workflows.",
      };
      const result = SignalSchema.safeParse(withActionHint);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.actionHint).toBe(withActionHint.actionHint);
      }
    });

    it("accepts signal with both significance and actionHint", () => {
      const withBoth = {
        ...validSignal,
        significance:
          "This breakthrough combines unprecedented accuracy with FDA approval, potentially revolutionizing cancer detection and saving thousands of lives annually.",
        actionHint:
          "Healthcare IT teams should evaluate integration capabilities for AI diagnostic tools in existing clinical workflows.",
      };
      const result = SignalSchema.safeParse(withBoth);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.significance).toBe(withBoth.significance);
        expect(result.data.actionHint).toBe(withBoth.actionHint);
      }
    });

    it("accepts signal without significance/actionHint (backwards compatibility)", () => {
      const withoutNew = {
        ...validSignal,
        significance: undefined,
        actionHint: undefined,
      };
      const result = SignalSchema.safeParse(withoutNew);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.significance).toBeUndefined();
        expect(result.data.actionHint).toBeUndefined();
      }
    });

    it("rejects significance with empty string", () => {
      const emptySignificance = {
        ...validSignal,
        significance: "",
      };
      const result = SignalSchema.safeParse(emptySignificance);
      expect(result.success).toBe(false);
    });

    it("rejects actionHint with empty string", () => {
      const emptyActionHint = {
        ...validSignal,
        actionHint: "",
      };
      const result = SignalSchema.safeParse(emptyActionHint);
      expect(result.success).toBe(false);
    });
  });

  describe("BriefDeliveryResponseSchema", () => {
    const validSignal: Signal = {
      id: "dev_abc123",
      title: "AI Breakthrough",
      bullets: ["First bullet", "Second bullet"],
      fullSummary: ["Summary one", "Summary two", "Summary three"],
      whyItMatters: ["Reason one", "Reason two", "Reason three"],
      sources: [
        {
          url: "https://example.com",
          title: "Article",
          publisher: "Publisher",
        },
      ],
      sourceCount: 1,
    };

    const validBriefDelivery: BriefDeliveryResponse = {
      id: "digest_123",
      signals: [validSignal],
      generatedAt: "2026-02-09T10:00:00Z",
      topics: ["AI", "Tech"],
      locale: { country: "US" },
      geographicFocus: "US",
      timeframe: "today",
      summary: "Today's top AI developments",
    };

    it("validates a complete BriefDeliveryResponse", () => {
      const result = BriefDeliveryResponseSchema.safeParse(validBriefDelivery);
      expect(result.success).toBe(true);
      if (result.success) {
        // importance defaults to "medium" when not provided in signals
        const expectedBriefDelivery = {
          ...validBriefDelivery,
          signals: validBriefDelivery.signals.map((signal) => ({
            ...signal,
            importance: "medium",
          })),
        };
        expect(result.data).toEqual(expectedBriefDelivery);
      }
    });

    it("requires at least one signal", () => {
      const noSignals = {
        ...validBriefDelivery,
        signals: [],
      };
      expect(BriefDeliveryResponseSchema.safeParse(noSignals).success).toBe(
        false,
      );
    });

    it("validates multiple signals", () => {
      const multipleSignals = {
        ...validBriefDelivery,
        signals: [
          validSignal,
          { ...validSignal, id: "dev_xyz789", title: "Second Signal" },
        ],
      };
      expect(
        BriefDeliveryResponseSchema.safeParse(multipleSignals).success,
      ).toBe(true);
    });

    it("validates geographicFocus string", () => {
      const validFocuses = ["US", "GB", "GLOBAL"];

      validFocuses.forEach((geographicFocus) => {
        const briefDelivery = { ...validBriefDelivery, geographicFocus };
        expect(
          BriefDeliveryResponseSchema.safeParse(briefDelivery).success,
        ).toBe(true);
      });

      // Empty string should fail (min 1 char)
      const emptyFocus = { ...validBriefDelivery, geographicFocus: "" };
      expect(BriefDeliveryResponseSchema.safeParse(emptyFocus).success).toBe(
        false,
      );
    });

    it("validates timeframe enum", () => {
      const validTimeframes = ["today", "24h", "7d"] as const;

      validTimeframes.forEach((timeframe) => {
        const briefDelivery = { ...validBriefDelivery, timeframe };
        expect(
          BriefDeliveryResponseSchema.safeParse(briefDelivery).success,
        ).toBe(true);
      });

      const invalidTimeframe = {
        ...validBriefDelivery,
        timeframe: "yesterday",
      };
      expect(
        BriefDeliveryResponseSchema.safeParse(invalidTimeframe).success,
      ).toBe(false);
    });

    it("allows optional summary field", () => {
      const noSummary = {
        ...validBriefDelivery,
        summary: undefined,
      };
      expect(BriefDeliveryResponseSchema.safeParse(noSummary).success).toBe(
        true,
      );
    });

    it("accepts structured summary object", () => {
      const structuredSummary: ExecutiveSummary = {
        bottomLine:
          "AI adoption accelerates across enterprise sectors with major regulatory shifts.",
        whyItMatters:
          "This represents a fundamental transformation in how companies approach automation and decision-making.",
        actionNeeded:
          "IT and strategy teams should evaluate current AI capabilities and prioritize integration roadmaps.",
        whatToWatch:
          "Monitor upcoming EU AI Act compliance deadlines and potential US regulatory frameworks in Q2 2026.",
      };
      const briefDeliveryWithStructuredSummary = {
        ...validBriefDelivery,
        summary: structuredSummary,
      };
      const result = BriefDeliveryResponseSchema.safeParse(
        briefDeliveryWithStructuredSummary,
      );
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.summary).toEqual(structuredSummary);
      }
    });

    it("accepts legacy string summary (backwards compatibility)", () => {
      const briefDeliveryWithStringSummary = {
        ...validBriefDelivery,
        summary:
          "Today's top AI developments include major breakthroughs in healthcare and regulatory updates.",
      };
      const result = BriefDeliveryResponseSchema.safeParse(
        briefDeliveryWithStringSummary,
      );
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.summary).toBe(
          briefDeliveryWithStringSummary.summary,
        );
      }
    });

    it("rejects invalid summary object (missing fields)", () => {
      const incompleteSummary = {
        bottomLine: "AI adoption accelerates",
        whyItMatters: "This is important",
        // Missing actionNeeded and whatToWatch
      };
      const briefDeliveryWithIncompleteSummary = {
        ...validBriefDelivery,
        summary: incompleteSummary,
      };
      const result = BriefDeliveryResponseSchema.safeParse(
        briefDeliveryWithIncompleteSummary,
      );
      expect(result.success).toBe(false);
    });

    it("rejects extra fields (strict mode)", () => {
      const withExtra = {
        ...validBriefDelivery,
        extraField: "not allowed",
      };
      expect(BriefDeliveryResponseSchema.safeParse(withExtra).success).toBe(
        false,
      );
    });
  });
});
