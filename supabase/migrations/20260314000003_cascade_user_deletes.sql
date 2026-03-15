-- ============================================================================
-- GDPR Cascading Deletes: Link user-owned tables to profiles with ON DELETE CASCADE
--
-- Background: When Clerk IDs (TEXT) replaced Supabase auth UUIDs, all FKs to
-- auth.users were dropped (20260216000001). No table currently has a FK back to
-- profiles. This migration adds those FKs so deleting a profile row cascades
-- to all user-owned data.
--
-- Tables covered:
--   briefs                  → owner_user_id → profiles(user_id)
--   user_brief_subscriptions → user_id      → profiles(user_id)
--   credit_transactions     → user_id       → profiles(user_id)
--   automation_slots        → user_id       → profiles(user_id)
--   user_brief_clones       → user_id       → profiles(user_id)
--
-- Note: shares.created_by is nullable and has no guaranteed profiles row
-- (anonymous shares are allowed). Cascade handled in webhook handler instead.
-- ============================================================================

BEGIN;

-- briefs (was trackers): owner_user_id is nullable (curated briefs have NULL)
-- Only add FK for non-null rows, using MATCH SIMPLE (NULL skips the check)
ALTER TABLE briefs
  ADD CONSTRAINT briefs_owner_user_id_fkey
  FOREIGN KEY (owner_user_id)
  REFERENCES profiles(user_id)
  ON DELETE CASCADE
  DEFERRABLE INITIALLY DEFERRED;

-- user_brief_subscriptions
ALTER TABLE user_brief_subscriptions
  ADD CONSTRAINT user_brief_subscriptions_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES profiles(user_id)
  ON DELETE CASCADE;

-- credit_transactions
ALTER TABLE credit_transactions
  ADD CONSTRAINT credit_transactions_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES profiles(user_id)
  ON DELETE CASCADE;

-- automation_slots
ALTER TABLE automation_slots
  ADD CONSTRAINT automation_slots_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES profiles(user_id)
  ON DELETE CASCADE;

-- user_brief_clones
ALTER TABLE user_brief_clones
  ADD CONSTRAINT user_brief_clones_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES profiles(user_id)
  ON DELETE CASCADE;

COMMIT;
