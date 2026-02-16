/**
 * Auth Smoke Tests
 *
 * Simple tests to verify authentication system works before running full E2E suite.
 * Run this first to ensure test infrastructure is working.
 *
 * TODO: These tests are currently SKIPPED due to Clerk auth migration.
 * - Old /api/auth/signup endpoint removed
 * - Old authenticatedUser fixture needs Clerk testing setup
 * - Need to implement Clerk test user creation before re-enabling
 *
 * Prerequisites:
 * - Dev server running (`pnpm dev`)
 * - Clerk credentials in .env.local
 * - TODO: Clerk testing setup (@clerk/testing package)
 *
 * Run tests:
 * ```bash
 * pnpm playwright test e2e/auth-smoke.spec.ts
 * ```
 */

import { test, expect } from "./fixtures";

// Skip all auth smoke tests until Clerk testing setup is complete
test.skip();

test.describe("Auth Smoke Tests", () => {
  test("should create test user via signup API", async ({ page }) => {
    // TODO: This test is SKIPPED - Old /api/auth/signup endpoint removed during Clerk migration.
    // Need to implement Clerk test user creation via @clerk/testing package.
    //
    // Recommended approach:
    // 1. Use Clerk's setupClerkTestingToken() from @clerk/testing/playwright
    // 2. Or use Clerk Backend API to create test users
    // 3. Verify user creation via Clerk's API
    //
    // See: https://clerk.com/docs/testing/playwright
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

    // Verify we're on the trackers page (not redirected to sign-in)
    expect(page.url()).toContain("/trackers");
    expect(page.url()).not.toContain("/sign-in"); // Updated route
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
