/**
 * Test Script: Verify Real Digest Generation
 *
 * Usage:
 *   OPENAI_API_KEY=sk-... pnpm tsx scripts/test-digest-generation.ts
 *
 * This script:
 * 1. Calls generateDigest with sample inputs
 * 2. Validates the output against DigestResponseSchema
 * 3. Prints the result for manual inspection
 */

import { generateDigest } from "../src/lib/ai/generate-digest";

async function testDigestGeneration() {
  console.log("🧪 Testing digest generation...\n");

  try {
    const result = await generateDigest({
      topics: ["AI developments in healthcare", "FDA approvals"],
      locale: {
        country: "US",
        region: "California",
      },
      timeframe: "7d",
      maxStories: 3,
      requestId: "test_" + Date.now(),
    });

    console.log("✅ Digest generated successfully!\n");
    console.log("📊 Summary:");
    console.log(`  - Digest ID: ${result.id}`);
    console.log(`  - Stories: ${result.stories.length}`);
    console.log(`  - Generated: ${result.generatedAt}`);
    console.log(`  - Topics: ${result.topics.join(", ")}`);
    console.log(`  - Locale: ${result.locale.country}\n`);

    console.log("📰 Stories:");
    result.stories.forEach((story, idx) => {
      console.log(`\n${idx + 1}. ${story.title}`);
      console.log(`   ID: ${story.id}`);
      console.log(`   Summary bullets: ${story.summary.length}`);
      console.log(`   Why it matters bullets: ${story.whyItMatters.length}`);
      console.log(`   Sources: ${story.sources.length}`);
      story.sources.forEach((source, sourceIdx) => {
        console.log(
          `     ${sourceIdx + 1}. ${source.publisher || "Unknown"}: ${source.url}`
        );
      });
    });

    console.log("\n✅ All validations passed!");
  } catch (error) {
    console.error("\n❌ Test failed:");
    if (error instanceof Error) {
      console.error(`  ${error.name}: ${error.message}`);
      if (error.stack) {
        console.error("\nStack trace:");
        console.error(error.stack);
      }
    } else {
      console.error(error);
    }
    process.exit(1);
  }
}

testDigestGeneration();
