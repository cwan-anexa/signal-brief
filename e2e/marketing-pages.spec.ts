/**
 * Marketing Pages E2E Tests
 *
 * Tests for public marketing pages including Privacy Policy, Terms of Service, and Contact.
 * These pages are public and do not require authentication.
 *
 * GOLD STANDARD: Uses explicit component state waiting via data-testid.
 */

import { test, expect } from "@playwright/test";

test.describe("Marketing Pages", () => {
  test.describe("Privacy Policy", () => {
    test("loads and displays content", async ({ page }) => {
      await page.goto("/privacy");
      await expect(page.getByTestId("privacy-loaded")).toBeVisible();

      // Verify structural label
      await expect(page.getByText("PRIVACY POLICY")).toBeVisible();

      // Verify page title
      await expect(
        page.getByRole("heading", { name: "Privacy Policy", level: 1 })
      ).toBeVisible();

      // Verify last updated date
      await expect(page.getByText(/Last updated:/)).toBeVisible();
    });

    test("has table of contents with working anchor links", async ({
      page,
    }) => {
      await page.goto("/privacy");
      await expect(page.getByTestId("privacy-loaded")).toBeVisible();

      // Check TOC exists
      await expect(page.getByText("ON THIS PAGE")).toBeVisible();

      // Click an anchor link and verify it navigates
      await page
        .getByRole("link", { name: "Information We Collect" })
        .click();

      // Verify URL has the anchor
      await expect(page).toHaveURL(/.*#information-we-collect/);

      // Verify the corresponding heading is visible
      await expect(
        page.getByRole("heading", { name: "Information We Collect", level: 2 })
      ).toBeVisible();
    });

    test("displays disclaimer banner", async ({ page }) => {
      await page.goto("/privacy");
      await expect(page.getByTestId("privacy-loaded")).toBeVisible();

      // Verify disclaimer banner with placeholder content warning
      await expect(
        page.getByText(/placeholder content for development/i)
      ).toBeVisible();
      await expect(page.getByText(/support@anexalabs\.ai/)).toBeVisible();
    });

    test("has contact footer with email", async ({ page }) => {
      await page.goto("/privacy");
      await expect(page.getByTestId("privacy-loaded")).toBeVisible();

      // Scroll to bottom to ensure footer is in view
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

      // Verify contact email link in footer
      const contactEmail = page
        .getByRole("link", { name: "support@anexalabs.ai" })
        .last();
      await expect(contactEmail).toBeVisible();
      await expect(contactEmail).toHaveAttribute(
        "href",
        "mailto:support@anexalabs.ai"
      );
    });

    test("displays all key sections", async ({ page }) => {
      await page.goto("/privacy");
      await expect(page.getByTestId("privacy-loaded")).toBeVisible();

      // Verify key section headings are present
      await expect(
        page.getByRole("heading", { name: "Information We Collect", level: 2 })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", {
          name: "How We Use Your Information",
          level: 2,
        })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", {
          name: "Data Sharing & Third Parties",
          level: 2,
        })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Data Retention", level: 2 })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Your Rights", level: 2 })
      ).toBeVisible();
    });
  });

  test.describe("Terms of Service", () => {
    test("loads and displays content", async ({ page }) => {
      await page.goto("/terms");
      await expect(page.getByTestId("terms-loaded")).toBeVisible();

      // Verify structural label
      await expect(page.getByText("TERMS OF SERVICE")).toBeVisible();

      // Verify page title
      await expect(
        page.getByRole("heading", { name: "Terms of Service", level: 1 })
      ).toBeVisible();

      // Verify last updated date
      await expect(page.getByText(/Last updated:/)).toBeVisible();
    });

    test("shows effective date", async ({ page }) => {
      await page.goto("/terms");
      await expect(page.getByTestId("terms-loaded")).toBeVisible();

      // Terms page should show both last updated and effective date
      await expect(page.getByText(/Effective:/)).toBeVisible();
    });

    test("has table of contents with working anchor links", async ({
      page,
    }) => {
      await page.goto("/terms");
      await expect(page.getByTestId("terms-loaded")).toBeVisible();

      // Check TOC exists
      await expect(page.getByText("ON THIS PAGE")).toBeVisible();

      // Click an anchor link and verify it navigates
      await page.getByRole("link", { name: "Acceptance of Terms" }).click();

      // Verify URL has the anchor
      await expect(page).toHaveURL(/.*#acceptance/);

      // Verify the corresponding heading is visible
      await expect(
        page.getByRole("heading", { name: "Acceptance of Terms", level: 2 })
      ).toBeVisible();
    });

    test("displays disclaimer banner", async ({ page }) => {
      await page.goto("/terms");
      await expect(page.getByTestId("terms-loaded")).toBeVisible();

      // Verify disclaimer banner with placeholder content warning
      await expect(
        page.getByText(/placeholder content for development/i)
      ).toBeVisible();
    });

    test("displays all key sections", async ({ page }) => {
      await page.goto("/terms");
      await expect(page.getByTestId("terms-loaded")).toBeVisible();

      // Verify key section headings are present
      await expect(
        page.getByRole("heading", { name: "Acceptance of Terms", level: 2 })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Description of Service", level: 2 })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Account Registration", level: 2 })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Billing & Payments", level: 2 })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Free Tier", level: 2 })
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Acceptable Use", level: 2 })
      ).toBeVisible();
    });
  });

  test.describe("Contact Page", () => {
    test("loads and displays contact form", async ({ page }) => {
      await page.goto("/contact");
      await expect(page.getByTestId("contact-loaded")).toBeVisible();

      // Verify page heading
      await expect(
        page.getByRole("heading", { name: "Contact Us", level: 1 })
      ).toBeVisible();

      // Verify contact form is loaded
      await expect(page.getByTestId("contact-form-loaded")).toBeVisible();
    });

    test("shows all form fields", async ({ page }) => {
      await page.goto("/contact");
      await expect(page.getByTestId("contact-loaded")).toBeVisible();
      await expect(page.getByTestId("contact-form-loaded")).toBeVisible();

      // Verify all form fields are visible
      await expect(page.getByLabel(/name/i)).toBeVisible();
      await expect(page.getByLabel(/email/i)).toBeVisible();
      await expect(page.getByLabel(/company/i)).toBeVisible();
      await expect(page.getByLabel(/message/i)).toBeVisible();

      // Verify submit button
      await expect(
        page.getByRole("button", { name: /send message/i })
      ).toBeVisible();
    });

    test("shows radio options for inquiry type", async ({ page }) => {
      await page.goto("/contact");
      await expect(page.getByTestId("contact-loaded")).toBeVisible();
      await expect(page.getByTestId("contact-form-loaded")).toBeVisible();

      // Verify all inquiry type radio options
      await expect(
        page.getByLabel(/business plan inquiry/i)
      ).toBeVisible();
      await expect(page.getByLabel(/general question/i)).toBeVisible();
      await expect(page.getByLabel(/feature request/i)).toBeVisible();
      await expect(page.getByLabel(/other/i)).toBeVisible();
    });

    test("displays support email link", async ({ page }) => {
      await page.goto("/contact");
      await expect(page.getByTestId("contact-loaded")).toBeVisible();
      await expect(page.getByTestId("contact-form-loaded")).toBeVisible();

      // Verify direct email link is present
      const emailLink = page
        .getByRole("link", { name: /support@anexalabs\.ai/i })
        .first();
      await expect(emailLink).toBeVisible();
      await expect(emailLink).toHaveAttribute(
        "href",
        "mailto:support@anexalabs.ai"
      );
    });

    test("form fields accept input", async ({ page }) => {
      await page.goto("/contact");
      await expect(page.getByTestId("contact-loaded")).toBeVisible();
      await expect(page.getByTestId("contact-form-loaded")).toBeVisible();

      // Fill in form fields
      await page.getByLabel(/name/i).fill("Test User");
      await page.getByLabel(/email/i).fill("test@example.com");
      await page.getByLabel(/company/i).fill("Test Company");
      await page.getByLabel(/message/i).fill("This is a test message");

      // Select a different inquiry type
      await page.getByLabel(/feature request/i).click();

      // Verify values are set
      await expect(page.getByLabel(/name/i)).toHaveValue("Test User");
      await expect(page.getByLabel(/email/i)).toHaveValue("test@example.com");
      await expect(page.getByLabel(/company/i)).toHaveValue("Test Company");
      await expect(page.getByLabel(/message/i)).toHaveValue(
        "This is a test message"
      );
      await expect(page.getByLabel(/feature request/i)).toBeChecked();
    });

    test("respects type query parameter for business inquiries", async ({
      page,
    }) => {
      // Navigate with type=business query parameter
      await page.goto("/contact?type=business");
      await expect(page.getByTestId("contact-loaded")).toBeVisible();
      await expect(page.getByTestId("contact-form-loaded")).toBeVisible();

      // Verify business plan inquiry is pre-selected
      await expect(page.getByLabel(/business plan inquiry/i)).toBeChecked();
    });

    test("defaults to general question when no type parameter", async ({
      page,
    }) => {
      await page.goto("/contact");
      await expect(page.getByTestId("contact-loaded")).toBeVisible();
      await expect(page.getByTestId("contact-form-loaded")).toBeVisible();

      // Verify general question is pre-selected by default
      await expect(page.getByLabel(/general question/i)).toBeChecked();
    });
  });

  test.describe("Footer Navigation", () => {
    test("footer links navigate to Privacy Policy", async ({ page }) => {
      await page.goto("/");

      // Find and click Privacy Policy link in footer
      await page.getByRole("link", { name: "Privacy Policy" }).first().click();

      // Verify navigation
      await expect(page).toHaveURL(/\/privacy/);
      await expect(page.getByTestId("privacy-loaded")).toBeVisible();
    });

    test("footer links navigate to Terms of Service", async ({ page }) => {
      await page.goto("/");

      // Find and click Terms of Service link in footer
      await page.getByRole("link", { name: "Terms of Service" }).first().click();

      // Verify navigation
      await expect(page).toHaveURL(/\/terms/);
      await expect(page.getByTestId("terms-loaded")).toBeVisible();
    });

    test("footer has correct link destinations", async ({ page }) => {
      await page.goto("/");

      // Verify Privacy Policy link has correct href
      const privacyLink = page
        .getByRole("link", { name: "Privacy Policy" })
        .first();
      await expect(privacyLink).toHaveAttribute("href", "/privacy");

      // Verify Terms of Service link has correct href
      const termsLink = page
        .getByRole("link", { name: "Terms of Service" })
        .first();
      await expect(termsLink).toHaveAttribute("href", "/terms");
    });
  });

  test.describe("SEO and Metadata", () => {
    test("Privacy Policy has correct page title", async ({ page }) => {
      await page.goto("/privacy");
      await expect(page.getByTestId("privacy-loaded")).toBeVisible();

      // Verify page title includes "Privacy Policy"
      await expect(page).toHaveTitle(/Privacy Policy/i);
    });

    test("Terms of Service has correct page title", async ({ page }) => {
      await page.goto("/terms");
      await expect(page.getByTestId("terms-loaded")).toBeVisible();

      // Verify page title includes "Terms of Service"
      await expect(page).toHaveTitle(/Terms of Service/i);
    });

    test("Contact page has correct page title", async ({ page }) => {
      await page.goto("/contact");
      await expect(page.getByTestId("contact-loaded")).toBeVisible();

      // Verify page title includes "Contact"
      await expect(page).toHaveTitle(/Contact/i);
    });
  });
});
