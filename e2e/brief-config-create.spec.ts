/**
 * Brief Config Creation E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * F4: Watches → Create Watch
 * F5: Watches → Generate Brief (manual)
 */

import { test, expect } from "./fixtures";
import {
  waitForComponentLoad,
  waitForNavigation,
  waitForApiResponse,
} from "./helpers/wait";

test.describe.configure({ mode: "serial" });

test.describe("Brief Config Creation", () => {
  // Flow: F4 — Watches → Create Watch
  test("should create brief config with valid input [F4]", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/brief/create");
    await waitForComponentLoad(page, "createwatch");

    // Scope to main to avoid duplicate RSC elements
    const main = page.getByRole("main");
    await expect(main.getByTestId("createwatch-loaded")).toBeVisible();

    await main
      .getByTestId("watch-for-textarea")
      .fill("Track AI developments in enterprise computing");
    await main
      .getByTestId("why-it-matters-textarea")
      .fill("AI is transforming our business operations");

    await main.getByTestId("submit-button").click();

    // Form shows success state after creation
    await expect(main.getByTestId("createwatch-success")).toBeVisible();

    // Navigate to My Briefs via the success state button
    await main.getByTestId("go-to-watches-button").click();

    await waitForNavigation(page, /\/briefs/);
    await expect(page).toHaveURL("/briefs");

    await expect(
      page.getByRole("heading", { name: /my briefs/i }),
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

  // ============================================================
  // Content Policy Violation (F4 — Create Watch)
  //
  // Anonymous: N/A — /brief/create is a protected route; redirect tested in auth.spec.ts
  // Free tier:  ✅ tested below
  // Paid tier:  N/A — content policy validation is tier-agnostic (same code path)
  // ============================================================

  // Flow: F4 — content policy guidance is visible on page load
  test("should show content policy guidance on watchFor and whyItMatters fields [F4]", async ({
    page,
    authenticatedUser,
  }) => {
    // Flow: F4 — Watches → Create Watch

    await page.goto("/brief/create");
    await waitForComponentLoad(page, "createwatch");

    const main = page.getByRole("main");

    // Both guidance notes (role=note) should be visible before any submission
    const guidanceNotes = main.locator(
      '[role="note"][aria-label="Content policy guidance"]',
    );
    await expect(guidanceNotes).toHaveCount(2);
    await expect(guidanceNotes.first()).toBeVisible();
    await expect(guidanceNotes.last()).toBeVisible();
  });

  // Flow: F4 — PII in watchFor field triggers field-level error after 422
  test("should show field-level error when watchFor contains PII [F4]", async ({
    page,
    authenticatedUser,
  }) => {
    // Flow: F4 — Watches → Create Watch (content policy violation)

    await page.goto("/brief/create");
    await waitForComponentLoad(page, "createwatch");

    const main = page.getByRole("main");

    // Fill watchFor with a PII email address — API will return 422
    await main
      .getByTestId("watch-for-textarea")
      .fill("Track updates for user@example.com and related contacts");
    await main
      .getByTestId("why-it-matters-textarea")
      .fill("Monitoring compliance requirements for our team");

    // Wait for the 422 response as we submit
    const [response] = await Promise.all([
      waitForApiResponse(page, "/api/briefs", { method: "POST", status: 422 }),
      main.getByTestId("submit-button").click(),
    ]);

    expect(response.status()).toBe(422);

    // Field-level error for watchFor should appear with role=alert
    const watchForAlert = main.locator('[role="alert"]').first();
    await expect(watchForAlert).toBeVisible();
    await expect(watchForAlert).toContainText(
      "This may contain personal information. Please remove any email addresses, phone numbers, or IDs.",
    );

    // Guidance note should be replaced by the error — no role=note for watchFor
    // The error replaces guidance so total notes should be 1 (only whyItMatters guidance remains)
    const remainingGuidanceNotes = main.locator(
      '[role="note"][aria-label="Content policy guidance"]',
    );
    await expect(remainingGuidanceNotes).toHaveCount(1);
  });

  // Flow: F4 — editing the field after a PII error clears the error back to guidance
  test("should clear field-level error when user edits the watchFor field [F4]", async ({
    page,
    authenticatedUser,
  }) => {
    // Flow: F4 — Watches → Create Watch (content policy error dismissal)

    await page.goto("/brief/create");
    await waitForComponentLoad(page, "createwatch");

    const main = page.getByRole("main");

    // Submit with PII to trigger the field-level error
    await main
      .getByTestId("watch-for-textarea")
      .fill("Track updates for user@example.com in our system");
    await main
      .getByTestId("why-it-matters-textarea")
      .fill("Monitoring compliance requirements for our team");

    await Promise.all([
      waitForApiResponse(page, "/api/briefs", { method: "POST", status: 422 }),
      main.getByTestId("submit-button").click(),
    ]);

    // Confirm the error alert is visible
    const watchForAlert = main.locator('[role="alert"]').first();
    await expect(watchForAlert).toBeVisible();

    // Edit the watchFor field to remove PII — error should be dismissed
    await main
      .getByTestId("watch-for-textarea")
      .fill("Track AI policy changes affecting financial services");

    // Error (role=alert) should disappear; guidance (role=note) should reappear for watchFor
    await expect(watchForAlert).not.toBeVisible();

    const allGuidanceNotes = main.locator(
      '[role="note"][aria-label="Content policy guidance"]',
    );
    await expect(allGuidanceNotes).toHaveCount(2);
  });

  // Flow: F5 — Watches → Generate Brief (manual) - create with context fields
  test("should allow changing locale and timeframe for manual brief generation [F5]", async ({
    page,
    authenticatedUser,
  }) => {
    await page.goto("/brief/create");
    await waitForComponentLoad(page, "createwatch");

    const main = page.getByRole("main");
    await main
      .getByTestId("watch-for-textarea")
      .fill("Tech News in enterprise software");
    await main
      .getByTestId("why-it-matters-textarea")
      .fill("Tracking competitive landscape for strategy");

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
