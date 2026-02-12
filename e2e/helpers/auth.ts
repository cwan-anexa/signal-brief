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
 * Uses service role to bypass RLS for test setup
 */
export async function createTestUser(
  emailPrefix: string = "test"
): Promise<TestUser> {
  const timestamp = Date.now();
  const email = `${emailPrefix}+${timestamp}@test.com`;
  const password = "TestPassword123!";

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // Skip email verification for tests
  });

  if (error) {
    throw new Error(`Failed to create test user: ${error.message}`);
  }

  return {
    id: data.user.id,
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
  await page.goto("/login");
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');

  // Wait for redirect after successful login
  await page.waitForURL(/\/(trackers|feed|settings)/);
}

/**
 * Login via API (faster for test setup)
 * Sets cookies directly without UI interaction
 */
export async function loginViaAPI(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  const { data, error } = await supabaseAdmin.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw new Error(`Failed to login: ${error.message}`);
  }

  // Set auth cookies in browser context
  await page.context().addCookies([
    {
      name: "sb-access-token",
      value: data.session.access_token,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
    {
      name: "sb-refresh-token",
      value: data.session.refresh_token,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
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
