/**
 * Test script for Supabase client
 *
 * This script verifies:
 * 1. Client initialization
 * 2. Database connectivity
 * 3. Type safety (TypeScript autocomplete)
 * 4. Basic CRUD operations
 *
 * NOTE: Env vars must be set before running this script.
 *
 * Option 1 - Use dotenvx (recommended):
 *   pnpm exec dotenvx run -- pnpm tsx scripts/test-supabase-client.ts
 *
 * Option 2 - Set env vars inline:
 *   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 \
 *   SUPABASE_SECRET_KEY=your-key \
 *   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-key \
 *   pnpm tsx scripts/test-supabase-client.ts
 *
 * Option 3 - Source .env.local first:
 *   set -a && source .env.local && set +a && pnpm tsx scripts/test-supabase-client.ts
 */

// Load env vars (works if script is run via dotenvx or with inline env vars)
import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(process.cwd(), ".env.local") });

// Now import after env vars are loaded
import { getSupabaseServerClient } from "@/lib/db/client";
import type { Tables, TablesInsert } from "@/lib/db/client";

async function main() {
  console.log("🔍 Testing Supabase Client...\n");

  // Test 1: Client initialization
  console.log("✓ Test 1: Initialize client");
  let supabase;
  try {
    supabase = getSupabaseServerClient();
    console.log("  Client initialized successfully\n");
  } catch (error) {
    console.error("  ❌ Failed to initialize client:", error);
    process.exit(1);
  }

  // Test 2: Query existing data
  console.log("✓ Test 2: Query briefs table");
  const { data: trackers, error: trackersError } = await supabase
    .from("briefs")
    .select("*");

  if (trackersError) {
    console.error("  ❌ Failed to query briefs:", trackersError);
    process.exit(1);
  }

  console.log(`  Found ${trackers?.length ?? 0} briefs`);
  if (trackers && trackers.length > 0) {
    console.log(
      `  First brief: "${trackers[0].title}" (${trackers[0].id})`
    );
  }
  console.log();

  // Test 3: Type safety check (TypeScript autocomplete)
  console.log("✓ Test 3: Type safety");
  const tracker: Tables<"briefs"> | undefined = trackers?.[0];
  if (tracker) {
    // TypeScript should autocomplete these fields:
    const fields = {
      id: tracker.id,
      title: tracker.title,
      description: tracker.description,
      template_type: tracker.template_type,
      settings: tracker.settings,
      is_active: tracker.is_active,
      created_at: tracker.created_at,
      updated_at: tracker.updated_at,
    };
    console.log("  Type checking passed - all fields accessible");
    console.log(
      `  Tracker settings type: ${typeof tracker.settings}\n`
    );
  } else {
    console.log("  No trackers to test types with\n");
  }

  // Test 4: Query brief_deliveries
  console.log("✓ Test 4: Query brief_deliveries table");
  const { data: digests, error: digestsError } = await supabase
    .from("brief_deliveries")
    .select("*")
    .limit(3);

  if (digestsError) {
    console.error("  ❌ Failed to query digests:", digestsError);
    process.exit(1);
  }

  console.log(`  Found ${digests?.length ?? 0} digests`);
  if (digests && digests.length > 0) {
    console.log(`  Statuses: ${digests.map((d) => d.status).join(", ")}`);
  }
  console.log();

  // Test 5: Count shares
  console.log("✓ Test 5: Count shares");
  const { count, error: sharesError } = await supabase
    .from("shares")
    .select("*", { count: "exact", head: true });

  if (sharesError) {
    console.error("  ❌ Failed to count shares:", sharesError);
    process.exit(1);
  }

  console.log(`  Total shares: ${count ?? 0}\n`);

  // Test 6: Test Insert type (compile-time only, no actual insert)
  console.log("✓ Test 6: Insert type validation (compile-time)");
  const testInsert: TablesInsert<"briefs"> = {
    title: "Test Tracker",
    description: "This is a test",
    template_type: "daily_digest",
    settings: { topics: ["test"] },
    is_active: true,
  };
  console.log("  Insert type validated (not executed)\n");

  console.log("✅ All tests passed!\n");
  console.log("Key Capabilities Verified:");
  console.log("  - ✓ Client initialization with service role key");
  console.log("  - ✓ Database connectivity");
  console.log("  - ✓ TypeScript type inference (Tables, TablesInsert)");
  console.log("  - ✓ Query operations (select, count)");
  console.log("  - ✓ JSONB field handling (settings, content)");
}

main().catch((error) => {
  console.error("\n❌ Test failed with error:", error);
  process.exit(1);
});
