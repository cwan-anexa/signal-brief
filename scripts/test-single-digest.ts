/**
 * Test Single Digest Generation
 * Quick test to verify model configuration works
 */

import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env.local") });

async function testSingleDigest() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const internalSecret = process.env.INTERNAL_API_SECRET;

  if (!internalSecret) {
    console.error("❌ INTERNAL_API_SECRET not configured");
    process.exit(1);
  }

  // Test with Electric Vehicles tracker (one that failed before)
  const testTrackerId = "188c38dc-c291-459b-9c1d-7a62d1cf765e";
  const runDate = new Date().toISOString().split("T")[0];

  console.log("🧪 Testing single digest generation...");
  console.log(`   Tracker ID: ${testTrackerId}`);
  console.log(`   Run Date: ${runDate}`);
  console.log(`   API URL: ${appUrl}/api/internal/digest/generate\n`);

  try {
    const response = await fetch(`${appUrl}/api/internal/digest/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Internal-Secret": internalSecret,
      },
      body: JSON.stringify({
        tracker_id: testTrackerId,
        run_date: runDate,
      }),
    });

    console.log(`📡 Response Status: ${response.status} ${response.statusText}\n`);

    const result = await response.json();

    if (result.success) {
      console.log("✅ SUCCESS!");
      console.log(`   Digest ID: ${result.data.digest_id}`);
      console.log(`   Cache Hit: ${result.data.cache_hit}`);
      console.log(`   Status: ${result.data.status}`);
    } else {
      console.log("❌ FAILED!");
      console.log(`   Error: ${result.message}`);
      console.log(`   Full Response:`, JSON.stringify(result, null, 2));
    }
  } catch (error: any) {
    console.error("❌ Request failed:", error.message);
  }
}

testSingleDigest();
