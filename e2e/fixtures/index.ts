/**
 * Playwright Test Fixtures
 *
 * Reusable fixtures for E2E tests including authenticated users,
 * database helpers, and Stripe utilities.
 */

import { test as base } from "@playwright/test";
import {
  createTestUser,
  deleteTestUser,
  loginViaUI,
  type TestUser,
} from "../helpers/auth";
import * as database from "../helpers/database";
import * as stripe from "../helpers/stripe";
import { PostHogFixture, setupPostHogMock } from "./posthog";

interface TestFixtures {
  // Authenticated user (auto-login before each test)
  authenticatedUser: TestUser;

  // Database helpers
  db: typeof database;

  // Stripe helpers
  stripeHelpers: typeof stripe;

  // Base URL for API calls
  baseURL: string;

  // PostHog analytics mock
  posthog: PostHogFixture;
}

/**
 * Extended test with custom fixtures
 */
export const test = base.extend<TestFixtures>({
  // Authenticated user fixture
  // Creates a new test user and logs them in before each test
  // Cleanup deletes all user data (trackers, subscriptions, slots, auth user)
  authenticatedUser: async ({ page }, use) => {
    const user = await createTestUser();

    try {
      // Login via UI for realistic E2E flow
      await loginViaUI(page, user.email, user.password);

      // Make user available to test
      await use(user);
    } finally {
      // Clear browser session to prevent stale auth state
      await page.evaluate(() => {
        try { localStorage.clear(); } catch {}
        try { sessionStorage.clear(); } catch {}
      }).catch(() => {});

      // Cleanup: delete test user and all associated data
      await deleteTestUser(user.id);
    }
  },

  // Database helpers
  db: async ({}, use) => {
    await use(database);
  },

  // Stripe helpers
  stripeHelpers: async ({}, use) => {
    await use(stripe);
  },

  // Base URL from config
  baseURL: async ({ baseURL }, use) => {
    await use(baseURL || "http://localhost:3000");
  },

  // PostHog analytics mock
  // Automatically injects mock before page loads
  posthog: async ({ page }, use) => {
    const fixture = await setupPostHogMock(page);
    await use(fixture);
  },
});

export { expect } from "@playwright/test";
