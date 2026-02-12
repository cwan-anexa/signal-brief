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
    await expect(page.getByRole("heading", { name: tracker.title })).toBeVisible({ timeout: 10000 });

    // Click "Share" button
    const shareButton = page.getByRole("button", { name: /share/i });
    await expect(shareButton).toBeVisible();
    await shareButton.click();

    // Verify modal opens with loading state
    await expect(page.getByText("Creating Share Link...")).toBeVisible({ timeout: 5000 });

    // Wait for share link to be created
    await expect(page.getByText("Share Link Created")).toBeVisible({ timeout: 10000 });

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
      await expect(incognitoPage.getByRole("heading", { name: tracker.title })).toBeVisible({ timeout: 10000 });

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

    // Mock PostHog to capture events
    await page.addInitScript(() => {
      // Create a mock PostHog instance
      (window as any).__capturedPostHogEvents = [];
      (window as any).posthog = {
        capture: (eventName: string, properties: any) => {
          (window as any).__capturedPostHogEvents.push({ eventName, properties });
        },
        init: () => {},
        identify: () => {},
        reset: () => {},
      };
    });

    // Navigate to curated tracker detail page
    await page.goto(`/explore/${tracker.id}`);

    // Wait for page to load
    await expect(page.getByRole("heading", { name: tracker.title })).toBeVisible({ timeout: 10000 });

    // Click "Share" button
    const shareButton = page.getByRole("button", { name: /share/i });
    await shareButton.click();

    // Wait for share link creation
    await expect(page.getByText("Share Link Created")).toBeVisible({ timeout: 10000 });

    // Verify share_created event was tracked
    const capturedEvents = await page.evaluate(() => {
      return (window as any).__capturedPostHogEvents || [];
    });

    const shareCreatedEvent = capturedEvents.find(
      (event: any) => event.eventName === "share_created"
    );

    // Verify event exists
    expect(shareCreatedEvent).toBeDefined();

    // Verify event properties
    if (shareCreatedEvent) {
      expect(shareCreatedEvent.properties).toMatchObject({
        digest_id: digest!.id,
        story_count: expect.any(Number),
      });
      expect(shareCreatedEvent.properties.share_token).toBeTruthy();
    }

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
    const supabase = await import("@/lib/db/client").then((m) => m.getSupabaseServerClient());
    await supabase
      .from("shares")
      .update({ expires_at: expiredDate.toISOString() })
      .eq("id", share.id);

    const shareUrl = `/share/${share.share_token}`;

    // Navigate to expired share URL
    await page.goto(shareUrl);

    // Verify expired message is shown
    await expect(page.getByRole("heading", { name: /link expired/i })).toBeVisible({ timeout: 10000 });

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
    await expect(page.getByRole("heading", { name: tracker.title })).toBeVisible({ timeout: 10000 });

    // Revoke the share
    await shareRepo.revoke(share.id);

    // Navigate to revoked share URL (force reload)
    await page.goto(shareUrl, { waitUntil: "networkidle" });

    // Verify revoked/not found message is shown
    await expect(page.getByRole("heading", { name: /share not found/i })).toBeVisible({ timeout: 10000 });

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
