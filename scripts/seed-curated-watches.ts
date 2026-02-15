/**
 * Seed Curated Watches Script
 *
 * Ingests curated watches from CSV file and populates the trackers table.
 * Deletes all existing curated trackers before inserting new ones.
 *
 * Run with: pnpm seed:curated-watches
 */

import * as dotenv from "dotenv";
import * as path from "path";
import * as fs from "fs";
import { createClient } from "@supabase/supabase-js";
import { parseCuratedWatchesCsv } from "../src/lib/curated/csv-parser";

// Load environment variables from .env.local
dotenv.config({ path: path.join(process.cwd(), ".env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Missing required environment variables:");
  console.error("  - NEXT_PUBLIC_SUPABASE_URL:", supabaseUrl ? "✓" : "✗");
  console.error("  - SUPABASE_SECRET_KEY:", supabaseServiceKey ? "✓" : "✗");
  console.error("\nMake sure .env.local exists and contains these variables.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function seedCuratedWatches() {
  console.log("🌱 Seeding curated watches from CSV...\n");

  // 1. Read CSV file
  const csvPath = path.join(process.cwd(), "docs/data/curated-watches.csv");

  if (!fs.existsSync(csvPath)) {
    console.error(`❌ CSV file not found at: ${csvPath}`);
    process.exit(1);
  }

  const csvContent = fs.readFileSync(csvPath, "utf-8");
  console.log(`📄 Loaded CSV from: ${csvPath}`);

  // 2. Parse and validate CSV
  const { rows, errors } = parseCuratedWatchesCsv(csvContent);

  if (errors.length > 0) {
    console.error(`\n❌ CSV validation failed with ${errors.length} error(s):\n`);
    errors.forEach((error) => {
      console.error(`   Row ${error.row}, field "${error.field}": ${error.message}`);
    });
    console.error("\nPlease fix the errors in the CSV file and try again.\n");
    process.exit(1);
  }

  console.log(`✅ Validated ${rows.length} curated watches\n`);

  // 3. Delete all existing curated trackers
  console.log("🗑️  Deleting existing curated trackers...");
  const { count: deletedCount, error: deleteError } = await supabase
    .from("trackers")
    .delete({ count: "exact" })
    .eq("is_curated", true);

  if (deleteError) {
    console.error("❌ Error deleting existing trackers:", deleteError.message);
    process.exit(1);
  }

  console.log(`✅ Deleted ${deletedCount || 0} existing curated trackers\n`);

  // 4. Insert new curated trackers
  console.log("📝 Inserting new curated watches...\n");

  let createdCount = 0;
  let failedCount = 0;
  const failedTrackers: Array<{ title: string; error: string }> = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const progress = `[${i + 1}/${rows.length}]`;

    const { data, error } = await supabase
      .from("trackers")
      .insert({
        owner_user_id: null, // System-owned
        title: row.title,
        description: row.watchFor,
        template_type: "daily_digest",
        settings: {
          watchFor: row.watchFor,
          whyItMatters: row.whyItMatters,
          industry: row.industry,
          actionsFor: row.actionsFor,
          geographicFocus: row.geographicFocus,
        },
        is_curated: true,
        is_featured: row.isFeatured,
        template_category: row.category,
        template_outcome: row.whyItMatters,
        generation_cadence: "weekly",
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      console.log(`${progress} ❌ Failed: "${row.title}": ${error.message}`);
      failedCount++;
      failedTrackers.push({ title: row.title, error: error.message });
    } else {
      console.log(`${progress} ✅ Created: "${row.title}" (${data.id})`);
      createdCount++;
    }
  }

  // 5. Print summary
  console.log("\n" + "=".repeat(60));
  console.log("📊 Summary");
  console.log("=".repeat(60));
  console.log(`✅ Created:  ${createdCount}`);
  console.log(`❌ Failed:   ${failedCount}`);
  console.log(`📝 Total:    ${rows.length}`);
  console.log("=".repeat(60));

  if (failedCount > 0) {
    console.log("\n⚠️  Failed trackers:");
    failedTrackers.forEach(({ title, error }) => {
      console.log(`   - "${title}": ${error}`);
    });
  }

  console.log("\n✨ Verify Results:");
  console.log(`   SELECT COUNT(*) FROM trackers WHERE is_curated = true;`);
  console.log(`   -- Expected: ${rows.length}\n`);

  if (failedCount > 0) {
    console.log("⚠️  Some trackers failed to insert. Check errors above.\n");
    process.exit(1);
  }

  console.log("🎉 Seeding complete!\n");
}

seedCuratedWatches()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n💥 Unexpected error:", error);
    process.exit(1);
  });
