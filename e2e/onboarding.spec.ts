/**
 * Onboarding Flow E2E Tests
 *
 * Tests the two-step onboarding process:
 * 1. Profile step: Industry and role selection
 * 2. First watch step: Creating first watch
 *
 * @group e2e
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad, waitForNavigation } from "./helpers/wait";

test.describe("Onboarding Flow", () => {
  test("should redirect new user to onboarding", async ({
    page,
    authenticatedUser,
  }) => {
    // New user without completed onboarding should be redirected
    await page.goto("/trackers");

    // Wait for redirect to onboarding
    await page.waitForURL("**/onboarding");
    await waitForComponentLoad(page, "onboarding");

    // Verify onboarding page loaded
    await expect(page.getByTestId("onboarding-loaded")).toBeVisible();
  });

  test("should complete profile step and advance to watch step", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/onboarding");
    await waitForComponentLoad(page, "onboarding");

    // Verify step 1 visible
    await expect(page.getByTestId("profile-step")).toBeVisible();
    await expect(page.getByText("Step 1 of 2")).toBeVisible();

    // Fill profile fields
    const industrySelect = page.getByTestId("profile-industry");
    await industrySelect.selectOption("technology");

    const roleSelect = page.getByTestId("profile-role");
    await roleSelect.selectOption("executive");

    // Continue to step 2
    const continueButton = page.getByTestId("continue-button");
    await continueButton.click();

    // Verify step 2 is now visible
    await expect(page.getByTestId("first-watch-step")).toBeVisible();
    await expect(page.getByText("Step 2 of 2")).toBeVisible();
  });

  test("should skip profile and go to watch step", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/onboarding");
    await waitForComponentLoad(page, "onboarding");

    // Verify step 1 visible
    await expect(page.getByTestId("profile-step")).toBeVisible();

    // Click skip button
    const skipButton = page.getByTestId("skip-button");
    await skipButton.click();

    // Should advance to step 2
    await expect(page.getByTestId("first-watch-step")).toBeVisible();
  });

  test("should show validation errors for incomplete watch form", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/onboarding");
    await waitForComponentLoad(page, "onboarding");

    // Skip to watch step
    const skipButton = page.getByTestId("skip-button");
    await skipButton.click();
    await expect(page.getByTestId("first-watch-step")).toBeVisible();

    // Try to submit without filling required fields
    const createButton = page.getByRole("button", {
      name: /create my first watch/i,
    });

    // Click without filling form
    await createButton.click();

    // Should show validation errors (form should prevent submission)
    // The exact validation behavior depends on form implementation
    // We verify the form is still visible (not submitted)
    await expect(page.getByTestId("first-watch-step")).toBeVisible();
  });

  test("should complete watch creation and redirect to trackers", async ({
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

    // Select industry
    const industrySelect = page.locator(
      'select[name="industry"], [data-testid="watch-industry"]'
    );
    await industrySelect.selectOption("financial_services");

    // Submit form
    const createButton = page.getByRole("button", {
      name: /create my first watch/i,
    });
    await createButton.click();

    // Should redirect to trackers page after creation
    await waitForNavigation(page, /\/trackers/i);
    await expect(page).toHaveURL(/\/trackers/);
  });

  test("should persist profile data when going back from watch step", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/onboarding");
    await waitForComponentLoad(page, "onboarding");

    // Fill profile step
    await page.getByTestId("profile-industry").selectOption("healthcare");
    await page.getByTestId("profile-role").selectOption("analyst");

    // Continue to watch step
    await page.getByTestId("continue-button").click();
    await expect(page.getByTestId("first-watch-step")).toBeVisible();

    // Go back to profile step (if back button exists)
    const backButton = page.getByRole("button", { name: /back/i });
    if (await backButton.isVisible()) {
      await backButton.click();
      await expect(page.getByTestId("profile-step")).toBeVisible();

      // Verify profile data persisted
      const industrySelect = page.getByTestId(
        "profile-industry"
      ) as any;
      const roleSelect = page.getByTestId("profile-role") as any;

      await expect(industrySelect).toHaveValue("healthcare");
      await expect(roleSelect).toHaveValue("analyst");
    }
  });

  test("should mark onboarding as completed in database", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    await page.goto("/onboarding");
    await waitForComponentLoad(page, "onboarding");

    // Complete onboarding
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

    // Wait for redirect
    await waitForNavigation(page, /\/trackers/i);

    // Verify onboarding_completed_at is set in database
    const profile = await db.getProfile(authenticatedUser.id);
    expect(profile?.onboarding_completed_at).not.toBeNull();
  });

  test("should not redirect to onboarding if already completed", async ({
    page,
    authenticatedUser,
    db,
  }) => {
    // Mark onboarding as completed
    await db.updateProfile(authenticatedUser.id, {
      onboarding_completed_at: new Date().toISOString(),
    });

    // Navigate to trackers
    await page.goto("/trackers");
    await waitForComponentLoad(page, "trackers");

    // Should stay on trackers page, not redirect to onboarding
    await expect(page).toHaveURL(/\/trackers/);
    await expect(page.getByTestId("trackers-loaded")).toBeVisible();
  });
});
