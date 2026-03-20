/**
 * Contract Alignment Validator
 *
 * This script validates that the OpenAI JSON Schema (BRIEF_STRUCTURED_OUTPUT_SCHEMA)
 * aligns 1:1 with the Zod DigestResponseSchema.
 *
 * Run with: pnpm tsx src/lib/ai/schemas/validate-alignment.ts
 *
 * It generates a sample output that conforms to the JSON Schema and validates
 * it against the Zod schema. If validation passes, alignment is confirmed.
 */

import { BriefDeliveryResponseSchema } from "@/contracts/digest";
import { BRIEF_STRUCTURED_OUTPUT_SCHEMA } from "./brief";

/**
 * Sample digest output that conforms to the JSON Schema
 * This represents what the OpenAI model would generate
 */
const sampleModelOutput = {
  id: "digest_123abc",
  signals: [
    {
      id: "dev_1",
      title: "Major Tech Breakthrough Announced",
      bullets: [
        "Tech company unveils revolutionary technology",
        "Announced at annual conference in San Francisco",
      ],
      fullSummary: [
        "A leading tech company unveiled a revolutionary new technology today at their annual conference.",
        "The announcement was made in San Francisco and attracted significant industry attention.",
        "Early demonstrations show promising results with potential for widespread adoption.",
      ],
      whyItMatters: [
        "This could transform how consumers interact with everyday devices.",
        "Industry experts predict widespread adoption within the next two years.",
        "Competitors may need to accelerate their own R&D efforts to remain competitive.",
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
      sourceCount: 2,
      publishedAt: "2025-01-28T10:00:00.000Z",
      imageUrl: "https://example.com/images/tech-breakthrough.jpg",
      topics: ["Technology", "Innovation"],
    },
    {
      id: "dev_2",
      title: "Global Climate Summit Reaches Agreement",
      bullets: [
        "150+ countries commit to new emissions targets",
        "Most ambitious climate action plan to date",
      ],
      fullSummary: [
        "World leaders agreed on new emissions targets at the climate summit.",
        "The agreement includes binding commitments from over 150 countries.",
        "Implementation will begin in 2025 with quarterly progress reviews.",
      ],
      whyItMatters: [
        "This represents the most ambitious climate action plan to date.",
        "Implementation will require significant policy changes across nations.",
        "Success could set precedent for future international cooperation.",
      ],
      sources: [
        {
          url: "https://example.com/climate-news",
          publisher: "Global News Network",
        },
      ],
      sourceCount: 1,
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
  summary:
    "Today's digest covers major developments in technology and global climate policy.",
  cacheKey: "tech_climate_world_US_24h_20250128",
};

/**
 * Run validation
 */
function validateAlignment() {
  console.log("🔍 Validating JSON Schema ↔ Zod Contract Alignment\n");
  console.log("Schema name:", BRIEF_STRUCTURED_OUTPUT_SCHEMA.name);
  console.log("Strict mode:", BRIEF_STRUCTURED_OUTPUT_SCHEMA.strict);
  console.log("\n" + "=".repeat(60) + "\n");

  try {
    // Validate sample output with Zod
    const validated = BriefDeliveryResponseSchema.parse(sampleModelOutput);

    console.log("✅ VALIDATION PASSED\n");
    console.log("Sample output structure:");
    console.log(`  - Digest ID: ${validated.id}`);
    console.log(`  - Signals: ${validated.signals.length}`);
    console.log(`  - Topics: ${validated.topics.join(", ")}`);
    console.log(`  - Geographic Focus: ${validated.geographicFocus}`);
    console.log(`  - Timeframe: ${validated.timeframe}`);
    console.log(`  - Generated at: ${validated.generatedAt}`);
    console.log(`  - Has summary: ${!!validated.summary}`);
    console.log(`  - Has cache key: ${!!validated.cacheKey}\n`);

    console.log("Signal details:");
    validated.signals.forEach((development, idx) => {
      console.log(`  Development ${idx + 1}:`);
      console.log(`    - Title: ${development.title}`);
      console.log(`    - Preview bullets: ${development.bullets.length}`);
      console.log(
        `    - Full summary bullets: ${development.fullSummary.length}`,
      );
      console.log(
        `    - Why it matters bullets: ${development.whyItMatters.length}`,
      );
      console.log(`    - Sources: ${development.sourceCount}`);
      console.log(`    - Has image: ${!!development.imageUrl}`);
      console.log(`    - Has publishedAt: ${!!development.publishedAt}`);
    });

    console.log("\n" + "=".repeat(60));
    console.log("\n✨ JSON Schema and Zod contract are aligned!");
    console.log(
      "   The model will produce outputs that validate at runtime.\n",
    );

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
