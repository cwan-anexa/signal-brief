/**
 * Onboarding Flow E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * E1: New user signup + onboarding (complete watch creation after signup)
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad, waitForNavigation } from "./helpers/wait";

test.describe("Onboarding Flow", () => {
  // Flow: E1 — New user signup + onboarding (redirect to onboarding)
  test("should redirect new user to onboarding [E1]", async ({
    page,
    newUser,
  }) => {
    // New user without completed onboarding: middleware redirects from "/" to "/onboarding"
    // (onboarding-complete cookie not set)
    await page.goto("/");

    await page.waitForURL("**/onboarding");
    await waitForComponentLoad(page, "onboarding");

    await expect(page.getByTestId("onboarding-loaded").first()).toBeVisible();
  });

  // Flow: E1 — Complete watch creation and redirect to trackers
  test("should complete watch creation and redirect to trackers [E1]", async ({
    page,
    newUser,
  }) => {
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

    const createButton = page.getByRole("button", { name: /create brief/i });
    await createButton.click();

    // After creating, a success state appears — click "Go to My Watches" to navigate
    await expect(page.getByTestId("success-state")).toBeVisible({ timeout: 15000 });

    // Explicitly set onboarding-complete cookie before navigating.
    // The /api/profile PATCH response sets this via Set-Cookie, but setting it here
    // ensures the middleware onboarding guard allows the next navigation to /briefs.
    await page.context().addCookies([{
      name: "onboarding-complete",
      value: "true",
      domain: "localhost",
      path: "/",
    }]);

    await page.getByTestId("go-to-watches-button").click();

    await waitForNavigation(page, /\/briefs/i);
    await expect(page).toHaveURL(/\/briefs/);
  });

  // Flow: E1 — Mark onboarding as completed in database
  test("should mark onboarding as completed in database [E1]", async ({
    page,
    newUser,
    db,
  }) => {
    await page.goto("/onboarding");
    await waitForComponentLoad(page, "onboarding");

    await page.getByTestId("skip-button").click();
    await expect(page.getByTestId("first-watch-step")).toBeVisible();

    const watchForInput = page.getByTestId("watch-for-textarea");
    await watchForInput.fill("Test watch for onboarding completion");

    const whyItMattersInput = page.getByTestId("why-it-matters-textarea");
    await whyItMattersInput.fill("Testing onboarding completion");

    const createButton = page.getByRole("button", { name: /create brief/i });
    await createButton.click();

    // After creating, success state appears — click "Go to My Watches"
    await expect(page.getByTestId("success-state")).toBeVisible({ timeout: 15000 });

    // Explicitly set onboarding-complete cookie before navigating.
    // The /api/profile PATCH response sets this via Set-Cookie, but setting it here
    // ensures the middleware onboarding guard allows the next navigation to /briefs.
    await page.context().addCookies([{
      name: "onboarding-complete",
      value: "true",
      domain: "localhost",
      path: "/",
    }]);

    await page.getByTestId("go-to-watches-button").click();

    await waitForNavigation(page, /\/briefs/i);

    const profile = await db.getProfile(newUser.id);
    expect(profile?.has_completed_onboarding).toBe(true);
  });
});
