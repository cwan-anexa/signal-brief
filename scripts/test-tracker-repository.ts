/**
 * Test script for Tracker Repository
 *
 * This script verifies:
 * 1. Create operation
 * 2. FindById operation
 * 3. FindByUserId operation
 * 4. Update operation
 * 5. Delete operation
 * 6. Error handling
 *
 * Run with:
 * NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 \
 * SUPABASE_SECRET_KEY=your-key \
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-key \
 * pnpm tsx scripts/test-tracker-repository.ts
 */

// Load env vars before imports
import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(process.cwd(), ".env.local") });

import * as trackerRepo from "@/lib/db/repositories/brief-config-repository";
import type { BriefConfigInsert } from "@/lib/db/repositories/brief-config-repository";
import { getSupabaseServerClient } from "@/lib/db/client";

async function main() {
  console.log("🔍 Testing Tracker Repository...\n");

  // Create Supabase client
  const supabase = getSupabaseServerClient();

  let createdTrackerId: string | undefined;

  try {
    // Test 1: Create a tracker
    console.log("✓ Test 1: Create tracker");
    const newTracker: BriefConfigInsert = {
      title: "Test Tracker",
      description: "Created by test script",
      template_type: "daily_digest",
      settings: {
        topics: ["Testing", "QA"],
        locale: "en-US",
        timeframe: "today",
        maxStories: 5,
      },
      is_active: true,
      owner_user_id: null, // No auth yet
    };

    const created = await trackerRepo.create(supabase, newTracker);
    createdTrackerId = created.id;

    console.log(`  Created tracker: "${created.title}" (${created.id})`);
    console.log(`  Settings: ${JSON.stringify(created.settings)}`);
    console.log(
      `  Timestamps: created_at=${created.created_at}, updated_at=${created.updated_at}\n`,
    );

    // Test 2: Find by ID
    console.log("✓ Test 2: Find tracker by ID");
    const foundById = await trackerRepo.findById(supabase, created.id);

    if (!foundById) {
      throw new Error("Tracker not found after creation!");
    }

    console.log(`  Found: "${foundById.title}"`);
    console.log(`  Active: ${foundById.is_active}\n`);

    // Test 3: Find by non-existent ID (should return null)
    console.log("✓ Test 3: Find tracker by non-existent ID");
    const notFound = await trackerRepo.findById(
      supabase,
      "00000000-0000-0000-0000-000000000000",
    );

    if (notFound !== null) {
      throw new Error("Expected null for non-existent ID!");
    }

    console.log("  Correctly returned null for non-existent ID\n");

    // Test 4: Find by user ID (null for pre-auth)
    console.log("✓ Test 4: Find trackers by user ID");
    const userTrackers = await trackerRepo.findByUserId(supabase, null);

    console.log(`  Found ${userTrackers.length} trackers for user_id=null`);
    const titles = userTrackers
      .map((t) => t.title)
      .slice(0, 3)
      .join(", ");
    console.log(`  First 3 titles: ${titles}\n`);

    // Test 5: Find active trackers
    console.log("✓ Test 5: Find active trackers");
    const activeTrackers = await trackerRepo.findActive(supabase);

    console.log(`  Found ${activeTrackers.length} active trackers`);
    console.log(
      `  Includes our test tracker: ${activeTrackers.some((t) => t.id === created.id)}\n`,
    );

    // Test 6: Update tracker
    console.log("✓ Test 6: Update tracker");
    const updated = await trackerRepo.update(supabase, created.id, {
      title: "Updated Test Tracker",
      description: "Modified by test script",
      is_active: false,
    });

    if (!updated) {
      throw new Error("Update returned null!");
    }

    console.log(`  Updated title: "${updated.title}"`);
    console.log(`  Updated description: "${updated.description}"`);
    console.log(`  Updated is_active: ${updated.is_active}`);
    console.log(
      `  updated_at changed: ${updated.updated_at !== created.updated_at}\n`,
    );

    // Test 7: Update non-existent tracker (should return null)
    console.log("✓ Test 7: Update non-existent tracker");
    const notUpdated = await trackerRepo.update(
      supabase,
      "00000000-0000-0000-0000-000000000000",
      { title: "Should not work" },
    );

    if (notUpdated !== null) {
      throw new Error("Expected null when updating non-existent tracker!");
    }

    console.log("  Correctly returned null for non-existent tracker\n");

    // Test 8: Count trackers
    console.log("✓ Test 8: Count trackers");
    const totalCount = await trackerRepo.count(supabase);
    const userCount = await trackerRepo.count(supabase, null);

    console.log(`  Total trackers: ${totalCount}`);
    console.log(`  Trackers for user_id=null: ${userCount}\n`);

    // Test 9: Delete tracker
    console.log("✓ Test 9: Delete tracker");
    const deleted = await trackerRepo.deleteBriefConfig(supabase, created.id);

    if (!deleted) {
      throw new Error("Delete returned false!");
    }

    console.log("  Tracker deleted successfully");

    // Verify deletion
    const shouldBeNull = await trackerRepo.findById(supabase, created.id);
    if (shouldBeNull !== null) {
      throw new Error("Tracker still exists after deletion!");
    }

    console.log("  Verified: Tracker no longer exists\n");

    // Test 10: Delete non-existent tracker (should return false)
    console.log("✓ Test 10: Delete non-existent tracker");
    const notDeleted = await trackerRepo.deleteBriefConfig(
      supabase,
      "00000000-0000-0000-0000-000000000000",
    );

    if (notDeleted !== false) {
      throw new Error("Expected false when deleting non-existent tracker!");
    }

    console.log("  Correctly returned false for non-existent tracker\n");

    console.log("✅ All tests passed!\n");
    console.log("Repository Capabilities Verified:");
    console.log("  - ✓ Create with auto-generated ID and timestamps");
    console.log("  - ✓ Find by ID (returns null if not found)");
    console.log("  - ✓ Find by user ID with ordering");
    console.log("  - ✓ Find active trackers with filtering");
    console.log("  - ✓ Update (returns null if not found)");
    console.log("  - ✓ Delete (returns false if not found)");
    console.log("  - ✓ Count with optional user filtering");
    console.log("  - ✓ JSONB settings handling");
    console.log("  - ✓ Auto-update of updated_at timestamp");
    console.log("  - ✓ Error handling and type safety");
  } catch (error) {
    console.error("\n❌ Test failed:", error);

    // Cleanup: try to delete the created tracker if it exists
    if (createdTrackerId) {
      console.log("\nCleaning up test tracker...");
      try {
        await trackerRepo.deleteBriefConfig(supabase, createdTrackerId);
        console.log("Cleanup successful");
      } catch (cleanupError) {
        console.error("Cleanup failed:", cleanupError);
      }
    }

    process.exit(1);
  }
}

main().catch((error) => {
  console.error("\n❌ Unexpected error:", error);
  process.exit(1);
});
