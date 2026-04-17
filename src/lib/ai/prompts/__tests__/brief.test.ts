/**
 * Digest Prompt Template Tests
 * Tests for prompt construction with enriched context
 */

import { describe, it, expect } from "@jest/globals";
import { buildBriefPrompt, type BriefPromptParams } from "../brief";

describe("Brief Prompt Template", () => {
  const baseParams: BriefPromptParams = {
    trackerDescription:
      "AI developments in healthcare, focusing on FDA approvals and clinical trials",
    geographicFocus: "US",
    timeframe: "7d",
    maxStories: 5,
  };

  describe("Basic Prompt Construction", () => {
    it("includes tracking focus", () => {
      const prompt = buildBriefPrompt(baseParams);
      expect(prompt).toContain("## TRACKING FOCUS");
      expect(prompt).toContain(baseParams.trackerDescription);
    });

    it("includes geographic scope", () => {
      const prompt = buildBriefPrompt(baseParams);
      expect(prompt).toContain("## GEOGRAPHIC SCOPE");
      expect(prompt).toContain("US");
    });

    it("includes time window", () => {
      const prompt = buildBriefPrompt(baseParams);
      expect(prompt).toContain("## TIME WINDOW");
      expect(prompt).toContain("Last 7 days");
    });

    it("includes task description with maxStories", () => {
      const prompt = buildBriefPrompt(baseParams);
      expect(prompt).toContain("## YOUR TASK");
      expect(prompt).toContain("Identify 5 KEY DEVELOPMENTS");
    });

    it("does not include business context when enrichedContext is not provided", () => {
      const prompt = buildBriefPrompt(baseParams);
      expect(prompt).not.toContain("## BUSINESS CONTEXT");
      expect(prompt).not.toContain("Why This Matters");
    });
  });

  describe("Enriched Context Integration", () => {
    const enrichedParams: BriefPromptParams = {
      ...baseParams,
      enrichedContext: {
        whyItMatters: "Critical for regulatory compliance and product roadmap",
        industry: "Healthcare Technology",
        actionsFor: "Product Managers",
        geographicFocus: "United States",
      },
    };

    it("includes business context section when enrichedContext is provided", () => {
      const prompt = buildBriefPrompt(enrichedParams);
      expect(prompt).toContain("## BUSINESS CONTEXT");
    });

    it("includes whyItMatters field", () => {
      const prompt = buildBriefPrompt(enrichedParams);
      expect(prompt).toContain(
        "**Why This Matters**: Critical for regulatory compliance and product roadmap",
      );
    });

    it("includes industry field when provided", () => {
      const prompt = buildBriefPrompt(enrichedParams);
      expect(prompt).toContain("**Industry**: Healthcare Technology");
    });

    it("includes target audience field when provided", () => {
      const prompt = buildBriefPrompt(enrichedParams);
      expect(prompt).toContain("**Target Audience**: Product Managers");
    });

    it("includes geographic focus field when provided", () => {
      const prompt = buildBriefPrompt(enrichedParams);
      expect(prompt).toContain("**Geographic Focus**: United States");
    });

    it("includes usage instructions for business context", () => {
      const prompt = buildBriefPrompt(enrichedParams);
      expect(prompt).toContain("Use this business context to:");
      expect(prompt).toContain(
        "Prioritize developments most relevant to the stated business significance",
      );
      expect(prompt).toContain(
        'Tailor "why it matters" bullets to the target audience\'s role/function',
      );
      expect(prompt).toContain(
        "Focus geographic coverage on the specified region when applicable",
      );
      expect(prompt).toContain(
        "Frame action items for the target audience's responsibilities",
      );
    });

    it("places business context section between tracking focus and geographic scope", () => {
      const prompt = buildBriefPrompt(enrichedParams);
      const trackingFocusIndex = prompt.indexOf("## TRACKING FOCUS");
      const businessContextIndex = prompt.indexOf("## BUSINESS CONTEXT");
      const geographicScopeIndex = prompt.indexOf("## GEOGRAPHIC SCOPE");

      expect(trackingFocusIndex).toBeLessThan(businessContextIndex);
      expect(businessContextIndex).toBeLessThan(geographicScopeIndex);
    });
  });

  describe("Partial Enriched Context", () => {
    it("includes only whyItMatters when other fields are undefined", () => {
      const params: BriefPromptParams = {
        ...baseParams,
        enrichedContext: {
          whyItMatters: "Business impact statement",
        },
      };

      const prompt = buildBriefPrompt(params);
      expect(prompt).toContain(
        "**Why This Matters**: Business impact statement",
      );
      expect(prompt).not.toContain("**Industry**:");
      expect(prompt).not.toContain("**Target Audience**:");
      expect(prompt).not.toContain("**Geographic Focus**:");
    });

    it("includes whyItMatters and industry only", () => {
      const params: BriefPromptParams = {
        ...baseParams,
        enrichedContext: {
          whyItMatters: "Business impact statement",
          industry: "Finance",
        },
      };

      const prompt = buildBriefPrompt(params);
      expect(prompt).toContain(
        "**Why This Matters**: Business impact statement",
      );
      expect(prompt).toContain("**Industry**: Finance");
      expect(prompt).not.toContain("**Target Audience**:");
      expect(prompt).not.toContain("**Geographic Focus**:");
    });

    it("formats fields correctly with newlines when multiple fields present", () => {
      const params: BriefPromptParams = {
        ...baseParams,
        enrichedContext: {
          whyItMatters: "Business impact",
          industry: "Technology",
          actionsFor: "Engineers",
        },
      };

      const prompt = buildBriefPrompt(params);
      const businessContextSection = prompt.substring(
        prompt.indexOf("## BUSINESS CONTEXT"),
        prompt.indexOf("## GEOGRAPHIC SCOPE"),
      );

      // Verify proper formatting with newlines
      expect(businessContextSection).toContain(
        "**Why This Matters**: Business impact",
      );
      expect(businessContextSection).toContain("**Industry**: Technology");
      expect(businessContextSection).toContain(
        "**Target Audience**: Engineers",
      );
    });
  });

  describe("Timeframe Formatting", () => {
    it('formats "today" timeframe', () => {
      const prompt = buildBriefPrompt({ ...baseParams, timeframe: "today" });
      expect(prompt).toContain("Today (since midnight local time)");
    });

    it('formats "24h" timeframe', () => {
      const prompt = buildBriefPrompt({ ...baseParams, timeframe: "24h" });
      expect(prompt).toContain("Last 24 hours");
    });

    it('formats "7d" timeframe', () => {
      const prompt = buildBriefPrompt({ ...baseParams, timeframe: "7d" });
      expect(prompt).toContain("Last 7 days");
    });
  });

  describe("Geographic Focus", () => {
    it("includes geographicFocus string in geographic scope section", () => {
      const prompt = buildBriefPrompt(baseParams);
      expect(prompt).toContain("## GEOGRAPHIC SCOPE");
      expect(prompt).toContain("US");
    });

    it("handles different geographicFocus values", () => {
      const params = { ...baseParams, geographicFocus: "GLOBAL" };
      const prompt = buildBriefPrompt(params);
      expect(prompt).toContain("GLOBAL");
    });

    it("handles region-scoped geographicFocus", () => {
      const params = { ...baseParams, geographicFocus: "REGION:North America" };
      const prompt = buildBriefPrompt(params);
      expect(prompt).toContain("REGION:North America");
    });
  });

  describe("Prompt Structure", () => {
    it("includes all required sections", () => {
      const prompt = buildBriefPrompt(baseParams);

      const requiredSections = [
        "## TRACKING FOCUS",
        "## GEOGRAPHIC SCOPE",
        "## TIME WINDOW",
        "## YOUR TASK",
        "## CRITICAL: SOURCE CLUSTERING LOGIC",
        "## OUTPUT FORMAT",
        "## CONSTRAINTS",
        "## DEVELOPMENT SELECTION CRITERIA",
        "## CLUSTERING QUALITY GUIDELINES",
        "## STYLE GUIDELINES",
      ];

      requiredSections.forEach((section) => {
        expect(prompt).toContain(section);
      });
    });

    it("includes development-centric language", () => {
      const prompt = buildBriefPrompt(baseParams);
      expect(prompt).toContain("KEY DEVELOPMENTS (not individual articles)");
      expect(prompt).toContain("development-centric");
      expect(prompt).toContain("source clustering");
    });

    it("includes importance tier instructions", () => {
      const prompt = buildBriefPrompt(baseParams);
      expect(prompt).toContain("Importance Tier");
      expect(prompt).toContain("high");
      expect(prompt).toContain("medium");
      expect(prompt).toContain("low");
    });

    it("includes executive summary requirements", () => {
      const prompt = buildBriefPrompt(baseParams);
      expect(prompt).toContain("## EXECUTIVE SUMMARY");
      expect(prompt).toContain("bottomLine");
      expect(prompt).toContain("whyItMatters");
      expect(prompt).toContain("actionNeeded");
      expect(prompt).toContain("whatToWatch");
    });
  });

  describe("Edge Cases", () => {
    it("handles maxStories override", () => {
      const params = { ...baseParams, maxStories: 10 };
      const prompt = buildBriefPrompt(params);
      expect(prompt).toContain("Identify 10 KEY DEVELOPMENTS");
    });

    it("handles empty enrichedContext fields gracefully", () => {
      const params: BriefPromptParams = {
        ...baseParams,
        enrichedContext: {
          whyItMatters: "",
          industry: "",
          actionsFor: "",
          geographicFocus: "",
        },
      };

      const prompt = buildBriefPrompt(params);
      // Empty whyItMatters should still render the section
      expect(prompt).toContain("## BUSINESS CONTEXT");
      expect(prompt).toContain("**Why This Matters**: ");
    });

    it("does not render optional fields when they are empty strings", () => {
      const params: BriefPromptParams = {
        ...baseParams,
        enrichedContext: {
          whyItMatters: "Important context",
          industry: "",
          actionsFor: "",
          geographicFocus: "",
        },
      };

      const prompt = buildBriefPrompt(params);
      expect(prompt).toContain("**Why This Matters**: Important context");
      // Empty optional fields should not render their labels
      const businessContextSection = prompt.substring(
        prompt.indexOf("## BUSINESS CONTEXT"),
        prompt.indexOf("## GEOGRAPHIC SCOPE"),
      );
      expect(businessContextSection).not.toContain("**Industry**:");
      expect(businessContextSection).not.toContain("**Target Audience**:");
      expect(businessContextSection).not.toContain("**Geographic Focus**:");
    });
  });
});
