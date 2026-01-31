import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);

console.log('🔍 Checking Supabase for trackers...\n');
console.log('URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
console.log();

const { data, error } = await supabase
  .from('trackers')
  .select('id, title, is_active, settings')
  .limit(5);

if (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
}

if (!data || data.length === 0) {
  console.log('📭 No trackers found\n');
  console.log('Options:');
  console.log('  1. Create tracker via Supabase Studio');
  console.log('  2. Run SQL to create test tracker (see below)\n');
  console.log('SQL to create test tracker:');
  console.log(`
INSERT INTO trackers (title, is_active, template_type, settings)
VALUES (
  'Test AI News Tracker',
  true,
  'competitor_moves',
  '{"topics": ["artificial intelligence", "ChatGPT"], "locale": "en-US", "timeframe": "today", "maxStories": 3}'::jsonb
)
RETURNING id, title;
  `);
} else {
  console.log(`✅ Found ${data.length} tracker(s):\n`);
  data.forEach(t => {
    console.log(`  📌 ${t.title}`);
    console.log(`     ID: ${t.id}`);
    console.log(`     Active: ${t.is_active}`);
    console.log();
  });
  console.log('📤 Test with existing tracker:');
  console.log(`   node scripts/test-digest-generation.mjs ${data[0].id} 2026-01-31`);
}
