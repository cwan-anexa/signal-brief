-- Clear all tables while preserving schema
TRUNCATE TABLE digests CASCADE;
TRUNCATE TABLE trackers CASCADE;
TRUNCATE TABLE shares CASCADE;
TRUNCATE TABLE profiles CASCADE;
TRUNCATE TABLE user_tracker_subscriptions CASCADE;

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
