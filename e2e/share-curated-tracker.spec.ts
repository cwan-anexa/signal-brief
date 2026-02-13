/**
 * Share Curated Tracker E2E Tests
 *
 * Tests sharing curated tracker digests including:
 * - Creating share links from detail page
 * - Anonymous access to shared content
 * - PostHog analytics tracking
 * - Expired and revoked link handling
 */

import { test, expect } from "./fixtures";
import * as shareRepo from "@/lib/db/repositories/share-repository";
import { waitForDialog, waitForComponentLoad } from "./helpers/wait";

test.describe("Share Curated Tracker", () => {
  test("should create share link from detail page", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create curated tracker with digest
    const { tracker, digest } = await db.createCuratedTracker({
      title: "AI Industry News",
      description: "Latest developments in artificial intelligence",
      settings: { topics: ["AI", "Machine Learning"] },
      template_type: "news",
      template_category: "Technology",
      is_featured: true,
      createDigest: true,
    });

    // Navigate to curated tracker detail page
    await page.goto(`/explore/${tracker.id}`);

    // Wait for page to load
    await expect(page.getByRole("heading", { name: tracker.title })).toBeVisible();

    // Click "Share" button
    const shareButton = page.getByRole("button", { name: /share/i });
    await expect(shareButton).toBeVisible();
    await shareButton.click();

    // Wait for modal to open
    await waitForDialog(page, "visible");

    // Verify modal opens with loading state
    await expect(page.getByText("Creating Share Link...")).toBeVisible();

    // Wait for share link to be created
    await expect(page.getByText("Share Link Created")).toBeVisible();

    // Verify share link format /share/[token]
    const shareUrlElement = page.locator("code").filter({ hasText: /\/share\// });
    await expect(shareUrlElement).toBeVisible();

    const shareUrl = await shareUrlElement.textContent();
    expect(shareUrl).toMatch(/\/share\/[A-Za-z0-9_-]{21}/);

    // Verify "Copy Link" button is present
    await expect(page.getByRole("button", { name: /copy link/i })).toBeVisible();

    // Verify "Open" button is present
    await expect(page.getByRole("button", { name: /open/i })).toBeVisible();

    // Verify expiry message
    await expect(page.getByText(/expire in 30 days/i)).toBeVisible();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should access shared tracker without authentication", async ({
    page,
    authenticatedUser,
    db,
    browser,
  }) => {
    // Setup: Create curated tracker with digest
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Blockchain Updates",
      description: "Latest blockchain developments",
      settings: { topics: ["Blockchain", "Crypto"] },
      template_type: "news",
      template_category: "Finance",
      createDigest: true,
    });

    if (!digest) {
      throw new Error("Digest not created");
    }

    // Create share link via API
    const share = await shareRepo.create({
      digestId: digest.id,
      createdBy: authenticatedUser.id,
      developmentId: null,
    });

    const shareUrl = `/share/${share.share_token}`;

    // Open new incognito context (no authentication)
    const incognitoContext = await browser.newContext();
    const incognitoPage = await incognitoContext.newPage();

    try {
      // Navigate to share URL without authentication
      await incognitoPage.goto(shareUrl);

      // Verify tracker details are visible
      await expect(incognitoPage.getByRole("heading", { name: tracker.title })).toBeVisible();

      // Verify "Shared Brief" badge
      await expect(incognitoPage.getByText("Shared Brief")).toBeVisible();

      // Verify digest content is visible
      await expect(incognitoPage.getByText("Key Developments")).toBeVisible();
      await expect(incognitoPage.getByText("Test Development")).toBeVisible();

      // Verify anonymous user sees conversion CTA
      await expect(incognitoPage.getByText(/want your own personalized news digest/i)).toBeVisible();
      await expect(incognitoPage.getByRole("link", { name: /create your own tracker/i })).toBeVisible();

      // Verify "Sign in to Clone" is NOT present (this is on detail page, not share page)
      // Share page shows "Create your own tracker" CTA instead

      // Verify basic page structure
      await expect(incognitoPage.getByText("NewsAgg")).toBeVisible(); // Header logo
      await expect(incognitoPage.getByText(/generated on/i)).toBeVisible(); // Timestamp
    } finally {
      // Cleanup
      await incognitoPage.close();
      await incognitoContext.close();
      await db.deleteTracker(tracker.id);
    }
  });

  test("should track share creation analytics", async ({
    page,
    authenticatedUser,
    db,
    posthog,
  }) => {
    // Setup: Create curated tracker with digest
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Tech Trends Tracker",
      description: "Emerging technology trends",
      settings: { topics: ["Technology"] },
      template_type: "news",
      template_category: "Technology",
      createDigest: true,
    });

    // Navigate to curated tracker detail page
    await page.goto(`/explore/${tracker.id}`);

    // Wait for page to load
    await waitForComponentLoad(page, "curated-tracker-detail");
    await expect(page.getByRole("heading", { name: tracker.title })).toBeVisible();

    // Click "Share" button
    const shareButton = page.getByRole("button", { name: /share/i });
    await shareButton.click();

    // Wait for modal to open and share link creation
    await waitForDialog(page, "visible");
    await page.locator('[data-testid="share-modal-success"]').waitFor({ state: "visible" });
    await expect(page.getByText("Share Link Created")).toBeVisible();

    // Verify share_created event was tracked
    await posthog.assertEvent("share_created", {
      digest_id: digest!.id,
      story_count: expect.any(Number),
    });

    // Verify share_token property exists
    const event = await posthog.findEvent("share_created");
    expect(event?.properties.share_token).toBeTruthy();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should handle expired share links", async ({
    page,
    db,
  }) => {
    // Setup: Create curated tracker with digest
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Expired Share Test",
      description: "Test tracker for expired share",
      settings: { topics: ["Test"] },
      template_type: "news",
      createDigest: true,
    });

    if (!digest) {
      throw new Error("Digest not created");
    }

    // Create share link that's already expired
    const expiredDate = new Date();
    expiredDate.setDate(expiredDate.getDate() - 1); // Yesterday

    const share = await shareRepo.create({
      digestId: digest.id,
      createdBy: null, // Anonymous share
      developmentId: null,
    });

    // Update share to be expired (direct database update)
    const { getSupabaseAdmin } = await import("./helpers/auth");
    const supabase = getSupabaseAdmin();
    await supabase
      .from("shares")
      .update({ expires_at: expiredDate.toISOString() })
      .eq("id", share.id);

    const shareUrl = `/share/${share.share_token}`;

    // Navigate to expired share URL
    await page.goto(shareUrl);

    // Verify expired message is shown
    await expect(page.getByRole("heading", { name: /link expired/i })).toBeVisible();

    // Verify expiry description
    await expect(page.getByText(/this link has expired/i)).toBeVisible();

    // Verify CTA to create own tracker
    await expect(page.getByRole("link", { name: /create your own tracker/i })).toBeVisible();

    // Verify digest content is NOT visible
    await expect(page.getByText("Key Developments")).not.toBeVisible();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });

  test("should handle revoked share links", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Setup: Create curated tracker with digest
    const { tracker, digest } = await db.createCuratedTracker({
      title: "Revoked Share Test",
      description: "Test tracker for revoked share",
      settings: { topics: ["Test"] },
      template_type: "news",
      createDigest: true,
    });

    if (!digest) {
      throw new Error("Digest not created");
    }

    // Create share link
    const share = await shareRepo.create({
      digestId: digest.id,
      createdBy: authenticatedUser.id,
      developmentId: null,
    });

    const shareUrl = `/share/${share.share_token}`;

    // Verify share works initially
    await page.goto(shareUrl);
    await expect(page.getByRole("heading", { name: tracker.title })).toBeVisible();

    // Revoke the share
    await shareRepo.revoke(share.id);

    // Navigate to revoked share URL (force reload)
    await page.goto(shareUrl);

    // Verify revoked/not found message is shown
    await expect(page.getByRole("heading", { name: /share not found/i })).toBeVisible();

    // Verify revocation description
    await expect(page.getByText(/no longer available.*revoked/i)).toBeVisible();

    // Verify CTA to create own tracker
    await expect(page.getByRole("link", { name: /create your own tracker/i })).toBeVisible();

    // Verify digest content is NOT visible
    await expect(page.getByText("Key Developments")).not.toBeVisible();
    await expect(page.getByText(tracker.title)).not.toBeVisible();

    // Cleanup
    await db.deleteTracker(tracker.id);
  });
});
