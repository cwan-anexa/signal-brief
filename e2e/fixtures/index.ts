/**
 * Playwright Test Fixtures
 */

import { setupClerkTestingToken } from "@clerk/testing/playwright";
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
  newUser: TestUser;
  db: typeof database;
  stripeHelpers: typeof stripe;
  baseURL: string;
  posthog: PostHogFixture;
}

export const test = base.extend<TestFixtures>({
  authenticatedUser: async ({ page }, use) => {
    const user = await createTestUser();

    try {
      // Inject Clerk testing token to bypass bot detection (per Clerk docs)
      await setupClerkTestingToken({ page });

      // Navigate to "/" first so window.Clerk is initialized in the browser.
      await page.goto("/");

      // Seed cookie consent to prevent banner from blocking test interactions
      await page.evaluate(() => localStorage.setItem("cookie-consent", "accepted"));

      // Login via Clerk programmatic sign-in (emailAddress strategy).
      await loginViaClerk(page, user.email, user.password);

      // Set onboarding cookie so middleware allows access to protected routes
      await page.context().addCookies([{
        name: "onboarding-complete",
        value: "true",
        domain: "localhost",
        path: "/",
      }]);

      // Wait for Clerk's internal navigation to complete.
      await page.waitForURL(/\/(briefs|feed|settings|onboarding)/, {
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

  newUser: async ({ page }, use) => {
    const user = await createTestUser({ skipOnboarding: true });

    try {
      // Inject Clerk testing token to bypass bot detection (per Clerk docs)
      await setupClerkTestingToken({ page });

      await page.goto("/");

      // Seed cookie consent to prevent banner from blocking test interactions
      await page.evaluate(() => localStorage.setItem("cookie-consent", "accepted"));

      await loginViaClerk(page, user.email, user.password);

      // Do NOT set onboarding cookie — user should be redirected to /onboarding
      await page.waitForURL(/\/(onboarding)/, { timeout: 30000 });

      // eslint-disable-next-line react-hooks/rules-of-hooks
      await use(user);
    } finally {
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
