/**
 * Complete User Journey E2E Tests
 *
 * Tests the complete flow from signup to asking questions about a development:
 * 1. Signup with email/password
 * 2. Complete onboarding (set topics)
 * 3. Navigate to trackers page
 * 4. Create a tracker
 * 5. Generate/view the tracker's digest via explore page
 * 6. Click on a specific development/story
 * 7. Navigate to the Ask/Chat Q&A page
 * 8. Submit a question
 */

import { test as base, expect } from "@playwright/test";
import { test } from "./fixtures";
import * as auth from "./helpers/auth";
import * as database from "./helpers/database";

base.describe("Complete User Journey", () => {
  base("should complete full journey from signup to asking questions", async ({
    page,
  }) => {
    const testEmail = `journey-test-${Date.now()}@example.com`;
    const testPassword = "SecurePassword123!";
    let userId: string | null = null;
    let trackerId: string | null = null;

    try {
      // ========================================================================
      // STEP 1: Signup with email/password
      // ========================================================================
      await page.goto("/signup", { waitUntil: "networkidle" });

      // Wait for form to load
      await page.waitForSelector('input[type="email"]', { timeout: 10000 });

      // Fill signup form
      await page.getByLabel("Email").fill(testEmail);
      await page.locator("#password").fill(testPassword);

      // Submit form
      await page.getByRole("button", { name: /create account/i }).click();

      // Should redirect to onboarding
      await page.waitForURL("/onboarding", { timeout: 15000 });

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
      // STEP 2: Complete onboarding (set topics)
      // ========================================================================
      await expect(
        page.getByText("Welcome to News Aggregator")
      ).toBeVisible({ timeout: 10000 });

      // Fill topics
      await page.getByLabel("Topic 1").fill("Artificial Intelligence");
      await page.getByLabel("Topic 2").fill("Climate Technology");

      // Submit onboarding form
      await page.getByRole("button", { name: /^continue$/i }).click();

      // Should redirect to trackers page
      await page.waitForURL("/trackers", { timeout: 10000 });

      // Verify preferences saved to localStorage
      const prefs = await page.evaluate(() => {
        const stored = localStorage.getItem("prefs");
        return stored ? JSON.parse(stored) : null;
      });

      expect(prefs).toBeTruthy();
      expect(prefs.topics).toContain("Artificial Intelligence");
      expect(prefs.topics).toContain("Climate Technology");

      // ========================================================================
      // STEP 3: Navigate to trackers page (already there)
      // ========================================================================
      await expect(
        page.getByRole("heading", { name: /my trackers/i })
      ).toBeVisible({ timeout: 10000 });

      // ========================================================================
      // STEP 4: Create a tracker via API (simulating the create tracker flow)
      // ========================================================================
      if (userId) {
        // Create tracker directly via database helper
        const tracker = await database.createTracker(userId, {
          title: "AI & Climate Tech News",
          description: "Latest developments in AI and climate technology",
          settings: {
            topics: ["Artificial Intelligence", "Climate Technology"],
            locale: "US-US",
            timeframe: "24h",
            maxStories: 5,
          },
          template_type: "daily_digest",
        });

        trackerId = tracker.id;
        expect(trackerId).toBeTruthy();

        // Refresh the page to see the new tracker
        await page.reload();

        // Verify tracker appears on the page
        await expect(
          page.getByText("AI & Climate Tech News").first()
        ).toBeVisible({ timeout: 10000 });
      }

      // ========================================================================
      // STEP 5: Generate a digest using the API (simulating digest generation)
      // ========================================================================
      // Trigger digest generation by making API call
      const digestResponse = await page.evaluate(async (preferences) => {
        const response = await fetch("/api/digest/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(preferences),
        });
        return response.json();
      }, prefs);

      expect(digestResponse.success).toBe(true);
      expect(digestResponse.data).toBeTruthy();
      expect(digestResponse.data.developments).toBeTruthy();
      expect(digestResponse.data.developments.length).toBeGreaterThan(0);

      // Get the first development for testing
      const firstDevelopment = digestResponse.data.developments[0];
      const developmentId = firstDevelopment.id;

      // ========================================================================
      // STEP 6: Click on a specific development/story
      // ========================================================================
      // Navigate directly to the development detail page
      await page.goto(`/development/${developmentId}`);

      // Wait for development detail page to load
      await expect(page.getByText(firstDevelopment.title)).toBeVisible({
        timeout: 15000,
      });

      // Verify development content is displayed
      await expect(page.getByRole("heading", { name: /summary/i })).toBeVisible();
      await expect(page.getByRole("heading", { name: /why it matters/i })).toBeVisible();
      await expect(page.getByRole("heading", { name: /sources/i })).toBeVisible();

      // Verify "Ask a Question" button is present
      const askButton = page.getByRole("button", { name: /ask a question/i });
      await expect(askButton).toBeVisible();

      // ========================================================================
      // STEP 7: Navigate to the Ask/Chat Q&A page
      // ========================================================================
      await askButton.click();

      // Should navigate to chat page
      await page.waitForURL(`/development/${developmentId}/chat`, {
        timeout: 10000,
      });

      // Verify chat page loaded
      await expect(page.getByText("Ask Questions")).toBeVisible({
        timeout: 10000,
      });

      // Verify the development title is shown
      await expect(page.getByText(firstDevelopment.title)).toBeVisible();

      // Verify empty state message
      await expect(page.getByText(/no messages yet/i)).toBeVisible();

      // ========================================================================
      // STEP 8: Submit a question
      // ========================================================================
      const questionText = "What are the key implications of this development?";

      // Find the input field and enter a question
      const chatInput = page.getByPlaceholder(
        /ask a question about this development/i
      );
      await expect(chatInput).toBeVisible();

      await chatInput.fill(questionText);

      // Verify Send button is enabled
      const sendButton = page.getByRole("button", { name: /send/i });
      await expect(sendButton).toBeEnabled();

      // Click Send button
      await sendButton.click();

      // Verify user message appears in chat
      await expect(page.getByText(questionText)).toBeVisible({
        timeout: 5000,
      });

      // Verify assistant is responding (loading state)
      await expect(
        page.locator(".animate-bounce").first()
      ).toBeVisible({ timeout: 2000 });

      // Wait for assistant response to appear
      await expect(
        page.getByText(/I understand you're asking about/i)
      ).toBeVisible({ timeout: 10000 });

      // Verify input field is cleared and ready for next message
      await expect(chatInput).toHaveValue("");

      // Verify Send button is disabled when input is empty
      await expect(sendButton).toBeDisabled();

      // ========================================================================
      // VERIFICATION: Complete journey successful
      // ========================================================================
      console.log("✅ Complete user journey test passed!");
      console.log(`- User: ${testEmail}`);
      console.log(`- Tracker: ${trackerId}`);
      console.log(`- Development: ${developmentId}`);
    } finally {
      // ========================================================================
      // CLEANUP: Delete test user and associated data
      // ========================================================================
      if (userId) {
        // Delete trackers first (due to foreign key constraints)
        if (trackerId) {
          await database.deleteTracker(trackerId);
        }

        // Delete user (this will cascade delete profile)
        await auth.deleteTestUser(userId);
      }
    }
  });

  test("should handle missing preferences gracefully", async ({
    page,
    authenticatedUser,
  }) => {
    // Clear localStorage to simulate missing preferences
    await page.goto("/trackers");

    await page.evaluate(() => {
      localStorage.removeItem("prefs");
    });

    // Navigate to development page without preferences
    await page.goto("/development/some-id");

    // Should show error about missing preferences
    await expect(
      page.getByText(/no preferences found/i)
    ).toBeVisible({ timeout: 10000 });

    // Should show link back to feed/onboarding
    await expect(page.getByRole("button", { name: /back to feed/i })).toBeVisible();
  });

  test("should handle non-existent development gracefully", async ({
    page,
    authenticatedUser,
  }) => {
    // Set up valid preferences
    await page.goto("/onboarding");
    await page.getByLabel("Topic 1").fill("Technology");
    await page.getByRole("button", { name: /^continue$/i }).click();
    await page.waitForURL("/trackers");

    // Navigate to non-existent development
    await page.goto("/development/non-existent-id");

    // Should show error about development not found
    await expect(
      page.getByText(/development not found/i)
    ).toBeVisible({ timeout: 15000 });

    // Should show link back to feed
    await expect(page.getByRole("button", { name: /back to feed/i })).toBeVisible();
  });

  test("should maintain chat state during conversation", async ({
    page,
    authenticatedUser,
  }) => {
    // Set up preferences
    await page.goto("/onboarding");
    await page.getByLabel("Topic 1").fill("Technology");
    await page.getByRole("button", { name: /^continue$/i }).click();
    await page.waitForURL("/trackers");

    // Get preferences
    const prefs = await page.evaluate(() => {
      const stored = localStorage.getItem("prefs");
      return stored ? JSON.parse(stored) : null;
    });

    // Generate digest
    const digestResponse = await page.evaluate(async (preferences) => {
      const response = await fetch("/api/digest/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preferences),
      });
      return response.json();
    }, prefs);

    const developmentId = digestResponse.data.developments[0].id;

    // Navigate to chat page
    await page.goto(`/development/${developmentId}/chat`);

    // Send first message
    const chatInput = page.getByPlaceholder(
      /ask a question about this development/i
    );
    await chatInput.fill("First question");
    await page.getByRole("button", { name: /send/i }).click();

    // Wait for response
    await expect(
      page.getByText(/I understand you're asking about/i)
    ).toBeVisible({ timeout: 10000 });

    // Send second message
    await chatInput.fill("Second question");
    await page.getByRole("button", { name: /send/i }).click();

    // Verify both messages are still visible (use first() to avoid strict mode violation)
    await expect(page.getByText("First question").first()).toBeVisible();
    await expect(page.getByText("Second question").first()).toBeVisible();

    // Verify we have multiple assistant responses
    const assistantMessages = page.locator(
      'div:has-text("I understand you\'re asking about")'
    );
    await expect(assistantMessages).toHaveCount(2, { timeout: 10000 });
  });

  test("should allow navigation between detail and chat pages", async ({
    page,
    authenticatedUser,
  }) => {
    // Set up preferences
    await page.goto("/onboarding");
    await page.getByLabel("Topic 1").fill("Technology");
    await page.getByRole("button", { name: /^continue$/i }).click();
    await page.waitForURL("/trackers");

    // Get preferences and generate digest
    const prefs = await page.evaluate(() => {
      const stored = localStorage.getItem("prefs");
      return stored ? JSON.parse(stored) : null;
    });

    const digestResponse = await page.evaluate(async (preferences) => {
      const response = await fetch("/api/digest/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preferences),
      });
      return response.json();
    }, prefs);

    const developmentId = digestResponse.data.developments[0].id;

    // Start on detail page
    await page.goto(`/development/${developmentId}`);
    await expect(page.getByRole("heading", { name: /summary/i })).toBeVisible({ timeout: 10000 });

    // Navigate to chat
    await page.getByRole("button", { name: /ask a question/i }).click();
    await page.waitForURL(`/development/${developmentId}/chat`);
    await expect(page.getByText("Ask Questions")).toBeVisible();

    // Navigate back to detail
    await page.getByRole("button", { name: /back to development/i }).click();
    await page.waitForURL(`/development/${developmentId}`);
    await expect(page.getByRole("heading", { name: /summary/i })).toBeVisible();
  });
});
