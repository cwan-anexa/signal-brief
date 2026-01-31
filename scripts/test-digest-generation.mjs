#!/usr/bin/env node
/**
 * Test Script: Send Digest Generation Event to Inngest
 *
 * Usage:
 *   node scripts/test-digest-generation.mjs [trackerId] [runDate]
 *
 * Example:
 *   node scripts/test-digest-generation.mjs abc123 2026-01-31
 *
 * If no arguments provided, uses defaults (will create error if tracker doesn't exist)
 */

import { Inngest } from 'inngest';

const inngest = new Inngest({
  id: 'test-script',
  eventKey: process.env.INNGEST_EVENT_KEY,
});

async function sendDigestGenerationEvent() {
  // Get tracker ID from command line args or use default
  const trackerId = process.argv[2] || 'test-tracker-missing';
  const runDate = process.argv[3] || new Date().toISOString().split('T')[0];

  console.log('\n🚀 Sending digest generation event to Inngest\n');
  console.log('Configuration:');
  console.log('  Tracker ID:', trackerId);
  console.log('  Run Date:', runDate);
  console.log('  Event:', 'digest/generate.requested');
  console.log();

  const event = {
    name: 'digest/generate.requested',
    data: {
      trackerId,
      runDate,
    },
  };

  console.log('📤 Sending event...\n');

  try {
    const result = await inngest.send(event);

    console.log('✅ Event sent successfully!');
    console.log('📋 Event IDs:', result.ids);
    console.log();
    console.log('Expected Flow:');
    console.log('  1. check-existing    - Query DB for existing digest');
    console.log('  2. load-tracker      - Load tracker configuration');
    console.log('  3. generate-content  - Call OpenAI to generate digest');
    console.log('  4. save-digest       - Save to database');
    console.log();
    console.log('📊 Monitor execution:');
    console.log('  • Check terminal running "pnpm dev" for logs');
    console.log('  • Open Inngest Dev Server: http://localhost:3000/api/inngest');
    console.log();

    // Note about tracker not found
    if (trackerId === 'test-tracker-missing') {
      console.log('⚠️  Note: Using default test tracker ID that likely doesn\'t exist.');
      console.log('   Expected: Function will throw "Tracker not found" error (this is correct!)');
      console.log('   To test with real tracker: node scripts/test-digest-generation.mjs <real-tracker-id>');
      console.log();
    }

  } catch (error) {
    console.error('❌ Failed to send event');
    console.error('Error:', error.message);
    console.error();
    console.error('Troubleshooting:');
    console.error('  • Is the dev server running? Run: pnpm dev');
    console.error('  • Check INNGEST_EVENT_KEY in .env.local');
    console.error('  • Inngest endpoint should be at: http://localhost:3000/api/inngest');
    console.error();
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Exiting...');
  process.exit(0);
});

// Run the script
sendDigestGenerationEvent()
  .then(() => {
    console.log('✨ Done! Check your logs for function execution.\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Unexpected error:', error);
    process.exit(1);
  });
