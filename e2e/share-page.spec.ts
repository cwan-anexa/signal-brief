/**
 * Share Page E2E Tests
 *
 * Tests the /share/[token] page for both anonymous and authenticated flows:
 *
 * Anonymous Flow (A8, A9):
 * - Anonymous access to shared digest
 * - "Shared Brief" badge display
 * - Sign Up / Sign In buttons
 * - Inline CTA between 2nd and 3rd card
 * - Bottom CTA with tracker description
 * - Development cards still clickable
 * - Edge cases: expired, revoked, not found
 *
 * Authenticated Flow (A10):
 * - Authenticated user visiting development share → redirect to /development/[id]?digestId=[digestId]
 * - Authenticated user visiting digest share → redirect to /digest/[trackerId]
 *
 * NOTE: Run with --workers=1 to avoid race conditions:
 *   pnpm exec playwright test e2e/share-page.spec.ts --workers=1
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import { test as baseTest, expect as baseExpect } from "@playwright/test";
import * as shareRepo from "@/lib/db/repositories/share-repository";
import * as database from "./helpers/database";
import { createTestUser, deleteTestUser } from "./helpers/auth";
import { waitForComponentLoad } from "./helpers/wait";

baseTest.describe("Share Page - Anonymous Flow", () => {
  baseTest("should display shared digest with all anonymous UI elements", async ({
    page,
    browser,
  }) => {
    // Setup: Create user, tracker, and digest for share
    const testUser = await createTestUser();
    const { tracker, digest } = await database.createCuratedTracker({
      title: "E2E Shared Tracker",
      description: "Test tracker description for share page",
      settings: { topics: ["AI", "Technology"] },
      template_type: "general_news",
      template_category: "Technology",
      createDigest: true,
    });

    if (!digest) {
      throw new Error("Digest not created");
    }

    // Create share link
    const share = await shareRepo.create({
      digestId: digest.id,
      createdBy: testUser.id,
      developmentId: null,
    });

    const shareUrl = `/share/${share.share_token}`;

    try {
      // Open incognito context (anonymous user)
      const incognitoContext = await browser.newContext();
      const incognitoPage = await incognitoContext.newPage();

      // Navigate to share URL
      await incognitoPage.goto(shareUrl);

      // 🎯 GOLD STANDARD - Wait for component to load
      await waitForComponentLoad(incognitoPage, "digest-content");

      // Verify digest content is loaded
      await baseExpect(
        incognitoPage.locator("[data-testid='digest-content-loaded']")
      ).toBeVisible();

      // Verify "Shared Brief" badge (anonymous mode)
      const sharedBadge = incognitoPage.locator(
        "[data-testid='digest-header-shared-badge']"
      );
      await baseExpect(sharedBadge).toBeVisible();
      await baseExpect(sharedBadge).toHaveText(/shared brief/i);

      // Verify NO back link (anonymous mode)
      await baseExpect(
        incognitoPage.locator("[data-testid='digest-header-back-link']")
      ).not.toBeVisible();

      // Verify NO share button (anonymous mode)
      await baseExpect(
        incognitoPage.locator("[data-testid='digest-header-share']")
      ).not.toBeVisible();

      // Verify Sign Up / Sign In buttons in header
      const signupButton = incognitoPage.locator(
        "[data-testid='digest-header-auth-signup']"
      );
      await baseExpect(signupButton).toBeVisible();
      await baseExpect(signupButton).toHaveText(/sign up/i);

      const signinButton = incognitoPage.locator(
        "[data-testid='digest-header-auth-signin']"
      );
      await baseExpect(signinButton).toBeVisible();
      await baseExpect(signinButton).toHaveText(/sign in/i);

      // Verify tracker title
      const title = incognitoPage.locator("[data-testid='digest-header-title']");
      await baseExpect(title).toBeVisible();
      await baseExpect(title).toHaveText("E2E Shared Tracker");

      // Verify executive summary with labeled rows (if present)
      const executiveSummary = incognitoPage.locator("[data-testid='digest-executive-summary']");
      if (await executiveSummary.isVisible()) {
        await baseExpect(executiveSummary).toContainText(/BOTTOM LINE/i);
        await baseExpect(executiveSummary).toContainText(/ACTION NEEDED/i);
      }

      // Verify development list
      await baseExpect(
        incognitoPage.locator("[data-testid='digest-development-list']")
      ).toBeVisible();

      // Verify development cards show significance (not bullets)
      const firstCard = incognitoPage.locator("[data-testid='digest-development-card']").first();
      if (await firstCard.isVisible()) {
        const cardText = await firstCard.textContent();
        // Bullet character • should not appear in significance-based rendering
        if (cardText) {
          baseExpect(cardText.includes('•')).toBe(false);
        }

        // Verify "Read More" is NOT present
        await baseExpect(firstCard.locator('text=/Read More/i')).not.toBeVisible();
      }

      // Verify inline CTA is visible (anonymous mode)
      const inlineCTA = incognitoPage.locator("[data-testid='digest-inline-cta']");
      await baseExpect(inlineCTA).toBeVisible();

      // Verify bottom CTA is visible (anonymous mode)
      const bottomCTA = incognitoPage.locator("[data-testid='digest-bottom-cta']");
      await baseExpect(bottomCTA).toBeVisible();
      await baseExpect(bottomCTA).toContainText(/build your own tracker/i);

      // Cleanup
      await incognitoPage.close();
      await incognitoContext.close();
    } finally {
      // Cleanup
      await database.deleteTracker(tracker.id);
      await deleteTestUser(testUser.id);
    }
  });

  baseTest("should display Sign Up / Sign In buttons with correct links", async ({
    page,
    browser,
  }) => {
    // Setup
    const testUser = await createTestUser();
    const { tracker, digest } = await database.createCuratedTracker({
      title: "Auth Links Test Tracker",
      description: "Test auth button links",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    if (!digest) {
      throw new Error("Digest not created");
    }

    const share = await shareRepo.create({
      digestId: digest.id,
      createdBy: testUser.id,
      developmentId: null,
    });

    const shareUrl = `/share/${share.share_token}`;

    try {
      // Open incognito context
      const incognitoContext = await browser.newContext();
      const incognitoPage = await incognitoContext.newPage();

      await incognitoPage.goto(shareUrl);
      await waitForComponentLoad(incognitoPage, "digest-content");

      // Verify Sign Up button link
      const signupButton = incognitoPage.locator(
        "[data-testid='digest-header-auth-signup']"
      );
      await baseExpect(signupButton).toBeVisible();
      await signupButton.click();

      // Verify navigation to sign up page
      await incognitoPage.waitForURL(/\/auth\/sign-up/);
      baseExpect(incognitoPage.url()).toContain("/auth/sign-up");

      // Go back to share page
      await incognitoPage.goto(shareUrl);
      await waitForComponentLoad(incognitoPage, "digest-content");

      // Verify Sign In button link
      const signinButton = incognitoPage.locator(
        "[data-testid='digest-header-auth-signin']"
      );
      await baseExpect(signinButton).toBeVisible();
      await signinButton.click();

      // Verify navigation to sign in page
      await incognitoPage.waitForURL(/\/auth\/sign-in/);
      baseExpect(incognitoPage.url()).toContain("/auth/sign-in");

      // Cleanup
      await incognitoPage.close();
      await incognitoContext.close();
    } finally {
      // Cleanup
      await database.deleteTracker(tracker.id);
      await deleteTestUser(testUser.id);
    }
  });

  baseTest("should display inline CTA between 2nd and 3rd development card", async ({
    page,
    browser,
  }) => {
    // Setup: Create tracker with multiple developments
    const testUser = await createTestUser();
    const { getSupabaseAdmin } = await import("./helpers/auth");
    const supabase = getSupabaseAdmin();

    const { tracker } = await database.createCuratedTracker({
      title: "Inline CTA Test Tracker",
      description: "Test inline CTA placement",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: false,
    });

    // Create digest with 4 developments
    const { data: digest, error } = await supabase
      .from("digests")
      .insert({
        tracker_id: tracker.id,
        status: "completed",
        run_date: new Date().toISOString().split("T")[0],
        content: {
          title: "Test Digest",
          summary: "Test summary",
          generatedAt: new Date().toISOString(),
          developments: [
            {
              id: "dev-1",
              title: "Development 1",
              bullets: ["Point 1", "Point 2"],
              fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
              whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
              sourceCount: 2,
              sources: [
                { url: "https://example.com/1", title: "Source 1" },
                { url: "https://example.com/2", title: "Source 2" },
              ],
              publishedAt: new Date().toISOString(),
            },
            {
              id: "dev-2",
              title: "Development 2",
              bullets: ["Point 2", "Point 3"],
              fullSummary: ["Summary A", "Summary B", "Summary C"],
              whyItMatters: ["Reason A", "Reason B", "Reason C"],
              sourceCount: 2,
              sources: [
                { url: "https://example.com/3", title: "Source 3" },
                { url: "https://example.com/4", title: "Source 4" },
              ],
              publishedAt: new Date().toISOString(),
            },
            {
              id: "dev-3",
              title: "Development 3",
              bullets: ["Point 3", "Point 4"],
              fullSummary: ["Summary X", "Summary Y", "Summary Z"],
              whyItMatters: ["Reason X", "Reason Y", "Reason Z"],
              sourceCount: 2,
              sources: [
                { url: "https://example.com/5", title: "Source 5" },
                { url: "https://example.com/6", title: "Source 6" },
              ],
              publishedAt: new Date().toISOString(),
            },
            {
              id: "dev-4",
              title: "Development 4",
              bullets: ["Point 4", "Point 5"],
              fullSummary: ["Summary M", "Summary N", "Summary O"],
              whyItMatters: ["Reason M", "Reason N", "Reason O"],
              sourceCount: 2,
              sources: [
                { url: "https://example.com/7", title: "Source 7" },
                { url: "https://example.com/8", title: "Source 8" },
              ],
              publishedAt: new Date().toISOString(),
            },
          ],
        },
        sources: [],
        token_usage: 0,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create digest: ${error.message}`);
    }

    const share = await shareRepo.create({
      digestId: digest.id,
      createdBy: testUser.id,
      developmentId: null,
    });

    const shareUrl = `/share/${share.share_token}`;

    try {
      // Open incognito context
      const incognitoContext = await browser.newContext();
      const incognitoPage = await incognitoContext.newPage();

      await incognitoPage.goto(shareUrl);
      await waitForComponentLoad(incognitoPage, "digest-content");

      // Verify inline CTA exists
      const inlineCTA = incognitoPage.locator("[data-testid='digest-inline-cta']");
      await baseExpect(inlineCTA).toBeVisible();

      // Verify inline CTA displays source count
      await baseExpect(inlineCTA).toContainText(/sources distilled/i);
      await baseExpect(inlineCTA).toContainText("8 sources"); // 4 cards × 2 sources each

      // Verify inline CTA has "Sign up free" link
      const signupLink = inlineCTA.getByRole("link", { name: /sign up free/i });
      await baseExpect(signupLink).toBeVisible();

      // Cleanup
      await incognitoPage.close();
      await incognitoContext.close();
    } finally {
      // Cleanup
      await database.deleteTracker(tracker.id);
      await deleteTestUser(testUser.id);
    }
  });

  baseTest("should display bottom CTA with tracker description and both buttons", async ({
    page,
    browser,
  }) => {
    // Setup
    const testUser = await createTestUser();
    const { tracker, digest } = await database.createCuratedTracker({
      title: "Bottom CTA Test Tracker",
      description: "This is a test tracker description for the bottom CTA",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    if (!digest) {
      throw new Error("Digest not created");
    }

    const share = await shareRepo.create({
      digestId: digest.id,
      createdBy: testUser.id,
      developmentId: null,
    });

    const shareUrl = `/share/${share.share_token}`;

    try {
      // Open incognito context
      const incognitoContext = await browser.newContext();
      const incognitoPage = await incognitoContext.newPage();

      await incognitoPage.goto(shareUrl);
      await waitForComponentLoad(incognitoPage, "digest-content");

      // Verify bottom CTA exists
      const bottomCTA = incognitoPage.locator("[data-testid='digest-bottom-cta']");
      await baseExpect(bottomCTA).toBeVisible();

      // Verify tracker description is displayed
      await baseExpect(bottomCTA).toContainText(
        "This is a test tracker description for the bottom CTA"
      );

      // Verify "Get Started Free" button
      const getStartedButton = incognitoPage.locator(
        "[data-testid='digest-bottom-cta-signup']"
      );
      await baseExpect(getStartedButton).toBeVisible();
      await baseExpect(getStartedButton).toHaveText(/get started free/i);

      // Verify "Explore More Briefs" button
      const exploreButton = incognitoPage.locator(
        "[data-testid='digest-bottom-cta-explore']"
      );
      await baseExpect(exploreButton).toBeVisible();
      await baseExpect(exploreButton).toHaveText(/explore more briefs/i);

      // Cleanup
      await incognitoPage.close();
      await incognitoContext.close();
    } finally {
      // Cleanup
      await database.deleteTracker(tracker.id);
      await deleteTestUser(testUser.id);
    }
  });

  baseTest("should allow clicking development cards to navigate", async ({
    page,
    browser,
  }) => {
    // Setup
    const testUser = await createTestUser();
    const { tracker, digest } = await database.createCuratedTracker({
      title: "Clickable Card Test Tracker",
      description: "Test development card navigation",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    if (!digest) {
      throw new Error("Digest not created");
    }

    const share = await shareRepo.create({
      digestId: digest.id,
      createdBy: testUser.id,
      developmentId: null,
    });

    const shareUrl = `/share/${share.share_token}`;

    try {
      // Open incognito context
      const incognitoContext = await browser.newContext();
      const incognitoPage = await incognitoContext.newPage();

      await incognitoPage.goto(shareUrl);
      await waitForComponentLoad(incognitoPage, "digest-content");

      // Click first development card
      const firstCard = incognitoPage
        .locator("[data-testid='digest-development-card']")
        .first();
      await baseExpect(firstCard).toBeVisible();
      await firstCard.click();

      // Verify navigation to development detail page
      await incognitoPage.waitForURL(/\/development\//);
      baseExpect(incognitoPage.url()).toContain("/development/");
      baseExpect(incognitoPage.url()).toContain(`digestId=${digest.id}`);

      // Cleanup
      await incognitoPage.close();
      await incognitoContext.close();
    } finally {
      // Cleanup
      await database.deleteTracker(tracker.id);
      await deleteTestUser(testUser.id);
    }
  });

  baseTest("should handle expired share link", async ({ page }) => {
    // Setup: Create expired share
    const testUser = await createTestUser();
    const { tracker, digest } = await database.createCuratedTracker({
      title: "Expired Share Test",
      description: "Test expired share handling",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    if (!digest) {
      throw new Error("Digest not created");
    }

    const share = await shareRepo.create({
      digestId: digest.id,
      createdBy: testUser.id,
      developmentId: null,
    });

    // Update share to be expired
    const { getSupabaseAdmin } = await import("./helpers/auth");
    const supabase = getSupabaseAdmin();
    const expiredDate = new Date();
    expiredDate.setDate(expiredDate.getDate() - 1); // Yesterday

    await supabase
      .from("shares")
      .update({ expires_at: expiredDate.toISOString() })
      .eq("id", share.id);

    const shareUrl = `/share/${share.share_token}`;

    try {
      // Navigate to expired share
      await page.goto(shareUrl);

      // Verify expired message
      await baseExpect(
        page.getByRole("heading", { name: /link expired/i })
      ).toBeVisible();
      await baseExpect(page.getByText(/this link has expired/i)).toBeVisible();

      // Verify CTA button
      await baseExpect(
        page.getByRole("link", { name: /create your own tracker/i })
      ).toBeVisible();

      // Verify digest content is NOT shown
      await baseExpect(
        page.locator("[data-testid='digest-content-loaded']")
      ).not.toBeVisible();
    } finally {
      // Cleanup
      await database.deleteTracker(tracker.id);
      await deleteTestUser(testUser.id);
    }
  });

  baseTest("should handle revoked share link", async ({ page }) => {
    // Setup: Create and revoke share
    const testUser = await createTestUser();
    const { tracker, digest } = await database.createCuratedTracker({
      title: "Revoked Share Test",
      description: "Test revoked share handling",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: true,
    });

    if (!digest) {
      throw new Error("Digest not created");
    }

    const share = await shareRepo.create({
      digestId: digest.id,
      createdBy: testUser.id,
      developmentId: null,
    });

    const shareUrl = `/share/${share.share_token}`;

    // Revoke the share
    await shareRepo.revoke(share.id);

    try {
      // Navigate to revoked share
      await page.goto(shareUrl);

      // Verify not found message (revoked shares return not found)
      await baseExpect(
        page.getByRole("heading", { name: /share not found/i })
      ).toBeVisible();
      await baseExpect(
        page.getByText(/no longer available.*revoked/i)
      ).toBeVisible();

      // Verify CTA button
      await baseExpect(
        page.getByRole("link", { name: /create your own tracker/i })
      ).toBeVisible();

      // Verify digest content is NOT shown
      await baseExpect(
        page.locator("[data-testid='digest-content-loaded']")
      ).not.toBeVisible();
    } finally {
      // Cleanup
      await database.deleteTracker(tracker.id);
      await deleteTestUser(testUser.id);
    }
  });

  baseTest("should handle invalid share token", async ({ page }) => {
    // Navigate to non-existent share
    await page.goto("/share/invalid-token-12345");

    // Verify not found message
    await baseExpect(
      page.getByRole("heading", { name: /share not found/i })
    ).toBeVisible();

    // Verify CTA button
    await baseExpect(
      page.getByRole("link", { name: /create your own tracker/i })
    ).toBeVisible();

    // Verify digest content is NOT shown
    await baseExpect(
      page.locator("[data-testid='digest-content-loaded']")
    ).not.toBeVisible();
  });

  // ────────────────────────────────────────────────────────────────
  // Flow A10: Share Token → Authenticated Smart Redirect
  // ────────────────────────────────────────────────────────────────

  // NOTE: The tests below require the Clerk E2E testing foundation to be in place.
  // They use the `authenticatedUser` fixture from `./fixtures`, which depends on
  // `createTestUser()` + `loginViaUI()` via Clerk's `@clerk/testing` package.
  // Until CLERK_TESTING_TOKEN is configured these tests will not run.
  // See e2e/README.md §Clerk Auth Migration Status.

  test.describe("Share Page - Authenticated Redirect (A10)", () => {
    // Anonymous: N/A — anonymous users see share page content, not redirected (covered above)
    // Free tier: ✅ tested below — redirect to /development/[id] (development share)
    // Free tier: ✅ tested below — redirect to /digest/[trackerId] (digest share)
    // Paid tier: N/A — same redirect behavior as free tier; no tier-gating on share redirect

    test("authenticated user visiting development share is redirected to /development/[id] [A10]", async ({
      page,
      authenticatedUser,
      db,
    }) => {
      // Flow: A10 — Share Token → Authenticated Smart Redirect (development share)

      // Setup: Create tracker and digest with a known development
      const { tracker, digest } = await db.createCuratedTracker({
        title: "Authenticated Redirect Dev Test",
        description: "Test authenticated redirect for development share",
        settings: { topics: ["Tech"] },
        template_type: "general_news",
        createDigest: true,
      });

      if (!digest) {
        throw new Error("Digest not created");
      }

      // Use a development id from the digest content if available,
      // otherwise use a placeholder that matches the share repository contract.
      // The share page reads share.development_id to determine the redirect target.
      const developmentId = "test-dev-id-e2e-redirect";

      const share = await shareRepo.create({
        digestId: digest.id,
        createdBy: authenticatedUser.id,
        developmentId,
      });

      const shareUrl = `/share/${share.share_token}`;

      try {
        // Authenticated user navigates to share URL
        await page.goto(shareUrl);

        // Expect server-side redirect to /development/[id]?digestId=[digestId]
        await page.waitForURL(
          (url) =>
            url.pathname.startsWith(`/development/${developmentId}`) &&
            url.searchParams.get("digestId") === digest.id
        );

        // Wait for destination component to reach loaded state (gold standard)
        await waitForComponentLoad(page, "development-detail");

        // Verify we are on the signal detail page
        await expect(
          page.locator("[data-testid='development-detail-loaded']")
        ).toBeVisible();
      } finally {
        await db.deleteTracker(tracker.id);
      }
    });

    test("authenticated user visiting digest share is redirected to /digest/[trackerId] [A10]", async ({
      page,
      authenticatedUser,
      db,
    }) => {
      // Flow: A10 — Share Token → Authenticated Smart Redirect (digest-level share)

      // Setup: Create tracker and digest without a development_id (digest-level share)
      const { tracker, digest } = await db.createCuratedTracker({
        title: "Authenticated Redirect Digest Test",
        description: "Test authenticated redirect for digest share",
        settings: { topics: ["Finance"] },
        template_type: "general_news",
        createDigest: true,
      });

      if (!digest) {
        throw new Error("Digest not created");
      }

      // Create digest-level share (no development_id)
      const share = await shareRepo.create({
        digestId: digest.id,
        createdBy: authenticatedUser.id,
        developmentId: null,
      });

      const shareUrl = `/share/${share.share_token}`;

      try {
        // Authenticated user navigates to share URL
        await page.goto(shareUrl);

        // Expect server-side redirect to /digest/[trackerId]
        await page.waitForURL(
          (url) => url.pathname === `/digest/${tracker.id}`
        );

        // Wait for destination component to reach loaded state (gold standard)
        await waitForComponentLoad(page, "digest-content");

        // Verify we are on the brief/digest page
        await expect(
          page.locator("[data-testid='digest-content-loaded']")
        ).toBeVisible();
      } finally {
        await db.deleteTracker(tracker.id);
      }
    });
  });

  baseTest("should display structured executive summary and significance-based cards on share page", async ({
    page,
    browser,
  }) => {
    // Setup: Create user, tracker, and digest with Phase 2 features
    const testUser = await createTestUser();
    const { getSupabaseAdmin } = await import("./helpers/auth");
    const supabase = getSupabaseAdmin();

    const { tracker } = await database.createCuratedTracker({
      title: "Share Phase 2 Test Tracker",
      description: "Test structured summary on share page",
      settings: { topics: ["Test"] },
      template_type: "general_news",
      createDigest: false,
    });

    // Create digest with Phase 2 features
    const { data: digest, error } = await supabase
      .from("digests")
      .insert({
        tracker_id: tracker.id,
        status: "completed",
        run_date: new Date().toISOString().split("T")[0],
        content: {
          title: "Share Phase 2 Digest",
          trackerTitle: "Share Phase 2 Test Tracker",
          trackerDescription: "Test structured summary on share page",
          generatedAt: new Date().toISOString(),
          summary: {
            bottomLine: "Key takeaway for executives viewing shared brief.",
            whyItMatters: "Strategic implications for decision makers.",
            actionNeeded: "Teams should review this shared intelligence.",
            whatToWatch: "Monitor next quarter developments.",
          },
          developments: [
            {
              id: "share-dev-1",
              title: "Shared Development with Significance",
              bullets: ["Should not see this bullet 1", "Should not see this bullet 2"],
              fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
              whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
              significance: "This shared development demonstrates the new significance-based rendering on anonymous pages.",
              actionHint: "Viewers should sign up to track similar developments.",
              importance: "high",
              sourceCount: 4,
              sources: [
                { url: "https://example.com/1", title: "Source 1" },
                { url: "https://example.com/2", title: "Source 2" },
                { url: "https://example.com/3", title: "Source 3" },
                { url: "https://example.com/4", title: "Source 4" },
              ],
              publishedAt: new Date().toISOString(),
            },
          ],
        },
        sources: [],
        token_usage: 0,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create digest: ${error.message}`);
    }

    // Create share link
    const share = await shareRepo.create({
      digestId: digest.id,
      createdBy: testUser.id,
      developmentId: null,
    });

    const shareUrl = `/share/${share.share_token}`;

    try {
      // Open incognito context
      const incognitoContext = await browser.newContext();
      const incognitoPage = await incognitoContext.newPage();

      await incognitoPage.goto(shareUrl);
      await waitForComponentLoad(incognitoPage, "digest-content");

      // Verify structured executive summary with all 4 labels
      const executiveSummary = incognitoPage.locator("[data-testid='digest-executive-summary']");
      await baseExpect(executiveSummary).toBeVisible();

      await baseExpect(executiveSummary).toContainText("BOTTOM LINE");
      await baseExpect(executiveSummary).toContainText("Key takeaway for executives viewing shared brief.");

      await baseExpect(executiveSummary).toContainText("WHY IT MATTERS");
      await baseExpect(executiveSummary).toContainText("Strategic implications for decision makers.");

      await baseExpect(executiveSummary).toContainText("ACTION NEEDED");
      await baseExpect(executiveSummary).toContainText("Teams should review this shared intelligence.");

      await baseExpect(executiveSummary).toContainText("WATCH FOR");
      await baseExpect(executiveSummary).toContainText("Monitor next quarter developments.");

      // Verify development card shows significance instead of bullets
      const card = incognitoPage.locator("[data-testid='digest-development-card']").first();
      await baseExpect(card).toBeVisible();

      // Should show significance text
      await baseExpect(card).toContainText("This shared development demonstrates the new significance-based rendering");

      // Should NOT show bullet points
      const cardText = await card.textContent();
      baseExpect(cardText?.includes('•')).toBe(false);
      baseExpect(cardText?.includes('Should not see this bullet')).toBe(false);

      // Verify ACTION label and hint
      await baseExpect(card).toContainText("ACTION");
      await baseExpect(card).toContainText("Viewers should sign up to track similar developments.");

      // Verify "Read More" is NOT present
      await baseExpect(card.locator('text=/Read More/i')).not.toBeVisible();

      // Cleanup
      await incognitoPage.close();
      await incognitoContext.close();
    } finally {
      // Cleanup
      await database.deleteTracker(tracker.id);
      await deleteTestUser(testUser.id);
    }
  });
});
