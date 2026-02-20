/**
 * Authentication Helpers for E2E Tests
 *
 * Uses @clerk/testing for real Clerk authentication in Playwright tests.
 * Test users are created/deleted via Clerk Backend API.
 */

import { clerk } from "@clerk/testing/playwright";
import { createClerkClient } from "@clerk/backend";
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

const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const clerkClient = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY!,
});

export interface TestUser {
  id: string; // Clerk user ID
  email: string;
  password: string;
}

/**
 * Create a test user via Clerk Backend API
 */
export async function createTestUser(
  emailPrefix: string = "test"
): Promise<TestUser> {
  const email = `${emailPrefix}+${Date.now()}${Math.floor(Math.random() * 10000)}@test.com`;
  const password = "Sbr!3f_E2E_T3st_2026";

  const user = await clerkClient.users.createUser({
    emailAddress: [email],
    password,
  });

  // Create the Supabase profile immediately (bypasses Clerk webhook race condition).
  // Normally the Clerk webhook creates this, but locally webhooks may not fire
  // before the test runs.
  //
  // Default: has_completed_onboarding: true — most tests exercise post-onboarding
  // flows (F1–F5) and expect /trackers to be accessible. Tests that specifically
  // exercise the unonboarded redirect (onboarding.spec.ts) must explicitly reset
  // this via db.updateProfile(userId, { has_completed_onboarding: false }).
  const { error: profileError } = await supabaseAdmin.from("profiles").insert({
    user_id: user.id,
    subscription_tier: "free",
    flex_credits_remaining: 40,
    email_delivery_enabled: false,
    has_completed_onboarding: true,
    first_brief_used: false,
  });

  if (profileError && profileError.code !== "23505") {
    // 23505 = unique violation (profile already exists from webhook) — ignore
    throw new Error(`Failed to create test user profile: ${profileError.message}`);
  }

  return {
    id: user.id,
    email,
    password,
  };
}

/**
 * Delete a test user and all associated data
 * Cleans up both Clerk user and Supabase database records
 */
export async function deleteTestUser(userId: string): Promise<void> {
  // 1. Delete Supabase data first (trackers cascade to digests → shares)
  const { error: trackersError } = await supabaseAdmin
    .from("trackers")
    .delete()
    .eq("owner_user_id", userId);
  if (trackersError) {
    console.warn(
      `Failed to delete trackers for ${userId}:`,
      trackersError.message
    );
  }

  const { error: subsError } = await supabaseAdmin
    .from("user_tracker_subscriptions")
    .delete()
    .eq("user_id", userId);
  if (subsError) {
    console.warn(
      `Failed to delete subscriptions for ${userId}:`,
      subsError.message
    );
  }

  const { error: slotsError } = await supabaseAdmin
    .from("automation_slots")
    .delete()
    .eq("user_id", userId);
  if (slotsError) {
    console.warn(
      `Failed to delete automation slots for ${userId}:`,
      slotsError.message
    );
  }

  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .delete()
    .eq("user_id", userId);
  if (profileError) {
    console.warn(
      `Failed to delete profile for ${userId}:`,
      profileError.message
    );
  }

  // 2. Delete Clerk user
  try {
    await clerkClient.users.deleteUser(userId);
  } catch (err) {
    console.warn(`Failed to delete Clerk user ${userId}:`, err);
  }
}

/**
 * Login via Clerk testing helper (programmatic sign-in)
 * Uses emailAddress strategy which creates a backend sign-in token,
 * bypasses password/captcha, and waits for window.Clerk?.user !== null
 * before returning — ensuring the session cookie is fully set.
 */
export async function loginViaClerk(
  page: Page,
  email: string,
  _password: string
): Promise<void> {
  await clerk.signIn({
    page,
    emailAddress: email,
  });
}

/**
 * Logout via Clerk testing helper
 */
export async function logoutViaClerk(page: Page): Promise<void> {
  await clerk.signOut({ page });
}

/**
 * Get Supabase admin client for direct database access in tests
 */
export function getSupabaseAdmin() {
  return supabaseAdmin;
}
