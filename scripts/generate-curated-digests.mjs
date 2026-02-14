#!/usr/bin/env node
/**
 * Generate Digests for All Curated Trackers
 *
 * Triggers digest generation for all active curated trackers by directly
 * invoking the curated-cron handler logic.
 *
 * Usage:
 *   node scripts/generate-curated-digests.mjs
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing required environment variables');
  console.error('  - NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
  console.error('  - SUPABASE_SECRET_KEY:', supabaseKey ? '✗' : '✗');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function generateCuratedDigests() {
  console.log('\n🔍 Fetching curated trackers...\n');

  // Fetch all active curated trackers
  const { data: trackers, error } = await supabase
    .from('trackers')
    .select('id, title, is_featured, template_category')
    .eq('is_curated', true)
    .eq('is_active', true)
    .order('template_category', { ascending: true })
    .order('title', { ascending: true });

  if (error) {
    console.error('❌ Error fetching curated trackers:', error.message);
    process.exit(1);
  }

  if (!trackers || trackers.length === 0) {
    console.log('⚠️  No curated trackers found.');
    process.exit(0);
  }

  console.log(`📊 Found ${trackers.length} curated trackers\n`);

  const runDate = new Date().toISOString().split('T')[0];
  console.log(`📅 Generating digests for: ${runDate}\n`);

  const startTime = Date.now();
  const results = { completed: 0, skipped: 0, failed: 0 };

  console.log('🚀 Starting digest generation (via generate-digest API)...\n');

  // Generate digests sequentially to avoid overwhelming the system
  for (let i = 0; i < trackers.length; i++) {
    const tracker = trackers[i];
    console.log(`[${i + 1}/${trackers.length}] ${tracker.title}`);

    try {
      // Check for existing digest first
      const { data: existing } = await supabase
        .from('digests')
        .select('id, status')
        .eq('tracker_id', tracker.id)
        .eq('run_date', runDate)
        .single();

      if (existing && existing.status === 'completed') {
        console.log('   ⏭️  Digest already exists - skipping\n');
        results.skipped++;
        continue;
      }

      // Call the digest generation API
      const response = await fetch('http://localhost:3000/api/digest/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          trackerId: tracker.id,
          runDate,
        }),
      });

      const result = await response.json();

      if (result.success) {
        if (result.skipped) {
          console.log('   ⏭️  Already exists - skipped\n');
          results.skipped++;
        } else {
          console.log(`   ✅ Generated successfully (ID: ${result.digestId})\n`);
          results.completed++;
        }
      } else {
        console.log(`   ❌ Failed: ${result.message}\n`);
        results.failed++;
      }

      // Add delay to avoid rate limits (15-30s per digest is normal)
      if (i < trackers.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}\n`);
      results.failed++;
    }
  }

  const duration = Math.round((Date.now() - startTime) / 1000);

  console.log('\n' + '='.repeat(60));
  console.log('📊 Summary');
  console.log('='.repeat(60));
  console.log(`✅ Completed: ${results.completed}`);
  console.log(`⏭️  Skipped:   ${results.skipped}`);
  console.log(`❌ Failed:    ${results.failed}`);
  console.log(`⏱️  Duration:  ${Math.floor(duration / 60)}m ${duration % 60}s`);
  console.log('='.repeat(60) + '\n');

  // Show summary by category
  const byCategory = trackers.reduce((acc, t) => {
    acc[t.template_category] = (acc[t.template_category] || 0) + 1;
    return acc;
  }, {});

  console.log('📈 Trackers by Category:');
  Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .forEach(([category, count]) => {
      console.log(`   ${count.toString().padStart(2)} × ${category}`);
    });

  console.log('\n✨ Verify Results:');
  console.log(`   SELECT COUNT(*) FROM digests`);
  console.log(`   WHERE run_date = '${runDate}' AND status = 'completed';`);

  if (results.failed > 0) {
    console.log('\n⚠️  Check Failed Digests:');
    console.log(`   SELECT tracker_id, error_message FROM digests`);
    console.log(`   WHERE run_date = '${runDate}' AND status = 'failed';\n`);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Exiting...');
  process.exit(0);
});

// Run the script
generateCuratedDigests()
  .then(() => {
    console.log('\n🎉 Digest generation complete!\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Unexpected error:', error);
    process.exit(1);
  });
