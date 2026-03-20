/**
 * BriefEmail Template Tests
 */

import { describe, it, expect } from "@jest/globals";
import { renderToStaticMarkup } from "react-dom/server";
import { BriefEmail } from "../brief-email";

const mockBrief = {
  signals: [
    {
      id: "dev-1",
      title: "Tech News Story",
      fullSummary: ["First bullet point", "Second bullet point"],
      whyItMatters: ["This matters because..."],
      sourceCount: 2,
      sources: [
        {
          url: "https://example.com/1",
          publisher: "TechCrunch",
          title: "Article",
        },
        { url: "https://example.com/2", publisher: "Wired", title: "Story" },
      ],
      imageUrl: null,
    },
    {
      id: "dev-2",
      title: "Another Story",
      fullSummary: ["Key detail here"],
      whyItMatters: ["Impact analysis"],
      sourceCount: 1,
      sources: [
        { url: "https://example.com/3", publisher: "Reuters", title: "Report" },
      ],
      imageUrl: "https://example.com/image.jpg",
    },
  ],
  generatedAt: "2026-01-15T08:00:00Z",
  topics: ["technology", "startups"],
  timeframe: "24h" as const,
  locale: { country: "US" },
  requestId: "test-123",
};

describe("BriefEmail", () => {
  it("should render signal titles", () => {
    const html = renderToStaticMarkup(BriefEmail({ digest: mockBrief as any }));

    expect(html).toContain("Tech News Story");
    expect(html).toContain("Another Story");
  });

  it("should render summary bullets", () => {
    const html = renderToStaticMarkup(BriefEmail({ digest: mockBrief as any }));

    expect(html).toContain("First bullet point");
    expect(html).toContain("Second bullet point");
  });

  it("should render source links", () => {
    const html = renderToStaticMarkup(BriefEmail({ digest: mockBrief as any }));

    expect(html).toContain("TechCrunch");
    expect(html).toContain("https://example.com/1");
  });

  it("should render unsubscribe link when provided", () => {
    const html = renderToStaticMarkup(
      BriefEmail({
        digest: mockBrief as any,
        unsubscribeUrl: "https://app.example.com/unsubscribe",
      }),
    );

    expect(html).toContain("https://app.example.com/unsubscribe");
  });

  it("should render CTA button", () => {
    const html = renderToStaticMarkup(
      BriefEmail({
        digest: mockBrief as any,
        appUrl: "https://app.example.com",
      }),
    );

    expect(html).toContain("View Full Brief");
    expect(html).toContain("https://app.example.com/feed");
  });

  it("should render topics in footer", () => {
    const html = renderToStaticMarkup(BriefEmail({ digest: mockBrief as any }));

    expect(html).toContain("technology");
    expect(html).toContain("startups");
  });

  it("should show remaining signals count", () => {
    const manySignalsBrief = {
      ...mockBrief,
      signals: [
        ...mockBrief.signals,
        {
          id: "dev-3",
          title: "Third Story",
          fullSummary: ["Detail"],
          whyItMatters: ["Impact"],
          sourceCount: 1,
          sources: [],
          imageUrl: null,
        },
        {
          id: "dev-4",
          title: "Fourth Story",
          fullSummary: ["Detail"],
          whyItMatters: ["Impact"],
          sourceCount: 1,
          sources: [],
          imageUrl: null,
        },
      ],
    };

    const html = renderToStaticMarkup(
      BriefEmail({ digest: manySignalsBrief as any }),
    );

    // Only top 3 shown, so "1 more signal" should appear
    expect(html).toContain("1 more signal");
  });
});
