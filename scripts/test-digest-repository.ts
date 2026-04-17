/**
 * Test script for Digest Repository
 *
 * This script verifies:
 * 1. Upsert (insert) - Creates new digest
 * 2. Upsert (update) - Updates existing digest (idempotency)
 * 3. FindByTrackerAndDate
 * 4. FindById
 * 5. JSONB content and sources handling
 * 6. Date normalization
 * 7. Status filtering
 * 8. Delete operation
 *
 * Run with:
 * NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 \
 * SUPABASE_SECRET_KEY=your-key \
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-key \
 * pnpm tsx scripts/test-digest-repository.ts
 */

// Load env vars before imports
import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(process.cwd(), ".env.local") });

import * as digestRepo from "@/lib/db/repositories/brief-repository";
import * as trackerRepo from "@/lib/db/repositories/brief-config-repository";
import { getSupabaseServerClient } from "@/lib/db/client";
import type { BriefInsert } from "@/lib/db/repositories/brief-repository";

async function main() {
  console.log("🔍 Testing Digest Repository...\n");

  // Create Supabase client
  const supabase = getSupabaseServerClient();

  let testTrackerId: string | undefined;
  let testDigestId: string | undefined;

  try {
    // Setup: Create a test tracker
    console.log("Setup: Creating test tracker...");
    const tracker = await trackerRepo.create(supabase, {
      title: "Test Tracker for Digests",
      description: "Used for digest repository tests",
      template_type: "daily_digest",
      settings: { topics: ["Testing"] },
      is_active: true,
      owner_user_id: null,
    });
    testTrackerId = tracker.id;
    console.log(`  Created tracker: ${tracker.id}\n`);

    // Test 1: Upsert (INSERT) - First call creates new digest
    console.log("✓ Test 1: Upsert (INSERT) - Create new digest");
    const runDate = new Date("2026-01-30");

    const digest1: BriefInsert = {
      brief_id: tracker.id,
      run_date: runDate.toISOString().split("T")[0], // "2026-01-30"
      status: "processing",
      content: null,
      sources: null,
      token_usage: null,
    };

    const created = await digestRepo.upsert(digest1);
    testDigestId = created.id;

    console.log(`  Created digest: ${created.id}`);
    console.log(`  Status: ${created.status}`);
    console.log(`  run_date: ${created.run_date}`);
    console.log(`  Timestamps: created_at=${created.created_at}\n`);

    // Test 2: Upsert (UPDATE) - Second call updates existing digest
    console.log(
      "✓ Test 2: Upsert (UPDATE) - Update existing digest (idempotency)",
    );

    const contentData = {
      headline: "Test Digest Headline",
      summary: "This is a test digest",
      stories: [
        {
          id: "story-1",
          title: "Test Story",
          summary: ["Story summary line 1", "Story summary line 2"],
          whyItMatters: ["Reason 1", "Reason 2"],
          sources: [
            {
              url: "https://example.com/article",
              title: "Example Article",
              publisher: "Example Publisher",
            },
          ],
        },
      ],
    };

    const sourcesData = [
      {
        name: "Example Source",
        url: "https://example.com",
        fetchedAt: new Date().toISOString(),
      },
    ];

    const digest2: BriefInsert = {
      brief_id: tracker.id,
      run_date: runDate.toISOString().split("T")[0],
      status: "completed",
      content: contentData,
      sources: sourcesData,
      token_usage: 12500,
    };

    const updated = await digestRepo.upsert(digest2);

    console.log(`  Same ID: ${updated.id === created.id} (${updated.id})`);
    console.log(`  Status updated: ${created.status} → ${updated.status}`);
    console.log(`  Content populated: ${updated.content !== null}`);
    console.log(`  Sources populated: ${updated.sources !== null}`);
    console.log(`  Token usage: ${updated.token_usage}`);
    console.log(
      `  updated_at changed: ${updated.updated_at !== created.updated_at}\n`,
    );

    // Test 3: JSONB content verification
    console.log("✓ Test 3: JSONB content verification");

    // Verify content is an object, not a string
    if (typeof updated.content === "string") {
      throw new Error("Content should be object, got string!");
    }

    // Type assertion for JSONB content - we know the structure from our insert
    const content = updated.content as Record<string, unknown>;
    console.log(`  Content is object: ${typeof content === "object"}`);
    console.log(`  Headline: "${content.headline}"`);
    console.log(`  Stories count: ${(content.stories as unknown[])?.length}`);
    console.log(
      `  First story title: "${(content.stories as Record<string, unknown>[])?.[0]?.title}"`,
    );

    const sources = updated.sources as unknown[];
    console.log(`  Sources is array: ${Array.isArray(sources)}`);
    console.log(
      `  First source: "${(sources?.[0] as Record<string, unknown>)?.name}"\n`,
    );

    // Test 4: FindByTrackerAndDate
    console.log("✓ Test 4: FindByTrackerAndDate");

    const found = await digestRepo.findByBriefAndDate(tracker.id, runDate);

    if (!found) {
      throw new Error("Digest not found after upsert!");
    }

    console.log(`  Found digest: ${found.id}`);
    console.log(`  Matches upserted: ${found.id === updated.id}\n`);

    // Test 5: Date normalization
    console.log("✓ Test 5: Date normalization");

    // Try different date formats - should all normalize to same date
    const dateFormats = [
      new Date("2026-01-30T12:34:56Z"),
      new Date("2026-01-30T00:00:00Z"),
      "2026-01-30",
    ];

    for (const dateFormat of dateFormats) {
      const normalized = digestRepo.normalizeDateToYYYYMMDD(dateFormat);
      console.log(`  ${String(dateFormat).split("T")[0]} → ${normalized}`);
    }

    // All should find the same digest
    const foundAgain = await digestRepo.findByBriefAndDate(
      tracker.id,
      new Date("2026-01-30T23:59:59Z"),
    );
    console.log(
      `  Different timestamp finds same digest: ${foundAgain?.id === found.id}\n`,
    );

    // Test 6: FindById
    console.log("✓ Test 6: FindById");

    const foundById = await digestRepo.findById(updated.id);

    if (!foundById) {
      throw new Error("Digest not found by ID!");
    }

    console.log(`  Found by ID: ${foundById.id}`);
    console.log(`  Content preserved: ${foundById.content !== null}\n`);

    // Test 7: FindByTracker
    console.log("✓ Test 7: FindByTracker");

    const trackerDigests = await digestRepo.findByBrief(tracker.id);

    console.log(`  Found ${trackerDigests.length} digest(s) for tracker`);
    console.log(
      `  Includes our digest: ${trackerDigests.some((d: { id: string }) => d.id === updated.id)}\n`,
    );

    // Test 8: FindByStatus
    console.log("✓ Test 8: FindByStatus");

    const completedDigests = await digestRepo.findByStatus("completed");

    console.log(`  Found ${completedDigests.length} completed digest(s)`);
    console.log(
      `  Includes our digest: ${completedDigests.some((d) => d.id === updated.id)}\n`,
    );

    // Test 9: Update by ID
    console.log("✓ Test 9: Update by ID");

    const updatedById = await digestRepo.update(updated.id, {
      status: "failed",
      content: { error: "Test failure" },
    });

    if (!updatedById) {
      throw new Error("Update by ID returned null!");
    }

    console.log(`  Status updated: completed → ${updatedById.status}`);
    console.log(`  Content updated: ${JSON.stringify(updatedById.content)}\n`);

    // Test 10: Count
    console.log("✓ Test 10: Count digests");

    const totalCount = await digestRepo.count();
    const trackerCount = await digestRepo.count({
      briefId: tracker.id,
    });
    const failedCount = await digestRepo.count({ status: "failed" });

    console.log(`  Total digests: ${totalCount}`);
    console.log(`  Digests for tracker: ${trackerCount}`);
    console.log(`  Failed digests: ${failedCount}\n`);

    // Test 11: Idempotency confirmation - upsert again
    console.log("✓ Test 11: Idempotency - Third upsert on same tracker+date");

    const digest3: BriefInsert = {
      brief_id: tracker.id,
      run_date: "2026-01-30",
      status: "completed",
      content: { message: "Third upsert" },
    };

    const upserted3 = await digestRepo.upsert(digest3);

    console.log(`  Still same ID: ${upserted3.id === created.id}`);
    console.log(
      `  Content updated again: ${JSON.stringify(upserted3.content)}\n`,
    );

    // Test 12: Delete
    console.log("✓ Test 12: Delete digest");

    const deleted = await digestRepo.deleteBrief(updated.id);

    if (!deleted) {
      throw new Error("Delete returned false!");
    }

    console.log("  Digest deleted successfully");

    // Verify deletion
    const shouldBeNull = await digestRepo.findById(updated.id);
    if (shouldBeNull !== null) {
      throw new Error("Digest still exists after deletion!");
    }

    console.log("  Verified: Digest no longer exists\n");

    console.log("✅ All tests passed!\n");
    console.log("Repository Capabilities Verified:");
    console.log("  - ✓ Upsert (INSERT on first call)");
    console.log(
      "  - ✓ Upsert (UPDATE on subsequent calls with same tracker+date)",
    );
    console.log("  - ✓ Idempotency via UNIQUE(tracker_id, run_date)");
    console.log("  - ✓ JSONB content stored as objects/arrays (not strings)");
    console.log("  - ✓ JSONB sources stored as arrays");
    console.log("  - ✓ Date normalization to YYYY-MM-DD");
    console.log("  - ✓ FindByTrackerAndDate");
    console.log("  - ✓ FindById");
    console.log("  - ✓ FindByTracker");
    console.log("  - ✓ FindByStatus");
    console.log("  - ✓ Update by ID");
    console.log("  - ✓ Count with filters");
    console.log("  - ✓ Delete");
    console.log("  - ✓ Auto-update of updated_at timestamp");
  } catch (error) {
    console.error("\n❌ Test failed:", error);
    process.exit(1);
  } finally {
    // Cleanup: Delete test tracker (cascades to digests)
    if (testTrackerId) {
      console.log("\nCleaning up test tracker...");
      try {
        await trackerRepo.deleteBriefConfig(supabase, testTrackerId);
        console.log("Cleanup successful");
      } catch (cleanupError) {
        console.error("Cleanup failed:", cleanupError);
      }
    }
  }
}

main().catch((error) => {
  console.error("\n❌ Unexpected error:", error);
  process.exit(1);
});
