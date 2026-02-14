/**
 * Intelligence Assist Prompt Tests
 * Tests for prompt construction and context formatting
 */

import { describe, it, expect } from "@jest/globals";
import {
  buildIntelligenceAssistPrompt,
  type IntelligenceAssistPromptParams,
  type DevelopmentData,
  type UserProfile,
} from "../intelligence-assist";

describe("Intelligence Assist Prompt", () => {
  const mockDevelopment: DevelopmentData = {
    id: "dev_123",
    title: "FDA Approves First AI Diagnostic Tool for Heart Disease",
    fullSummary: [
      "The FDA granted 510(k) clearance to CardioAI, an AI-powered diagnostic tool.",
      "MedTech Corp announced deployment plans for 200 US hospitals by Q3 2025.",
    ],
    whyItMatters: [
      "Sets a regulatory precedent for AI diagnostics in other specialties.",
      "MedTech gains first-mover advantage in $2.3B cardiac AI market.",
    ],
    significance:
      "First AI diagnostic cleared for clinical cardiology use, reducing wait times by 40%.",
    actionHint:
      "Cardiology and radiology departments should evaluate integration timelines.",
    importance: "high",
    sources: [
      {
        url: "https://techcrunch.com/2025/01/28/fda-approves-cardioai",
        title: "FDA Clears First AI Heart Disease Diagnostic",
        publisher: "TechCrunch",
      },
    ],
  };

  const baseParams: IntelligenceAssistPromptParams = {
    development: mockDevelopment,
    trackerDescription:
      "Track AI developments in healthcare, focusing on FDA approvals and clinical trials",
    query: "What's the competitive impact on our cardiology AI product?",
    tier: "instant",
  };

  describe("Basic Prompt Construction", () => {
    it("includes tracker focus in prompt", () => {
      const prompt = buildIntelligenceAssistPrompt(baseParams);
      expect(prompt).toContain("### Tracker Focus");
      expect(prompt).toContain(baseParams.trackerDescription);
    });

    it("includes development context", () => {
      const prompt = buildIntelligenceAssistPrompt(baseParams);
      expect(prompt).toContain("### Development Being Analyzed");
      expect(prompt).toContain(mockDevelopment.title);
      expect(prompt).toContain(mockDevelopment.significance!);
    });

    it("includes user query", () => {
      const prompt = buildIntelligenceAssistPrompt(baseParams);
      expect(prompt).toContain("**User Question:**");
      expect(prompt).toContain(baseParams.query);
    });

    it("includes full summary bullets", () => {
      const prompt = buildIntelligenceAssistPrompt(baseParams);
      expect(prompt).toContain("**Full Summary:**");
      expect(prompt).toContain(mockDevelopment.fullSummary![0]);
      expect(prompt).toContain(mockDevelopment.fullSummary![1]);
    });

    it("includes why it matters bullets", () => {
      const prompt = buildIntelligenceAssistPrompt(baseParams);
      expect(prompt).toContain("**Why It Matters:**");
      expect(prompt).toContain(mockDevelopment.whyItMatters![0]);
    });

    it("includes action hint", () => {
      const prompt = buildIntelligenceAssistPrompt(baseParams);
      expect(prompt).toContain("**Action Hint:**");
      expect(prompt).toContain(mockDevelopment.actionHint!);
    });

    it("includes importance tier", () => {
      const prompt = buildIntelligenceAssistPrompt(baseParams);
      expect(prompt).toContain("**Importance Tier:**");
      expect(prompt).toContain("high");
    });

    it("includes sources", () => {
      const prompt = buildIntelligenceAssistPrompt(baseParams);
      expect(prompt).toContain("**Sources (1):**");
      expect(prompt).toContain("[TechCrunch]");
      expect(prompt).toContain("FDA Clears First AI Heart Disease Diagnostic");
    });
  });

  describe("Tier-Specific Instructions", () => {
    it("includes instant tier instructions for context-only analysis", () => {
      const prompt = buildIntelligenceAssistPrompt({
        ...baseParams,
        tier: "instant",
      });
      expect(prompt).toContain("**Query Tier:** Instant Analysis");
      expect(prompt).toContain("context-only");
      expect(prompt).toContain("CONSTRAINTS (Instant Analysis)");
      expect(prompt).toContain("max 1000 tokens");
      expect(prompt).not.toContain("WEB SOURCES");
    });

    it("includes deep tier instructions for web search", () => {
      const prompt = buildIntelligenceAssistPrompt({
        ...baseParams,
        tier: "deep",
      });
      expect(prompt).toContain("**Query Tier:** Deep Research");
      expect(prompt).toContain("web_search tool");
      expect(prompt).toContain("CONSTRAINTS (Deep Research)");
      expect(prompt).toContain("Maximum 2000 tokens");
      expect(prompt).toContain("### WEB SOURCES (Deep Research Only)");
    });
  });

  describe("User Profile Personalization", () => {
    const userProfile: UserProfile = {
      industry: "Healthcare",
      role: "Product",
      companySize: "51-500",
    };

    it("includes user profile when provided", () => {
      const prompt = buildIntelligenceAssistPrompt({
        ...baseParams,
        userProfile,
      });
      expect(prompt).toContain("### User Profile");
      expect(prompt).toContain("**Industry:** Healthcare");
      expect(prompt).toContain("**Role:** Product");
      expect(prompt).toContain("**Company Size:** mid-size (51-500 employees)");
    });

    it("includes personalized tone instructions", () => {
      const prompt = buildIntelligenceAssistPrompt({
        ...baseParams,
        userProfile,
      });
      expect(prompt).toContain("**Personalization**:");
      expect(prompt).toContain("Product in Healthcare");
      expect(prompt).toContain("mid-size");
    });

    it("excludes profile section when not provided", () => {
      const prompt = buildIntelligenceAssistPrompt(baseParams);
      expect(prompt).not.toContain("### User Profile");
    });

    it("excludes profile section when all fields are empty", () => {
      const prompt = buildIntelligenceAssistPrompt({
        ...baseParams,
        userProfile: {},
      });
      expect(prompt).not.toContain("### User Profile");
    });

    it("formats company size correctly for all tiers", () => {
      const sizes = [
        { input: "1-50", expected: "small (1-50 employees)" },
        { input: "51-500", expected: "mid-size (51-500 employees)" },
        { input: "501-5000", expected: "large (501-5000 employees)" },
        { input: "5000+", expected: "enterprise (5000+ employees)" },
      ];

      sizes.forEach(({ input, expected }) => {
        const prompt = buildIntelligenceAssistPrompt({
          ...baseParams,
          userProfile: { companySize: input },
        });
        expect(prompt).toContain(expected);
      });
    });
  });

  describe("Conversation History", () => {
    const conversationHistory = [
      { role: "user" as const, content: "What's the regulatory impact?" },
      {
        role: "assistant" as const,
        content: "This approval sets a precedent for faster reviews.",
      },
      { role: "user" as const, content: "How does this affect our timeline?" },
    ];

    it("includes conversation history when provided", () => {
      const prompt = buildIntelligenceAssistPrompt({
        ...baseParams,
        conversationHistory,
      });
      expect(prompt).toContain("### Conversation History");
      expect(prompt).toContain("**User (Turn 1):**");
      expect(prompt).toContain("What's the regulatory impact?");
      expect(prompt).toContain("**Assistant (Turn 2):");
      expect(prompt).toContain("This approval sets a precedent");
      expect(prompt).toContain("**User (Turn 3):");
      expect(prompt).toContain("How does this affect our timeline?");
    });

    it("excludes history section when empty", () => {
      const prompt = buildIntelligenceAssistPrompt({
        ...baseParams,
        conversationHistory: [],
      });
      expect(prompt).not.toContain("### Conversation History");
    });

    it("excludes history section when not provided", () => {
      const prompt = buildIntelligenceAssistPrompt(baseParams);
      expect(prompt).not.toContain("### Conversation History");
    });
  });

  describe("Response Format Instructions", () => {
    it("includes structured response format", () => {
      const prompt = buildIntelligenceAssistPrompt(baseParams);
      expect(prompt).toContain("## RESPONSE FORMAT");
      expect(prompt).toContain("### ANALYSIS");
      expect(prompt).toContain("2-4 sentences");
      expect(prompt).toContain("### IMPLICATIONS");
      expect(prompt).toContain("2-4 bullet points");
      expect(prompt).toContain("### BOTTOM LINE");
      expect(prompt).toContain("BLUF (Bottom Line Up Front)");
    });

    it("includes follow-up generation instructions", () => {
      const prompt = buildIntelligenceAssistPrompt(baseParams);
      expect(prompt).toContain("## FOLLOW-UP GENERATION");
      expect(prompt).toContain("2-3 follow-up questions");
      expect(prompt).toContain("contextAnswerable: true");
      expect(prompt).toContain("contextAnswerable: false");
    });
  });

  describe("Style Guidelines", () => {
    it("includes general style guidelines", () => {
      const prompt = buildIntelligenceAssistPrompt(baseParams);
      expect(prompt).toContain("## STYLE GUIDELINES");
      expect(prompt).toContain("Concrete over abstract");
      expect(prompt).toContain("Synthesis over summary");
    });

    it("includes professional tone when no profile provided", () => {
      const prompt = buildIntelligenceAssistPrompt(baseParams);
      expect(prompt).toContain("**Professional tone**");
      expect(prompt).toContain("business professional");
    });

    it("includes peer tone when profile provided", () => {
      const prompt = buildIntelligenceAssistPrompt({
        ...baseParams,
        userProfile: {
          industry: "Healthcare",
          role: "Product",
          companySize: "51-500",
        },
      });
      expect(prompt).toContain("**Peer tone**");
      expect(prompt).toContain("peer professional");
    });
  });

  describe("Edge Cases", () => {
    it("handles development with minimal data", () => {
      const minimalDev: DevelopmentData = {
        id: "dev_minimal",
        title: "Minimal Development",
      };

      const prompt = buildIntelligenceAssistPrompt({
        ...baseParams,
        development: minimalDev,
      });

      expect(prompt).toContain(minimalDev.title);
      expect(prompt).not.toContain("**Full Summary:**");
      expect(prompt).not.toContain("**Why It Matters:**");
    });

    it("handles development with no sources", () => {
      const devWithoutSources: DevelopmentData = {
        id: "dev_no_sources",
        title: "Development Without Sources",
        sources: [],
      };

      const prompt = buildIntelligenceAssistPrompt({
        ...baseParams,
        development: devWithoutSources,
      });

      expect(prompt).toContain("**Sources (0):**");
    });

    it("handles sources without publisher", () => {
      const devWithSourceNoPublisher: DevelopmentData = {
        id: "dev_123",
        title: "Test Development",
        sources: [
          {
            url: "https://example.com/article",
            title: "Article Title",
          },
        ],
      };

      const prompt = buildIntelligenceAssistPrompt({
        ...baseParams,
        development: devWithSourceNoPublisher,
      });

      expect(prompt).toContain("Article Title");
      expect(prompt).toContain("https://example.com/article");
      expect(prompt).not.toContain("[]"); // No empty publisher brackets
    });

    it("handles long queries without truncation", () => {
      const longQuery =
        "What are the detailed competitive implications of this FDA approval for our cardiology AI product roadmap, considering our current clinical trial timeline, regulatory strategy, and market positioning relative to competitors in the cardiac diagnostics space?";

      const prompt = buildIntelligenceAssistPrompt({
        ...baseParams,
        query: longQuery,
      });

      expect(prompt).toContain(longQuery);
    });
  });
});
