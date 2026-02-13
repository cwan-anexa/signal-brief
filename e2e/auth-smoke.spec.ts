/**
 * Auth Smoke Tests
 *
 * Simple tests to verify authentication system works before running full E2E suite.
 * Run this first to ensure test infrastructure is working.
 *
 * Prerequisites:
 * - Dev server running (`pnpm dev`)
 * - Supabase credentials in .env.local
 *
 * Run tests:
 * ```bash
 * pnpm playwright test e2e/auth-smoke.spec.ts
 * ```
 */

import { test, expect } from "./fixtures";

test.describe("Auth Smoke Tests", () => {
  test("should create test user via signup API", async ({ page }) => {
    // This test verifies the /api/auth/signup endpoint works
    // The authenticatedUser fixture uses this endpoint internally

    const timestamp = Date.now();
    const email = `smoke-test+${timestamp}@test.com`;
    const password = "TestPassword123!";

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    const response = await page.request.post(`${siteUrl}/api/auth/signup`, {
      data: { email, password },
    });

    expect(response.ok()).toBe(true);

    const data = await response.json();
    expect(data).toHaveProperty("userId");
    expect(data.userId).toBeTruthy();

    // Cleanup: delete the test user
    const { getSupabaseAdmin } = await import("./helpers/auth");
    const supabase = getSupabaseAdmin();
    await supabase.auth.admin.deleteUser(data.userId);
  });

  test("should authenticate user via fixture", async ({
    page,
    authenticatedUser,
  }) => {
    // This test verifies the authenticatedUser fixture works
    // It creates a user, logs them in, and cleans up automatically

    expect(authenticatedUser).toBeDefined();
    expect(authenticatedUser.id).toBeTruthy();
    expect(authenticatedUser.email).toContain("@test.com");
    expect(authenticatedUser.password).toBeTruthy();

    // Verify we can navigate to an authenticated page
    await page.goto("/trackers");

    // Wait for page to load (should not redirect to login)
    await page.waitForLoadState("networkidle");

    // Verify we're on the trackers page (not redirected to login)
    expect(page.url()).toContain("/trackers");
    expect(page.url()).not.toContain("/auth/sign-in");
  });

  test("should access profile via API", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // This test verifies database helpers work

    const profile = await db.getProfile(authenticatedUser.id);

    expect(profile).toBeDefined();
    expect(profile?.user_id).toBe(authenticatedUser.id);
    expect(profile?.subscription_tier).toBe("free");
  });

  test("should create and retrieve tracker", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // This test verifies tracker database helpers work

    const tracker = await db.createTracker(authenticatedUser.id, {
      title: "Auth Smoke Test Tracker",
      description: "Test tracker for auth smoke tests",
      settings: { topics: ["test"] },
      template_type: "news",
    });

    expect(tracker).toBeDefined();
    expect(tracker.id).toBeTruthy();
    expect(tracker.title).toBe("Auth Smoke Test Tracker");
    expect(tracker.owner_user_id).toBe(authenticatedUser.id);

    // Retrieve it
    const trackers = await db.getTrackers(authenticatedUser.id);
    expect(trackers.length).toBeGreaterThanOrEqual(1);
    expect(trackers.some((t) => t.id === tracker.id)).toBe(true);

    // Cleanup is automatic via fixture teardown
  });
});
