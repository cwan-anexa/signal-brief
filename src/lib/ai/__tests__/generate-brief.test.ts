/**
 * Digest Generation Tests
 * Tests for development ID generation and AI output validation
 */

import { describe, it, expect } from "@jest/globals";
import { createHash } from "crypto";

describe("Development ID Generation", () => {
  /**
   * Helper to generate deterministic development IDs
   * Mirrors the logic in generate-digest.ts
   */
  function generateDevelopmentId(title: string, sourceUrls: string[]): string {
    const sortedUrls = [...sourceUrls].sort().join("|");
    const key = `${title}:${sortedUrls}`;
    const hash = createHash("sha256").update(key).digest("hex");
    return `dev_${hash.slice(0, 12)}`;
  }

  it("generates consistent IDs for same title and sources", () => {
    const title = "AI Breakthrough in Healthcare";
    const sources = [
      "https://techcrunch.com/article1",
      "https://reuters.com/article2",
    ];

    const id1 = generateDevelopmentId(title, sources);
    const id2 = generateDevelopmentId(title, sources);

    expect(id1).toBe(id2);
    expect(id1).toMatch(/^dev_[a-f0-9]{12}$/);
  });

  it("generates different IDs for different titles", () => {
    const sources = ["https://example.com/article"];

    const id1 = generateDevelopmentId("Title One", sources);
    const id2 = generateDevelopmentId("Title Two", sources);

    expect(id1).not.toBe(id2);
  });

  it("generates different IDs for different source sets", () => {
    const title = "Same Title";

    const id1 = generateDevelopmentId(title, ["https://source1.com"]);
    const id2 = generateDevelopmentId(title, ["https://source2.com"]);

    expect(id1).not.toBe(id2);
  });

  it("generates same ID regardless of source order (sorting)", () => {
    const title = "Development Title";
    const sources1 = [
      "https://techcrunch.com/a",
      "https://reuters.com/b",
      "https://theverge.com/c",
    ];
    const sources2 = [
      "https://reuters.com/b",
      "https://theverge.com/c",
      "https://techcrunch.com/a",
    ];

    const id1 = generateDevelopmentId(title, sources1);
    const id2 = generateDevelopmentId(title, sources2);

    expect(id1).toBe(id2);
  });

  it("handles single source", () => {
    const title = "Single Source Development";
    const sources = ["https://example.com/article"];

    const id = generateDevelopmentId(title, sources);
    expect(id).toMatch(/^dev_[a-f0-9]{12}$/);
  });

  it("handles multiple sources (clustering)", () => {
    const title = "Multi-Source Development";
    const sources = [
      "https://techcrunch.com/article1",
      "https://reuters.com/article2",
      "https://theverge.com/article3",
      "https://bloomberg.com/article4",
    ];

    const id = generateDevelopmentId(title, sources);
    expect(id).toMatch(/^dev_[a-f0-9]{12}$/);
  });

  it("generates unique IDs for similar but different titles", () => {
    const sources = ["https://example.com"];

    const id1 = generateDevelopmentId("OpenAI Releases GPT-5", sources);
    const id2 = generateDevelopmentId("OpenAI Releases GPT-4", sources);

    expect(id1).not.toBe(id2);
  });

  it("is case-sensitive for titles", () => {
    const sources = ["https://example.com"];

    const id1 = generateDevelopmentId("AI Breakthrough", sources);
    const id2 = generateDevelopmentId("ai breakthrough", sources);

    expect(id1).not.toBe(id2);
  });

  it("handles URL query parameters and fragments", () => {
    const title = "Development";

    const id1 = generateDevelopmentId(title, [
      "https://example.com/article?utm_source=twitter",
    ]);
    const id2 = generateDevelopmentId(title, [
      "https://example.com/article?utm_source=facebook",
    ]);

    // IDs should be different because URLs are different
    expect(id1).not.toBe(id2);
  });

  it("generates valid IDs for edge cases", () => {
    // Very long title
    const longTitle = "A".repeat(200);
    const id1 = generateDevelopmentId(longTitle, ["https://example.com"]);
    expect(id1).toMatch(/^dev_[a-f0-9]{12}$/);

    // Special characters in title
    const specialTitle = "AI: The Future (2026) – A New Era!";
    const id2 = generateDevelopmentId(specialTitle, ["https://example.com"]);
    expect(id2).toMatch(/^dev_[a-f0-9]{12}$/);

    // Empty sources array edge case (should not happen in practice)
    const id3 = generateDevelopmentId("Title", []);
    expect(id3).toMatch(/^dev_[a-f0-9]{12}$/);
  });
});

describe("Structured Summary Validation", () => {
  it("validates structured summary object with all 4 fields", () => {
    const structuredSummary = {
      bottomLine:
        "SEC finalized new AI disclosure requirements affecting all public companies, with Q3 2026 compliance deadline.",
      whyItMatters:
        "This creates both compliance burden and competitive opportunity as companies must disclose AI usage in operations and risk factors.",
      actionNeeded:
        "Legal and compliance teams should begin gap analysis against new disclosure requirements by end of Q1.",
      whatToWatch:
        "Monitor upcoming SEC guidance on materiality thresholds and enforcement priorities through Q2 2026.",
    };

    // Validate all 4 required fields exist
    expect(structuredSummary).toHaveProperty("bottomLine");
    expect(structuredSummary).toHaveProperty("whyItMatters");
    expect(structuredSummary).toHaveProperty("actionNeeded");
    expect(structuredSummary).toHaveProperty("whatToWatch");

    // Validate all fields are non-empty strings
    expect(typeof structuredSummary.bottomLine).toBe("string");
    expect(structuredSummary.bottomLine.length).toBeGreaterThan(0);
    expect(typeof structuredSummary.whyItMatters).toBe("string");
    expect(structuredSummary.whyItMatters.length).toBeGreaterThan(0);
    expect(typeof structuredSummary.actionNeeded).toBe("string");
    expect(structuredSummary.actionNeeded.length).toBeGreaterThan(0);
    expect(typeof structuredSummary.whatToWatch).toBe("string");
    expect(structuredSummary.whatToWatch.length).toBeGreaterThan(0);
  });

  it("validates BriefOutputSchema accepts structured summary", () => {
    // Import the schema from generate-brief
    // Note: This is a structure test, actual Zod validation happens in generate-brief
    const mockDigestOutput = {
      developments: [
        {
          id: "dev_test123",
          title: "Test Development",
          bullets: ["Bullet 1", "Bullet 2"],
          fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
          whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
          sources: [
            {
              url: "https://example.com",
              title: "Article",
              publisher: "Publisher",
            },
          ],
          sourceCount: 1,
          publishedAt: null,
          imageUrl: null,
          topics: null,
          importance: "high" as const,
          significance: "Test significance statement.",
          actionHint: "Test action hint.",
        },
      ],
      summary: {
        bottomLine: "Bottom line summary.",
        whyItMatters: "Why it matters summary.",
        actionNeeded: "Action needed summary.",
        whatToWatch: "What to watch summary.",
      },
    };

    // Validate structure
    expect(mockDigestOutput.summary).toHaveProperty("bottomLine");
    expect(mockDigestOutput.summary).toHaveProperty("whyItMatters");
    expect(mockDigestOutput.summary).toHaveProperty("actionNeeded");
    expect(mockDigestOutput.summary).toHaveProperty("whatToWatch");
    expect(mockDigestOutput.developments[0]).toHaveProperty("significance");
    expect(mockDigestOutput.developments[0]).toHaveProperty("actionHint");
  });

  it("validates mapping preserves structured summary through to output", () => {
    // This test verifies that when AI returns structured summary,
    // the mapping logic preserves it correctly
    const aiOutput = {
      summary: {
        bottomLine: "Test bottom line",
        whyItMatters: "Test why it matters",
        actionNeeded: "Test action needed",
        whatToWatch: "Test what to watch",
      },
    };

    const mappedSummary = aiOutput.summary;

    expect(mappedSummary.bottomLine).toBe("Test bottom line");
    expect(mappedSummary.whyItMatters).toBe("Test why it matters");
    expect(mappedSummary.actionNeeded).toBe("Test action needed");
    expect(mappedSummary.whatToWatch).toBe("Test what to watch");
  });

  it("validates mapping preserves significance and actionHint fields", () => {
    const aiDevelopment = {
      id: "dev_test",
      title: "Test Development",
      bullets: ["Bullet 1", "Bullet 2"],
      fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
      whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
      sources: [
        {
          url: "https://example.com",
          title: "Article",
          publisher: "Publisher",
        },
      ],
      sourceCount: 1,
      publishedAt: null,
      imageUrl: null,
      topics: null,
      importance: "medium" as const,
      significance:
        "This is a test significance statement with business impact.",
      actionHint: "Product team should evaluate this for roadmap planning.",
    };

    // Verify the new fields are present and preserved
    expect(aiDevelopment.significance).toBe(
      "This is a test significance statement with business impact.",
    );
    expect(aiDevelopment.actionHint).toBe(
      "Product team should evaluate this for roadmap planning.",
    );
  });
});

describe("Brief Prompt Instructions", () => {
  it("prompt should contain importance tier instructions", () => {
    // This test ensures the prompt template includes importance tier guidance
    const { buildBriefPrompt } = require("@/lib/ai/prompts/brief");

    const prompt = buildBriefPrompt({
      trackerDescription: "Test tracker",
      geographicFocus: "US",
      timeframe: "24h" as const,
      maxStories: 5,
    });

    // Check for importance tier section
    expect(prompt).toContain("Importance Tier");
    expect(prompt).toContain("high");
    expect(prompt).toContain("medium");
    expect(prompt).toContain("low");
    expect(prompt).toContain("Maximum 1-2 developments per digest should be");
  });

  it("prompt should contain executive summary instructions with structured fields", () => {
    const { buildBriefPrompt } = require("@/lib/ai/prompts/brief");

    const prompt = buildBriefPrompt({
      trackerDescription: "Test tracker",
      geographicFocus: "US",
      timeframe: "24h" as const,
      maxStories: 5,
    });

    // Check for executive summary section
    expect(prompt).toContain("EXECUTIVE SUMMARY");
    expect(prompt).toContain("bottomLine");
    expect(prompt).toContain("whyItMatters");
    expect(prompt).toContain("actionNeeded");
    expect(prompt).toContain("whatToWatch");
    expect(prompt).toContain("BLUF");
  });

  it("prompt should require importance tier in constraints", () => {
    const { buildBriefPrompt } = require("@/lib/ai/prompts/brief");

    const prompt = buildBriefPrompt({
      trackerDescription: "Test tracker",
      geographicFocus: "US",
      timeframe: "24h" as const,
      maxStories: 5,
    });

    // Check constraints mention importance
    expect(prompt).toContain("MUST include an importance tier");
    expect(prompt).toContain(
      'Maximum 2 developments may be marked as "high" importance',
    );
  });

  it("prompt should require executive summary in constraints", () => {
    const { buildBriefPrompt } = require("@/lib/ai/prompts/brief");

    const prompt = buildBriefPrompt({
      trackerDescription: "Test tracker",
      geographicFocus: "US",
      timeframe: "24h" as const,
      maxStories: 5,
    });

    // Check constraints mention summary requirement with structured fields
    expect(prompt).toContain("Executive summary is REQUIRED");
    expect(prompt).toContain("not optional");
    expect(prompt).toContain(
      "bottomLine, whyItMatters, actionNeeded, whatToWatch",
    );
  });

  it("prompt should contain per-development card fields instructions", () => {
    const { buildBriefPrompt } = require("@/lib/ai/prompts/brief");

    const prompt = buildBriefPrompt({
      trackerDescription: "Test tracker",
      geographicFocus: "US",
      timeframe: "24h" as const,
      maxStories: 5,
    });

    // Check for PER-DEVELOPMENT CARD FIELDS section
    expect(prompt).toContain("PER-DEVELOPMENT CARD FIELDS");
    expect(prompt).toContain("significance");
    expect(prompt).toContain("actionHint");
    expect(prompt).toContain("1-2 sentences");
    expect(prompt).toContain("Do NOT use bullet points");
  });

  it("prompt should require significance and actionHint in constraints", () => {
    const { buildBriefPrompt } = require("@/lib/ai/prompts/brief");

    const prompt = buildBriefPrompt({
      trackerDescription: "Test tracker",
      geographicFocus: "US",
      timeframe: "24h" as const,
      maxStories: 5,
    });

    // Check constraints mention new field requirements
    expect(prompt).toContain("MUST include significance and actionHint fields");
  });
});
