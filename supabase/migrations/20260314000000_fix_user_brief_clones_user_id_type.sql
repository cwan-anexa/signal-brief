-- ============================================================================
-- Fix user_brief_clones.user_id column type: UUID → TEXT
--
-- The 20260216000001_migrate_user_id_to_text migration missed this table.
-- user_id must be TEXT (Clerk ID) to match profiles.user_id and support
-- RLS policies using auth.jwt()->>'sub'.
-- ============================================================================

BEGIN;

-- Drop any existing FK constraint referencing auth.users (may already be gone
-- from the earlier migration that truncated + dropped FKs on other tables)
DO $$ BEGIN
  ALTER TABLE user_brief_clones DROP CONSTRAINT IF EXISTS user_tracker_clones_user_id_fkey;
EXCEPTION WHEN undefined_object THEN NULL;
END $$;

-- Change column type from UUID to TEXT
ALTER TABLE user_brief_clones ALTER COLUMN user_id TYPE TEXT USING user_id::TEXT;

COMMIT;
