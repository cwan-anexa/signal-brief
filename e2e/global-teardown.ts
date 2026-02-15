/**
 * Global Teardown for E2E Tests
 *
 * Cleans up orphaned test data that may accumulate from:
 * - Tests that crash before cleanup runs
 * - Parallel execution race conditions
 * - Interrupted test runs
 *
 * Safety: Only deletes users with @test.com emails created in the last 24 hours.
 */

import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import path from "path";

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY!;

export default async function globalTeardown() {
  if (!supabaseUrl || !supabaseServiceKey) {
    console.warn("⚠️ Missing Supabase credentials, skipping global teardown");
    return;
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    // List all users, filter to test accounts
    const { data, error } = await supabase.auth.admin.listUsers({
      perPage: 1000,
    });

    if (error) {
      console.warn("⚠️ Failed to list users for cleanup:", error.message);
      return;
    }

    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours ago
    const testUsers = data.users.filter(
      (u) =>
        u.email?.endsWith("@test.com") &&
        new Date(u.created_at) > cutoff
    );

    if (testUsers.length === 0) {
      return;
    }

    let cleaned = 0;
    for (const user of testUsers) {
      // Delete user's trackers first (no FK cascade to auth.users)
      await supabase.from("trackers").delete().eq("owner_user_id", user.id);
      await supabase.from("user_tracker_subscriptions").delete().eq("user_id", user.id);
      await supabase.from("automation_slots").delete().eq("user_id", user.id);

      // Delete the auth user
      const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
      if (!deleteError) {
        cleaned++;
      }
    }

    if (cleaned > 0) {
      console.log(`🧹 Global teardown: cleaned up ${cleaned} orphaned test user(s)`);
    }
  } catch (err) {
    console.warn("⚠️ Global teardown error:", err);
  }
}
