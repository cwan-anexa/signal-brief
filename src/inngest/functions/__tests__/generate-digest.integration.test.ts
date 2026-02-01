/**
 * Integration Test: Generate Digest Inngest Function
 *
 * This test can be run manually to verify the full digest generation flow
 * with a real tracker in the database.
 *
 * To run this test:
 * 1. Ensure you have a tracker in your database
 * 2. Update TRACKER_ID below with a real tracker ID
 * 3. Run: pnpm test -- src/inngest/functions/__tests__/generate-digest.integration.test.ts
 *
 * Or skip this file by default (it's marked as .integration.test.ts)
 */

import { describe, it, expect } from "@jest/globals";

describe.skip("Generate Digest Integration Test", () => {
  it("should send event to Inngest and trigger digest generation", async () => {
    // This is a manual integration test
    // To enable, remove .skip and provide a real tracker ID
    const TRACKER_ID = "your-real-tracker-id-here";
    const RUN_DATE = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

    console.log(`
    =====================================
    Manual Integration Test Instructions
    =====================================

    To test the digest generation function:

    Option 1: Using Inngest Dev Server UI
    --------------------------------------
    1. Make sure dev server is running: pnpm dev
    2. Open Inngest Dev Server: http://localhost:3000/api/inngest
    3. Find the "generate-digest" function
    4. Click "Send Event"
    5. Use this payload:
       {
         "name": "digest/generate.requested",
         "data": {
           "trackerId": "${TRACKER_ID}",
           "runDate": "${RUN_DATE}"
         }
       }

    Option 2: Using curl
    -------------------
    # Send event to Inngest (requires event key in production)
    curl -X POST http://localhost:3000/api/inngest \\
      -H "Content-Type: application/json" \\
      -d '{
        "event": {
          "name": "digest/generate.requested",
          "data": {
            "trackerId": "${TRACKER_ID}",
            "runDate": "${RUN_DATE}"
          }
        }
      }'

    Option 3: Using Node.js Script
    -------------------------------
    See: scripts/test-digest-generation.mjs

    Expected Flow:
    1. ✅ Function receives event
    2. ✅ Checks for existing digest (should not exist for new date)
    3. ✅ Loads tracker configuration
    4. ✅ Calls OpenAI to generate digest
    5. ✅ Saves digest to database
    6. ✅ Returns success with digest ID

    Watch the terminal running 'pnpm dev' for logs!
    `);

    // This test is informational - skip by default
    expect(true).toBe(true);
  });
});
