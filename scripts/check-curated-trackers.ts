/**
 * Check Curated Trackers Script
 *
 * Verifies the state of curated trackers in the database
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

async function checkCuratedTrackers() {
  console.log("🔍 Checking curated trackers in database...\n");

  const { data, error } = await supabase
    .from("trackers")
    .select("id, title, is_curated, is_featured, created_at")
    .eq("is_curated", true)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("❌ Error querying database:", error.message);
    process.exit(1);
  }

  console.log("📊 Summary");
  console.log("=".repeat(60));
  console.log(`Total curated trackers: ${data.length}`);
  console.log(`Featured trackers: ${data.filter((t) => t.is_featured).length}`);
  console.log(
    `Non-featured trackers: ${data.filter((t) => !t.is_featured).length}`
  );
  console.log("=".repeat(60));

  console.log("\n📋 All Curated Trackers:\n");

  data.forEach((tracker, i) => {
    const featured = tracker.is_featured ? "⭐" : "  ";
    console.log(`${i + 1}. ${featured} ${tracker.title}`);
  });

  console.log("\n✅ Check complete!");
}

checkCuratedTrackers()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n💥 Unexpected error:", error);
    process.exit(1);
  });
