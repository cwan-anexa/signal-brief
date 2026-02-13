/**
 * Authentication E2E Tests
 *
 * Tests signup, login, and authentication flows.
 */

import { test, expect } from "@playwright/test";
import * as auth from "./helpers/auth";
import * as database from "./helpers/database";

test.describe("Authentication", () => {
  test.describe("Signup", () => {
    test("should create new account with email/password", async ({ page }) => {
      const testEmail = `test-${Date.now()}@example.com`;
      const testPassword = "SecurePassword123!";
      let userId: string | null = null;

      try {
        // Navigate to signup page
        await page.goto("/signup", { waitUntil: "networkidle" });

        // Wait for Suspense to resolve and form to load
        await page.waitForSelector('input[type="email"]', { timeout: 10000 });

        // Verify page loaded - use getByText instead of getByRole
        await expect(
          page.getByText("Create an account")
        ).toBeVisible({ timeout: 10000 });

        // Fill signup form
        await page.getByLabel("Email").fill(testEmail);
        await page.locator("#password").fill(testPassword);

        // Submit form
        await page.getByRole("button", { name: /create account/i }).click();

        // Should redirect to tracker/create - increase timeout for Supabase auth
        await page.waitForURL("/tracker/create", { timeout: 30000 });

        // Verify tracker create page loaded - check URL
        expect(page.url()).toContain("/tracker/create");

        // Get user ID from database
        const supabase = auth.getSupabaseAdmin();
        const { data: authData } = await supabase.auth.admin.listUsers();
        const user = authData.users.find((u) => u.email === testEmail);
        userId = user?.id || null;

        // Verify profile was created with free tier defaults
        if (userId) {
          const profile = await database.getProfile(userId);
          expect(profile).toBeTruthy();
          expect(profile?.subscription_tier).toBe("free");
        }
      } finally {
        // Cleanup: Delete test user
        if (userId) {
          await auth.deleteTestUser(userId);
        }
      }
    });

    test("should show error for weak password", async ({ page }) => {
      await page.goto("/signup");

      const testEmail = `test-${Date.now()}@example.com`;
      const weakPassword = "weak";

      await page.getByLabel("Email").fill(testEmail);
      await page.locator("#password").fill(weakPassword);
      await page.getByRole("button", { name: /create account/i }).click();

      // Should show error
      await expect(
        page.getByText(/password must be at least 8 characters/i)
      ).toBeVisible();
    });

    test("should show error for duplicate email", async ({ page }) => {
      // Create existing user
      const existingUser = await auth.createTestUser("existing");

      try {
        await page.goto("/signup");

        // Try to signup with same email
        await page.getByLabel("Email").fill(existingUser.email);
        await page.locator("#password").fill("SecurePassword123!");
        await page.getByRole("button", { name: /create account/i }).click();

        // Should show error about duplicate email
        await expect(
          page.getByText(/A user with this email address has already been registered/i)
        ).toBeVisible({ timeout: 5000 });
      } finally {
        await auth.deleteTestUser(existingUser.id);
      }
    });
  });

  test.describe("Login", () => {
    test("should login with valid credentials", async ({ page }) => {
      // Create test user
      const testUser = await auth.createTestUser("login-test");

      try {
        // Navigate to login page
        await page.goto("/login", { waitUntil: "networkidle" });

        // Wait for Suspense to resolve and form to load
        await page.waitForSelector('input[type="email"]', { timeout: 10000 });

        // Verify page loaded - use getByText instead of getByRole
        await expect(
          page.getByText("Sign in to continue")
        ).toBeVisible({ timeout: 10000 });

        // Fill login form
        await page.getByLabel("Email").fill(testUser.email);
        await page.locator("#password").fill(testUser.password);

        // Submit form
        await page.getByRole("button", { name: /sign in with email/i }).click();

        // Should redirect to authenticated page - increase timeout for Supabase auth
        // Can redirect to either /trackers or /tracker/create
        await page.waitForURL(/\/(trackers|tracker\/create)/, { timeout: 15000 });

        // Verify we're authenticated (not on login page)
        await expect(page.url()).not.toContain("/login");
      } finally {
        await auth.deleteTestUser(testUser.id);
      }
    });

    test("should show error for invalid credentials", async ({ page }) => {
      await page.goto("/login", { waitUntil: "networkidle" });

      // Wait for form to load
      await page.waitForSelector('input[type="email"]', { timeout: 10000 });

      await page.getByLabel("Email").fill("nonexistent@example.com");
      await page.locator("#password").fill("WrongPassword123!");
      await page.getByRole("button", { name: /sign in with email/i }).click();

      // Should show error - wait longer for auth response
      // Error message could be "Invalid login credentials" or "Invalid credentials" or similar
      await expect(
        page.getByRole("alert").filter({ hasText: /invalid|credentials|wrong/i })
      ).toBeVisible({ timeout: 10000 });
    });

    test("should navigate to signup page from login", async ({ page }) => {
      await page.goto("/login", { waitUntil: "networkidle" });

      // Wait for Suspense to resolve and form to load
      await page.waitForSelector('input[type="email"]', { timeout: 10000 });

      // Wait for login page to load - use getByText instead of getByRole
      await expect(
        page.getByText("Sign in to continue")
      ).toBeVisible({ timeout: 10000 });

      // Click signup link
      await page.getByRole("link", { name: /sign up/i }).click();

      // Should navigate to signup
      await page.waitForURL("/signup");

      // Wait for Suspense to resolve
      await page.waitForSelector('input[type="email"]', { timeout: 10000 });

      // Verify signup page loaded
      await expect(
        page.getByText("Create an account")
      ).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe("Navigation", () => {
    test("should navigate between login and signup pages", async ({
      page,
    }) => {
      // Start at login
      await page.goto("/login", { waitUntil: "networkidle" });

      // Wait for Suspense to resolve and form to load
      await page.waitForSelector('input[type="email"]', { timeout: 10000 });

      // Verify login page loaded - use getByText instead of getByRole
      await expect(
        page.getByText("Sign in to continue")
      ).toBeVisible({ timeout: 10000 });

      // Navigate to signup
      await page.getByRole("link", { name: /sign up/i }).click();
      await page.waitForURL("/signup");

      // Wait for Suspense to resolve on signup page
      await page.waitForSelector('input[type="email"]', { timeout: 10000 });

      // Verify signup page loaded - use getByText instead of getByRole
      await expect(
        page.getByText("Create an account")
      ).toBeVisible({ timeout: 10000 });

      // Navigate back to login
      await page.getByRole("link", { name: /sign in/i }).click();
      await page.waitForURL("/login");

      // Wait for Suspense to resolve on login page
      await page.waitForSelector('input[type="email"]', { timeout: 10000 });

      // Verify login page loaded - use getByText instead of getByRole
      await expect(
        page.getByText("Sign in to continue")
      ).toBeVisible({ timeout: 10000 });
    });
  });
});
