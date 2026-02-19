/**
 * E2E Tests - Theme Switching
 *
 * Tests dark mode functionality.
 * Color palette is server-controlled via NEXT_PUBLIC_COLOR_THEME env var
 * and is not user-switchable.
 */

import { test, expect } from "@playwright/test";
import { waitForComponentLoad } from "./helpers/wait";

test.describe("Dark Mode Switching (Settings Page)", () => {
  test.use({ storageState: "e2e/.auth/user.json" });

  test.beforeEach(async ({ page }) => {
    await page.goto("/settings");
    await waitForComponentLoad(page, "theme-settings");

    // Clear theme settings to start fresh
    await page.evaluate(() => {
      localStorage.removeItem("theme-mode");
    });

    // Reload to apply defaults
    await page.reload();
    await waitForComponentLoad(page, "theme-settings");
  });

  test("should default to light mode", async ({ page }) => {
    const html = page.locator("html");

    // Verify default light mode (no .dark class)
    await expect(html).not.toHaveClass(/dark/);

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
});

test.describe("Dark Mode Switching (PreviewToolbar)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");

    // Clear theme settings
    await page.evaluate(() => {
      localStorage.removeItem("theme-mode");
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
