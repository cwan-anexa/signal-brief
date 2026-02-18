/**
 * Landing Page E2E Tests
 *
 * Tests mapped to user-flow-map.md:
 * A1: Landing → Explore CTA
 * A2/A3: Landing → Sign Up CTAs
 * A4: Landing → Sign In
 * A5: Recipe card → brief
 *
 * GOLD STANDARD: Uses explicit component state waiting via data-testid.
 */

import { test, expect } from "./fixtures";
import { waitForComponentLoad } from "./helpers/wait";

test.describe("Landing Page", () => {
  // Flow: A1 — Landing → Explore CTA
  test("should display hero section with Explore Briefs CTA [A1]", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByTestId("hero-section")).toBeVisible();

    // Verify secondary CTA links to explore
    const secondaryCTA = page.getByTestId("hero-cta-secondary");
    await expect(secondaryCTA).toBeVisible();
    await expect(secondaryCTA).toHaveText("Explore Briefs");
    await expect(secondaryCTA).toHaveAttribute("href", "/explore");

    // Verify final CTA section also links to explore
    const finalCTASecondary = page.getByTestId("final-cta-secondary");
    await expect(finalCTASecondary).toBeVisible();
    await expect(finalCTASecondary).toHaveAttribute("href", "/explore");
  });

  // Flow: A2/A3 — Landing → Sign Up CTAs
  test("should display Sign Up CTAs in hero and nav [A2][A3]", async ({
    page,
  }) => {
    await page.goto("/");

    // Hero primary CTA
    const primaryCTA = page.getByTestId("hero-cta-primary");
    await expect(primaryCTA).toBeVisible();
    await expect(primaryCTA).toHaveText("Get Started Free");
    await expect(primaryCTA).toHaveAttribute("href", "/sign-up");

    // Nav Get Started button
    const getStartedButton = page
      .getByTestId("marketing-nav")
      .getByRole("link", { name: "Get Started Free" });
    await expect(getStartedButton).toBeVisible();
    await expect(getStartedButton).toHaveAttribute("href", "/sign-up");

    // Final CTA
    const finalCTAPrimary = page.getByTestId("final-cta-primary");
    await expect(finalCTAPrimary).toBeVisible();
    await expect(finalCTAPrimary).toHaveAttribute("href", "/sign-up");
  });

  // Flow: A4 — Landing → Sign In
  test("should display Sign In button in nav [A4]", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByTestId("marketing-header")).toBeVisible();

    const signInButton = page
      .getByTestId("marketing-nav")
      .getByRole("link", { name: "Sign In" });
    await expect(signInButton).toBeVisible();
    await expect(signInButton).toHaveAttribute("href", "/sign-in");
  });

  // Flow: A5 — Recipe card → brief (navigate to signup with description)
  test("should navigate to signup with description when recipe input submitted [A5]", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByTestId("recipe-showcase")).toBeVisible();

    const testDescription = "AI developments in healthcare";
    await page
      .getByTestId("recipe-showcase-input-field")
      .fill(testDescription);

    await page.getByTestId("recipe-showcase-submit").click();

    await page.waitForURL(/\/sign-up\?description=.+/);

    expect(page.url()).toContain(
      `description=${encodeURIComponent(testDescription)}`
    );
  });
});
