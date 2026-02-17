/**
 * DailyDigestEmail Template Tests
 * Tests structural presence of key elements
 */

import { describe, it, expect } from "@jest/globals";
import { renderToStaticMarkup } from "react-dom/server";
import { DailyDigestEmail } from "../daily-digest";

const mockDigests = [
  {
    trackerTitle: "AI Industry News",
    developments: [
      {
        id: "dev-1",
        title: "Major AI Breakthrough",
        fullSummary: ["Summary point 1", "Summary point 2"],
        whyItMatters: ["Impact point 1"],
        sourceCount: 3,
        sources: [
          { url: "https://example.com/1", publisher: "TechNews", title: "Article 1" },
          { url: "https://example.com/2", publisher: "AI Weekly", title: "Article 2" },
        ],
        imageUrl: null,
      },
    ],
    generatedAt: "2026-01-15T08:00:00Z",
  },
  {
    trackerTitle: "Startup Funding",
    developments: [
      {
        id: "dev-2",
        title: "Series A Round Completed",
        fullSummary: ["Funding details here"],
        whyItMatters: ["Market impact"],
        sourceCount: 1,
        sources: [{ url: "https://example.com/3", publisher: "VentureBeat", title: "Funding News" }],
        imageUrl: null,
      },
    ],
    generatedAt: "2026-01-15T08:00:00Z",
  },
];

describe("DailyDigestEmail", () => {
  it("should render with tracker titles", () => {
    const html = renderToStaticMarkup(
      DailyDigestEmail({
        digestsWithTrackers: mockDigests,
        appUrl: "https://app.example.com",
      })
    );

    expect(html).toContain("AI Industry News");
    expect(html).toContain("Startup Funding");
  });

  it("should render development titles", () => {
    const html = renderToStaticMarkup(
      DailyDigestEmail({
        digestsWithTrackers: mockDigests,
        appUrl: "https://app.example.com",
      })
    );

    expect(html).toContain("Major AI Breakthrough");
    expect(html).toContain("Series A Round Completed");
  });

  it("should render summary bullets", () => {
    const html = renderToStaticMarkup(
      DailyDigestEmail({
        digestsWithTrackers: mockDigests,
        appUrl: "https://app.example.com",
      })
    );

    expect(html).toContain("Summary point 1");
    expect(html).toContain("Summary point 2");
  });

  it("should render unsubscribe link when provided", () => {
    const html = renderToStaticMarkup(
      DailyDigestEmail({
        digestsWithTrackers: mockDigests,
        appUrl: "https://app.example.com",
        unsubscribeUrl: "https://app.example.com/api/unsubscribe?userId=123",
      })
    );

    expect(html).toContain("unsubscribe");
    expect(html).toContain("https://app.example.com/api/unsubscribe?userId=123");
  });

  it("should render CTA button with app URL", () => {
    const html = renderToStaticMarkup(
      DailyDigestEmail({
        digestsWithTrackers: mockDigests,
        appUrl: "https://app.example.com",
      })
    );

    expect(html).toContain("https://app.example.com/feed");
    expect(html).toContain("View All Your Trackers");
  });

  it("should render source count badge for multi-source developments", () => {
    const html = renderToStaticMarkup(
      DailyDigestEmail({
        digestsWithTrackers: mockDigests,
        appUrl: "https://app.example.com",
      })
    );

    expect(html).toContain("Based on 3 sources");
  });

  it("should render with empty digests array without error", () => {
    const html = renderToStaticMarkup(
      DailyDigestEmail({
        digestsWithTrackers: [],
        appUrl: "https://app.example.com",
      })
    );

    expect(html).toContain("Daily Briefing");
  });
});
