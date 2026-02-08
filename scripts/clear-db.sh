#!/bin/bash
# Clear database tables while preserving schema

echo "🗑️  Clearing database tables..."

# Use Supabase CLI instead of psql directly
supabase db execute << EOF
-- Disable triggers temporarily
SET session_replication_role = 'replica';

-- Clear all tables (CASCADE handles foreign keys)
TRUNCATE TABLE digests CASCADE;
TRUNCATE TABLE trackers CASCADE;
TRUNCATE TABLE shares CASCADE;
TRUNCATE TABLE profiles CASCADE;
TRUNCATE TABLE user_tracker_subscriptions CASCADE;

-- Re-enable triggers
SET session_replication_role = 'origin';

-- Verify tables are empty
SELECT 'digests' as table_name, COUNT(*) as row_count FROM digests
UNION ALL
SELECT 'trackers', COUNT(*) FROM trackers
UNION ALL
SELECT 'shares', COUNT(*) FROM shares
UNION ALL
SELECT 'profiles', COUNT(*) FROM profiles
UNION ALL
SELECT 'user_tracker_subscriptions', COUNT(*) FROM user_tracker_subscriptions;
EOF

echo "✅ Database cleared!"
