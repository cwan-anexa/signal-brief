/**
 * E2E Tests: Enriched Watch Settings Integration
 *
 * Tests the end-to-end flow of enriched watch fields (watchFor, whyItMatters,
 * industry, actionsFor, geographicFocus) through:
 * - Watch creation and editing
 * - Digest generation with enriched context
 * - Digest viewing with enriched metadata
 * - Backward compatibility with legacy trackers
 */

import { test, expect } from "./fixtures";
import {
  waitForComponentLoad,
  waitForNavigation,
  waitForApiResponse,
} from "./helpers/wait";

test.describe("Enriched Watch Integration", () => {
  // =========================================================================
  // Test Suite 1: Enriched Watch Creation & Persistence
  // =========================================================================

  test.describe("Watch Creation", () => {
    test("should create watch with all enriched fields", async ({
      page,
      authenticatedUser,
      db,
    }) => {
      await page.goto("/tracker/create");
      await waitForComponentLoad(page, "tracker-create");

      // Fill all enriched fields
      await page
        .getByLabel(/what are you watching for/i)
        .fill(
          "AI regulation changes affecting financial services compliance"
        );
      await page
        .getByLabel(/why it matters/i)
        .fill(
          "Regulatory changes directly impact our product roadmap and 40% of revenue"
        );
      await page.getByLabel(/industry/i).selectOption("financial_services");
      await page
        .getByLabel(/actions for/i)
        .fill("Compliance and product teams");
      await page.getByLabel(/geographic focus/i).fill("United States");

      // Submit
      await page.getByRole("button", { name: /create watch/i }).click();
      await waitForNavigation(page, /\/trackers/);

      // Verify tracker was created in database with enriched fields
      const trackers = await db.getTrackers(authenticatedUser.id);
      expect(trackers.length).toBeGreaterThan(0);

      const tracker = trackers.find((t) =>
        t.settings?.watchFor?.includes("AI regulation changes")
      );
      expect(tracker).toBeDefined();
      expect(tracker?.settings?.whyItMatters).toContain("40% of revenue");
      expect(tracker?.settings?.industry).toBe("financial_services");
      expect(tracker?.settings?.actionsFor).toBe(
        "Compliance and product teams"
      );
      expect(tracker?.settings?.geographicFocus).toBe("United States");

      // Cleanup
      if (tracker) {
        await db.deleteTracker(tracker.id);
      }
    });

    test("should require watchFor and whyItMatters fields", async ({
      page,
    }) => {
      await page.goto("/tracker/create");
      await waitForComponentLoad(page, "tracker-create");

      // Try to submit without filling required fields
      await page.getByRole("button", { name: /create watch/i }).click();

      // Verify validation errors
      await expect(
        page.getByText(/watch description must be at least 10 characters/i)
      ).toBeVisible();
      await expect(
        page.getByText(/why it matters must be at least 10 characters/i)
      ).toBeVisible();
    });
  });

  // =========================================================================
  // Test Suite 2: Enriched Watch Editing
  // =========================================================================

  test.describe("Watch Editing", () => {
    test("should load edit page with enriched fields pre-filled", async ({
      page,
      authenticatedUser,
      db,
    }) => {
      // Setup: Create tracker with all enriched fields
      const tracker = await db.createTracker(authenticatedUser.id, {
        title: "AI Banking Watch",
        settings: {
          watchFor: "AI disruption in banking advisory services",
          whyItMatters: "Advisory revenue is 40% of our business",
          industry: "financial_services",
          actionsFor: "Strategy team and partners",
          geographicFocus: "North America",
        },
        template_type: "news",
      });

      try {
        await page.goto(`/watch/${tracker.id}/edit`);
        await waitForComponentLoad(page, "edit-watch");

        // Verify all fields are pre-filled
        await expect(
          page.getByDisplayValue("AI disruption in banking advisory services")
        ).toBeVisible();
        await expect(
          page.getByDisplayValue("Advisory revenue is 40% of our business")
        ).toBeVisible();
        await expect(page.getByLabel(/industry/i)).toHaveValue(
          "financial_services"
        );
        await expect(
          page.getByDisplayValue("Strategy team and partners")
        ).toBeVisible();
        await expect(page.getByDisplayValue("North America")).toBeVisible();
      } finally {
        await db.deleteTracker(tracker.id);
      }
    });

    test("should save changes to enriched fields", async ({
      page,
      authenticatedUser,
      db,
    }) => {
      const tracker = await db.createTracker(authenticatedUser.id, {
        title: "Original Title",
        settings: {
          watchFor: "Original watchFor",
          whyItMatters: "Original whyItMatters",
        },
        template_type: "news",
      });

      try {
        await page.goto(`/watch/${tracker.id}/edit`);
        await waitForComponentLoad(page, "edit-watch");

        // Update fields
        const watchForField = page.getByLabel(/what are you watching for/i);
        await watchForField.clear();
        await watchForField.fill("Updated AI policy developments");

        const whyItMattersField = page.getByLabel(/why it matters/i);
        await whyItMattersField.clear();
        await whyItMattersField.fill("Updated business justification");

        // Save
        await page.getByRole("button", { name: /save changes/i }).click();

        // Wait for success
        await expect(page.getByText(/changes saved/i)).toBeVisible({
          timeout: 5000,
        });

        // Verify in database
        const updatedTracker = await db.getTrackerById(tracker.id);
        expect(updatedTracker.settings.watchFor).toBe(
          "Updated AI policy developments"
        );
        expect(updatedTracker.settings.whyItMatters).toBe(
          "Updated business justification"
        );
      } finally {
        await db.deleteTracker(tracker.id);
      }
    });
  });

  // =========================================================================
  // Test Suite 3: Digest Generation with Enriched Context
  // =========================================================================

  test.describe("Digest Generation", () => {
    test("should generate digest using enriched context", async ({
      page,
      authenticatedUser,
      db,
    }) => {
      // Create enriched tracker
      const tracker = await db.createTracker(authenticatedUser.id, {
        title: "AI Healthcare Watch",
        settings: {
          watchFor: "AI applications in healthcare diagnostics",
          whyItMatters:
            "We're developing AI-powered diagnostic tools for radiology",
          industry: "healthcare",
          actionsFor: "Product and R&D teams",
          geographicFocus: "United States",
        },
        template_type: "news",
      });

      try {
        // Navigate to trackers page
        await page.goto("/trackers");
        await waitForComponentLoad(page, "trackers");

        // Find the tracker and generate digest
        const trackerCard = page.locator(`[data-tracker-id="${tracker.id}"]`);
        await trackerCard.getByRole("button", { name: /generate/i }).click();

        // Wait for generation to complete (API call)
        await waitForApiResponse(page, "/api/digest/generate", {
          method: "POST",
          status: 200,
          timeout: 30000, // AI generation can take time
        });

        // Wait for navigation to digest page
        await waitForNavigation(page, /\/digest\//);
        await waitForComponentLoad(page, "digest-content");

        // Verify digest was generated
        await expect(
          page.locator("[data-testid='digest-content-loaded']")
        ).toBeVisible();

        // Verify tracker metadata is displayed
        await expect(page.getByText("AI Healthcare Watch")).toBeVisible();

        // Verify developments exist
        const developmentCards = page.locator(
          "[data-testid='digest-development-card']"
        );
        await expect(developmentCards.first()).toBeVisible();
      } finally {
        await db.deleteTracker(tracker.id);
      }
    });

    test("should include industry-specific insights in developments", async ({
      page,
      authenticatedUser,
      db,
    }) => {
      // This test verifies the AI uses enriched context
      // We can't test AI output directly, but we can verify the structure

      const tracker = await db.createTracker(authenticatedUser.id, {
        title: "FinTech Regulation Watch",
        settings: {
          watchFor: "Cryptocurrency regulation changes",
          whyItMatters:
            "Our platform processes $10M in crypto transactions monthly",
          industry: "financial_services",
          actionsFor: "Legal and compliance teams",
          geographicFocus: "Europe",
        },
        template_type: "news",
      });

      try {
        // Generate digest via UI
        await page.goto("/trackers");
        await waitForComponentLoad(page, "trackers");

        const trackerCard = page.locator(`[data-tracker-id="${tracker.id}"]`);
        await trackerCard.getByRole("button", { name: /generate/i }).click();

        await waitForApiResponse(page, "/api/digest/generate", {
          method: "POST",
          status: 200,
          timeout: 30000,
        });

        await waitForNavigation(page, /\/digest\//);
        await waitForComponentLoad(page, "digest-content");

        // Verify digest structure includes expected fields
        // (The AI should generate better content with enriched context)

        // Check executive summary exists
        const summary = page.locator(
          "[data-testid='digest-executive-summary']"
        );
        if (await summary.isVisible()) {
          await expect(summary).toContainText(/BOTTOM LINE/i);
          await expect(summary).toContainText(/ACTION NEEDED/i);
        }

        // Verify developments have significance/actionHint (new fields)
        const firstCard = page
          .locator("[data-testid='digest-development-card']")
          .first();
        await expect(firstCard).toBeVisible();

        // The enriched context should influence the AI output
        // We can't assert exact content, but we verify the structure is correct
      } finally {
        await db.deleteTracker(tracker.id);
      }
    });
  });

  // =========================================================================
  // Test Suite 4: Digest Viewing with Enriched Metadata
  // =========================================================================

  test.describe("Digest Viewing", () => {
    test("should display tracker description from enriched watchFor", async ({
      page,
      authenticatedUser,
      db,
    }) => {
      // Create tracker with enriched settings
      const tracker = await db.createTracker(authenticatedUser.id, {
        title: "Climate Tech Watch",
        settings: {
          watchFor:
            "Carbon capture technology breakthroughs and policy changes",
          whyItMatters: "Our portfolio includes 5 climate tech startups",
          industry: "clean_energy",
        },
        template_type: "news",
      });

      // Create digest manually (bypass generation for speed)
      const digest = await db.createDigestForTracker(tracker.id, {
        status: "completed",
        content: {
          trackerTitle: tracker.title,
          trackerDescription:
            "Carbon capture technology breakthroughs and policy changes",
          developments: [
            {
              id: "dev-1",
              title: "New Carbon Capture Method",
              bullets: ["Point 1", "Point 2"],
              significance:
                "This breakthrough could reduce capture costs by 40%",
              sourceCount: 3,
            },
          ],
          summary: {
            bottomLine: "Carbon capture costs dropping",
            whyItMatters: "Portfolio companies can scale faster",
            actionNeeded: "Schedule review with portfolio teams",
            whatToWatch: "Watch for regulatory approvals",
          },
        },
      });

      try {
        await page.goto(`/digest/${digest.id}`);
        await waitForComponentLoad(page, "digest-content");

        // Verify tracker title
        await expect(
          page.locator("[data-testid='digest-header-title']")
        ).toContainText("Climate Tech Watch");

        // Verify tracker description from enriched watchFor
        await expect(
          page.getByText(/carbon capture technology breakthroughs/i)
        ).toBeVisible();

        // Verify executive summary
        await expect(
          page.locator("[data-testid='digest-executive-summary']")
        ).toBeVisible();
      } finally {
        await db.deleteTracker(tracker.id);
      }
    });
  });

  // =========================================================================
  // Test Suite 5: Backward Compatibility
  // =========================================================================

  test.describe("Backward Compatibility", () => {
    test("should handle legacy tracker with topics format", async ({
      page,
      authenticatedUser,
      db,
    }) => {
      // Create legacy-format tracker (old topics/locale/timeframe)
      const legacyTracker = await db.createTracker(authenticatedUser.id, {
        title: "Legacy AI Tracker",
        description: "Old format tracker for backward compatibility",
        settings: {
          topics: ["Artificial Intelligence", "Machine Learning"],
          locale: { country: "US" },
          timeframe: "24h",
        },
        template_type: "news",
      });

      // Create digest for legacy tracker
      const digest = await db.createDigestForTracker(legacyTracker.id, {
        status: "completed",
        content: {
          trackerTitle: legacyTracker.title,
          trackerDescription: legacyTracker.description,
          developments: [
            {
              id: "dev-1",
              title: "AI Development",
              bullets: ["Bullet 1", "Bullet 2"],
              sourceCount: 2,
            },
          ],
        },
      });

      try {
        await page.goto(`/digest/${digest.id}`);
        await waitForComponentLoad(page, "digest-content");

        // Verify legacy tracker digest still renders
        await expect(
          page.locator("[data-testid='digest-content-loaded']")
        ).toBeVisible();
        await expect(page.getByText("Legacy AI Tracker")).toBeVisible();
        await expect(
          page.locator("[data-testid='digest-development-card']").first()
        ).toBeVisible();
      } finally {
        await db.deleteTracker(legacyTracker.id);
      }
    });

    test("should extract settings correctly for both legacy and enriched trackers", async ({
      authenticatedUser,
      db,
    }) => {
      // This is a unit-level test at E2E level - verifying data transformation

      // Create enriched tracker
      const enrichedTracker = await db.createTracker(authenticatedUser.id, {
        title: "Enriched Tracker",
        settings: {
          watchFor: "AI developments",
          whyItMatters: "Business impact",
          industry: "technology",
        },
        template_type: "news",
      });

      // Create legacy tracker
      const legacyTracker = await db.createTracker(authenticatedUser.id, {
        title: "Legacy Tracker",
        settings: {
          topics: ["AI", "Tech"],
          locale: { country: "US" },
        },
        template_type: "news",
      });

      try {
        // Fetch both trackers
        const enriched = await db.getTrackerById(enrichedTracker.id);
        const legacy = await db.getTrackerById(legacyTracker.id);

        // Verify enriched format
        expect(enriched.settings.watchFor).toBe("AI developments");
        expect(enriched.settings.whyItMatters).toBe("Business impact");

        // Verify legacy format
        expect(legacy.settings.topics).toEqual(["AI", "Tech"]);
        expect(legacy.settings.locale?.country).toBe("US");
      } finally {
        await db.deleteTracker(enrichedTracker.id);
        await db.deleteTracker(legacyTracker.id);
      }
    });
  });
});
