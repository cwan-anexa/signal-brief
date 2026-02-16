-- =====================================================================
-- Migrate user_id from UUID to TEXT for Clerk Integration
-- =====================================================================
-- This migration converts user_id columns from UUID to TEXT to support
-- Clerk user IDs (e.g., "user_2abc123xyz")
-- =====================================================================

BEGIN;

-- Step 1: Drop existing data (development only!)
-- In production, you would migrate data instead
TRUNCATE TABLE credit_transactions CASCADE;
TRUNCATE TABLE automation_slots CASCADE;
TRUNCATE TABLE user_tracker_subscriptions CASCADE;
TRUNCATE TABLE digests CASCADE;
TRUNCATE TABLE shares CASCADE;
TRUNCATE TABLE trackers CASCADE;
TRUNCATE TABLE profiles CASCADE;

-- Step 2: Drop ALL RLS policies on affected tables
-- Profiles
DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Service role has full access to profiles" ON profiles;
DROP POLICY IF EXISTS "Users can read their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can create their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view their own trackers" ON trackers;
DROP POLICY IF EXISTS "Users can create trackers" ON trackers;
DROP POLICY IF EXISTS "Users can update their own trackers" ON trackers;
DROP POLICY IF EXISTS "Users can delete their own trackers" ON trackers;
DROP POLICY IF EXISTS "Users can view digests for their trackers" ON digests;
DROP POLICY IF EXISTS "Authenticated users can create shares for their digests" ON shares;
DROP POLICY IF EXISTS "Users can view their own subscriptions" ON user_tracker_subscriptions;
DROP POLICY IF EXISTS "Users can create subscriptions" ON user_tracker_subscriptions;
DROP POLICY IF EXISTS "Users can remove their own subscriptions" ON user_tracker_subscriptions;
DROP POLICY IF EXISTS "Users can view their own credit transactions" ON credit_transactions;
DROP POLICY IF EXISTS "Users can view their own automation slots" ON automation_slots;
DROP POLICY IF EXISTS "Users can create automation slots" ON automation_slots;
DROP POLICY IF EXISTS "Users can update their own automation slots" ON automation_slots;
DROP POLICY IF EXISTS "Users can delete their own automation slots" ON automation_slots;

-- Step 3: Drop foreign key constraints to auth.users (Clerk users aren't in Supabase Auth)
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_user_id_fkey;
ALTER TABLE trackers DROP CONSTRAINT IF EXISTS trackers_owner_user_id_fkey;
ALTER TABLE user_tracker_subscriptions DROP CONSTRAINT IF EXISTS user_tracker_subscriptions_user_id_fkey;
ALTER TABLE credit_transactions DROP CONSTRAINT IF EXISTS credit_transactions_user_id_fkey;
ALTER TABLE automation_slots DROP CONSTRAINT IF EXISTS automation_slots_user_id_fkey;

-- Step 4: Alter columns from UUID to TEXT
ALTER TABLE profiles ALTER COLUMN user_id TYPE TEXT;
ALTER TABLE trackers ALTER COLUMN owner_user_id TYPE TEXT;
ALTER TABLE user_tracker_subscriptions ALTER COLUMN user_id TYPE TEXT;
ALTER TABLE credit_transactions ALTER COLUMN user_id TYPE TEXT;
ALTER TABLE automation_slots ALTER COLUMN user_id TYPE TEXT;

-- Step 5: Recreate RLS policies with Clerk JWT
CREATE POLICY "Users can read their own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can create their own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING ((auth.jwt()->>'sub') = user_id)
  WITH CHECK ((auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can view their own trackers"
  ON trackers FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'sub') = owner_user_id);

CREATE POLICY "Users can create trackers"
  ON trackers FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt()->>'sub') = owner_user_id);

CREATE POLICY "Users can update their own trackers"
  ON trackers FOR UPDATE
  TO authenticated
  USING ((auth.jwt()->>'sub') = owner_user_id)
  WITH CHECK ((auth.jwt()->>'sub') = owner_user_id);

CREATE POLICY "Users can delete their own trackers"
  ON trackers FOR DELETE
  TO authenticated
  USING ((auth.jwt()->>'sub') = owner_user_id);

CREATE POLICY "Users can view digests for their trackers"
  ON digests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM trackers
      WHERE trackers.id = digests.tracker_id
        AND trackers.owner_user_id = (auth.jwt()->>'sub')
    )
  );

CREATE POLICY "Authenticated users can create shares for their digests"
  ON shares FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM digests
      JOIN trackers ON trackers.id = digests.tracker_id
      WHERE digests.id = shares.digest_id
        AND trackers.owner_user_id = (auth.jwt()->>'sub')
    )
  );

CREATE POLICY "Users can view their own subscriptions"
  ON user_tracker_subscriptions FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can create subscriptions"
  ON user_tracker_subscriptions FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can remove their own subscriptions"
  ON user_tracker_subscriptions FOR DELETE
  TO authenticated
  USING ((auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can view their own credit transactions"
  ON credit_transactions FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can view their own automation slots"
  ON automation_slots FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can create automation slots"
  ON automation_slots FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can update their own automation slots"
  ON automation_slots FOR UPDATE
  TO authenticated
  USING ((auth.jwt()->>'sub') = user_id)
  WITH CHECK ((auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can delete their own automation slots"
  ON automation_slots FOR DELETE
  TO authenticated
  USING ((auth.jwt()->>'sub') = user_id);

COMMIT;

-- =====================================================================
-- COMMENTS
-- =====================================================================

COMMENT ON COLUMN profiles.user_id IS 'Clerk user ID (e.g., "user_2abc123xyz"). Extracted from JWT via (auth.jwt()->>''sub'')';
COMMENT ON COLUMN trackers.owner_user_id IS 'Clerk user ID. NULL for anonymous trackers.';
