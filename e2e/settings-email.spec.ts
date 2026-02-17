/**
 * E2E Tests: Email Preferences Settings
 *
 * Tests the EmailPreferencesSection component on the settings page:
 * - Section renders for pro users with a functional toggle
 * - Toggle calls PATCH /api/settings/email-preferences and updates state
 * - Free tier users see a disabled toggle with an upgrade message
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad } from "./helpers/wait";

test.describe("Email Preferences Settings", () => {
  test("should render email preferences section for pro user", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    // Upgrade user to pro tier via webhook simulation
    await stripeHelpers.simulateCheckoutCompleted(
      baseURL,
      authenticatedUser.id,
      "pro"
    );

    // Wait for webhook to provision pro tier
    await db.waitForProfileState(
      authenticatedUser.id,
      (profile) => profile.subscription_tier === "pro"
    );

    // Navigate to settings page
    await page.goto("/settings");
    await waitForComponentLoad(page, "email-preferences");

    // Verify section heading is visible
    await expect(
      page.getByRole("heading", { name: /email preferences/i })
    ).toBeVisible();

    // Verify pro description text is shown
    await expect(
      page.getByText(/receive a bundled daily email/i)
    ).toBeVisible();

    // Verify toggle is present and enabled (pro users can interact)
    const toggle = page.getByTestId("email-toggle");
    await expect(toggle).toBeVisible();
    await expect(toggle).not.toBeDisabled();
  });

  test("should toggle switch, call API, and update state for pro user", async ({
    page,
    authenticatedUser,
    db,
    stripeHelpers,
    baseURL,
  }) => {
    // Upgrade user to pro tier
    await stripeHelpers.simulateCheckoutCompleted(
      baseURL,
      authenticatedUser.id,
      "pro"
    );

    await db.waitForProfileState(
      authenticatedUser.id,
      (profile) => profile.subscription_tier === "pro"
    );

    // Navigate to settings
    await page.goto("/settings");
    await waitForComponentLoad(page, "email-preferences");

    const toggle = page.getByTestId("email-toggle");

    // Capture the current checked state before toggling
    const initialChecked = await toggle.isChecked();

    // Mock the PATCH endpoint to return a successful response
    await page.route("**/api/settings/email-preferences", (route) => {
      if (route.request().method() === "PATCH") {
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            data: { emailDeliveryEnabled: !initialChecked },
          }),
        });
      } else {
        route.continue();
      }
    });

    // Click the toggle
    await toggle.click();

    // Verify success feedback appears
    await expect(page.getByText(/email preference saved/i)).toBeVisible();

    // Verify toggle state has flipped
    await expect(toggle).toHaveAttribute(
      "aria-checked",
      String(!initialChecked)
    );
  });

  test("should show disabled toggle with upgrade message for free tier user", async ({
    page,
    authenticatedUser,
  }) => {
    // Free tier user: no upgrade needed, just navigate to settings
    await page.goto("/settings");
    await waitForComponentLoad(page, "email-preferences");

    // Verify upgrade prompt text is shown
    await expect(
      page.getByText(/upgrade to pro for daily email briefings/i)
    ).toBeVisible();

    // Verify toggle is present but disabled
    const toggle = page.getByTestId("email-toggle");
    await expect(toggle).toBeVisible();
    await expect(toggle).toBeDisabled();
  });
});
