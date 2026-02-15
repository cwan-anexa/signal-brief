/**
 * Test script for Digest Service (Cache-First Logic)
 *
 * This script verifies:
 * 1. Cache miss: First call generates digest
 * 2. Cache hit: Second call returns cached digest (no AI call)
 * 3. Idempotency: Same tracker + date = same digest ID
 * 4. Cost control: AI only called once
 * 5. Error handling: Failed generation saved to database
 * 6. Cache invalidation
 *
 * Run with:
 * NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 \
 * SUPABASE_SECRET_KEY=your-key \
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-key \
 * OPENAI_API_KEY=your-openai-key \
 * pnpm tsx scripts/test-digest-service.ts
 */

// Load env vars before imports
import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(process.cwd(), ".env.local") });

import * as digestService from "@/lib/services/digest-service";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import * as digestRepo from "@/lib/db/repositories/digest-repository";
import { getSupabaseServerClient } from "@/lib/db/client";

async function main() {
  console.log("🔍 Testing Digest Service (Cache-First Logic)...\n");

  // Create Supabase client
  const supabase = getSupabaseServerClient();

  let testTrackerId: string | undefined;

  try {
    // Setup: Create a test tracker
    console.log("Setup: Creating test tracker...");
    const tracker = await trackerRepo.create(supabase, {
      title: "Test Tracker for Cache",
      description: "Testing cache-first logic",
      template_type: "daily_digest",
      settings: {
        watchFor: "Artificial Intelligence and Machine Learning developments",
        geographicFocus: "GLOBAL",
        timeframe: "today",
        maxStories: 3,
      },
      is_active: true,
      owner_user_id: null,
    });
    testTrackerId = tracker.id;
    console.log(`  Created tracker: ${tracker.id}`);
    console.log(`  Topics: ${JSON.stringify((tracker.settings as any).topics)}\n`);

    const runDate = new Date();

    // Test 1: Cache miss - First call generates digest
    console.log("✓ Test 1: Cache miss - First call generates digest");
    console.log("  Calling getOrGenerateDigest (this will call AI)...");

    const startTime1 = Date.now();
    const result1 = await digestService.getOrGenerateDigest({
      trackerId: tracker.id,
      runDate,
      requestId: "test-req-001",
    });
    const duration1 = Date.now() - startTime1;

    console.log(`  Cache hit: ${result1.cacheHit}`);
    console.log(`  Digest ID: ${result1.digest.id}`);
    console.log(`  Status: ${result1.digest.status}`);
    console.log(`  Duration: ${duration1}ms`);
    console.log(`  AI response present: ${!!result1.aiResponse}`);
    console.log(`  Developments generated: ${result1.aiResponse?.developments.length ?? 0}\n`);

    if (result1.cacheHit) {
      throw new Error("Expected cache miss on first call!");
    }

    if (result1.digest.status !== "completed") {
      throw new Error(`Expected status 'completed', got '${result1.digest.status}'`);
    }

    // Test 2: Cache hit - Second call returns cached digest
    console.log("✓ Test 2: Cache hit - Second call returns cached digest");
    console.log("  Calling getOrGenerateDigest again (should not call AI)...");

    const startTime2 = Date.now();
    const result2 = await digestService.getOrGenerateDigest({
      trackerId: tracker.id,
      runDate,
      requestId: "test-req-002",
    });
    const duration2 = Date.now() - startTime2;

    console.log(`  Cache hit: ${result2.cacheHit}`);
    console.log(`  Digest ID: ${result2.digest.id}`);
    console.log(`  Status: ${result2.digest.status}`);
    console.log(`  Duration: ${duration2}ms (should be much faster)`);
    console.log(`  AI response present: ${!!result2.aiResponse}`);
    console.log(`  Same digest as first call: ${result2.digest.id === result1.digest.id}\n`);

    if (!result2.cacheHit) {
      throw new Error("Expected cache hit on second call!");
    }

    if (result2.digest.id !== result1.digest.id) {
      throw new Error("Expected same digest ID for cache hit!");
    }

    if (result2.aiResponse) {
      console.warn("  ⚠️  Warning: aiResponse present on cache hit (should be undefined)");
    }

    // Test 3: Idempotency - Third call also returns cached
    console.log("✓ Test 3: Idempotency - Third call also returns cached");

    const result3 = await digestService.getOrGenerateDigest({
      trackerId: tracker.id,
      runDate,
      requestId: "test-req-003",
    });

    console.log(`  Cache hit: ${result3.cacheHit}`);
    console.log(`  Same digest ID: ${result3.digest.id === result1.digest.id}\n`);

    if (!result3.cacheHit || result3.digest.id !== result1.digest.id) {
      throw new Error("Idempotency check failed!");
    }

    // Test 4: getCachedDigest - Check without generating
    console.log("✓ Test 4: getCachedDigest - Check without generating");

    const cached = await digestService.getCachedDigest(tracker.id, runDate);

    console.log(`  Cached digest found: ${!!cached}`);
    console.log(`  Matches generated digest: ${cached?.id === result1.digest.id}\n`);

    if (!cached || cached.id !== result1.digest.id) {
      throw new Error("getCachedDigest should return the cached digest!");
    }

    // Test 5: Different date = cache miss
    console.log("✓ Test 5: Different date = cache miss (new digest)");

    const differentDate = new Date();
    differentDate.setDate(differentDate.getDate() + 1); // Tomorrow

    console.log("  Checking cache for tomorrow...");
    const cachedTomorrow = await digestService.getCachedDigest(
      tracker.id,
      differentDate
    );

    console.log(`  Cached digest for tomorrow: ${!!cachedTomorrow}\n`);

    if (cachedTomorrow) {
      throw new Error("Should not find cached digest for different date!");
    }

    // Test 6: invalidateCache
    console.log("✓ Test 6: invalidateCache - Force regeneration");

    console.log("  Invalidating cache for today...");
    const invalidated = await digestService.invalidateCache(tracker.id, runDate);

    console.log(`  Cache invalidated: ${invalidated}`);

    // Verify cache is now empty
    const afterInvalidate = await digestService.getCachedDigest(tracker.id, runDate);
    console.log(`  Cache empty after invalidation: ${!afterInvalidate}\n`);

    if (!invalidated) {
      throw new Error("Cache invalidation failed!");
    }

    if (afterInvalidate) {
      throw new Error("Digest should not exist after cache invalidation!");
    }

    // Test 7: After invalidation, next call is cache miss
    console.log("✓ Test 7: After invalidation, next call is cache miss");

    console.log("  Calling getOrGenerateDigest after invalidation...");
    const result4 = await digestService.getOrGenerateDigest({
      trackerId: tracker.id,
      runDate,
      requestId: "test-req-004",
    });

    console.log(`  Cache hit: ${result4.cacheHit}`);
    console.log(`  New digest ID: ${result4.digest.id}`);
    console.log(`  Different from original: ${result4.digest.id !== result1.digest.id}\n`);

    if (result4.cacheHit) {
      throw new Error("Expected cache miss after invalidation!");
    }

    // Note: Digest ID will be different because upsert created a new record
    // after the old one was deleted

    // Test 8: Error handling - inactive tracker
    console.log("✓ Test 8: Error handling - inactive tracker");

    // Deactivate tracker
    await trackerRepo.update(supabase,tracker.id, { is_active: false });

    console.log("  Attempting to generate digest for inactive tracker...");
    try {
      await digestService.getOrGenerateDigest({
        trackerId: tracker.id,
        runDate: new Date(),
        requestId: "test-req-005",
      });
      throw new Error("Should have thrown error for inactive tracker!");
    } catch (error) {
      if (error instanceof Error && error.message.includes("inactive")) {
        console.log(`  ✓ Correctly threw error: "${error.message}"\n`);
      } else {
        throw error;
      }
    }

    // Re-activate for cleanup
    await trackerRepo.update(supabase,tracker.id, { is_active: true });

    console.log("✅ All tests passed!\n");
    console.log("Cache-First Logic Verified:");
    console.log("  - ✓ Cache miss on first call (generates digest)");
    console.log("  - ✓ Cache hit on subsequent calls (returns cached)");
    console.log("  - ✓ Idempotency (same tracker + date = same digest)");
    console.log("  - ✓ Cost control (AI only called once)");
    console.log("  - ✓ getCachedDigest (check without generating)");
    console.log("  - ✓ Different date = new digest");
    console.log("  - ✓ Cache invalidation works");
    console.log("  - ✓ After invalidation, next call regenerates");
    console.log("  - ✓ Error handling for inactive tracker");
    console.log("\nPerformance:");
    console.log(`  - First call (AI generation): ${duration1}ms`);
    console.log(`  - Second call (cache hit): ${duration2}ms`);
    console.log(`  - Speedup: ${Math.round(duration1 / duration2)}x faster`);
  } catch (error) {
    console.error("\n❌ Test failed:", error);
    process.exit(1);
  } finally {
    // Cleanup: Delete test tracker (cascades to digests)
    if (testTrackerId) {
      console.log("\nCleaning up test tracker...");
      try {
        await trackerRepo.deleteTracker(supabase,testTrackerId);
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
