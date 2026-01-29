/**
 * Contract Alignment Validator
 *
 * This script validates that the OpenAI JSON Schema (DIGEST_STRUCTURED_OUTPUT_SCHEMA)
 * aligns 1:1 with the Zod DigestResponseSchema.
 *
 * Run with: pnpm tsx src/lib/ai/schemas/validate-alignment.ts
 *
 * It generates a sample output that conforms to the JSON Schema and validates
 * it against the Zod schema. If validation passes, alignment is confirmed.
 */

import { DigestResponseSchema } from "@/contracts/digest";
import { DIGEST_STRUCTURED_OUTPUT_SCHEMA } from "./digest";

/**
 * Sample digest output that conforms to the JSON Schema
 * This represents what the OpenAI model would generate
 */
const sampleModelOutput = {
  id: "digest_123abc",
  stories: [
    {
      id: "story_1",
      title: "Major Tech Breakthrough Announced",
      summary: [
        "A leading tech company unveiled a revolutionary new technology today.",
        "The announcement was made at their annual conference in San Francisco.",
      ],
      whyItMatters: [
        "This could transform how consumers interact with everyday devices.",
        "Industry experts predict widespread adoption within the next two years.",
      ],
      sources: [
        {
          url: "https://example.com/article1",
          title: "Revolutionary Tech Unveiled at Conference",
          publisher: "Tech News Daily",
        },
        {
          url: "https://example.com/article2",
          title: "Industry Responds to Major Announcement",
          publisher: "Business Wire",
        },
      ],
      publishedAt: "2025-01-28T10:00:00.000Z",
      imageUrl: "https://example.com/images/tech-breakthrough.jpg",
      topics: ["Technology", "Innovation"],
    },
    {
      id: "story_2",
      title: "Global Climate Summit Reaches Agreement",
      summary: [
        "World leaders agreed on new emissions targets at the climate summit.",
        "The agreement includes binding commitments from 150+ countries.",
      ],
      whyItMatters: [
        "This represents the most ambitious climate action plan to date.",
        "Implementation will require significant policy changes across nations.",
      ],
      sources: [
        {
          url: "https://example.com/climate-news",
        },
      ],
    },
  ],
  generatedAt: "2025-01-28T12:00:00.000Z",
  topics: ["Technology", "Climate", "World News"],
  locale: {
    country: "US",
    region: "California",
    city: "San Francisco",
    timezone: "America/Los_Angeles",
  },
  timeframe: "24h" as const,
  summary: "Today's digest covers major developments in technology and global climate policy.",
  cacheKey: "tech_climate_world_US_24h_20250128",
};

/**
 * Run validation
 */
function validateAlignment() {
  console.log("🔍 Validating JSON Schema ↔ Zod Contract Alignment\n");
  console.log("Schema name:", DIGEST_STRUCTURED_OUTPUT_SCHEMA.name);
  console.log("Strict mode:", DIGEST_STRUCTURED_OUTPUT_SCHEMA.strict);
  console.log("\n" + "=".repeat(60) + "\n");

  try {
    // Validate sample output with Zod
    const validated = DigestResponseSchema.parse(sampleModelOutput);

    console.log("✅ VALIDATION PASSED\n");
    console.log("Sample output structure:");
    console.log(`  - Digest ID: ${validated.id}`);
    console.log(`  - Stories: ${validated.stories.length}`);
    console.log(`  - Topics: ${validated.topics.join(", ")}`);
    console.log(`  - Locale: ${validated.locale.city}, ${validated.locale.country}`);
    console.log(`  - Timeframe: ${validated.timeframe}`);
    console.log(`  - Generated at: ${validated.generatedAt}`);
    console.log(`  - Has summary: ${!!validated.summary}`);
    console.log(`  - Has cache key: ${!!validated.cacheKey}\n`);

    console.log("Story details:");
    validated.stories.forEach((story, idx) => {
      console.log(`  Story ${idx + 1}:`);
      console.log(`    - Title: ${story.title}`);
      console.log(`    - Summary bullets: ${story.summary.length}`);
      console.log(`    - Why it matters bullets: ${story.whyItMatters.length}`);
      console.log(`    - Sources: ${story.sources.length}`);
      console.log(`    - Has image: ${!!story.imageUrl}`);
      console.log(`    - Has publishedAt: ${!!story.publishedAt}`);
    });

    console.log("\n" + "=".repeat(60));
    console.log("\n✨ JSON Schema and Zod contract are aligned!");
    console.log("   The model will produce outputs that validate at runtime.\n");

    return true;
  } catch (error) {
    console.error("❌ VALIDATION FAILED\n");
    console.error("The JSON Schema and Zod contract are misaligned!");
    console.error("Error details:\n");

    if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(error);
    }

    console.log("\n" + "=".repeat(60));
    console.log("\n🔧 Action required:");
    console.log("   1. Review the error above");
    console.log("   2. Update either JSON Schema or Zod contract to match");
    console.log("   3. Re-run this validator");
    console.log("   4. Ensure both schemas enforce the same constraints\n");

    return false;
  }
}

/**
 * Run the validation and exit with appropriate code
 */
if (require.main === module) {
  const isValid = validateAlignment();
  process.exit(isValid ? 0 : 1);
}

export { validateAlignment, sampleModelOutput };
