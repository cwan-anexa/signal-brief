import { defineConfig, devices } from "@playwright/test";
import dotenv from "dotenv";
import path from "path";

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(__dirname, ".env.local") });

/**
 * Playwright Configuration for E2E Tests
 *
 * Tests the complete user journey through the browser including:
 * - Authentication flows
 * - Stripe integration (checkout, subscriptions)
 * - Protected routes and feature gating
 *
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  // Test directory
  testDir: "./e2e",

  // Global setup: initialize Clerk testing token
  globalSetup: "./e2e/global-setup.ts",

  // Global teardown: clean up orphaned test users after all tests
  globalTeardown: "./e2e/global-teardown.ts",

  // Run tests in files in parallel
  fullyParallel: true,

  // Fail the build on CI if you accidentally left test.only in the source code
  forbidOnly: !!process.env.CI,

  // Retry on CI only
  retries: process.env.CI ? 2 : 0,

  // CI: sequential (1 worker) to avoid flakiness
  // Local: cap at 2 workers to stay within Supabase local statement_timeout (8s)
  workers: process.env.CI ? 1 : 2,

  // Test timeout (60 seconds per test, increased for Supabase operations)
  timeout: 60000,

  // Reporter to use
  reporter: [
    ["html"],
    ["list"],
    // Add JSON reporter for CI
    process.env.CI ? ["json", { outputFile: "test-results/results.json" }] : null,
  ].filter(Boolean) as any,

  // Shared settings for all the projects below
  use: {
    // Base URL to use in actions like `await page.goto('/')`
    baseURL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",

    // Collect trace when retrying the failed test
    trace: "on-first-retry",

    // Screenshot on failure
    screenshot: "only-on-failure",

    // Video on failure
    video: "retain-on-failure",
  },

  // Configure projects for major browsers
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },

    // Uncomment to test on other browsers
    // {
    //   name: "firefox",
    //   use: { ...devices["Desktop Firefox"] },
    // },
    // {
    //   name: "webkit",
    //   use: { ...devices["Desktop Safari"] },
    // },

    // Mobile testing
    // {
    //   name: "Mobile Chrome",
    //   use: { ...devices["Pixel 5"] },
    // },
  ],

  // Run your local dev server before starting the tests
  webServer: {
    command: "pnpm start",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120000, // 2 minutes for Next.js to start
  },
});
