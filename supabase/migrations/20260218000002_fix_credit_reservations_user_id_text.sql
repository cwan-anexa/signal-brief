-- =====================================================================
-- Fix credit_reservations table: user_id UUID → TEXT for Clerk
-- =====================================================================
-- The credit_reservations table was created before Clerk integration,
-- with UUID user_id referencing auth.users(id). Now it needs TEXT.
-- =====================================================================

BEGIN;

-- Step 1: Drop the RLS policy FIRST (depends on user_id column type)
DROP POLICY IF EXISTS "Users can view own reservations" ON credit_reservations;

-- Step 2: Drop the foreign key constraint (auth.users no longer contains our users)
ALTER TABLE credit_reservations
  DROP CONSTRAINT IF EXISTS credit_reservations_user_id_fkey;

-- Step 3: Convert user_id from UUID to TEXT
ALTER TABLE credit_reservations
  ALTER COLUMN user_id TYPE TEXT;

-- Step 4: Recreate the RLS policies
CREATE POLICY "Users can view own reservations"
  ON credit_reservations FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'sub') = user_id);

-- Ensure service role policy is still in place (wasn't affected by column type change)
-- but recreate it to be safe
DROP POLICY IF EXISTS "Service role manages reservations" ON credit_reservations;

CREATE POLICY "Service role manages reservations"
  ON credit_reservations FOR ALL
  USING (auth.role() = 'service_role');

COMMIT;