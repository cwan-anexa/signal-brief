/**
 * Onboarding Flow E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * E1: New user signup + onboarding (complete watch creation after signup)
 *
 * Note: createTestUser() defaults to has_completed_onboarding: true (so most
 * other test suites can access /trackers directly). Onboarding tests explicitly
 * reset to false before navigating so the server component triggers the redirect.
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad, waitForNavigation } from "./helpers/wait";

test.describe("Onboarding Flow", () => {
  // Flow: E1 — New user without completed onboarding: server component redirects /trackers → /onboarding
  test("should redirect new user to onboarding [E1]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Reset to unonboarded state — trackers/page.tsx will redirect to /onboarding
    await db.updateProfile(authenticatedUser.id, {
      has_completed_onboarding: false,
    });

    await page.goto("/");

    await page.waitForURL("**/onboarding");
    await waitForComponentLoad(page, "onboarding");

    await expect(page.getByTestId("onboarding-loaded")).toBeVisible();
  });

  // Flow: E1 — Complete watch creation and redirect to trackers
  test("should complete watch creation and redirect to trackers [E1]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Reset to unonboarded state so onboarding/page.tsx allows access
    await db.updateProfile(authenticatedUser.id, {
      has_completed_onboarding: false,
    });

    await page.goto("/onboarding");
    await waitForComponentLoad(page, "onboarding");

    // Skip profile step
    const skipButton = page.getByTestId("skip-button");
    await skipButton.click();
    await expect(page.getByTestId("first-watch-step")).toBeVisible();

    // Fill watch form
    const watchForInput = page.getByTestId("watch-for-textarea");
    await watchForInput.fill("AI disruption in banking advisory services");

    const whyItMattersInput = page.getByTestId("why-it-matters-textarea");
    await whyItMattersInput.fill(
      "Advisory revenue represents 40% of our business"
    );

    const createButton = page.getByRole("button", { name: /create watch/i });
    await createButton.click();

    // After creating, a success state appears — click "Go to My Watches" to navigate
    await expect(page.getByTestId("success-state")).toBeVisible({ timeout: 15000 });
    await page.getByTestId("go-to-watches-button").click();

    await waitForNavigation(page, /\/trackers/i);
    await expect(page).toHaveURL(/\/trackers/);
  });

  // Flow: E1 — Mark onboarding as completed in database
  test("should mark onboarding as completed in database [E1]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Reset to unonboarded state so onboarding/page.tsx allows access
    await db.updateProfile(authenticatedUser.id, {
      has_completed_onboarding: false,
    });

    await page.goto("/onboarding");
    await waitForComponentLoad(page, "onboarding");

    await page.getByTestId("skip-button").click();
    await expect(page.getByTestId("first-watch-step")).toBeVisible();

    const watchForInput = page.getByTestId("watch-for-textarea");
    await watchForInput.fill("Test watch for onboarding completion");

    const whyItMattersInput = page.getByTestId("why-it-matters-textarea");
    await whyItMattersInput.fill("Testing onboarding completion");

    const createButton = page.getByRole("button", { name: /create watch/i });
    await createButton.click();

    // After creating, success state appears — click "Go to My Watches"
    await expect(page.getByTestId("success-state")).toBeVisible({ timeout: 15000 });
    await page.getByTestId("go-to-watches-button").click();

    await waitForNavigation(page, /\/trackers/i);

    const profile = await db.getProfile(authenticatedUser.id);
    expect(profile?.has_completed_onboarding).toBe(true);
  });
});
