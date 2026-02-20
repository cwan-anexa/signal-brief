/**
 * Playwright Test Fixtures
 */

import { test as base } from "@playwright/test";
import {
  createTestUser,
  deleteTestUser,
  loginViaClerk,
  type TestUser,
} from "../helpers/auth";
import * as database from "../helpers/database";
import * as stripe from "../helpers/stripe";
import { PostHogFixture, setupPostHogMock } from "./posthog";

interface TestFixtures {
  authenticatedUser: TestUser;
  db: typeof database;
  stripeHelpers: typeof stripe;
  baseURL: string;
  posthog: PostHogFixture;
}

export const test = base.extend<TestFixtures>({
  authenticatedUser: async ({ page }, use) => {
    const user = await createTestUser();

    try {
      // Navigate to "/" first so window.Clerk is initialized in the browser.
      await page.goto("/");

      // Login via Clerk programmatic sign-in (emailAddress strategy).
      // Internally: creates a backend sign-in token, calls setActive() with ticket strategy,
      // then waits for window.Clerk?.user !== null. After that resolves, Clerk's SDK
      // calls router.push(afterSignInUrl) which navigates the page — so we must NOT
      // call page.goto("/") again or it will conflict (ERR_ABORTED).
      await loginViaClerk(page, user.email, user.password);

      // Wait for Clerk's internal navigation to complete (to /trackers or /onboarding).
      await page.waitForURL(/\/(trackers|feed|settings|onboarding)/, {
        timeout: 30000,
      });

      // eslint-disable-next-line react-hooks/rules-of-hooks
      await use(user);
    } finally {
      // Clear browser session
      await page
        .evaluate(() => {
          try {
            localStorage.clear();
          } catch {}
          try {
            sessionStorage.clear();
          } catch {}
        })
        .catch(() => {});

      // Cleanup: delete test user and all associated data
      await deleteTestUser(user.id);
    }
  },

  db: async ({}, use) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(database);
  },

  stripeHelpers: async ({}, use) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(stripe);
  },

  baseURL: async ({ baseURL }, use) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(baseURL || "http://localhost:3000");
  },

  posthog: async ({ page }, use) => {
    const fixture = await setupPostHogMock(page);
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(fixture);
  },
});

export { expect } from "@playwright/test";
