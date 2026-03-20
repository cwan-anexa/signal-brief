/**
 * Generate Digests for All Curated Trackers
 *
 * Directly generates digests for all active curated trackers without using Inngest.
 * Uses the same core logic as the Inngest function but runs synchronously.
 *
 * Run with: pnpm generate:curated-digests
 * Force regenerate: pnpm generate:curated-digests -- --force
 */

import * as dotenv from "dotenv";
import * as path from "path";

// Parse command line arguments
const args = process.argv.slice(2);
const forceRegenerate = args.includes("--force");

// IMPORTANT: Load env vars BEFORE importing any src/ modules
const envResult = dotenv.config({
  path: path.join(process.cwd(), ".env.local"),
});

if (envResult.error) {
  console.error("❌ Failed to load .env.local:", envResult.error.message);
  process.exit(1);
}

// Verify env vars are loaded
if (
  !process.env.NEXT_PUBLIC_SUPABASE_URL ||
  !process.env.SUPABASE_SECRET_KEY ||
  !process.env.INTERNAL_API_SECRET
) {
  console.error("❌ Required env vars not loaded:");
  console.error(
    "  - NEXT_PUBLIC_SUPABASE_URL:",
    process.env.NEXT_PUBLIC_SUPABASE_URL ? "✓" : "✗",
  );
  console.error(
    "  - SUPABASE_SECRET_KEY:",
    process.env.SUPABASE_SECRET_KEY ? "✓" : "✗",
  );
  console.error(
    "  - INTERNAL_API_SECRET:",
    process.env.INTERNAL_API_SECRET ? "✓" : "✗",
  );
  console.error("\nMake sure .env.local exists and contains these variables.");
  process.exit(1);
}

async function generateDigestForTracker(
  trackerId: string,
  trackerTitle: string,
  runDate: string,
  force = false,
) {
  // Dynamic imports to ensure env vars are loaded first
  const { createClient } = await import("@supabase/supabase-js");
  const digestRepo =
    await import("../src/lib/db/repositories/brief-repository");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY!;

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  try {
    // Check for existing digest (idempotency) - skip if force flag is set
    if (!force) {
      const existingDigest = await digestRepo.findByBriefAndDate(
        trackerId,
        runDate,
      );

      if (existingDigest && existingDigest.status === "completed") {
        console.log(`   ⏭️  ${trackerTitle} - digest already exists`);
        return { success: true, skipped: true, digestId: existingDigest.id };
      }
    } else {
      console.log(`   🔄 ${trackerTitle} - force regenerating...`);
    }

    // Call internal API to generate digest using unified path
    console.log(`   🔄 ${trackerTitle} - generating...`);

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const internalSecret = process.env.INTERNAL_API_SECRET;

    if (!internalSecret) {
      console.log(`   ❌ ${trackerTitle} - INTERNAL_API_SECRET not configured`);
      return { success: false, error: "INTERNAL_API_SECRET not configured" };
    }

    const response = await fetch(`${appUrl}/api/internal/brief/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Internal-Secret": internalSecret,
      },
      body: JSON.stringify({
        tracker_id: trackerId,
        run_date: runDate,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.log(`   ❌ ${trackerTitle} - failed: ${errorData.message}`);
      return { success: false, error: errorData.message };
    }

    const result = await response.json();

    if (!result.success) {
      console.log(`   ❌ ${trackerTitle} - failed: ${result.message}`);
      return { success: false, error: result.message };
    }

    console.log(`   ✅ ${trackerTitle} - completed`);
    return {
      success: true,
      skipped: false,
      digestId: result.data.digest_id,
      cacheHit: result.data.cache_hit,
    };
  } catch (error: any) {
    console.log(`   ❌ ${trackerTitle} - failed: ${error.message}`);
    return { success: false, error: error.message };
  }
}

async function generateCuratedDigests() {
  const { createClient } = await import("@supabase/supabase-js");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY!;

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  console.log("🔍 Fetching curated trackers...\n");

  // Fetch all active curated trackers
  const { data: trackers, error } = await supabase
    .from("briefs")
    .select("id, title, is_featured, template_category")
    .eq("is_curated", true)
    .eq("is_active", true)
    .order("template_category", { ascending: true })
    .order("title", { ascending: true });

  if (error) {
    console.error("❌ Error fetching curated trackers:", error.message);
    process.exit(1);
  }

  if (!trackers || trackers.length === 0) {
    console.log("⚠️  No curated trackers found.");
    process.exit(0);
  }

  console.log(`📊 Found ${trackers.length} curated trackers\n`);

  // Use today's date for digest generation
  const runDate = new Date().toISOString().split("T")[0];
  console.log(`📅 Generating digests for: ${runDate}`);
  if (forceRegenerate) {
    console.log(
      `🔥 Force mode: Will regenerate all digests (ignoring existing ones)`,
    );
  }
  console.log();

  const startTime = Date.now();
  const results = {
    completed: 0,
    skipped: 0,
    failed: 0,
  };

  console.log("🚀 Starting digest generation...\n");

  // Process trackers sequentially to avoid rate limits
  for (let i = 0; i < trackers.length; i++) {
    const tracker = trackers[i];
    console.log(`[${i + 1}/${trackers.length}]`);

    const result = await generateDigestForTracker(
      tracker.id,
      tracker.title,
      runDate,
      forceRegenerate,
    );

    if (result.success && result.skipped) {
      results.skipped++;
    } else if (result.success) {
      results.completed++;
    } else {
      results.failed++;
    }

    // Add small delay to avoid hitting OpenAI rate limits
    if (i < trackers.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  const duration = Math.round((Date.now() - startTime) / 1000);

  console.log("\n" + "=".repeat(60));
  console.log("📊 Summary");
  console.log("=".repeat(60));
  console.log(`✅ Completed: ${results.completed}`);
  console.log(`⏭️  Skipped:   ${results.skipped}`);
  console.log(`❌ Failed:    ${results.failed}`);
  console.log(`⏱️  Duration:  ${Math.floor(duration / 60)}m ${duration % 60}s`);
  console.log("=".repeat(60) + "\n");

  // Show summary by category
  const byCategory = trackers.reduce((acc: Record<string, number>, t) => {
    acc[t.template_category] = (acc[t.template_category] || 0) + 1;
    return acc;
  }, {});

  console.log("📈 Trackers by Category:");
  Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .forEach(([category, count]) => {
      console.log(`   ${count.toString().padStart(2)} × ${category}`);
    });

  console.log("\n✨ Verify Results:");
  console.log(`   SELECT COUNT(*) FROM brief_deliveries`);
  console.log(`   WHERE run_date = '${runDate}' AND status = 'completed';`);

  if (results.failed > 0) {
    console.log("\n⚠️  Check Failed Digests:");
    console.log(`   SELECT brief_id, error_message FROM brief_deliveries`);
    console.log(`   WHERE run_date = '${runDate}' AND status = 'failed';\n`);
  }
}

generateCuratedDigests()
  .then(() => {
    console.log("\n🎉 Digest generation complete!\n");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Unexpected error:", error);
    process.exit(1);
  });
