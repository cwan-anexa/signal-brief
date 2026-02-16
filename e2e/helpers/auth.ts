/**
 * Authentication Helpers for E2E Tests
 *
 * Utilities for creating test users and authenticating in Playwright tests.
 *
 * TODO: Implement Clerk testing approach for E2E tests.
 * Clerk recommends using their Testing Tokens or `@clerk/testing` package.
 * See: https://clerk.com/docs/testing/playwright
 *
 * For now, these functions are marked as deprecated and will throw errors.
 * Tests should use Clerk's test mode directly or skip auth-related tests
 * until proper Clerk E2E setup is implemented.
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

// Admin client for database operations (still needed for cleanup)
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
 * @deprecated Clerk auth migration in progress.
 *
 * TODO: Implement Clerk test user creation using @clerk/testing package.
 * For now, this function throws an error.
 *
 * Recommended Clerk approach:
 * 1. Use CLERK_TESTING_TOKEN environment variable
 * 2. Or use setupClerkTestingToken() from @clerk/testing/playwright
 * 3. Create test users via Clerk's test mode API
 */
export async function createTestUser(
  emailPrefix: string = "test"
): Promise<TestUser> {
  throw new Error(
    "createTestUser() is deprecated after Clerk migration. " +
    "TODO: Implement Clerk test user creation. " +
    "See: https://clerk.com/docs/testing/playwright"
  );

  // Legacy Supabase auth code (removed):
  // - Old API route /api/auth/signup deleted
  // - Need to use Clerk's createTestUser() or similar
}

/**
 * Delete a test user and all associated data (cleanup)
 *
 * @deprecated Clerk auth migration in progress.
 *
 * TODO: Implement Clerk test user deletion using Clerk Backend API.
 * For now, this function still cleans up database records but cannot
 * delete the Clerk user.
 *
 * Cleanup strategy:
 * 1. Delete trackers (cascades to digests, shares)
 * 2. Delete user tracker subscriptions
 * 3. Delete automation slots
 * 4. Delete profile record
 * 5. TODO: Delete Clerk user via Backend API
 */
export async function deleteTestUser(userId: string): Promise<void> {
  // 1. Delete user's trackers (cascades to digests → shares)
  const { error: trackersError } = await supabaseAdmin
    .from("trackers")
    .delete()
    .eq("owner_user_id", userId);

  if (trackersError) {
    console.warn(`Failed to delete trackers for ${userId}:`, trackersError.message);
  }

  // 2. Delete user's tracker subscriptions
  const { error: subsError } = await supabaseAdmin
    .from("user_tracker_subscriptions")
    .delete()
    .eq("user_id", userId);

  if (subsError) {
    console.warn(`Failed to delete subscriptions for ${userId}:`, subsError.message);
  }

  // 3. Delete user's automation slots
  const { error: slotsError } = await supabaseAdmin
    .from("automation_slots")
    .delete()
    .eq("user_id", userId);

  if (slotsError) {
    console.warn(`Failed to delete automation slots for ${userId}:`, slotsError.message);
  }

  // 4. Delete the profile record
  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .delete()
    .eq("user_id", userId);

  if (profileError) {
    console.warn(`Failed to delete profile for ${userId}:`, profileError.message);
  }

  // TODO: Delete Clerk user
  // Need to use Clerk Backend API:
  // const clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
  // await clerkClient.users.deleteUser(userId);
  console.warn(
    `TODO: Clerk user ${userId} not deleted. Implement Clerk Backend API cleanup.`
  );
}

/**
 * Login via UI (realistic user flow)
 *
 * @deprecated Clerk auth migration in progress.
 *
 * TODO: Update to use Clerk's <SignIn /> component at /sign-in route.
 * Clerk's UI is an embedded component, not a custom form, so selectors
 * may need to be updated to match Clerk's DOM structure.
 */
export async function loginViaUI(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  await page.goto("/sign-in");

  // TODO: Update selectors to match Clerk's <SignIn /> component structure
  // Clerk uses shadow DOM or specific class names that may differ from old custom form

  // Wait for Clerk sign-in component to load
  await page.waitForSelector('.cl-rootBox', {
    state: "visible",
    timeout: 15000,
  });

  // Attempt to fill Clerk's sign-in form
  // Note: These selectors may need adjustment based on Clerk's actual DOM
  try {
    await page.locator('input[name="identifier"]').fill(email);
    await page.getByRole("button", { name: /continue/i }).click();
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole("button", { name: /continue/i }).click();
  } catch (error) {
    console.warn(
      "TODO: Clerk sign-in form selectors may be incorrect. Update based on actual Clerk DOM structure."
    );
    throw error;
  }

  // Wait for redirect after successful login
  await page.waitForURL(/\/(trackers|feed|settings|onboarding)/, { timeout: 15000 });
}

/**
 * Login via API (faster for test setup)
 *
 * @deprecated Clerk auth migration in progress.
 *
 * TODO: Implement Clerk session setup using Clerk's test mode.
 * Cannot directly inject Clerk session like Supabase.
 *
 * Recommended approaches:
 * 1. Use Clerk's Testing Tokens in test environment
 * 2. Use setupClerkTestingToken() from @clerk/testing/playwright
 * 3. Create session via Clerk Backend API and inject session cookie
 *
 * For now, this function throws an error.
 */
export async function loginViaAPI(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  throw new Error(
    "loginViaAPI() is deprecated after Clerk migration. " +
    "TODO: Implement Clerk session setup. " +
    "See: https://clerk.com/docs/testing/playwright"
  );

  // Legacy Supabase auth code (removed):
  // - Cannot inject Clerk session directly into localStorage
  // - Need to use Clerk's testing approach instead
}

/**
 * Logout via UI
 *
 * @deprecated Clerk auth migration in progress.
 *
 * TODO: Update to work with Clerk's UserButton or custom sign-out button.
 * After Clerk migration, sign-out redirects to /sign-in instead of /login.
 */
export async function logoutViaUI(page: Page): Promise<void> {
  // Click sign-out button (should work with existing SignOutButton component)
  await page.click('button:has-text("Logout"), button:has-text("Sign out")');

  // After Clerk migration, redirects to /sign-in
  await page.waitForURL("/sign-in", { timeout: 10000 });
}

/**
 * Get Supabase admin client for direct database access in tests
 */
export function getSupabaseAdmin() {
  return supabaseAdmin;
}
