import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env.local") });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!
);

async function verifyTrackers() {
  const { data, error } = await supabase
    .from("trackers")
    .select("id, title, is_featured, template_category")
    .eq("is_curated", true)
    .order("template_category", { ascending: true })
    .order("title", { ascending: true });

  if (error) {
    console.error("Error:", error);
    process.exit(1);
  }

  console.log("📊 Total Curated Trackers:", data.length);

  console.log("\n📌 Featured Trackers:");
  data.filter((t) => t.is_featured).forEach((t) => console.log("  ✨", t.title));

  const byCategory = data.reduce((acc: Record<string, number>, t) => {
    acc[t.template_category] = (acc[t.template_category] || 0) + 1;
    return acc;
  }, {});

  console.log("\n📋 By Category:");
  Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .forEach(([cat, count]) => {
      console.log("  ", count.toString().padStart(2), "×", cat);
    });
}

verifyTrackers()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
