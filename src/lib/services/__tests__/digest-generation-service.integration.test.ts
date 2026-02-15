/**
 * Digest Generation Service Integration Tests
 *
 * These tests verify the service works correctly with real Supabase connections.
 * They are skipped by default and should be run manually when needed.
 *
 * To run:
 * 1. Ensure you have a test database set up
 * 2. Create a test tracker in the database
 * 3. Update TEST_TRACKER_ID and TEST_USER_ID below
 * 4. Run: pnpm test -- digest-generation-service.integration.test.ts
 *
 * Note: These tests may call real OpenAI API (uses credits)
 */

import { describe, it, expect, beforeAll } from "@jest/globals";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";

describe.skip("Digest Generation Service Integration", () => {
  const TEST_TRACKER_ID = "your-tracker-id-here";
  const TEST_USER_ID = "your-user-id-here";
  const RUN_DATE = new Date().toISOString().split("T")[0];

  let supabase: ReturnType<typeof createClient<Database>>;

  beforeAll(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Missing Supabase environment variables");
    }

    supabase = createClient<Database>(supabaseUrl, supabaseKey);
  });

  it("should provide integration test instructions", () => {
    console.log(`
=====================================
Integration Test Instructions
=====================================

This test verifies the digest generation service with real database connections.

Setup:
1. Create a test tracker in your database:
   - Visit your app's tracker creation page
   - Create a tracker with topics like ["AI", "Technology"]
   - Copy the tracker ID

2. Get your user ID from Supabase dashboard

3. Update the test file with:
   - TEST_TRACKER_ID: The tracker you created
   - TEST_USER_ID: Your user ID
   - Remove .skip from describe()

4. Run: pnpm test -- digest-generation-service.integration.test.ts

Test Scenarios:
- ✅ User accessing their own tracker
- ✅ User accessing curated tracker
- ✅ System accessing any tracker
- ✅ Cache hit scenario
- ✅ Ownership validation
- ✅ Error handling

Note: These tests may use OpenAI API credits
    `);

    expect(true).toBe(true);
  });

  it("example: user generating digest for their own tracker", async () => {
    const { generateDigestWithContext } = await import("../digest-generation-service");

    const userActor = { actorType: "user" as const, userId: TEST_USER_ID };

    const result = await generateDigestWithContext(TEST_TRACKER_ID, RUN_DATE, {
      actor: userActor,
      supabase,
      requestId: `integration-test-${Date.now()}`,
    });

    expect(result.digest).toBeDefined();
    expect(result.digest.tracker_id).toBe(TEST_TRACKER_ID);
    expect(result.tracker).toBeDefined();
    expect(typeof result.cacheHit).toBe("boolean");
  });

  it("example: system generating digest", async () => {
    const { generateDigestWithContext } = await import("../digest-generation-service");

    const result = await generateDigestWithContext(TEST_TRACKER_ID, RUN_DATE, {
      actor: null, // System actor
      supabase,
      requestId: `integration-test-system-${Date.now()}`,
    });

    expect(result.digest).toBeDefined();
    expect(result.digest.tracker_id).toBe(TEST_TRACKER_ID);
  });

  it("example: cache hit scenario", async () => {
    const { generateDigestWithContext } = await import("../digest-generation-service");

    const userActor = { actorType: "user" as const, userId: TEST_USER_ID };

    // First call - generates
    const result1 = await generateDigestWithContext(TEST_TRACKER_ID, RUN_DATE, {
      actor: userActor,
      supabase,
      requestId: `integration-test-cache-1-${Date.now()}`,
    });

    // Second call - cache hit
    const result2 = await generateDigestWithContext(TEST_TRACKER_ID, RUN_DATE, {
      actor: userActor,
      supabase,
      requestId: `integration-test-cache-2-${Date.now()}`,
    });

    expect(result2.cacheHit).toBe(true);
    expect(result2.digest.id).toBe(result1.digest.id);
  });

  it("example: ownership validation - user accessing another user's tracker", async () => {
    const { generateDigestWithContext, DigestGenerationError, GenerationErrorCode } =
      await import("../digest-generation-service");

    const wrongUserActor = {
      actorType: "user" as const,
      userId: "00000000-0000-0000-0000-000000000000",
    };

    await expect(
      generateDigestWithContext(TEST_TRACKER_ID, RUN_DATE, {
        actor: wrongUserActor,
        supabase,
        requestId: `integration-test-forbidden-${Date.now()}`,
      })
    ).rejects.toThrow(DigestGenerationError);
  });
});
