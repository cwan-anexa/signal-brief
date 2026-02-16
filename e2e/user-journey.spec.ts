/**
 * Complete User Journey E2E Tests
 *
 * Tests the complete flow from signup to tracker creation:
 * 1. Signup with email/password
 * 2. Create a tracker (replaces old onboarding flow)
 * 3. Navigate to trackers page
 * 4. Verify tracker appears
 * 5. Test tracker creation validation and options
 *
 * TODO: First test (signup flow) is SKIPPED due to Clerk auth migration.
 * Need to implement Clerk test user creation before re-enabling.
 * Other tests use authenticatedUser fixture (also needs Clerk setup).
 */

import { test as base, expect } from "@playwright/test";
import { test } from "./fixtures";
import * as auth from "./helpers/auth";
import * as database from "./helpers/database";
import { waitForNavigation, waitForComponentLoad } from "./helpers/wait";

// Skip the signup test until Clerk testing setup is complete
base.skip();

base.describe("Complete User Journey", () => {
  base("should complete full journey from signup to tracker creation", async ({
    page,
  }) => {
    const testEmail = `journey-test-${Date.now()}@example.com`;
    const testPassword = "SecurePassword123!";
    let userId: string | null = null;

    try {
      // ========================================================================
      // STEP 1: Signup with email/password
      // ========================================================================
      // Updated route from /signup to /sign-up for Clerk migration
      await page.goto("/sign-up", { waitUntil: "networkidle" });

      // Wait for form to load
      await page.waitForSelector('input[type="email"]', { timeout: 10000 });

      // Fill signup form
      await page.getByLabel("Email").fill(testEmail);
      await page.locator("#password").fill(testPassword);

      // Submit form
      await page.getByRole("button", { name: /create account/i }).click();

      // Should redirect to tracker creation page
      await waitForNavigation(page, /\/tracker\/create/);

      // Get user ID from database for cleanup
      const supabase = auth.getSupabaseAdmin();
      const { data: authData } = await supabase.auth.admin.listUsers();
      const user = authData.users.find((u) => u.email === testEmail);
      userId = user?.id || null;

      expect(userId).toBeTruthy();

      // Verify profile was created with free tier defaults
      if (userId) {
        const profile = await database.getProfile(userId);
        expect(profile).toBeTruthy();
        expect(profile?.subscription_tier).toBe("free");
      }

      // ========================================================================
      // STEP 2: Create a tracker (replaces onboarding flow)
      // ========================================================================
      await waitForComponentLoad(page, "tracker-create");

      await expect(
        page.getByText("Create Tracker")
      ).toBeVisible();

      // Fill topic (tracker creation uses a single topic field, not multiple)
      await page.getByLabel("Topic").fill("Artificial Intelligence");

      // Submit tracker creation form
      await page.getByRole("button", { name: /^continue$/i }).click();

      // Should redirect to trackers page
      await waitForNavigation(page, /\/trackers/);

      // ========================================================================
      // STEP 3: Verify trackers page loaded
      // ========================================================================
      await waitForComponentLoad(page, "trackers");

      await expect(
        page.getByRole("heading", { name: /my trackers/i })
      ).toBeVisible();

      // ========================================================================
      // STEP 4: Verify the created tracker appears
      // ========================================================================
      // The tracker was already created in STEP 2
      // Verify tracker appears on the page
      await expect(
        page.getByText("Artificial Intelligence").first()
      ).toBeVisible();

      // ========================================================================
      // STEP 5: Generate a digest for the tracker
      // ========================================================================
      // Get the tracker ID from the page (assume first tracker card is the one we created)
      const trackerCards = page.locator('[data-testid*="tracker-card"]');
      const firstTrackerCard = trackerCards.first();
      await expect(firstTrackerCard).toBeVisible();

      // Click "View Digest" or similar button to generate digest
      // For now, we'll skip the actual digest generation and development testing
      // since this requires significant changes to the flow

      // Note: The development/chat flow is tested separately in other E2E tests
      console.log("✅ User journey test - tracker creation flow completed successfully!");

    } finally {
      // ========================================================================
      // CLEANUP: Delete test user and associated data
      // ========================================================================
      if (userId) {
        // Delete user (this will cascade delete profile and trackers)
        await auth.deleteTestUser(userId);
      }
    }
  });

  test("should handle navigation to tracker creation from trackers page", async ({
    page,
    authenticatedUser,
  }) => {
    // Navigate to trackers page
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Click "Create Tracker" button
    const createButton = page.getByRole("button", { name: /create tracker/i });
    await expect(createButton).toBeVisible();
    await createButton.click();

    // Should navigate to tracker creation page
    await waitForNavigation(page, /\/tracker\/create/);
    await waitForComponentLoad(page, "tracker-create");

    // Verify tracker creation form is displayed
    await expect(page.getByText("Create Tracker")).toBeVisible();
    await expect(page.getByLabel("Topic")).toBeVisible();
  });

  test("should validate tracker topic input", async ({
    page,
    authenticatedUser,
  }) => {
    // Navigate to tracker creation page
    await page.goto("/tracker/create");
    await waitForComponentLoad(page, "tracker-create");

    // Try to submit without filling topic
    await page.getByRole("button", { name: /^continue$/i }).click();

    // Should show error
    await expect(page.getByText(/topic is required/i)).toBeVisible();

    // Should still be on tracker creation page
    await expect(page).toHaveURL(/\/tracker\/create/);
  });

  test("should enforce 50 character limit on topic", async ({
    page,
    authenticatedUser,
  }) => {
    // Navigate to tracker creation page
    await page.goto("/tracker/create");
    await waitForComponentLoad(page, "tracker-create");

    const longTopic = "A".repeat(60);

    // Try to fill topic with more than 50 characters
    const topicInput = page.getByLabel("Topic");
    await topicInput.fill(longTopic);

    // Input should be truncated to 50 characters
    const topicValue = await topicInput.inputValue();
    expect(topicValue.length).toBeLessThanOrEqual(50);

    // Character counter should show 50/50
    await expect(page.getByText(/50\/50/)).toBeVisible();
  });

  test("should allow changing locale and timeframe", async ({
    page,
    authenticatedUser,
  }) => {
    // Navigate to tracker creation page
    await page.goto("/tracker/create");
    await waitForComponentLoad(page, "tracker-create");

    // Fill topic
    await page.getByLabel("Topic").fill("Technology News");

    // Change locale (select element)
    await page.locator("#locale").selectOption("es-ES");

    // Change timeframe
    await page.locator("#timeframe").selectOption("7d");

    // Submit
    await page.getByRole("button", { name: /^continue$/i }).click();

    // Should navigate to trackers page
    await waitForNavigation(page, /\/trackers/);
    await waitForComponentLoad(page, "trackers");

    // Verify tracker was created
    await expect(page.getByText("Technology News").first()).toBeVisible();
  });
});
