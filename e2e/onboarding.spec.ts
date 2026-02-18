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
    authenticatedUser,
  }) => {
    // New user without completed onboarding should be redirected
    await page.goto("/trackers");

    await page.waitForURL("**/onboarding");
    await waitForComponentLoad(page, "onboarding");

    await expect(page.getByTestId("onboarding-loaded")).toBeVisible();
  });

  // Flow: E1 — Complete watch creation and redirect to trackers
  test("should complete watch creation and redirect to trackers [E1]", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/onboarding");
    await waitForComponentLoad(page, "onboarding");

    // Skip profile step
    const skipButton = page.getByTestId("skip-button");
    await skipButton.click();
    await expect(page.getByTestId("first-watch-step")).toBeVisible();

    // Fill watch form
    const watchForInput = page.locator(
      'textarea[placeholder*="watch"], textarea[name="watchFor"]'
    );
    await watchForInput.fill("AI disruption in banking advisory services");

    const whyItMattersInput = page.locator(
      'textarea[placeholder*="matters"], textarea[name="whyItMatters"]'
    );
    await whyItMattersInput.fill(
      "Advisory revenue represents 40% of our business"
    );

    const industrySelect = page.locator(
      'select[name="industry"], [data-testid="watch-industry"]'
    );
    await industrySelect.selectOption("financial_services");

    const createButton = page.getByRole("button", {
      name: /create my first watch/i,
    });
    await createButton.click();

    await waitForNavigation(page, /\/trackers/i);
    await expect(page).toHaveURL(/\/trackers/);
  });

  // Flow: E1 — Mark onboarding as completed in database
  test("should mark onboarding as completed in database [E1]", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    await page.goto("/onboarding");
    await waitForComponentLoad(page, "onboarding");

    await page.getByTestId("skip-button").click();

    const watchForInput = page.locator(
      'textarea[placeholder*="watch"], textarea[name="watchFor"]'
    );
    await watchForInput.fill("Test watch for onboarding completion");

    const whyItMattersInput = page.locator(
      'textarea[placeholder*="matters"], textarea[name="whyItMatters"]'
    );
    await whyItMattersInput.fill("Testing onboarding completion");

    const createButton = page.getByRole("button", {
      name: /create my first watch/i,
    });
    await createButton.click();

    await waitForNavigation(page, /\/trackers/i);

    const profile = await db.getProfile(authenticatedUser.id);
    expect(profile?.onboarding_completed_at).not.toBeNull();
  });
});
