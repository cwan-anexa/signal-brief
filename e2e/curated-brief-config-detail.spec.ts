/**
 * Curated Tracker Detail Page E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * F10: Explore → Brief → Signal Detail
 */

import { randomUUID } from "crypto";
import { test, expect } from "./fixtures";
import { waitForComponentLoad } from "./helpers/wait";

test.setTimeout(90000);

test.describe("Curated Tracker Detail - Full Flow [F10]", () => {
  // Flow: F10 — Explore → Brief → Signal Detail (display tracker details)
  test("should display tracker details with digest [F10]", async ({
    page,
    db,
  }) => {
    const { tracker, digest: _digest } = await db.createCuratedTracker({
      title: "AI Policy Updates",
      description: "Track the latest AI policy developments worldwide",
      settings: {
        topics: ["AI Policy", "Regulation", "Government"],
      },
      template_type: "news",
      template_category: "Technology",
      template_outcome: "Stay informed on AI regulation changes",
      is_featured: false,
      createDigest: true,
    });

    try {
      await page.goto(`/explore/${tracker.id}`);
      await waitForComponentLoad(page, "curated-brief-detail");

      await expect(
        page.getByRole("heading", { name: tracker.title }),
      ).toBeVisible();
      await expect(
        page.getByText(tracker.template_outcome!).first(),
      ).toBeVisible();

      await expect(
        page.getByText(tracker.template_category!).first(),
      ).toBeVisible();

      // ExecutiveSummary component renders data-testid="digest-executive-summary"
      await expect(
        page.locator("[data-testid='digest-executive-summary']"),
      ).toBeVisible();
      await expect(
        page.locator("[data-testid='brief-signal-list']"),
      ).toBeVisible();

      await expect(page.getByRole("button", { name: /follow/i })).toBeVisible();

      await expect(
        page.getByRole("link", { name: /back to explore/i }),
      ).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });

  // Flow: F10 — Explore → Brief → Signal Detail (navigate to development)
  test("should navigate to development detail from digest [F10]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    const { tracker } = await db.createCuratedTracker({
      title: "Machine Learning Research",
      description: "Latest ML research papers and breakthroughs",
      settings: {
        topics: ["Machine Learning", "Deep Learning", "Neural Networks"],
      },
      template_type: "news",
      template_category: "Technology",
      createDigest: false,
    });

    await db.createDigestForTracker(tracker.id, {
      status: "completed",
      content: {
        title: "ML Research Digest",
        trackerTitle: "Machine Learning Research",
        trackerDescription: "Latest ML research papers and breakthroughs",
        generatedAt: new Date().toISOString(),
        summary: {
          bottomLine: "This week's top machine learning research advances",
          whyItMatters:
            "New transformer architecture could reduce training costs by 10x",
          actionNeeded: "Evaluate new architecture for potential integration",
          whatToWatch: "Follow-up papers on generalization benchmarks",
        },
        signals: [
          {
            id: randomUUID(),
            title: "New Transformer Architecture",
            bullets: ["10x faster training", "Better generalization"],
            fullSummary: [
              "Novel attention mechanism improves efficiency",
              "Reduces compute requirements by 10x",
              "Applicable to both NLP and vision tasks",
            ],
            whyItMatters: [
              "Could revolutionize NLP applications",
              "Significantly reduces training costs",
              "Opens new possibilities for smaller teams",
            ],
            significance:
              "Novel attention mechanism that reduces compute requirements by 10x while maintaining accuracy.",
            actionHint: "Engineering team should evaluate for integration.",
            sourceCount: 1,
            sources: [
              {
                url: "https://example.com/paper",
                title: "Transformer Research Paper",
              },
            ],
            publishedAt: new Date().toISOString(),
          },
        ],
      },
    });

    try {
      await page.goto(`/explore/${tracker.id}`);
      await waitForComponentLoad(page, "curated-brief-detail");

      // ExecutiveSummary component renders data-testid="digest-executive-summary"
      await expect(
        page.locator("[data-testid='digest-executive-summary']"),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: /new transformer architecture/i }),
      ).toBeVisible();
    } finally {
      await db.deleteTracker(tracker.id);
    }
  });

  // Flow: F10 — Share button visible on detail page with digest
  test("should show share button when digest exists [F10]", async ({
    page,
    authenticatedUser: _authenticatedUser,
    db,
  }) => {
    const { tracker: trackerWithDigest } = await db.createCuratedTracker({
      title: "E-commerce Trends",
      description: "Latest trends in online retail",
      settings: {
        topics: ["E-commerce", "Retail", "Online Shopping"],
      },
      template_type: "news",
      template_category: "Business",
      createDigest: true,
    });

    try {
      await page.goto(`/explore/${trackerWithDigest.id}`);
      await waitForComponentLoad(page, "curated-brief-detail");

      await expect(page.getByRole("button", { name: /share/i })).toBeVisible();
    } finally {
      await db.deleteTracker(trackerWithDigest.id);
    }
  });
});
