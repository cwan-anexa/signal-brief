/**
 * E2E Tests - Theme Switching
 *
 * Tests the theme palette switcher functionality in the PreviewToolbar.
 * Verifies that:
 * 1. Users can switch between 3 color palettes (Teal, Indigo, Slate)
 * 2. Palette selection persists in localStorage
 * 3. DOM reflects the correct data-palette attribute
 * 4. Theme tokens are applied correctly
 */

import { test, expect } from "@playwright/test";

test.describe("Theme Palette Switching", () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to any page - we'll use the landing page
    await page.goto("/");

    // Clear localStorage to start fresh
    await page.evaluate(() => {
      localStorage.clear();
    });
  });

  test("should display all three palette options in PreviewToolbar", async ({
    page,
  }) => {
    // Open PreviewToolbar
    const toolbar = page.locator('button[aria-label="Toggle preview controls"]');
    await toolbar.click();

    // Check that all three palettes are listed
    await expect(
      page.getByRole("radio", { name: /Deep Teal/i })
    ).toBeVisible();
    await expect(
      page.getByRole("radio", { name: /Midnight Indigo/i })
    ).toBeVisible();
    await expect(
      page.getByRole("radio", { name: /Obsidian Slate/i })
    ).toBeVisible();
  });

  test("should have Deep Teal selected by default", async ({ page }) => {
    // Open PreviewToolbar
    const toolbar = page.locator('button[aria-label="Toggle preview controls"]');
    await toolbar.click();

    // Verify Deep Teal is checked by default
    const tealRadio = page.getByRole("radio", { name: /Deep Teal/i });
    await expect(tealRadio).toBeChecked();

    // Verify no data-palette attribute on HTML (default)
    const html = page.locator("html");
    await expect(html).not.toHaveAttribute("data-palette");
  });

  test("should switch to Midnight Indigo palette", async ({ page }) => {
    // Open PreviewToolbar
    const toolbar = page.locator('button[aria-label="Toggle preview controls"]');
    await toolbar.click();

    // Click Midnight Indigo
    const indigoRadio = page.getByRole("radio", { name: /Midnight Indigo/i });
    await indigoRadio.click();

    // Verify radio is checked
    await expect(indigoRadio).toBeChecked();

    // Verify data-palette attribute is set
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-palette", "indigo");

    // Verify localStorage is updated
    const storedPalette = await page.evaluate(() =>
      localStorage.getItem("theme-palette")
    );
    expect(storedPalette).toBe("indigo");
  });

  test("should switch to Obsidian Slate palette", async ({ page }) => {
    // Open PreviewToolbar
    const toolbar = page.locator('button[aria-label="Toggle preview controls"]');
    await toolbar.click();

    // Click Obsidian Slate
    const slateRadio = page.getByRole("radio", { name: /Obsidian Slate/i });
    await slateRadio.click();

    // Verify radio is checked
    await expect(slateRadio).toBeChecked();

    // Verify data-palette attribute is set
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-palette", "slate");

    // Verify localStorage is updated
    const storedPalette = await page.evaluate(() =>
      localStorage.getItem("theme-palette")
    );
    expect(storedPalette).toBe("slate");
  });

  test("should persist palette selection after page reload", async ({
    page,
  }) => {
    // Open PreviewToolbar and switch to Indigo
    const toolbar = page.locator('button[aria-label="Toggle preview controls"]');
    await toolbar.click();

    const indigoRadio = page.getByRole("radio", { name: /Midnight Indigo/i });
    await indigoRadio.click();

    // Reload page
    await page.reload();

    // Verify data-palette attribute persists
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-palette", "indigo");

    // Open toolbar again
    await toolbar.click();

    // Verify Indigo is still selected
    await expect(indigoRadio).toBeChecked();
  });

  test("should switch between palettes multiple times", async ({ page }) => {
    const toolbar = page.locator('button[aria-label="Toggle preview controls"]');
    await toolbar.click();

    const tealRadio = page.getByRole("radio", { name: /Deep Teal/i });
    const indigoRadio = page.getByRole("radio", { name: /Midnight Indigo/i });
    const slateRadio = page.getByRole("radio", { name: /Obsidian Slate/i });
    const html = page.locator("html");

    // Teal → Indigo
    await indigoRadio.click();
    await expect(html).toHaveAttribute("data-palette", "indigo");
    await expect(indigoRadio).toBeChecked();

    // Indigo → Slate
    await slateRadio.click();
    await expect(html).toHaveAttribute("data-palette", "slate");
    await expect(slateRadio).toBeChecked();

    // Slate → Teal (default)
    await tealRadio.click();
    await expect(html).not.toHaveAttribute("data-palette");
    await expect(tealRadio).toBeChecked();
  });

  test("should reset palette to default when clicking Reset All", async ({
    page,
  }) => {
    const toolbar = page.locator('button[aria-label="Toggle preview controls"]');
    await toolbar.click();

    // Switch to Slate
    const slateRadio = page.getByRole("radio", { name: /Obsidian Slate/i });
    await slateRadio.click();

    // Verify Slate is active
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-palette", "slate");

    // Click Reset All & Reload button
    const resetButton = page.getByRole("button", {
      name: /Reset All & Reload/i,
    });

    // Wait for page to reload (reset button triggers reload)
    await Promise.all([
      page.waitForLoadState("networkidle"),
      resetButton.click(),
    ]);

    // Verify reset to default (no data-palette attribute)
    await expect(html).not.toHaveAttribute("data-palette");

    // Open toolbar and verify Teal is selected
    await toolbar.click();
    const tealRadio = page.getByRole("radio", { name: /Deep Teal/i });
    await expect(tealRadio).toBeChecked();
  });

  test("should apply theme-specific CSS variables", async ({ page }) => {
    const toolbar = page.locator('button[aria-label="Toggle preview controls"]');
    await toolbar.click();

    // Get computed styles for a theme-dependent element
    const body = page.locator("body");

    // Switch to Indigo
    const indigoRadio = page.getByRole("radio", { name: /Midnight Indigo/i });
    await indigoRadio.click();

    // Verify primary color changes (Indigo uses different OKLCH values)
    const indigoPrimary = await body.evaluate((el) => {
      return getComputedStyle(el).getPropertyValue("--primary").trim();
    });

    // Switch to Slate
    const slateRadio = page.getByRole("radio", { name: /Obsidian Slate/i });
    await slateRadio.click();

    const slatePrimary = await body.evaluate((el) => {
      return getComputedStyle(el).getPropertyValue("--primary").trim();
    });

    // Verify the CSS variables are different between palettes
    expect(indigoPrimary).not.toBe(slatePrimary);
  });
});
