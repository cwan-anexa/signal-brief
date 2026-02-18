/**
 * Global Teardown for E2E Tests
 *
 * Cleans up orphaned test data that may accumulate from:
 * - Tests that crash before cleanup runs
 * - Parallel execution race conditions
 * - Interrupted test runs
 *
 * Safety: Only deletes users with @test.com emails created in the last 24 hours.
 *
 * Handles both directions:
 * - Supabase profiles without Clerk users (leftover from old auth)
 * - Clerk users without Supabase profiles (if test crashed before Supabase sync)
 */

import { createClient } from "@supabase/supabase-js";
import { createClerkClient } from "@clerk/backend";
import dotenv from "dotenv";
import path from "path";

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY!;

export default async function globalTeardown() {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours ago

  await cleanupClerkTestUsers(cutoff);
  await cleanupSupabaseTestUsers(cutoff);
}

/**
 * Delete orphaned Clerk test users (users without Supabase profiles,
 * or any @test.com user created in the last 24 hours).
 */
async function cleanupClerkTestUsers(cutoff: Date): Promise<void> {
  const clerkSecretKey = process.env.CLERK_SECRET_KEY;
  if (!clerkSecretKey) {
    console.warn("Warning: Missing CLERK_SECRET_KEY, skipping Clerk teardown");
    return;
  }

  try {
    const clerkClient = createClerkClient({ secretKey: clerkSecretKey });

    const response = await clerkClient.users.getUserList({
      emailAddress: ["@test.com"],
      limit: 500,
    });

    const testUsers = response.data.filter((u) => {
      const hasTestEmail = u.emailAddresses.some((e) =>
        e.emailAddress.endsWith("@test.com")
      );
      const createdAt = new Date(u.createdAt);
      return hasTestEmail && createdAt > cutoff;
    });

    if (testUsers.length === 0) {
      return;
    }

    let cleaned = 0;
    for (const user of testUsers) {
      try {
        await clerkClient.users.deleteUser(user.id);
        cleaned++;
      } catch (err) {
        console.warn(`Warning: Failed to delete Clerk user ${user.id}:`, err);
      }
    }

    if (cleaned > 0) {
      console.log(
        `Global teardown: cleaned up ${cleaned} orphaned Clerk test user(s)`
      );
    }
  } catch (err) {
    console.warn("Warning: Clerk teardown error:", err);
  }
}

/**
 * Delete orphaned Supabase auth test users (safety net for users that exist
 * in Supabase but not in Clerk, e.g. leftover from pre-Clerk auth migration).
 */
async function cleanupSupabaseTestUsers(cutoff: Date): Promise<void> {
  if (!supabaseUrl || !supabaseServiceKey) {
    console.warn(
      "Warning: Missing Supabase credentials, skipping Supabase teardown"
    );
    return;
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    const { data, error } = await supabase.auth.admin.listUsers({
      perPage: 1000,
    });

    if (error) {
      console.warn(
        "Warning: Failed to list Supabase users for cleanup:",
        error.message
      );
      return;
    }

    const testUsers = data.users.filter(
      (u) =>
        u.email?.endsWith("@test.com") && new Date(u.created_at) > cutoff
    );

    if (testUsers.length === 0) {
      return;
    }

    let cleaned = 0;
    for (const user of testUsers) {
      // Delete related rows first (no FK cascade to auth.users)
      await supabase.from("trackers").delete().eq("owner_user_id", user.id);
      await supabase
        .from("user_tracker_subscriptions")
        .delete()
        .eq("user_id", user.id);
      await supabase
        .from("automation_slots")
        .delete()
        .eq("user_id", user.id);

      const { error: deleteError } = await supabase.auth.admin.deleteUser(
        user.id
      );
      if (!deleteError) {
        cleaned++;
      }
    }

    if (cleaned > 0) {
      console.log(
        `Global teardown: cleaned up ${cleaned} orphaned Supabase test user(s)`
      );
    }
  } catch (err) {
    console.warn("Warning: Supabase teardown error:", err);
  }
}
