/**
 * Contact Page E2E Tests
 *
 * Tests the contact form at /contact:
 * - Page renders and form is accessible
 * - Client-side validation shows errors for short messages
 * - Successful submission shows success state (via mocked API)
 *
 * The contact page is a public marketing page — no auth required.
 * Tests use baseTest from @playwright/test directly.
 *
 * @group e2e
 */

import { test, expect } from "@playwright/test";
import { waitForComponentLoad, waitForApiResponse } from "./helpers/wait";

test.describe("Contact Page", () => {
  test("should render contact form and page elements", async ({ page }) => {
    await page.goto("/contact");
    await waitForComponentLoad(page, "contact-form");

    // Verify page wrapper is present
    await expect(page.locator("[data-testid='contact-loaded']")).toBeVisible();

    // Verify the form itself is visible
    await expect(page.locator("[data-testid='contact-form-loaded']")).toBeVisible();

    // Verify required fields are present
    await expect(page.locator("input#name")).toBeVisible();
    await expect(page.locator("input#email")).toBeVisible();
    await expect(page.locator("textarea#message")).toBeVisible();

    // Verify submit button
    await expect(
      page.getByRole("button", { name: "Send message" })
    ).toBeVisible();
  });

  test("should show validation error when message is too short", async ({
    page,
  }) => {
    await page.goto("/contact");
    await waitForComponentLoad(page, "contact-form");

    // Fill name and email but provide a message shorter than 10 characters
    await page.fill("input#name", "Test User");
    await page.fill("input#email", "test@example.com");
    await page.fill("textarea#message", "Short");

    // Submit the form — client-side Zod validation runs before any API call
    await page.getByRole("button", { name: "Send message" }).click();

    // Error alert should appear (client-side validation fires synchronously)
    const errorAlert = page.locator("[role='alert']");
    await expect(errorAlert).toBeVisible();

    // Form should still be visible — not replaced by success state
    await expect(
      page.locator("[data-testid='contact-form-loaded']")
    ).toBeVisible();
    await expect(
      page.locator("[data-testid='contact-form-success']")
    ).not.toBeVisible();
  });

  test("should show success state after successful form submission", async ({
    page,
  }) => {
    // Intercept the API call and return a success response
    // This avoids relying on real email infrastructure during E2E tests
    await page.route("**/api/contact", (route) => {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto("/contact");
    await waitForComponentLoad(page, "contact-form");

    // Fill in all required fields with valid data
    await page.fill("input#name", "Test User");
    await page.fill("input#email", "test@example.com");
    await page.fill(
      "textarea#message",
      "This is a valid test message that satisfies the minimum length."
    );

    // Submit and wait for the API call to complete
    await Promise.all([
      waitForApiResponse(page, "/api/contact", { method: "POST" }),
      page.getByRole("button", { name: "Send message" }).click(),
    ]);

    // Success state should replace the form
    await expect(
      page.locator("[data-testid='contact-form-success']")
    ).toBeVisible();

    // Form should no longer be visible
    await expect(
      page.locator("[data-testid='contact-form-loaded']")
    ).not.toBeVisible();

    // Verify success message content
    await expect(page.getByText("Message sent")).toBeVisible();
    await expect(page.getByText(/test@example.com/)).toBeVisible();
  });
});
