/**
 * Check Tracker Details Script
 *
 * Inspects detailed structure of a few curated trackers
 */

import * as dotenv from "dotenv";
import * as path from "path";
import { createClient } from "@supabase/supabase-js";

// Load environment variables from .env.local
dotenv.config({ path: path.join(process.cwd(), ".env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Missing required environment variables");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function checkTrackerDetails() {
  console.log("🔍 Checking tracker structure...\n");

  // Get a few sample trackers (featured and non-featured)
  const { data, error } = await supabase
    .from("trackers")
    .select("*")
    .eq("is_curated", true)
    .limit(3);

  if (error) {
    console.error("❌ Error querying database:", error.message);
    process.exit(1);
  }

  console.log("📋 Sample Trackers:\n");

  data.forEach((tracker, i) => {
    console.log(`${i + 1}. ${tracker.title}`);
    console.log("   " + "=".repeat(50));
    console.log(`   ID: ${tracker.id}`);
    console.log(`   Featured: ${tracker.is_featured ? "Yes ⭐" : "No"}`);
    console.log(`   Curated: ${tracker.is_curated ? "Yes" : "No"}`);
    console.log(`   Owner: ${tracker.owner_user_id || "System (null)"}`);
    console.log(`   Category: ${tracker.template_category}`);
    console.log(`   Description: ${tracker.description}`);
    console.log(`   Cadence: ${tracker.generation_cadence}`);
    console.log(`   Active: ${tracker.is_active}`);
    console.log(`   Settings:`);
    console.log(
      `      ${JSON.stringify(tracker.settings, null, 2).replace(/\n/g, "\n      ")}`
    );
    console.log("");
  });

  // Check for any trackers with missing required fields
  const { data: invalidTrackers, error: validationError } = await supabase
    .from("trackers")
    .select("id, title")
    .eq("is_curated", true)
    .or("settings.is.null,template_category.is.null,generation_cadence.is.null");

  if (validationError) {
    console.error("❌ Error checking validation:", validationError.message);
  } else if (invalidTrackers && invalidTrackers.length > 0) {
    console.log("⚠️  Trackers with missing fields:");
    invalidTrackers.forEach((t) => {
      console.log(`   - ${t.title} (${t.id})`);
    });
  } else {
    console.log("✅ All curated trackers have required fields!");
  }
}

checkTrackerDetails()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n💥 Unexpected error:", error);
    process.exit(1);
  });
