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
    await page.goto("/brief/create");
    await waitForComponentLoad(page, "createwatch");

    // Scope to main to avoid duplicate RSC elements
    const main = page.getByRole("main");
    await expect(main.getByTestId("createwatch-loaded")).toBeVisible();

    await main.getByTestId("watch-for-textarea").fill("Track AI developments in enterprise computing");
    await main.getByTestId("why-it-matters-textarea").fill("AI is transforming our business operations");

    await main.getByTestId("submit-button").click();

    // Form shows success state after creation
    await expect(main.getByTestId("createwatch-success")).toBeVisible();

    // Navigate to My Briefs via the success state button
    await main.getByTestId("go-to-watches-button").click();

    await waitForNavigation(page, /\/briefs/);
    await expect(page).toHaveURL("/briefs");

    await expect(
      page.getByRole("heading", { name: /my briefs/i })
    ).toBeVisible();
  });

  // Flow: F4 — Create Watch form validation
  test("should require topic [F4]", async ({ page, authenticatedUser }) => {
    await page.goto("/brief/create");
    await waitForComponentLoad(page, "createwatch");

    const main = page.getByRole("main");
    // Submit button is disabled when required fields are empty
    await expect(main.getByTestId("submit-button")).toBeDisabled();

    await expect(page).toHaveURL("/brief/create");
  });

  // Flow: F5 — Watches → Generate Brief (manual) - create with context fields
  test("should allow changing locale and timeframe for manual brief generation [F5]", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/brief/create");
    await waitForComponentLoad(page, "createwatch");

    const main = page.getByRole("main");
    await main.getByTestId("watch-for-textarea").fill("Tech News in enterprise software");
    await main.getByTestId("why-it-matters-textarea").fill("Tracking competitive landscape for strategy");

    // Select an industry from the context dropdown
    await main.locator("#industry").selectOption({ index: 1 });

    // Select a geographic focus
    await main.locator("#geographicFocus").selectOption({ index: 1 });

    await main.getByTestId("submit-button").click();

    // Form shows success state after creation
    await expect(main.getByTestId("createwatch-success")).toBeVisible();

    await main.getByTestId("go-to-watches-button").click();

    await waitForNavigation(page, /\/briefs/);
    await expect(page).toHaveURL("/briefs");
  });
});
