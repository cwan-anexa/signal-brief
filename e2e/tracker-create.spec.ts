/**
 * Tracker Creation E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * F4: Watches → Create Watch
 * F5: Watches → Generate Brief (manual)
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad, waitForNavigation } from "./helpers/wait";

test.describe.configure({ mode: "serial" });

test.describe("Tracker Creation", () => {
  // Flow: F4 — Watches → Create Watch
  test("should create tracker with valid input [F4]", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/tracker/create");
    await waitForComponentLoad(page, "tracker-create");

    await expect(page.getByTestId("tracker-create-loaded")).toBeVisible();

    await page.getByLabel("Topic").fill("Artificial Intelligence");

    await expect(page.getByText(/24\/50/)).toBeVisible();

    await page.getByRole("button", { name: /^continue$/i }).click();

    await waitForNavigation(page, /\/trackers/);
    await expect(page).toHaveURL("/trackers");

    await expect(
      page.getByRole("heading", { name: /my trackers/i })
    ).toBeVisible();

    await expect(page.getByText("Artificial Intelligence").first()).toBeVisible();
  });

  // Flow: F4 — Create Watch form validation
  test("should require topic [F4]", async ({ page, authenticatedUser }) => {
    await page.goto("/tracker/create");
    await waitForComponentLoad(page, "tracker-create");

    await page.getByRole("button", { name: /^continue$/i }).click();

    await expect(page.getByText(/topic is required/i)).toBeVisible();

    await expect(page).toHaveURL("/tracker/create");
  });

  // Flow: F5 — Watches → Generate Brief (manual) - create with locale/timeframe
  test("should allow changing locale and timeframe for manual brief generation [F5]", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/tracker/create");
    await waitForComponentLoad(page, "tracker-create");

    await page.getByLabel("Topic").fill("Tech News");

    await page.locator("#locale").selectOption("es-ES");
    await page.locator("#timeframe").selectOption("7d");

    await page.getByRole("button", { name: /^continue$/i }).click();

    await waitForNavigation(page, /\/trackers/);
    await expect(page).toHaveURL("/trackers");

    await expect(page.getByText("Tech News").first()).toBeVisible();
  });
});
