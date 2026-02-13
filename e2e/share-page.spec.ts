/**
 * Share Page E2E Tests (Anonymous Flow)
 *
 * Tests the anonymous share page flow including:
 * - Anonymous access to shared digest
 * - "Shared Brief" badge display
 * - Sign Up / Sign In buttons with returnUrl
 * - Inline CTA between 2nd and 3rd card
 * - Bottom CTA with tracker description
 * - Development cards still clickable
 * - Edge cases: expired, revoked, not found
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
import { waitForComponentLoad } from "./helpers/wait";

baseTest.describe("Share Page - Anonymous Flow", () => {
  baseTest("should display shared digest with all anonymous UI elements", async ({
    page,
    browser,
  }) => {
    // Setup: Create user, tracker, and digest for share
    const testUser = await database.createTestUser();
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

      // Verify development list
      await baseExpect(
        incognitoPage.locator("[data-testid='digest-development-list']")
      ).toBeVisible();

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
      await database.deleteTestUser(testUser.id);
    }
  });

  baseTest("should display Sign Up / Sign In buttons with correct links", async ({
    page,
    browser,
  }) => {
    // Setup
    const testUser = await database.createTestUser();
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
      await database.deleteTestUser(testUser.id);
    }
  });

  baseTest("should display inline CTA between 2nd and 3rd development card", async ({
    page,
    browser,
  }) => {
    // Setup: Create tracker with multiple developments
    const testUser = await database.createTestUser();
    const supabase = await import("@/lib/db/client").then((m) =>
      m.getSupabaseServerClient()
    );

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
          developments: [
            {
              id: "dev-1",
              title: "Development 1",
              bullets: ["Point 1"],
              summary: ["Summary"],
              whyItMatters: ["Reason"],
              sourceCount: 2,
              sources: [],
            },
            {
              id: "dev-2",
              title: "Development 2",
              bullets: ["Point 2"],
              summary: ["Summary"],
              whyItMatters: ["Reason"],
              sourceCount: 2,
              sources: [],
            },
            {
              id: "dev-3",
              title: "Development 3",
              bullets: ["Point 3"],
              summary: ["Summary"],
              whyItMatters: ["Reason"],
              sourceCount: 2,
              sources: [],
            },
            {
              id: "dev-4",
              title: "Development 4",
              bullets: ["Point 4"],
              summary: ["Summary"],
              whyItMatters: ["Reason"],
              sourceCount: 2,
              sources: [],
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
      await database.deleteTestUser(testUser.id);
    }
  });

  baseTest("should display bottom CTA with tracker description and both buttons", async ({
    page,
    browser,
  }) => {
    // Setup
    const testUser = await database.createTestUser();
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
      await database.deleteTestUser(testUser.id);
    }
  });

  baseTest("should allow clicking development cards to navigate", async ({
    page,
    browser,
  }) => {
    // Setup
    const testUser = await database.createTestUser();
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
      await database.deleteTestUser(testUser.id);
    }
  });

  baseTest("should handle expired share link", async ({ page }) => {
    // Setup: Create expired share
    const testUser = await database.createTestUser();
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
    const supabase = await import("@/lib/db/client").then((m) =>
      m.getSupabaseServerClient()
    );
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
      await database.deleteTestUser(testUser.id);
    }
  });

  baseTest("should handle revoked share link", async ({ page }) => {
    // Setup: Create and revoke share
    const testUser = await database.createTestUser();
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
      await database.deleteTestUser(testUser.id);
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
});
