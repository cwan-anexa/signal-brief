/**
 * E2E Tests — Settings Privacy Toggle (Analytics Consent)
 *
 * Tests the privacy toggle in Settings > Preferences that allows
 * authenticated users to manage analytics consent (localStorage-based).
 *
 * User types covered:
 * - Anonymous: N/A — /settings is a protected route, redirects to /sign-in
 * - Free tier: ✅ tested below
 * - Paid tier: N/A — identical code path to free tier; toggle is client-side localStorage only
 *
 * Flows: E25 (settings privacy toggle)
 * Source: CC3 in user-flow-map.md §2.4
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad } from "./helpers/wait";

const CONSENT_KEY = "cookie-consent";

/** Read the current consent value from localStorage. */
async function readConsent(
  page: import("@playwright/test").Page
): Promise<string | null> {
  return page.evaluate(
    (key) => localStorage.getItem(key),
    CONSENT_KEY
  );
}

// ---------------------------------------------------------------------------
// Flow E25 — Settings Privacy Toggle (Free Tier)
// ---------------------------------------------------------------------------

test.describe("Settings privacy toggle [E25]", () => {
  // Anonymous: N/A — protected route, redirected to /sign-in (tested in auth specs)
  // Free tier: ✅ tested below
  // Paid tier: N/A — identical client-side localStorage toggle; no tier-specific behavior

  test("privacy section is visible on preferences tab [E25]", async ({
    page,
    authenticatedUser,
  }) => {
    // Flow: E25 — Navigate to settings preferences, verify Privacy card exists

    await page.goto("/settings?tab=preferences");
    await waitForComponentLoad(page, "settings");

    // Privacy section should be visible
    const privacySection = page.getByTestId("privacy-section-loaded");
    await expect(privacySection).toBeVisible();

    // Toggle should be present
    const toggle = page.getByTestId("analytics-toggle");
    await expect(toggle).toBeVisible();

    void authenticatedUser;
  });

  test("toggle OFF sets consent to declined [E25]", async ({
    page,
    authenticatedUser,
  }) => {
    // Flow: E25 — Toggle analytics OFF → localStorage set to 'declined'

    // Pre-set consent to accepted so the toggle starts ON
    await page.goto("/settings?tab=preferences");
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [CONSENT_KEY, "accepted"] as [string, string]
    );
    await page.reload();
    await waitForComponentLoad(page, "settings");

    const toggle = page.getByTestId("analytics-toggle");
    await expect(toggle).toBeVisible();

    // Toggle should reflect 'accepted' state (checked)
    await expect(toggle).toHaveAttribute("data-state", "checked");

    // Click to toggle OFF
    await toggle.click();

    // Toggle should now be unchecked
    await expect(toggle).toHaveAttribute("data-state", "unchecked");

    // localStorage should be updated to 'declined'
    const consent = await readConsent(page);
    expect(consent).toBe("declined");

    void authenticatedUser;
  });

  test("toggle ON sets consent to accepted [E25]", async ({
    page,
    authenticatedUser,
  }) => {
    // Flow: E25 — Toggle analytics ON → localStorage set to 'accepted'

    // Pre-set consent to declined so the toggle starts OFF
    await page.goto("/settings?tab=preferences");
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [CONSENT_KEY, "declined"] as [string, string]
    );
    await page.reload();
    await waitForComponentLoad(page, "settings");

    const toggle = page.getByTestId("analytics-toggle");
    await expect(toggle).toBeVisible();

    // Toggle should reflect 'declined' state (unchecked)
    await expect(toggle).toHaveAttribute("data-state", "unchecked");

    // Click to toggle ON
    await toggle.click();

    // Toggle should now be checked
    await expect(toggle).toHaveAttribute("data-state", "checked");

    // localStorage should be updated to 'accepted'
    const consent = await readConsent(page);
    expect(consent).toBe("accepted");

    void authenticatedUser;
  });

  test("toggle reflects existing consent state on page load [E25]", async ({
    page,
    authenticatedUser,
  }) => {
    // Flow: E25 — Page load with existing consent → toggle reflects stored state

    // Set consent to declined before navigating
    await page.goto("/settings?tab=preferences");
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [CONSENT_KEY, "declined"] as [string, string]
    );
    await page.reload();
    await waitForComponentLoad(page, "settings");

    const toggle = page.getByTestId("analytics-toggle");
    await expect(toggle).toHaveAttribute("data-state", "unchecked");

    // Now set to accepted and reload
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [CONSENT_KEY, "accepted"] as [string, string]
    );
    await page.reload();
    await waitForComponentLoad(page, "settings");

    await expect(page.getByTestId("analytics-toggle")).toHaveAttribute(
      "data-state",
      "checked"
    );

    void authenticatedUser;
  });
});
