/**
 * Authentication Helpers for E2E Tests
 *
 * Utilities for creating test users and authenticating in Playwright tests.
 */

import { Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error(
    "Missing Supabase credentials for E2E tests. Check .env.local"
  );
}

// Admin client for test setup (bypasses RLS)
const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

export interface TestUser {
  id: string;
  email: string;
  password: string;
}

/**
 * Create a test user with a unique email
 * Uses atomic signup endpoint to ensure profile creation
 */
export async function createTestUser(
  emailPrefix: string = "test"
): Promise<TestUser> {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8); // Add random suffix
  const email = `${emailPrefix}+${timestamp}-${random}@test.com`;
  const password = "TestPassword123!";

  // Call our atomic signup endpoint
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const response = await fetch(`${siteUrl}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Failed to create test user: ${error.error}`);
  }

  const { userId } = await response.json();

  // Mark test user as having completed onboarding to avoid redirect
  const { updateProfile } = await import("./database");
  await updateProfile(userId, {
    has_completed_onboarding: true,
  });

  return {
    id: userId,
    email,
    password,
  };
}

/**
 * Delete a test user (cleanup)
 */
export async function deleteTestUser(userId: string): Promise<void> {
  const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);

  if (error) {
    console.warn(`Failed to delete test user ${userId}:`, error.message);
  }
}

/**
 * Login via UI (realistic user flow)
 */
export async function loginViaUI(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  await page.goto("/login", { waitUntil: "networkidle" });

  // Wait for login page to load
  await page.waitForSelector('input[id="email"]', { timeout: 10000 });

  // Fill login form using specific selectors
  await page.getByLabel("Email").fill(email);
  await page.locator("#password").fill(password);

  // Click sign in button
  await page.getByRole("button", { name: /sign in with email/i }).click();

  // Wait for redirect after successful login (includes onboarding for new users)
  await page.waitForURL(/\/(trackers|feed|settings|onboarding)/, { timeout: 15000 });

  // Wait for the target page to actually render
  await page.waitForLoadState("networkidle");
}

/**
 * Login via API (faster for test setup)
 * Uses Supabase session storage to bypass login UI
 */
export async function loginViaAPI(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  // Create a session using admin client
  const { data, error } = await supabaseAdmin.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw new Error(`Failed to login: ${error.message}`);
  }

  if (!data.session) {
    throw new Error("No session created");
  }

  // Navigate to home page first to establish browser context
  await page.goto("/");

  // Set the Supabase session in localStorage
  // The storage key format is: sb-<project-ref>-auth-token
  const storageKey = `sb-${supabaseUrl.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1]}-auth-token`;

  await page.evaluate(
    ({ key, session }) => {
      localStorage.setItem(key, JSON.stringify(session));
    },
    {
      key: storageKey,
      session: data.session,
    }
  );

  // Profile is guaranteed to exist after atomic signup endpoint
  // No artificial delay needed
}

/**
 * Logout via UI
 */
export async function logoutViaUI(page: Page): Promise<void> {
  // Assuming logout button is in header or settings
  await page.click('button:has-text("Logout"), button:has-text("Sign out")');
  await page.waitForURL("/login");
}

/**
 * Get Supabase admin client for direct database access in tests
 */
export function getSupabaseAdmin() {
  return supabaseAdmin;
}
