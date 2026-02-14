/**
 * E2E Tests - Theme Switching
 *
 * Tests the theme palette switcher and dark mode functionality.
 * Verifies that:
 * 1. Users can switch between 3 color palettes (Teal, Indigo, Slate)
 * 2. Users can toggle dark mode on/off
 * 3. Dark mode + palette combinations work correctly
 * 4. Settings persist in localStorage
 * 5. DOM reflects the correct data-palette attribute and .dark class
 * 6. Theme tokens are applied correctly
 */

import { test, expect } from "@playwright/test";
import { waitForComponentLoad } from "./helpers/wait";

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

test.describe("Dark Mode Switching (Settings Page)", () => {
  test.use({ storageState: "e2e/.auth/user.json" });

  test.beforeEach(async ({ page }) => {
    await page.goto("/settings");
    await waitForComponentLoad(page, "theme-settings");

    // Clear theme settings to start fresh
    await page.evaluate(() => {
      localStorage.removeItem("theme-mode");
      localStorage.removeItem("theme-palette");
    });

    // Reload to apply defaults
    await page.reload();
    await waitForComponentLoad(page, "theme-settings");
  });

  test("should default to light mode and teal palette", async ({ page }) => {
    const html = page.locator("html");

    // Verify default light mode (no .dark class)
    await expect(html).not.toHaveClass(/dark/);

    // Verify default teal palette (no data-palette attribute)
    const paletteAttr = await html.getAttribute("data-palette");
    expect(paletteAttr).toBeNull();

    // Verify dark mode toggle is off
    const darkModeSwitch = page.locator('input[id="dark-mode"]');
    await expect(darkModeSwitch).not.toBeChecked();
  });

  test("should toggle dark mode on and persist to localStorage", async ({
    page,
  }) => {
    const html = page.locator("html");
    const darkModeSwitch = page.locator('input[id="dark-mode"]');

    // Verify initial light mode
    await expect(html).not.toHaveClass(/dark/);
    await expect(darkModeSwitch).not.toBeChecked();

    // Toggle dark mode ON
    await darkModeSwitch.click();

    // Verify dark mode is applied
    await expect(html).toHaveClass(/dark/);
    await expect(darkModeSwitch).toBeChecked();

    // Verify localStorage
    const storedTheme = await page.evaluate(() =>
      localStorage.getItem("theme-mode")
    );
    expect(storedTheme).toBe("dark");
  });

  test("should toggle dark mode off and persist to localStorage", async ({
    page,
  }) => {
    const html = page.locator("html");
    const darkModeSwitch = page.locator('input[id="dark-mode"]');

    // Enable dark mode first
    await darkModeSwitch.click();
    await expect(html).toHaveClass(/dark/);

    // Toggle dark mode OFF
    await darkModeSwitch.click();

    // Verify light mode is restored
    await expect(html).not.toHaveClass(/dark/);
    await expect(darkModeSwitch).not.toBeChecked();

    // Verify localStorage
    const storedTheme = await page.evaluate(() =>
      localStorage.getItem("theme-mode")
    );
    expect(storedTheme).toBe("light");
  });

  test("should change color palette and persist to localStorage", async ({
    page,
  }) => {
    const html = page.locator("html");

    // Click Midnight Indigo palette button
    await page
      .getByRole("button", { name: /Select Midnight Indigo palette/i })
      .click();

    // Verify data-palette attribute
    const paletteAttr = await html.getAttribute("data-palette");
    expect(paletteAttr).toBe("indigo");

    // Verify localStorage
    const storedPalette = await page.evaluate(() =>
      localStorage.getItem("theme-palette")
    );
    expect(storedPalette).toBe("indigo");

    // Change to Obsidian Slate
    await page
      .getByRole("button", { name: /Select Obsidian Slate palette/i })
      .click();

    const paletteAttr2 = await html.getAttribute("data-palette");
    expect(paletteAttr2).toBe("slate");

    const storedPalette2 = await page.evaluate(() =>
      localStorage.getItem("theme-palette")
    );
    expect(storedPalette2).toBe("slate");
  });

  test("should combine dark mode with different palettes", async ({
    page,
  }) => {
    const html = page.locator("html");
    const darkModeSwitch = page.locator('input[id="dark-mode"]');

    // Enable dark mode
    await darkModeSwitch.click();
    await expect(html).toHaveClass(/dark/);

    // Select Indigo palette
    await page
      .getByRole("button", { name: /Select Midnight Indigo palette/i })
      .click();

    // Verify both .dark class and data-palette="indigo"
    await expect(html).toHaveClass(/dark/);
    const paletteAttr = await html.getAttribute("data-palette");
    expect(paletteAttr).toBe("indigo");

    // Select Slate palette
    await page
      .getByRole("button", { name: /Select Obsidian Slate palette/i })
      .click();

    // Verify .dark class persists with new palette
    await expect(html).toHaveClass(/dark/);
    const paletteAttr2 = await html.getAttribute("data-palette");
    expect(paletteAttr2).toBe("slate");
  });

  test("should persist theme settings across page refresh", async ({
    page,
  }) => {
    const html = page.locator("html");
    const darkModeSwitch = page.locator('input[id="dark-mode"]');

    // Enable dark mode and change palette
    await darkModeSwitch.click();
    await page
      .getByRole("button", { name: /Select Midnight Indigo palette/i })
      .click();

    // Verify settings are applied
    await expect(html).toHaveClass(/dark/);
    const paletteAttr = await html.getAttribute("data-palette");
    expect(paletteAttr).toBe("indigo");

    // Refresh the page
    await page.reload();
    await waitForComponentLoad(page, "theme-settings");

    // Verify settings persist after refresh
    await expect(html).toHaveClass(/dark/);
    const paletteAttr2 = await html.getAttribute("data-palette");
    expect(paletteAttr2).toBe("indigo");

    // Verify switch is still checked
    await expect(darkModeSwitch).toBeChecked();
  });

  test("should apply theme settings immediately without page reload", async ({
    page,
  }) => {
    const html = page.locator("html");
    const darkModeSwitch = page.locator('input[id="dark-mode"]');

    // Toggle dark mode and verify immediate application
    await darkModeSwitch.click();
    await expect(html).toHaveClass(/dark/);

    // Navigate to another page
    await page.goto("/trackers");

    // Verify dark mode persists on new page
    await expect(html).toHaveClass(/dark/);
  });

  test("should reset to default teal palette from custom palette", async ({
    page,
  }) => {
    const html = page.locator("html");

    // Select Indigo palette
    await page
      .getByRole("button", { name: /Select Midnight Indigo palette/i })
      .click();
    const paletteAttr = await html.getAttribute("data-palette");
    expect(paletteAttr).toBe("indigo");

    // Select Deep Teal (default)
    await page
      .getByRole("button", { name: /Select Deep Teal palette/i })
      .click();

    // Verify data-palette attribute is removed (default has no attribute)
    const paletteAttr2 = await html.getAttribute("data-palette");
    expect(paletteAttr2).toBeNull();

    // Verify localStorage
    const storedPalette = await page.evaluate(() =>
      localStorage.getItem("theme-palette")
    );
    expect(storedPalette).toBe("teal");
  });
});

test.describe("Dark Mode Switching (PreviewToolbar)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");

    // Clear theme settings
    await page.evaluate(() => {
      localStorage.removeItem("theme-mode");
      localStorage.removeItem("theme-palette");
    });

    await page.reload();
  });

  test("should toggle dark mode from PreviewToolbar", async ({ page }) => {
    const html = page.locator("html");

    // Open PreviewToolbar
    const toolbar = page.locator('button[aria-label="Toggle preview controls"]');
    await toolbar.click();

    // Verify dark mode toggle exists
    const darkModeCheckbox = page.locator('input[id="dark-mode-toolbar"]');
    await expect(darkModeCheckbox).toBeVisible();
    await expect(darkModeCheckbox).not.toBeChecked();

    // Toggle dark mode ON
    await darkModeCheckbox.click();

    // Verify dark mode is applied
    await expect(html).toHaveClass(/dark/);
    await expect(darkModeCheckbox).toBeChecked();

    // Verify localStorage
    const storedTheme = await page.evaluate(() =>
      localStorage.getItem("theme-mode")
    );
    expect(storedTheme).toBe("dark");
  });

  test("should sync dark mode between Settings and PreviewToolbar", async ({
    page,
  }) => {
    // Enable dark mode from PreviewToolbar
    const toolbar = page.locator('button[aria-label="Toggle preview controls"]');
    await toolbar.click();
    const darkModeToolbarCheckbox = page.locator(
      'input[id="dark-mode-toolbar"]'
    );
    await darkModeToolbarCheckbox.click();

    const html = page.locator("html");
    await expect(html).toHaveClass(/dark/);

    // Navigate to Settings
    await page.goto("/settings");
    await waitForComponentLoad(page, "theme-settings");

    // Verify dark mode switch is checked in Settings
    const darkModeSwitch = page.locator('input[id="dark-mode"]');
    await expect(darkModeSwitch).toBeChecked();
    await expect(html).toHaveClass(/dark/);
  });
});
