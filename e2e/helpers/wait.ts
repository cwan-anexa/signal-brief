/**
 * E2E Test Wait Helpers
 *
 * State-based waiting patterns to avoid hardcoded timeouts.
 * These helpers wait for specific conditions instead of arbitrary time periods.
 *
 * @see e2e/README.md for usage guidelines
 */

import type { Page, Response } from "@playwright/test";

/**
 * Wait for a component to finish loading based on data-testid
 *
 * @example
 * await waitForComponentLoad(page, 'trackers');
 * // Waits for [data-testid="trackers-loading"] to disappear
 * // and [data-testid="trackers-loaded"] to appear
 * // Note: 'trackers' is the data-testid prefix for the brief configs page
 */
export async function waitForComponentLoad(
  page: Page,
  componentName: string,
): Promise<void> {
  const loadingSelector = `[data-testid="${componentName}-loading"]`;
  const loadedSelector = `[data-testid="${componentName}-loaded"]`;

  // Wait for loading state to disappear (if it exists)
  const loadingElement = page.locator(loadingSelector);
  const isLoadingVisible = await loadingElement.isVisible().catch(() => false);

  if (isLoadingVisible) {
    await loadingElement.waitFor({ state: "hidden" });
  }

  // Wait for loaded state to appear
  await page.waitForSelector(loadedSelector, { state: "visible" });
}

/**
 * Wait for API response matching a pattern
 *
 * @example
 * await waitForApiResponse(page, '/api/briefs/status');
 * await waitForApiResponse(page, /api\/explore\/\w+\/follow/, { method: 'POST' });
 */
export async function waitForApiResponse(
  page: Page,
  urlPattern: string | RegExp,
  options?: {
    method?: string;
    status?: number;
    timeout?: number;
  },
): Promise<Response> {
  const { method, status = 200, timeout = 30000 } = options || {};

  return await page.waitForResponse(
    (res) => {
      const urlMatches =
        typeof urlPattern === "string"
          ? res.url().includes(urlPattern)
          : urlPattern.test(res.url());

      const methodMatches = method ? res.request().method() === method : true;
      const statusMatches = res.status() === status;

      return urlMatches && methodMatches && statusMatches;
    },
    { timeout },
  );
}

/**
 * Wait for successful navigation with network idle
 *
 * @example
 * await button.click();
 * await waitForNavigation(page, /\/explore/);
 */
export async function waitForNavigation(
  page: Page,
  urlPattern: string | RegExp,
): Promise<void> {
  await page.waitForURL(urlPattern);
}

/**
 * Wait for button state to change (useful for async operations)
 *
 * @example
 * await button.click();
 * await waitForButtonState(button, 'enabled');
 */
export async function waitForButtonState(
  button: ReturnType<Page["getByRole"]>,
  state: "enabled" | "disabled",
): Promise<void> {
  if (state === "enabled") {
    await button.waitFor({ state: "visible" });
    // Wait for not disabled
    await button.evaluate((el) => {
      return new Promise<void>((resolve) => {
        const check = () => {
          if (!el.hasAttribute("disabled")) {
            resolve();
          } else {
            setTimeout(check, 100);
          }
        };
        check();
      });
    });
  } else {
    await button.waitFor({ state: "visible" });
    await button.evaluate((el) => {
      return new Promise<void>((resolve) => {
        const check = () => {
          if (el.hasAttribute("disabled")) {
            resolve();
          } else {
            setTimeout(check, 100);
          }
        };
        check();
      });
    });
  }
}

/**
 * Wait for localStorage to be updated with a specific key
 *
 * @example
 * await waitForLocalStorage(page, 'prefs.v1', (value) => {
 *   const prefs = JSON.parse(value);
 *   return prefs.topics?.length > 0;
 * });
 */
export async function waitForLocalStorage(
  page: Page,
  key: string,
  validator?: (value: string) => boolean,
): Promise<void> {
  await page.waitForFunction(
    ({ key, validator }) => {
      const value = localStorage.getItem(key);
      if (!value) return false;
      if (!validator) return true;

      // Execute validator function in browser context
      try {
        const fn = new Function("value", `return (${validator})(value)`);
        return fn(value);
      } catch {
        return false;
      }
    },
    { key, validator: validator?.toString() },
  );
}

/**
 * Wait for dialog to open or close
 *
 * @example
 * await button.click();
 * await waitForDialog(page, 'visible');
 */
export async function waitForDialog(
  page: Page,
  state: "visible" | "hidden",
): Promise<void> {
  await page.getByRole("dialog").waitFor({ state });
}
