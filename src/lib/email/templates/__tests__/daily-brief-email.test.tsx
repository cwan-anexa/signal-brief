/**
 * DailyBriefEmail Template Tests
 * Tests structural presence of key elements
 */

import { describe, it, expect } from "@jest/globals";
import { renderToStaticMarkup } from "react-dom/server";
import { DailyBriefEmail } from "../daily-brief-email";

const mockBriefConfigDeliveries = [
  {
    trackerTitle: "AI Industry News",
    trackerShareUrl: "https://app.example.com/share/token-1",
    developments: [
      {
        title: "Major AI Breakthrough",
        shareUrl: "https://app.example.com/share/dev-token-1",
        significance: "This changes the landscape significantly",
        actionHint: "Review your AI strategy",
        importance: "high" as const,
        sourceCount: 3,
      },
      {
        title: "Model Updates Released",
        shareUrl: "https://app.example.com/share/dev-token-2",
        significance: "Minor version bump with bug fixes",
        importance: "medium" as const,
        sourceCount: 1,
      },
    ],
    overflowCount: 2,
  },
  {
    trackerTitle: "Startup Funding",
    trackerShareUrl: "https://app.example.com/share/token-2",
    developments: [
      {
        title: "Series A Round Completed",
        shareUrl: "https://app.example.com/share/dev-token-3",
        significance: "Market impact expected",
        importance: "medium" as const,
        sourceCount: 1,
      },
    ],
    overflowCount: 0,
  },
];

const baseProps = {
  digestsWithTrackers: mockBriefConfigDeliveries,
  totalSignalCount: 5,
  watchCount: 2,
  dateFormatted: "January 15, 2026",
  appUrl: "https://app.example.com",
};

describe("DailyBriefEmail", () => {
  it("should render SignalBrief wordmark", () => {
    const html = renderToStaticMarkup(DailyBriefEmail(baseProps));
    expect(html).toContain("SignalBrief");
  });

  it("should render with brief config titles", () => {
    const html = renderToStaticMarkup(DailyBriefEmail(baseProps));
    expect(html).toContain("AI Industry News");
    expect(html).toContain("Startup Funding");
  });

  it("should render signal titles", () => {
    const html = renderToStaticMarkup(DailyBriefEmail(baseProps));
    expect(html).toContain("Major AI Breakthrough");
    expect(html).toContain("Series A Round Completed");
  });

  it("should render signal count and watch count in header", () => {
    const html = renderToStaticMarkup(DailyBriefEmail(baseProps));
    expect(html).toContain("5 SIGNALS ACROSS 2 BRIEFS");
  });

  it("should render date in header", () => {
    const html = renderToStaticMarkup(DailyBriefEmail(baseProps));
    expect(html).toContain("January 15, 2026");
  });

  it("should render TOP LINE section when topLineSignificance provided and watchCount >= 2", () => {
    const html = renderToStaticMarkup(
      DailyBriefEmail({
        ...baseProps,
        topLineSignificance: "Global markets are shifting rapidly",
      }),
    );
    expect(html).toContain("Top Line");
    expect(html).toContain("Global markets are shifting rapidly");
  });

  it("should NOT render TOP LINE section when watchCount < 2", () => {
    const html = renderToStaticMarkup(
      DailyBriefEmail({
        ...baseProps,
        topLineSignificance: "Some significance text",
        watchCount: 1,
      }),
    );
    expect(html).not.toContain("Top Line");
  });

  it("should NOT render TOP LINE section when topLineSignificance is missing", () => {
    const html = renderToStaticMarkup(DailyBriefEmail(baseProps));
    expect(html).not.toContain("Top Line");
  });

  it("should render action hint for high impact signals", () => {
    const html = renderToStaticMarkup(DailyBriefEmail(baseProps));
    expect(html).toContain("Review your AI strategy");
  });

  it("should render source count badges", () => {
    const html = renderToStaticMarkup(DailyBriefEmail(baseProps));
    expect(html).toContain("3 sources");
    expect(html).toContain("1 sources");
  });

  it("should render overflow link when overflowCount > 0", () => {
    const html = renderToStaticMarkup(DailyBriefEmail(baseProps));
    expect(html).toContain("and 2 more signals");
  });

  it("should NOT render overflow link when overflowCount is 0", () => {
    const singleBriefConfig = [{ ...mockBriefConfigDeliveries[1] }]; // overflowCount: 0
    const html = renderToStaticMarkup(
      DailyBriefEmail({
        ...baseProps,
        digestsWithTrackers: singleBriefConfig,
        watchCount: 1,
      }),
    );
    expect(html).not.toContain("more signals");
  });

  it("should render unsubscribe link when provided", () => {
    const html = renderToStaticMarkup(
      DailyBriefEmail({
        ...baseProps,
        unsubscribeUrl: "https://app.example.com/api/unsubscribe?userId=123",
      }),
    );
    expect(html).toContain("Unsubscribe");
    expect(html).toContain(
      "https://app.example.com/api/unsubscribe?userId=123",
    );
  });

  it("should render CTA button pointing to /briefs", () => {
    const html = renderToStaticMarkup(DailyBriefEmail(baseProps));
    expect(html).toContain("https://app.example.com/briefs");
    expect(html).toContain("View all briefs in SignalBrief");
  });

  it("should render manage preferences link to /settings", () => {
    const html = renderToStaticMarkup(DailyBriefEmail(baseProps));
    expect(html).toContain("https://app.example.com/settings");
    expect(html).toContain("Manage preferences");
  });

  it("should render forwarded-recipient onboarding line", () => {
    const html = renderToStaticMarkup(DailyBriefEmail(baseProps));
    expect(html).toContain("Start with 50+ free briefs");
  });

  it("should render copyright line", () => {
    const html = renderToStaticMarkup(DailyBriefEmail(baseProps));
    expect(html).toContain("© 2026 SignalBrief");
  });

  it("should render with empty brief config deliveries array without error", () => {
    const html = renderToStaticMarkup(
      DailyBriefEmail({
        ...baseProps,
        digestsWithTrackers: [],
        totalSignalCount: 0,
        watchCount: 0,
      }),
    );
    expect(html).toContain("SignalBrief");
  });

  it("should omit significance line when significance is missing", () => {
    const noSig = [
      {
        trackerTitle: "Tech News",
        trackerShareUrl: "https://app.example.com/share/token-3",
        developments: [
          {
            title: "New Release",
            shareUrl: "https://app.example.com/share/dev-token-4",
            importance: "high" as const,
            sourceCount: 2,
          },
        ],
        overflowCount: 0,
      },
    ];
    // Should not throw; significance line simply absent
    const html = renderToStaticMarkup(
      DailyBriefEmail({
        ...baseProps,
        digestsWithTrackers: noSig,
        watchCount: 1,
      }),
    );
    expect(html).toContain("New Release");
  });
});
