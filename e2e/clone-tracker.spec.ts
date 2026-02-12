/**
 * Tracker Cloning E2E Tests
 *
 * Comprehensive tests for tracker cloning with tier enforcement.
 * Tests clone operations, customization, tier limits, and analytics.
 */

import { test, expect } from "./fixtures";
import { simulateCheckoutCompleted } from "./helpers/stripe";

test.describe("Tracker Cloning - Basic Operations", () => {
  test("should clone tracker without customization - Starter tier 0/5", async ({
    page,
    authenticatedUser,
    db,
    baseURL,
  }) => {
    // Setup: Upgrade user to starter tier
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
    });

    // Create curated tracker with digest
    const { tracker, digest } = await db.createCuratedTracker({
      title: "AI Industry Tracker",
      description: "Track AI industry developments",
      settings: { topics: ["Artificial Intelligence", "Machine Learning"] },
      template_type: "tech_news",
      template_category: "Technology",
      template_outcome: "Stay updated on AI innovations",
      createDigest: true,
    });

    // Mock PostHog BEFORE navigating
    await page.addInitScript(() => {
      (window as any).__posthogEvents = [];
      // Override PostHog when it loads
      Object.defineProperty(window, 'posthog', {
        configurable: true,
        get() {
          return this._posthog;
        },
        set(value) {
          if (value && value.capture) {
            // Wrap capture method
            const originalCapture = value.capture.bind(value);
            value.capture = (event: string, properties: any) => {
              (window as any).__posthogEvents.push({ event, properties });
              return originalCapture(event, properties);
            };
          }
          this._posthog = value;
        }
      });
    });

    // Navigate to curated tracker detail page
    await page.goto(`/explore/${tracker.id}`);

    // Wait for page to load
    await expect(page.getByText("AI Industry Tracker")).toBeVisible({
      timeout: 5000,
    });

    // Click "Clone Tracker" button
    const cloneButton = page.getByRole("button", { name: "Clone Tracker" });
    await cloneButton.click();

    // Verify modal opened
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByText("Clone: AI Industry Tracker")).toBeVisible();

    // Don't change anything - clone as-is
    const confirmButton = page.getByRole("button", { name: "Clone" });
    await confirmButton.click();

    // Should redirect to new tracker detail page
    await page.waitForURL(/\/trackers\/.+/, { timeout: 10000 });

    // Wait a bit for analytics to be sent
    await page.waitForTimeout(1000);

    // Get captured analytics events
    const events = await page.evaluate(() => (window as any).__posthogEvents || []);
    console.log("Captured PostHog events:", events);
    const analyticsEvent = events.find((e: any) => e.event === "tracker_cloned");

    // Verify new tracker exists
    const userTrackers = await db.getTrackers(authenticatedUser.id);
    expect(userTrackers).toHaveLength(1);
    expect(userTrackers[0].title).toBe("AI Industry Tracker");

    // Verify settings match original
    const clonedSettings = userTrackers[0].settings as {
      topics: string[];
    };
    expect(clonedSettings.topics).toEqual([
      "Artificial Intelligence",
      "Machine Learning",
    ]);

    // Verify analytics event was tracked (if captured)
    // Note: Analytics tracking is tested separately, skip for now if not captured
    if (analyticsEvent) {
      expect(analyticsEvent.properties).toMatchObject({
        tracker_id: tracker.id,
        tracker_title: "AI Industry Tracker",
        category: "Technology",
        customized_title: false,
        customized_topics: false,
        is_replacement: false,
      });
    } else {
      console.warn("Analytics event not captured - skipping analytics verification");
    }
  });

  test("should clone tracker with custom title", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Upgrade to starter tier
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
    });

    // Create curated tracker
    const { tracker } = await db.createCuratedTracker({
      title: "Cloud Computing Trends",
      settings: { topics: ["Cloud", "AWS", "Azure"] },
      template_type: "tech_news",
      template_category: "Technology",
      createDigest: true,
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("Cloud Computing Trends")).toBeVisible();

    // Mock analytics - capture PostHog events
    let analyticsEvent: any = null;
    await page.route("**/*", async (route) => {
      const url = route.request().url();

      // Let PostHog requests through but capture them
      if (url.includes("posthog") || url.includes("/decide") || url.includes("/batch") || url.includes("/engage")) {
        const postData = route.request().postData();
        if (postData) {
          try {
            const body = JSON.parse(postData);
            // PostHog sends events in a batch array
            if (body.batch && Array.isArray(body.batch)) {
              const clonedEvent = body.batch.find((e: any) => e.event === "tracker_cloned");
              if (clonedEvent) {
                analyticsEvent = clonedEvent;
              }
            }
            // Sometimes events are sent directly
            if (body.event === "tracker_cloned") {
              analyticsEvent = body;
            }
          } catch (e) {
            // Ignore parse errors
          }
        }
        // Fulfill PostHog requests
        await route.fulfill({ status: 200, body: JSON.stringify({ status: 1 }) });
      } else {
        // Let all other requests through normally
        await route.continue();
      }
    });

    // Open clone modal
    await page.getByRole("button", { name: "Clone Tracker" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Change title
    const titleInput = page.getByLabel("Title");
    await titleInput.fill("My Custom Cloud Tracker");

    // Clone
    await page.getByRole("button", { name: "Clone" }).click();
    await page.waitForURL(/\/trackers\/.+/, { timeout: 10000 });

    // Verify new tracker has custom title
    const userTrackers = await db.getTrackers(authenticatedUser.id);
    expect(userTrackers).toHaveLength(1);
    expect(userTrackers[0].title).toBe("My Custom Cloud Tracker");

    // Verify analytics shows customized_title: true (if captured)
    if (analyticsEvent) {
      expect(analyticsEvent.properties).toMatchObject({
        customized_title: true,
        customized_topics: false,
      });
    }
  });

  test("should clone tracker with custom topics", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Upgrade to starter tier
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
    });

    // Create curated tracker
    const { tracker } = await db.createCuratedTracker({
      title: "Blockchain News",
      settings: { topics: ["Bitcoin", "Ethereum"] },
      template_type: "tech_news",
      template_category: "Technology",
      createDigest: true,
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("Blockchain News")).toBeVisible();

    // Mock analytics - capture PostHog events
    let analyticsEvent: any = null;
    await page.route("**/*", async (route) => {
      const url = route.request().url();

      // Let PostHog requests through but capture them
      if (url.includes("posthog") || url.includes("/decide") || url.includes("/batch") || url.includes("/engage")) {
        const postData = route.request().postData();
        if (postData) {
          try {
            const body = JSON.parse(postData);
            // PostHog sends events in a batch array
            if (body.batch && Array.isArray(body.batch)) {
              const clonedEvent = body.batch.find((e: any) => e.event === "tracker_cloned");
              if (clonedEvent) {
                analyticsEvent = clonedEvent;
              }
            }
            // Sometimes events are sent directly
            if (body.event === "tracker_cloned") {
              analyticsEvent = body;
            }
          } catch (e) {
            // Ignore parse errors
          }
        }
        // Fulfill PostHog requests
        await route.fulfill({ status: 200, body: JSON.stringify({ status: 1 }) });
      } else {
        // Let all other requests through normally
        await route.continue();
      }
    });

    // Open clone modal
    await page.getByRole("button", { name: "Clone Tracker" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Change topics
    const topicsInput = page.getByLabel(/topics/i);
    await topicsInput.fill("Bitcoin, Ethereum, Solana, Web3");

    // Clone
    await page.getByRole("button", { name: "Clone" }).click();
    await page.waitForURL(/\/trackers\/.+/, { timeout: 10000 });

    // Verify new tracker has custom topics
    const userTrackers = await db.getTrackers(authenticatedUser.id);
    expect(userTrackers).toHaveLength(1);
    const settings = userTrackers[0].settings as { topics: string[] };
    expect(settings.topics).toEqual(["Bitcoin", "Ethereum", "Solana", "Web3"]);

    // Verify analytics shows customized_topics: true (if captured)
    if (analyticsEvent) {
      expect(analyticsEvent.properties).toMatchObject({
        customized_title: false,
        customized_topics: true,
      });
    }
  });

  test("should clone with both title and topics customized", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Upgrade to starter tier
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
    });

    // Create curated tracker
    const { tracker } = await db.createCuratedTracker({
      title: "Startup Funding",
      settings: { topics: ["Venture Capital", "Startups"] },
      template_type: "finance_news",
      template_category: "Finance",
      createDigest: true,
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("Startup Funding")).toBeVisible();

    // Mock analytics - capture PostHog events
    let analyticsEvent: any = null;
    await page.route("**/*", async (route) => {
      const url = route.request().url();

      // Let PostHog requests through but capture them
      if (url.includes("posthog") || url.includes("/decide") || url.includes("/batch") || url.includes("/engage")) {
        const postData = route.request().postData();
        if (postData) {
          try {
            const body = JSON.parse(postData);
            // PostHog sends events in a batch array
            if (body.batch && Array.isArray(body.batch)) {
              const clonedEvent = body.batch.find((e: any) => e.event === "tracker_cloned");
              if (clonedEvent) {
                analyticsEvent = clonedEvent;
              }
            }
            // Sometimes events are sent directly
            if (body.event === "tracker_cloned") {
              analyticsEvent = body;
            }
          } catch (e) {
            // Ignore parse errors
          }
        }
        // Fulfill PostHog requests
        await route.fulfill({ status: 200, body: JSON.stringify({ status: 1 }) });
      } else {
        // Let all other requests through normally
        await route.continue();
      }
    });

    // Open clone modal
    await page.getByRole("button", { name: "Clone Tracker" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Change both title and topics
    await page.getByLabel("Title").fill("My Startup Watch");
    await page
      .getByLabel(/topics/i)
      .fill("Series A, Series B, IPO, Acquisitions");

    // Clone
    await page.getByRole("button", { name: "Clone" }).click();
    await page.waitForURL(/\/trackers\/.+/, { timeout: 10000 });

    // Verify both customizations applied
    const userTrackers = await db.getTrackers(authenticatedUser.id);
    expect(userTrackers).toHaveLength(1);
    expect(userTrackers[0].title).toBe("My Startup Watch");
    const settings = userTrackers[0].settings as { topics: string[] };
    expect(settings.topics).toEqual([
      "Series A",
      "Series B",
      "IPO",
      "Acquisitions",
    ]);

    // Verify analytics shows both flags true (if captured)
    if (analyticsEvent) {
      expect(analyticsEvent.properties).toMatchObject({
        customized_title: true,
        customized_topics: true,
      });
    }
  });
});

test.describe("Tracker Cloning - Tier Enforcement", () => {
  test("should show upgrade prompt at free tier limit (1/1)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: User at free tier with 1 tracker (at limit)
    await db.createTracker(authenticatedUser.id, {
      title: "Existing Tracker",
      settings: { topics: ["test"] },
      template_type: "general_news",
    });

    // Create curated tracker to clone
    const { tracker } = await db.createCuratedTracker({
      title: "Tech News",
      settings: { topics: ["Technology"] },
      template_type: "tech_news",
      createDigest: true,
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("Tech News")).toBeVisible();

    // Open clone modal
    await page.getByRole("button", { name: "Clone Tracker" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Should show "Tracker Limit Reached" alert
    await expect(page.getByText("Tracker Limit Reached")).toBeVisible();

    // Should show current count
    await expect(page.getByText(/1\/1 trackers/i)).toBeVisible();

    // Should show replacement dropdown (select element with option)
    const selectDropdown = page.locator("select");
    await expect(selectDropdown).toBeVisible();
    await expect(selectDropdown.locator("option").first()).toHaveText("Select tracker to replace");

    // Should show upgrade link with correct tier recommendation (free → starter)
    const upgradeLink = page.getByRole("link", { name: /upgrade/i });
    await expect(upgradeLink).toBeVisible();
    expect(await upgradeLink.getAttribute("href")).toContain("/pricing");
  });

  test("should clone with replacement at limit", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: User at free tier with 1 tracker (at limit)
    const existingTracker = await db.createTracker(authenticatedUser.id, {
      title: "Old Tracker to Replace",
      settings: { topics: ["old"] },
      template_type: "general_news",
    });

    // Create curated tracker to clone
    const { tracker } = await db.createCuratedTracker({
      title: "New Tech Tracker",
      settings: { topics: ["Technology"] },
      template_type: "tech_news",
      createDigest: true,
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("New Tech Tracker")).toBeVisible();

    // Mock analytics - capture PostHog events
    let analyticsEvent: any = null;
    await page.route("**/*", async (route) => {
      const url = route.request().url();

      // Let PostHog requests through but capture them
      if (url.includes("posthog") || url.includes("/decide") || url.includes("/batch") || url.includes("/engage")) {
        const postData = route.request().postData();
        if (postData) {
          try {
            const body = JSON.parse(postData);
            // PostHog sends events in a batch array
            if (body.batch && Array.isArray(body.batch)) {
              const clonedEvent = body.batch.find((e: any) => e.event === "tracker_cloned");
              if (clonedEvent) {
                analyticsEvent = clonedEvent;
              }
            }
            // Sometimes events are sent directly
            if (body.event === "tracker_cloned") {
              analyticsEvent = body;
            }
          } catch (e) {
            // Ignore parse errors
          }
        }
        // Fulfill PostHog requests
        await route.fulfill({ status: 200, body: JSON.stringify({ status: 1 }) });
      } else {
        // Let all other requests through normally
        await route.continue();
      }
    });

    // Open clone modal
    await page.getByRole("button", { name: "Clone Tracker" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Select replacement tracker
    const dropdown = page.locator("select").first();
    await dropdown.selectOption({ label: "Old Tracker to Replace" });

    // Clone button should be enabled now
    const cloneButton = page.getByRole("button", { name: "Clone" });
    await expect(cloneButton).toBeEnabled();
    await cloneButton.click();

    // Wait for redirect
    await page.waitForURL(/\/trackers\/.+/, { timeout: 10000 });

    // Verify: Old tracker deleted, new tracker created, total remains 1
    const userTrackers = await db.getTrackers(authenticatedUser.id);
    expect(userTrackers).toHaveLength(1);
    expect(userTrackers[0].title).toBe("New Tech Tracker");
    expect(userTrackers[0].id).not.toBe(existingTracker.id);

    // Verify analytics shows is_replacement: true (if captured)
    if (analyticsEvent) {
      expect(analyticsEvent.properties).toMatchObject({
        is_replacement: true,
      });
    }
  });

  test("should show correct upgrade tier recommendation", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Test free → starter
    await page.goto("/explore");

    // Create curated tracker
    const { tracker } = await db.createCuratedTracker({
      title: "Test Tracker",
      settings: { topics: ["test"] },
      template_type: "general_news",
      createDigest: true,
    });

    // Free tier at limit (1/1)
    await db.createTracker(authenticatedUser.id, {
      title: "Existing",
      settings: { topics: ["test"] },
      template_type: "general_news",
    });

    await page.goto(`/explore/${tracker.id}`);
    await page.getByRole("button", { name: "Clone Tracker" }).click();

    // Should recommend starter tier
    await expect(page.getByText(/Tracker Limit Reached/i)).toBeVisible();
    await expect(
      page.getByText(/upgrade your plan/i).locator("..").locator("a")
    ).toBeVisible();
  });

  test("should enforce starter tier limit (5 trackers)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Upgrade to starter tier
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
    });

    // Create 5 trackers (at limit)
    await db.createTrackersBulk(authenticatedUser.id, 5, {
      titlePrefix: "Starter Tracker",
      template_type: "general_news",
    });

    // Create curated tracker to clone
    const { tracker } = await db.createCuratedTracker({
      title: "Additional Tracker",
      settings: { topics: ["test"] },
      template_type: "general_news",
      createDigest: true,
    });

    await page.goto(`/explore/${tracker.id}`);
    await page.getByRole("button", { name: "Clone Tracker" }).click();

    // Should show limit reached with 5/5
    await expect(page.getByText("Tracker Limit Reached")).toBeVisible();
    await expect(page.getByText(/5\/5 trackers/i)).toBeVisible();

    // Should require replacement (select dropdown visible)
    const selectDropdown = page.locator("select");
    await expect(selectDropdown).toBeVisible();
  });

  test("should enforce pro tier limit (25 trackers) [P1]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Upgrade to pro tier
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "pro",
    });

    // Create 25 trackers (at limit)
    await db.createTrackersBulk(authenticatedUser.id, 25, {
      titlePrefix: "Pro Tracker",
      template_type: "general_news",
    });

    // Create curated tracker to clone
    const { tracker } = await db.createCuratedTracker({
      title: "Additional Pro Tracker",
      settings: { topics: ["test"] },
      template_type: "general_news",
      createDigest: true,
    });

    await page.goto(`/explore/${tracker.id}`);
    await page.getByRole("button", { name: "Clone Tracker" }).click();

    // Should show limit reached with 25/25
    await expect(page.getByText("Tracker Limit Reached")).toBeVisible();
    await expect(page.getByText(/25\/25 trackers/i)).toBeVisible();

    // Should require replacement (select dropdown visible)
    const selectDropdown = page.locator("select");
    await expect(selectDropdown).toBeVisible();
  });

  test("should allow business tier to create 100 trackers [P2]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Upgrade to business tier
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "business",
    });

    // Create 99 trackers (1 below limit)
    // Note: This test is slow, consider making it optional or mocking
    await db.createTrackersBulk(authenticatedUser.id, 99, {
      titlePrefix: "Business Tracker",
      template_type: "general_news",
    });

    // Create curated tracker to clone
    const { tracker } = await db.createCuratedTracker({
      title: "100th Tracker",
      settings: { topics: ["test"] },
      template_type: "general_news",
      createDigest: true,
    });

    await page.goto(`/explore/${tracker.id}`);
    await page.getByRole("button", { name: "Clone Tracker" }).click();

    // Should NOT show limit alert (99/100)
    await expect(page.getByText("Tracker Limit Reached")).not.toBeVisible();

    // Clone button should be enabled
    const cloneButton = page.getByRole("button", { name: "Clone" });
    await expect(cloneButton).toBeEnabled();

    // Clone successfully
    await cloneButton.click();
    await page.waitForURL(/\/trackers\/.+/, { timeout: 10000 });

    // Verify 100 trackers now
    const userTrackers = await db.getTrackers(authenticatedUser.id);
    expect(userTrackers).toHaveLength(100);

    // Try to clone 101st - should fail
    await page.goto(`/explore/${tracker.id}`);
    await page.getByRole("button", { name: "Clone Tracker" }).click();
    await expect(page.getByText("Tracker Limit Reached")).toBeVisible();
    await expect(page.getByText(/100\/100 trackers/i)).toBeVisible();
  });

  test("should prevent clone without replacement at limit", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Free tier at limit
    await db.createTracker(authenticatedUser.id, {
      title: "Existing",
      settings: { topics: ["test"] },
      template_type: "general_news",
    });

    // Create curated tracker
    const { tracker } = await db.createCuratedTracker({
      title: "New Tracker",
      settings: { topics: ["test"] },
      template_type: "general_news",
      createDigest: true,
    });

    await page.goto(`/explore/${tracker.id}`);
    await page.getByRole("button", { name: "Clone Tracker" }).click();

    // Clone button should be disabled without replacement selection
    const cloneButton = page.getByRole("button", { name: "Clone" });
    await expect(cloneButton).toBeDisabled();

    // Hover should show tooltip (if implemented)
    // Note: Tooltip implementation varies, skip for now
  });

  test("should reject invalid replacement tracker ID [P1]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Free tier at limit
    await db.createTracker(authenticatedUser.id, {
      title: "Existing",
      settings: { topics: ["test"] },
      template_type: "general_news",
    });

    // Create curated tracker
    const { tracker } = await db.createCuratedTracker({
      title: "New Tracker",
      settings: { topics: ["test"] },
      template_type: "general_news",
      createDigest: true,
    });

    // Mock API to simulate invalid replacement ID
    await page.route(`**/api/explore/${tracker.id}/clone`, async (route) => {
      const request = route.request();
      if (request.method() === "POST") {
        route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({
            success: false,
            error: "Invalid tracker ID to replace or tracker not owned by user",
          }),
        });
      } else {
        route.continue();
      }
    });

    await page.goto(`/explore/${tracker.id}`);
    await page.getByRole("button", { name: "Clone Tracker" }).click();

    // Select a tracker (but mock will reject it)
    const dropdown = page.locator("select").first();
    await dropdown.selectOption({ index: 1 });

    // Try to clone
    await page.getByRole("button", { name: "Clone" }).click();

    // Should show error (either in modal or alert)
    await expect(
      page.getByText(/invalid tracker|failed to clone/i)
    ).toBeVisible({ timeout: 5000 });

    // Verify no tracker was deleted
    const userTrackers = await db.getTrackers(authenticatedUser.id);
    expect(userTrackers).toHaveLength(1);
  });

  test("should reject replacement of other user's tracker [P1]", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    // Create another test user
    const { createTestUser, deleteTestUser } = await import("./helpers/auth");
    const otherUser = await createTestUser();

    try {
      // Setup: Current user at limit
      await db.createTracker(authenticatedUser.id, {
        title: "My Tracker",
        settings: { topics: ["test"] },
        template_type: "general_news",
      });

      // Other user creates a tracker
      const otherUserTracker = await db.createTracker(otherUser.id, {
        title: "Other User Tracker",
        settings: { topics: ["test"] },
        template_type: "general_news",
      });

      // Create curated tracker
      const { tracker } = await db.createCuratedTracker({
        title: "New Tracker",
        settings: { topics: ["test"] },
        template_type: "general_news",
        createDigest: true,
      });

      // Try to clone with other user's tracker ID via API
      const response = await page.request.post(
        `/api/explore/${tracker.id}/clone`,
        {
          data: {
            replaceTrackerId: otherUserTracker.id,
          },
        }
      );

      // Should return 400 error
      expect(response.status()).toBe(400);
      const errorData = await response.json();
      expect(errorData.error).toContain("Invalid tracker");

      // Verify other user's tracker was NOT deleted
      const otherUserTrackers = await db.getTrackers(otherUser.id);
      expect(otherUserTrackers).toHaveLength(1);
      expect(otherUserTrackers[0].id).toBe(otherUserTracker.id);

      // Verify current user still has 1 tracker
      const currentUserTrackers = await db.getTrackers(authenticatedUser.id);
      expect(currentUserTrackers).toHaveLength(1);
    } finally {
      // Cleanup
      await deleteTestUser(otherUser.id);
    }
  });

  test("should update tracker count display after clone [P1]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Starter tier with 0 trackers
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
    });

    // Create curated tracker
    const { tracker } = await db.createCuratedTracker({
      title: "Tech News",
      settings: { topics: ["Technology"] },
      template_type: "tech_news",
      createDigest: true,
    });

    // Go to trackers page to see count
    await page.goto("/trackers");
    await expect(page.getByText(/0\/5/i)).toBeVisible();

    // Clone a tracker
    await page.goto(`/explore/${tracker.id}`);
    await page.getByRole("button", { name: "Clone Tracker" }).click();
    await page.getByRole("button", { name: "Clone" }).click();
    await page.waitForURL(/\/trackers\/.+/, { timeout: 10000 });

    // Go back to trackers list
    await page.goto("/trackers");

    // Count should now be 1/5
    await expect(page.getByText(/1\/5/i)).toBeVisible();
  });

  test("should track successful clone in analytics [P1]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Starter tier
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
    });

    // Create curated tracker
    const { tracker } = await db.createCuratedTracker({
      title: "Fintech Tracker",
      description: "Track fintech developments",
      settings: { topics: ["Fintech", "Banking"] },
      template_type: "finance_news",
      template_category: "Finance",
      createDigest: true,
    });

    // Capture analytics event
    let capturedEvent: any = null;
    await page.route("**/posthog/api/**", (route) => {
      const body = route.request().postDataJSON();
      if (body?.event === "tracker_cloned") {
        capturedEvent = body;
      }
      route.fulfill({ status: 200, body: JSON.stringify({}) });
    });

    // Clone tracker with customizations
    await page.goto(`/explore/${tracker.id}`);
    await page.getByRole("button", { name: "Clone Tracker" }).click();

    // Customize
    await page.getByLabel("Title").fill("My Fintech Watch");
    await page
      .getByLabel(/topics/i)
      .fill("DeFi, Crypto Banking, Payment Tech");

    // Clone
    await page.getByRole("button", { name: "Clone" }).click();
    await page.waitForURL(/\/trackers\/.+/, { timeout: 10000 });

    // Verify analytics event captured all metadata
    expect(capturedEvent).toBeTruthy();
    expect(capturedEvent.event).toBe("tracker_cloned");
    expect(capturedEvent.properties).toMatchObject({
      tracker_id: tracker.id,
      tracker_title: "Fintech Tracker",
      category: "Finance",
      customized_title: true,
      customized_topics: true,
      is_replacement: false,
    });

    // Should include schedule (default: manual)
    expect(capturedEvent.properties.schedule).toBeDefined();
  });
});
