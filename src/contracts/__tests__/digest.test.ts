/**
 * Digest Contract Tests
 * Tests for KeyDevelopment schema and DigestResponse validation
 */

import { describe, it, expect } from "@jest/globals";
import {
  KeyDevelopmentSchema,
  DigestResponseSchema,
  SourceSchema,
  type KeyDevelopment,
  type DigestResponse,
} from "../digest";

describe("Digest Contracts", () => {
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

  describe("KeyDevelopmentSchema", () => {
    const validDevelopment: KeyDevelopment = {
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

    it("validates a complete KeyDevelopment", () => {
      const result = KeyDevelopmentSchema.safeParse(validDevelopment);
      expect(result.success).toBe(true);
      if (result.success) {
        // importance defaults to "medium" when not provided
        expect(result.data).toEqual({ ...validDevelopment, importance: "medium" });
      }
    });

    it("requires id, title, bullets, fullSummary, whyItMatters, sources, sourceCount", () => {
      const incomplete = {
        id: "dev_abc123",
        title: "Title",
        // Missing required fields
      };

      const result = KeyDevelopmentSchema.safeParse(incomplete);
      expect(result.success).toBe(false);
    });

    it("validates bullets array (2-4 items)", () => {
      // Too few bullets
      const tooFew = {
        ...validDevelopment,
        bullets: ["Only one bullet"],
      };
      expect(KeyDevelopmentSchema.safeParse(tooFew).success).toBe(false);

      // Valid range
      const twoItems = { ...validDevelopment, bullets: ["One", "Two"] };
      expect(KeyDevelopmentSchema.safeParse(twoItems).success).toBe(true);

      const fourItems = {
        ...validDevelopment,
        bullets: ["One", "Two", "Three", "Four"],
      };
      expect(KeyDevelopmentSchema.safeParse(fourItems).success).toBe(true);

      // Too many bullets
      const tooMany = {
        ...validDevelopment,
        bullets: ["One", "Two", "Three", "Four", "Five"],
      };
      expect(KeyDevelopmentSchema.safeParse(tooMany).success).toBe(false);
    });

    it("validates fullSummary array (min 3 items)", () => {
      // Too few
      const tooFew = {
        ...validDevelopment,
        fullSummary: ["One", "Two"],
      };
      expect(KeyDevelopmentSchema.safeParse(tooFew).success).toBe(false);

      // Valid
      const valid = {
        ...validDevelopment,
        fullSummary: ["One", "Two", "Three"],
      };
      expect(KeyDevelopmentSchema.safeParse(valid).success).toBe(true);
    });

    it("validates whyItMatters array (min 3 items)", () => {
      const tooFew = {
        ...validDevelopment,
        whyItMatters: ["One", "Two"],
      };
      expect(KeyDevelopmentSchema.safeParse(tooFew).success).toBe(false);

      const valid = {
        ...validDevelopment,
        whyItMatters: ["One", "Two", "Three"],
      };
      expect(KeyDevelopmentSchema.safeParse(valid).success).toBe(true);
    });

    it("requires at least one source", () => {
      const noSources = {
        ...validDevelopment,
        sources: [],
        sourceCount: 0,
      };
      expect(KeyDevelopmentSchema.safeParse(noSources).success).toBe(false);
    });

    it("validates sourceCount matches sources array length", () => {
      // This validation happens at the application level, not schema level
      // But we can verify the schema allows the field
      const development = {
        ...validDevelopment,
        sources: [validDevelopment.sources[0]],
        sourceCount: 1,
      };
      expect(KeyDevelopmentSchema.safeParse(development).success).toBe(true);
    });

    it("allows optional fields (publishedAt, imageUrl, topics)", () => {
      const minimal: KeyDevelopment = {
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

      const result = KeyDevelopmentSchema.safeParse(minimal);
      expect(result.success).toBe(true);
    });

    it("validates publishedAt as ISO datetime", () => {
      const invalidDate = {
        ...validDevelopment,
        publishedAt: "2026-02-09", // Missing time
      };
      expect(KeyDevelopmentSchema.safeParse(invalidDate).success).toBe(false);

      const validDate = {
        ...validDevelopment,
        publishedAt: "2026-02-09T10:00:00Z",
      };
      expect(KeyDevelopmentSchema.safeParse(validDate).success).toBe(true);
    });

    it("validates imageUrl as valid URL", () => {
      const invalidUrl = {
        ...validDevelopment,
        imageUrl: "not-a-url",
      };
      expect(KeyDevelopmentSchema.safeParse(invalidUrl).success).toBe(false);

      const validUrl = {
        ...validDevelopment,
        imageUrl: "https://example.com/image.jpg",
      };
      expect(KeyDevelopmentSchema.safeParse(validUrl).success).toBe(true);
    });

    it("rejects extra fields (strict mode)", () => {
      const withExtra = {
        ...validDevelopment,
        extraField: "should not be here",
      };
      const result = KeyDevelopmentSchema.safeParse(withExtra);
      expect(result.success).toBe(false);
    });

    it("validates importance field with valid values", () => {
      const highImportance = {
        ...validDevelopment,
        importance: "high" as const,
      };
      expect(KeyDevelopmentSchema.safeParse(highImportance).success).toBe(true);

      const mediumImportance = {
        ...validDevelopment,
        importance: "medium" as const,
      };
      expect(KeyDevelopmentSchema.safeParse(mediumImportance).success).toBe(true);

      const lowImportance = {
        ...validDevelopment,
        importance: "low" as const,
      };
      expect(KeyDevelopmentSchema.safeParse(lowImportance).success).toBe(true);
    });

    it("rejects invalid importance values", () => {
      const invalidImportance = {
        ...validDevelopment,
        importance: "critical",
      };
      expect(KeyDevelopmentSchema.safeParse(invalidImportance).success).toBe(false);
    });

    it("allows missing importance field (backwards compatibility)", () => {
      const noImportance = {
        ...validDevelopment,
        importance: undefined,
      };
      const result = KeyDevelopmentSchema.safeParse(noImportance);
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
      const result = KeyDevelopmentSchema.safeParse(noImportance);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.importance).toBe("medium");
      }
    });
  });

  describe("DigestResponseSchema", () => {
    const validDevelopment: KeyDevelopment = {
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

    const validDigest: DigestResponse = {
      id: "digest_123",
      developments: [validDevelopment],
      generatedAt: "2026-02-09T10:00:00Z",
      topics: ["AI", "Tech"],
      locale: {
        country: "en",
        region: "US",
      },
      timeframe: "today",
      summary: "Today's top AI developments",
    };

    it("validates a complete DigestResponse", () => {
      const result = DigestResponseSchema.safeParse(validDigest);
      expect(result.success).toBe(true);
      if (result.success) {
        // importance defaults to "medium" when not provided in developments
        const expectedDigest = {
          ...validDigest,
          developments: validDigest.developments.map(dev => ({
            ...dev,
            importance: "medium",
          })),
        };
        expect(result.data).toEqual(expectedDigest);
      }
    });

    it("requires at least one development", () => {
      const noDevelopments = {
        ...validDigest,
        developments: [],
      };
      expect(DigestResponseSchema.safeParse(noDevelopments).success).toBe(
        false
      );
    });

    it("validates multiple developments", () => {
      const multipleDevelopments = {
        ...validDigest,
        developments: [
          validDevelopment,
          { ...validDevelopment, id: "dev_xyz789", title: "Second Development" },
        ],
      };
      expect(DigestResponseSchema.safeParse(multipleDevelopments).success).toBe(
        true
      );
    });

    it("validates locale structure", () => {
      const validLocales = [
        { country: "en", region: "US" },
        { country: "en", region: "GB" },
        { country: "fr", region: null },
      ];

      validLocales.forEach((locale) => {
        const digest = { ...validDigest, locale };
        expect(DigestResponseSchema.safeParse(digest).success).toBe(true);
      });
    });

    it("validates timeframe enum", () => {
      const validTimeframes = ["today", "24h", "7d"] as const;

      validTimeframes.forEach((timeframe) => {
        const digest = { ...validDigest, timeframe };
        expect(DigestResponseSchema.safeParse(digest).success).toBe(true);
      });

      const invalidTimeframe = {
        ...validDigest,
        timeframe: "yesterday",
      };
      expect(DigestResponseSchema.safeParse(invalidTimeframe).success).toBe(
        false
      );
    });

    it("allows optional summary field", () => {
      const noSummary = {
        ...validDigest,
        summary: undefined,
      };
      expect(DigestResponseSchema.safeParse(noSummary).success).toBe(true);
    });

    it("rejects extra fields (strict mode)", () => {
      const withExtra = {
        ...validDigest,
        extraField: "not allowed",
      };
      expect(DigestResponseSchema.safeParse(withExtra).success).toBe(false);
    });
  });
});
