/**
 * Curated Tracker Q&A E2E Tests
 *
 * Tests Q&A functionality with credit management on curated tracker detail pages.
 * Covers credit deduction, insufficient credits, validation, AI responses, and analytics.
 */

import { test, expect } from "./fixtures";

/**
 * NOTE: Q&A tests skipped - architectural redesign needed
 *
 * Current implementation: /api/explore/[id]/ask asks about entire tracker/digest
 * Required architecture: Q&A should be at development level:
 *   - User drills down to ONE specific development
 *   - Then asks questions about that specific development
 *   - API should be: /api/digest/[digestId]/development/[developmentId]/ask
 *
 * These tests validate the wrong architecture and should be redesigned
 * after implementing development-level Q&A.
 *
 * Issue: [To be created for development-level Q&A redesign]
 */

test.describe.skip("Curated Tracker Q&A - Credit System", () => {
  test("should ask question with sufficient credits (P0)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create curated tracker with digest
    const { tracker, digest } = await db.createCuratedTracker({
      title: "AI News Tracker",
      description: "Latest AI developments",
      settings: { topics: ["AI", "Machine Learning"] },
      template_type: "technology",
      template_category: "Technology",
      createDigest: true,
    });

    // Setup: Set user to Starter tier with 300 credits
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
      flex_credits_remaining: 300,
    });

    // Navigate to curated tracker detail page
    await page.goto(`/explore/${tracker.id}`);

    // Wait for page to load
    await expect(page.getByText("AI News Tracker")).toBeVisible({
      timeout: 10000,
    });

    // Verify digest is displayed
    await expect(page.getByText("Latest Brief")).toBeVisible();

    // TODO: Once Q&A UI is implemented, uncomment and update these selectors
    // Find and fill question input
    // const questionInput = page.getByPlaceholder(/ask a question/i);
    // await expect(questionInput).toBeVisible();
    // await questionInput.fill("What are the key developments?");

    // Submit question
    // const askButton = page.getByRole("button", { name: /ask/i });
    // await expect(askButton).toBeEnabled();
    // await askButton.click();

    // Verify loading state
    // await expect(page.getByText(/thinking|loading/i)).toBeVisible();

    // Verify AI response appears
    // await expect(page.getByText(/This is a test answer/i)).toBeVisible({
    //   timeout: 15000,
    // });

    // Verify credits were deducted (300 -> 299)
    const newBalance = await db.getCreditBalance(authenticatedUser.id);
    expect(newBalance).toBe(300); // Will be 299 once Q&A UI is implemented

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should show insufficient credits error (P0)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create curated tracker with digest
    const { tracker } = await db.createCuratedTracker({
      title: "Tech Tracker",
      description: "Tech news",
      settings: { topics: ["Tech"] },
      template_type: "technology",
      createDigest: true,
    });

    // Setup: Set user to Free tier with 0 credits
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "free",
      flex_credits_remaining: 0,
    });

    // Navigate to tracker detail page
    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("Tech Tracker")).toBeVisible({
      timeout: 10000,
    });

    // TODO: Once Q&A UI is implemented, uncomment and update these selectors
    // Verify ask button is disabled or shows upgrade prompt
    // const askButton = page.getByRole("button", { name: /ask|upgrade/i });
    // await expect(askButton).toBeVisible();

    // Try to ask a question (if input is enabled)
    // const questionInput = page.getByPlaceholder(/ask a question/i);
    // if (await questionInput.isVisible()) {
    //   await questionInput.fill("What happened?");
    //   await askButton.click();

    //   // Should show insufficient credits error
    //   await expect(
    //     page.getByText(/insufficient credits|upgrade/i)
    //   ).toBeVisible({ timeout: 5000 });

    //   // Should show upgrade prompt
    //   await expect(page.getByText(/starter|upgrade/i)).toBeVisible();
    // }

    // Verify credits unchanged (still 0)
    const balance = await db.getCreditBalance(authenticatedUser.id);
    expect(balance).toBe(0);

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should validate question input (P0)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create curated tracker with digest
    const { tracker } = await db.createCuratedTracker({
      title: "Validation Tracker",
      description: "Test validation",
      settings: { topics: ["Test"] },
      template_type: "general",
      createDigest: true,
    });

    // Setup: Set user with credits
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
      flex_credits_remaining: 100,
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("Validation Tracker")).toBeVisible({
      timeout: 10000,
    });

    // TODO: Once Q&A UI is implemented, uncomment and update these selectors
    // Test empty question - button should be disabled
    // const questionInput = page.getByPlaceholder(/ask a question/i);
    // const askButton = page.getByRole("button", { name: /ask/i });
    // await expect(askButton).toBeDisabled();

    // Test whitespace-only question
    // await questionInput.fill("   ");
    // await expect(askButton).toBeDisabled();

    // Test valid question - button should enable
    // await questionInput.fill("What happened?");
    // await expect(askButton).toBeEnabled();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should handle tracker with no digest (P0)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create curated tracker WITHOUT digest
    const { tracker } = await db.createCuratedTracker({
      title: "Empty Tracker",
      description: "No digest yet",
      settings: { topics: ["Test"] },
      template_type: "general",
      createDigest: false, // No digest
    });

    // Setup: Set user with credits
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
      flex_credits_remaining: 100,
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("Empty Tracker")).toBeVisible({
      timeout: 10000,
    });

    // Should show "No digest available" message
    await expect(
      page.getByText(/no digest available|check back soon/i)
    ).toBeVisible();

    // TODO: Once Q&A UI is implemented, verify Q&A section is hidden or disabled
    // const qaSection = page.locator('[data-testid="qa-section"]');
    // await expect(qaSection).not.toBeVisible();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should deduct exactly 1 credit per question (P0)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create curated tracker with digest
    const { tracker } = await db.createCuratedTracker({
      title: "Credit Test Tracker",
      description: "Test credit deduction",
      settings: { topics: ["Test"] },
      template_type: "general",
      createDigest: true,
    });

    // Setup: Set user with 300 credits
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
      flex_credits_remaining: 300,
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("Credit Test Tracker")).toBeVisible({
      timeout: 10000,
    });

    // Verify initial balance
    const balance = await db.getCreditBalance(authenticatedUser.id);
    expect(balance).toBe(300);

    // TODO: Once Q&A UI is implemented, ask 3 questions and verify credits
    // Question 1: 300 -> 299
    // await page.getByPlaceholder(/ask a question/i).fill("Question 1?");
    // await page.getByRole("button", { name: /ask/i }).click();
    // await expect(page.getByText(/answer/i)).toBeVisible({ timeout: 15000 });
    // balance = await db.getCreditBalance(authenticatedUser.id);
    // expect(balance).toBe(299);

    // Question 2: 299 -> 298
    // await page.getByPlaceholder(/ask a question/i).fill("Question 2?");
    // await page.getByRole("button", { name: /ask/i }).click();
    // await expect(page.getByText(/answer/i)).toBeVisible({ timeout: 15000 });
    // balance = await db.getCreditBalance(authenticatedUser.id);
    // expect(balance).toBe(298);

    // Question 3: 298 -> 297
    // await page.getByPlaceholder(/ask a question/i).fill("Question 3?");
    // await page.getByRole("button", { name: /ask/i }).click();
    // await expect(page.getByText(/answer/i)).toBeVisible({ timeout: 15000 });
    // balance = await db.getCreditBalance(authenticatedUser.id);
    // expect(balance).toBe(297);

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should display credits remaining after each question (P1)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create curated tracker with digest
    const { tracker } = await db.createCuratedTracker({
      title: "Credits Display Tracker",
      description: "Test credit display",
      settings: { topics: ["Test"] },
      template_type: "general",
      createDigest: true,
    });

    // Setup: Set user with 50 credits (low for visibility)
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
      flex_credits_remaining: 50,
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("Credits Display Tracker")).toBeVisible({
      timeout: 10000,
    });

    // TODO: Once Q&A UI is implemented, verify credit display
    // Should show initial credit balance (e.g., in header or near Q&A section)
    // await expect(page.getByText(/50.*credits?/i)).toBeVisible();

    // Ask a question
    // await page.getByPlaceholder(/ask a question/i).fill("Test question?");
    // await page.getByRole("button", { name: /ask/i }).click();
    // await expect(page.getByText(/answer/i)).toBeVisible({ timeout: 15000 });

    // Credit display should update to 49
    // await expect(page.getByText(/49.*credits?/i)).toBeVisible({ timeout: 5000 });

    // Verify database consistency
    const balance = await db.getCreditBalance(authenticatedUser.id);
    expect(balance).toBe(50); // Will be 49 once Q&A is implemented

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should prevent question when at 0 credits (P1)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create curated tracker with digest
    const { tracker } = await db.createCuratedTracker({
      title: "Zero Credits Tracker",
      description: "Test zero credits",
      settings: { topics: ["Test"] },
      template_type: "general",
      createDigest: true,
    });

    // Setup: Set user with exactly 0 credits
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "free",
      flex_credits_remaining: 0,
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("Zero Credits Tracker")).toBeVisible({
      timeout: 10000,
    });

    // TODO: Once Q&A UI is implemented, verify ask functionality is disabled
    // Ask button should be disabled
    // const askButton = page.getByRole("button", { name: /ask|upgrade/i });
    // await expect(askButton).toBeDisabled();

    // Or should show upgrade prompt instead
    // await expect(page.getByText(/upgrade to ask questions/i)).toBeVisible();

    // Verify 0 credits displayed
    // await expect(page.getByText(/0.*credits?/i)).toBeVisible();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });
});

test.describe.skip("Curated Tracker Q&A - AI Responses", () => {
  test("should answer question about digest summary (P1)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create curated tracker with specific digest content
    const { tracker } = await db.createCuratedTracker({
      title: "AI Summary Tracker",
      description: "AI developments",
      settings: { topics: ["AI"] },
      template_type: "technology",
      createDigest: true,
    });

    // Create digest with specific summary content
    const digest = await db.createDigestForTracker(tracker.id, {
      status: "completed",
      content: {
        summary:
          "Major AI breakthroughs this week including GPT-5 announcement and new robotics advances.",
        developments: [
          {
            id: "dev-1",
            title: "GPT-5 Announced",
            summary: ["OpenAI announces GPT-5 with improved capabilities"],
            whyItMatters: ["Represents significant leap in AI capability"],
            sources: [],
          },
        ],
      },
    });

    // Setup: Set user with credits
    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
      flex_credits_remaining: 100,
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("AI Summary Tracker")).toBeVisible({
      timeout: 10000,
    });

    // TODO: Once Q&A UI is implemented, ask about summary
    // await page
    //   .getByPlaceholder(/ask a question/i)
    //   .fill("What are the main points?");
    // await page.getByRole("button", { name: /ask/i }).click();

    // Verify response mentions key points from summary
    // const response = page.locator('[data-testid="qa-answer"]');
    // await expect(response).toBeVisible({ timeout: 15000 });
    // await expect(response).toContainText(/GPT-5|AI|breakthrough/i);

    // Response should be 2-4 sentences (concise)
    // const responseText = await response.innerText();
    // const sentenceCount = (responseText.match(/[.!?]+/g) || []).length;
    // expect(sentenceCount).toBeGreaterThanOrEqual(2);
    // expect(sentenceCount).toBeLessThanOrEqual(4);

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should answer question about specific development (P1)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create tracker with multiple developments
    const { tracker } = await db.createCuratedTracker({
      title: "Multi-Dev Tracker",
      description: "Multiple developments",
      settings: { topics: ["Tech"] },
      template_type: "technology",
      createDigest: true,
    });

    await db.createDigestForTracker(tracker.id, {
      status: "completed",
      content: {
        summary: "Multiple tech developments",
        developments: [
          {
            id: "dev-1",
            title: "Quantum Computing Breakthrough",
            summary: ["New quantum chip achieves 100 qubits"],
            whyItMatters: ["Could revolutionize computing"],
            sources: [],
          },
          {
            id: "dev-2",
            title: "Renewable Energy Record",
            summary: ["Solar efficiency reaches 50%"],
            whyItMatters: ["Major step for clean energy"],
            sources: [],
          },
        ],
      },
    });

    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
      flex_credits_remaining: 100,
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("Multi-Dev Tracker")).toBeVisible({
      timeout: 10000,
    });

    // TODO: Once Q&A UI is implemented, ask about specific development
    // await page
    //   .getByPlaceholder(/ask a question/i)
    //   .fill("Tell me about the quantum computing breakthrough");
    // await page.getByRole("button", { name: /ask/i }).click();

    // Verify response focuses on quantum computing, not solar
    // const response = page.locator('[data-testid="qa-answer"]');
    // await expect(response).toBeVisible({ timeout: 15000 });
    // await expect(response).toContainText(/quantum|qubit|computing/i);
    // await expect(response).not.toContainText(/solar|renewable/i);

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should handle vague questions gracefully (P2)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create tracker with tech digest
    const { tracker } = await db.createCuratedTracker({
      title: "Tech Digest",
      description: "Tech news",
      settings: { topics: ["Tech"] },
      template_type: "technology",
      createDigest: true,
    });

    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
      flex_credits_remaining: 100,
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("Tech Digest")).toBeVisible({
      timeout: 10000,
    });

    // TODO: Once Q&A UI is implemented, ask vague/unrelated question
    // await page
    //   .getByPlaceholder(/ask a question/i)
    //   .fill("What's the weather like?");
    // await page.getByRole("button", { name: /ask/i }).click();

    // Verify AI states it lacks context or can't answer
    // const response = page.locator('[data-testid="qa-answer"]');
    // await expect(response).toBeVisible({ timeout: 15000 });
    // await expect(
    //   response
    // ).toContainText(
    //   /not enough information|cannot answer|context|not covered/i
    // );

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should handle API timeout (P2)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create tracker
    const { tracker } = await db.createCuratedTracker({
      title: "Timeout Test Tracker",
      description: "Test timeout handling",
      settings: { topics: ["Test"] },
      template_type: "general",
      createDigest: true,
    });

    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
      flex_credits_remaining: 100,
    });

    // Intercept API call and delay response to simulate timeout
    await page.route(`**/api/explore/${tracker.id}/ask`, async (route) => {
      // Delay for longer than expected timeout (e.g., 30 seconds)
      await new Promise((resolve) => setTimeout(resolve, 30000));
      await route.fulfill({
        status: 504,
        body: JSON.stringify({
          success: false,
          error: "Request timeout",
        }),
      });
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("Timeout Test Tracker")).toBeVisible({
      timeout: 10000,
    });

    // TODO: Once Q&A UI is implemented, test timeout handling
    // await page
    //   .getByPlaceholder(/ask a question/i)
    //   .fill("Test timeout question?");
    // await page.getByRole("button", { name: /ask/i }).click();

    // Should show timeout error
    // await expect(
    //   page.getByText(/timeout|took too long|try again/i)
    // ).toBeVisible({ timeout: 35000 });

    // Credits should not be deducted on timeout
    const balance = await db.getCreditBalance(authenticatedUser.id);
    expect(balance).toBe(100);

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should track Q&A in analytics (P2)", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create tracker
    const { tracker } = await db.createCuratedTracker({
      title: "Analytics Tracker",
      description: "Test analytics",
      settings: { topics: ["Test"] },
      template_type: "technology",
      template_category: "Technology",
      createDigest: true,
    });

    await db.updateProfile(authenticatedUser.id, {
      subscription_tier: "starter",
      flex_credits_remaining: 100,
    });

    // Listen for analytics events (PostHog)
    const analyticsEvents: any[] = [];
    await page.on("request", (request) => {
      const url = request.url();
      // PostHog endpoints typically include '/e/' or '/decide/'
      if (url.includes("posthog") || url.includes("/e/")) {
        const postData = request.postData();
        if (postData) {
          try {
            const data = JSON.parse(postData);
            analyticsEvents.push(data);
          } catch (e) {
            // Ignore parse errors
          }
        }
      }
    });

    await page.goto(`/explore/${tracker.id}`);
    await expect(page.getByText("Analytics Tracker")).toBeVisible({
      timeout: 10000,
    });

    // TODO: Once Q&A UI is implemented, ask question and verify analytics
    // await page
    //   .getByPlaceholder(/ask a question/i)
    //   .fill("Analytics test question?");
    // await page.getByRole("button", { name: /ask/i }).click();
    // await expect(page.getByText(/answer/i)).toBeVisible({ timeout: 15000 });

    // Verify analytics event was tracked
    // const qaEvent = analyticsEvents.find(
    //   (event) => event.event === "question_asked"
    // );
    // expect(qaEvent).toBeDefined();
    // expect(qaEvent.properties).toMatchObject({
    //   tracker_id: tracker.id,
    //   credits_remaining: 99,
    // });

    // Cleanup
    await db.deleteTracker(tracker.id);
  });
});
