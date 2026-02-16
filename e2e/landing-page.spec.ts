/**
 * Landing Page E2E Tests
 *
 * Comprehensive test suite for the marketing landing page.
 * Tests all sections, authentication states, and responsive behavior.
 *
 * GOLD STANDARD: Uses explicit component state waiting via data-testid.
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad, waitForDialog } from "./helpers/wait";

test.describe("Landing Page", () => {
  test("should load all sections correctly", async ({ page }) => {
    await page.goto("/");

    // Verify landing page container loaded
    await expect(page.getByTestId("landing-page")).toBeVisible();

    // Verify all 4 main sections are present
    await expect(page.getByTestId("hero-section")).toBeVisible();
    await expect(page.getByTestId("recipe-showcase")).toBeVisible();
    await expect(page.getByTestId("credibility-pricing")).toBeVisible();
    await expect(page.getByTestId("final-cta")).toBeVisible();

    // Verify header and footer are present
    await expect(page.getByTestId("marketing-header")).toBeVisible();
    await expect(page.getByTestId("marketing-footer")).toBeVisible();
  });

  test("should display hero section with headline and CTAs", async ({
    page,
  }) => {
    await page.goto("/");

    // Verify hero section loaded
    await expect(page.getByTestId("hero-section")).toBeVisible();

    // Verify headline text
    await expect(page.getByTestId("hero-headline")).toContainText(
      "Clarity before your morning meeting"
    );

    // Verify primary CTA (updated route from /signup to /sign-up)
    const primaryCTA = page.getByTestId("hero-cta-primary");
    await expect(primaryCTA).toBeVisible();
    await expect(primaryCTA).toHaveText("Get Started Free");
    await expect(primaryCTA).toHaveAttribute("href", "/sign-up");

    // Verify secondary CTA
    const secondaryCTA = page.getByTestId("hero-cta-secondary");
    await expect(secondaryCTA).toBeVisible();
    await expect(secondaryCTA).toHaveText("Explore Briefs");
    await expect(secondaryCTA).toHaveAttribute("href", "/explore");

    // Verify ProductVisual is displayed
    await expect(page.getByTestId("product-visual")).toBeVisible();
    await expect(page.getByTestId("product-visual-header")).toBeVisible();
  });

  test("should display recipe showcase with featured watches", async ({
    page,
  }) => {
    await page.goto("/");

    // Verify recipe showcase section loaded
    await expect(page.getByTestId("recipe-showcase")).toBeVisible();

    // Verify section headlines
    await expect(page.getByTestId("recipe-showcase-headline")).toContainText(
      "Intelligence Recipes"
    );
    await expect(
      page.getByTestId("recipe-showcase-subheadline")
    ).toBeVisible();

    // Verify recipe showcase grid is present
    await expect(page.getByTestId("recipe-showcase-grid")).toBeVisible();

    // Verify at least one recipe card is displayed
    // Note: Featured watches are fetched from database, so we check for at least 1
    const recipeCards = page.getByTestId("recipe-card");
    await expect(recipeCards.first()).toBeVisible({ timeout: 10000 });

    // Verify custom input section
    await expect(
      page.getByTestId("recipe-showcase-custom-headline")
    ).toContainText("Or describe your own");
    await expect(page.getByTestId("recipe-showcase-input")).toBeVisible();
  });

  test("should navigate to signup with description when describe-your-own is submitted", async ({
    page,
  }) => {
    await page.goto("/");

    // Wait for recipe showcase to load
    await expect(page.getByTestId("recipe-showcase")).toBeVisible();

    // Fill in the custom tracker description
    const testDescription = "AI developments in healthcare";
    await page
      .getByTestId("recipe-showcase-input-field")
      .fill(testDescription);

    // Submit the form
    await page.getByTestId("recipe-showcase-submit").click();

    // Should navigate to signup with description parameter (updated route)
    await page.waitForURL(/\/sign-up\?description=.+/);

    // Verify URL contains encoded description
    expect(page.url()).toContain(
      `description=${encodeURIComponent(testDescription)}`
    );
  });

  test("should show auth buttons when logged out", async ({ page }) => {
    await page.goto("/");

    // Verify marketing header is visible
    await expect(page.getByTestId("marketing-header")).toBeVisible();

    // Should show "Sign In" button (updated route)
    const signInButton = page
      .getByTestId("marketing-nav")
      .getByRole("link", { name: "Sign In" });
    await expect(signInButton).toBeVisible();
    await expect(signInButton).toHaveAttribute("href", "/sign-in");

    // Should show "Get Started Free" button (updated route)
    const getStartedButton = page
      .getByTestId("marketing-nav")
      .getByRole("link", { name: "Get Started Free" });
    await expect(getStartedButton).toBeVisible();
    await expect(getStartedButton).toHaveAttribute("href", "/sign-up");
  });

  test("should show dashboard button when logged in", async ({
    page,
    authenticatedUser,
  }) => {
    // Note: Authenticated users are redirected from "/" to "/trackers" by middleware
    // We need to test the header on a marketing page that doesn't redirect
    await page.goto("/pricing");

    // Verify marketing header is visible
    await expect(page.getByTestId("marketing-header")).toBeVisible();

    // Should show "Dashboard" button instead of auth buttons
    const dashboardButton = page.getByRole("link", { name: "Dashboard" });
    await expect(dashboardButton).toBeVisible();
    await expect(dashboardButton).toHaveAttribute("href", "/feed");

    // Should NOT show "Sign In" or "Get Started Free" in desktop nav
    const nav = page.getByTestId("marketing-nav");
    await expect(nav.getByRole("link", { name: "Sign In" })).not.toBeVisible();
  });

  test("should open and close mobile menu", async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    await page.goto("/");

    // Verify mobile menu trigger is visible
    const menuTrigger = page.getByTestId("mobile-menu-trigger");
    await expect(menuTrigger).toBeVisible();

    // Open mobile menu
    await menuTrigger.click();
    await waitForDialog(page, "visible");

    // Verify menu content is visible
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // Verify navigation links are present in mobile menu
    await expect(dialog.getByRole("link", { name: "Explore" })).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Pricing" })).toBeVisible();
    await expect(
      dialog.getByRole("link", { name: "Sign In" })
    ).toBeVisible();
    await expect(
      dialog.getByRole("link", { name: "Get Started Free" })
    ).toBeVisible();

    // Close menu by clicking a link
    await dialog.getByRole("link", { name: "Explore" }).click();

    // Menu should close
    await waitForDialog(page, "hidden");
    await expect(dialog).not.toBeVisible();
  });

  test("should render pricing table with 4 tiers", async ({ page }) => {
    await page.goto("/");

    // Wait for credibility-pricing section to load
    await expect(page.getByTestId("credibility-pricing")).toBeVisible();

    // Verify pricing table wrapper is present
    await expect(page.getByTestId("pricing-table-wrapper")).toBeVisible();

    // Verify all 4 pricing tiers are displayed
    await expect(page.getByTestId("pricing-tier-free")).toBeVisible();
    await expect(page.getByTestId("pricing-tier-starter")).toBeVisible();
    await expect(page.getByTestId("pricing-tier-pro")).toBeVisible();
    await expect(page.getByTestId("pricing-tier-business")).toBeVisible();

    // Verify tier names are correct (use getByRole to be more specific)
    await expect(
      page.getByTestId("pricing-tier-free").getByRole("heading", { name: "Free" })
    ).toBeVisible();
    await expect(
      page.getByTestId("pricing-tier-starter").getByRole("heading", { name: "Starter" })
    ).toBeVisible();
    await expect(
      page.getByTestId("pricing-tier-pro").getByRole("heading", { name: "Pro" })
    ).toBeVisible();
    await expect(
      page.getByTestId("pricing-tier-business").getByRole("heading", { name: "Business" })
    ).toBeVisible();

    // Verify "Recommended" badge is visible on Starter tier
    await expect(
      page.getByTestId("pricing-tier-starter").getByText("Recommended")
    ).toBeVisible();
  });

  test("should display final CTA with Decision-First labels", async ({
    page,
  }) => {
    await page.goto("/");

    // Verify final CTA section is visible
    await expect(page.getByTestId("final-cta")).toBeVisible();

    // Verify "BOTTOM LINE" label is present
    await expect(
      page.getByTestId("final-cta").getByText("Bottom Line")
    ).toBeVisible();

    // Verify "ACTION NEEDED" label is present
    await expect(
      page.getByTestId("final-cta").getByText("Action Needed")
    ).toBeVisible();

    // Verify primary CTA (updated route)
    const primaryCTA = page.getByTestId("final-cta-primary");
    await expect(primaryCTA).toBeVisible();
    await expect(primaryCTA).toHaveText("Get Started Free");
    await expect(primaryCTA).toHaveAttribute("href", "/sign-up");

    // Verify secondary CTA
    const secondaryCTA = page.getByTestId("final-cta-secondary");
    await expect(secondaryCTA).toBeVisible();
    await expect(secondaryCTA).toHaveText("Explore Curated Briefs");
    await expect(secondaryCTA).toHaveAttribute("href", "/explore");
  });

  test("should render footer with all links", async ({ page }) => {
    await page.goto("/");

    // Verify footer is visible
    await expect(page.getByTestId("marketing-footer")).toBeVisible();

    // Verify branding (use first() since "SignalBrief" appears in copyright too)
    await expect(
      page.getByTestId("marketing-footer").getByText("SignalBrief", { exact: true })
    ).toBeVisible();

    // Verify Product section links
    const productSection = page.getByTestId("marketing-footer");
    await expect(
      productSection.getByRole("link", { name: "Explore Briefs" })
    ).toBeVisible();
    await expect(
      productSection.getByRole("link", { name: "Explore Briefs" })
    ).toHaveAttribute("href", "/explore");

    await expect(
      productSection.getByRole("link", { name: "Pricing" })
    ).toBeVisible();
    await expect(
      productSection.getByRole("link", { name: "Pricing" })
    ).toHaveAttribute("href", "/pricing");

    // Verify Legal section links
    await expect(
      productSection.getByRole("link", { name: "Privacy Policy" })
    ).toBeVisible();
    await expect(
      productSection.getByRole("link", { name: "Privacy Policy" })
    ).toHaveAttribute("href", "/privacy");

    await expect(
      productSection.getByRole("link", { name: "Terms of Service" })
    ).toBeVisible();
    await expect(
      productSection.getByRole("link", { name: "Terms of Service" })
    ).toHaveAttribute("href", "/terms");

    // Verify copyright notice
    await expect(
      productSection.getByText(/© 2026 SignalBrief/)
    ).toBeVisible();
  });
});
