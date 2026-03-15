-- ============================================================================
-- RLS Hardening: Enable and complete RLS policies on all 7 core tables
--
-- Auth pattern: Clerk JWTs must be configured to set auth.jwt()->>'sub'
-- to the Clerk user ID (e.g., "user_xxx"). This requires Supabase JWT
-- secret to match Clerk's JWT template (JWKS endpoint).
--
-- The app primarily uses the service role client (bypasses RLS), but RLS
-- provides defense-in-depth against direct anon-key database access.
--
-- Tables: briefs, brief_deliveries, shares, credit_transactions,
--         automation_slots, user_brief_subscriptions, user_brief_clones
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. BRIEFS (renamed from trackers)
--    owner_user_id TEXT (Clerk ID), NULL for curated/system briefs
-- ============================================================================

ALTER TABLE briefs ENABLE ROW LEVEL SECURITY;

-- Drop stale pre-rename policy names (table rename preserves policies, but
-- earlier DROP IF EXISTS in 20260216000001 ran on old names before rename)
DROP POLICY IF EXISTS "Users can view their own briefs" ON briefs;
DROP POLICY IF EXISTS "Users can create briefs" ON briefs;
DROP POLICY IF EXISTS "Users can update their own briefs" ON briefs;
DROP POLICY IF EXISTS "Users can delete their own briefs" ON briefs;
DROP POLICY IF EXISTS "Anyone can view curated briefs" ON briefs;

-- Owner CRUD
CREATE POLICY "Users can view their own briefs"
  ON briefs FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'sub') = owner_user_id);

CREATE POLICY "Users can create briefs"
  ON briefs FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt()->>'sub') = owner_user_id);

CREATE POLICY "Users can update their own briefs"
  ON briefs FOR UPDATE
  TO authenticated
  USING ((auth.jwt()->>'sub') = owner_user_id)
  WITH CHECK ((auth.jwt()->>'sub') = owner_user_id);

CREATE POLICY "Users can delete their own briefs"
  ON briefs FOR DELETE
  TO authenticated
  USING ((auth.jwt()->>'sub') = owner_user_id);

-- Public catalog: curated briefs are readable by all (authenticated + anon)
DROP POLICY IF EXISTS "Anyone can view curated trackers" ON briefs;
CREATE POLICY "Anyone can view curated briefs"
  ON briefs FOR SELECT
  TO authenticated, anon
  USING (is_curated = true AND owner_user_id IS NULL);

-- ============================================================================
-- 2. BRIEF_DELIVERIES (renamed from digests)
--    brief_id FK → briefs; access controlled via brief ownership
-- ============================================================================

ALTER TABLE brief_deliveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view brief deliveries for their briefs" ON brief_deliveries;
DROP POLICY IF EXISTS "Anyone can view brief deliveries for curated briefs" ON brief_deliveries;

-- Owned brief deliveries (join through briefs)
CREATE POLICY "Users can view brief deliveries for their briefs"
  ON brief_deliveries FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM briefs
      WHERE briefs.id = brief_deliveries.brief_id
        AND briefs.owner_user_id = (auth.jwt()->>'sub')
    )
  );

-- Curated brief deliveries visible to all
DROP POLICY IF EXISTS "Anyone can view digests for curated trackers" ON brief_deliveries;
CREATE POLICY "Anyone can view brief deliveries for curated briefs"
  ON brief_deliveries FOR SELECT
  TO authenticated, anon
  USING (
    brief_id IN (
      SELECT id FROM briefs
      WHERE is_curated = true AND owner_user_id IS NULL
    )
  );

-- ============================================================================
-- 3. SHARES
--    created_by TEXT (Clerk ID, nullable for anonymous shares)
--    share_token TEXT unique (public lookup key)
-- ============================================================================

ALTER TABLE shares ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Creator can manage their shares" ON shares;
DROP POLICY IF EXISTS "Creator can view their shares" ON shares;
DROP POLICY IF EXISTS "Creator can update their shares" ON shares;
DROP POLICY IF EXISTS "Creator can delete their shares" ON shares;
DROP POLICY IF EXISTS "Public can view shares by token" ON shares;
-- Drop old pre-rename policy
DROP POLICY IF EXISTS "Authenticated users can create shares for their digests" ON shares;

-- Creator can SELECT their own shares
CREATE POLICY "Creator can view their shares"
  ON shares FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'sub') = created_by);

-- Creator can INSERT (creates share linked to their brief delivery)
CREATE POLICY "Creator can create shares"
  ON shares FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt()->>'sub') = created_by
    AND EXISTS (
      SELECT 1 FROM brief_deliveries
      JOIN briefs ON briefs.id = brief_deliveries.brief_id
      WHERE brief_deliveries.id = shares.brief_delivery_id
        AND briefs.owner_user_id = (auth.jwt()->>'sub')
    )
  );

-- Creator can UPDATE their own shares (e.g., revoke)
CREATE POLICY "Creator can update their shares"
  ON shares FOR UPDATE
  TO authenticated
  USING ((auth.jwt()->>'sub') = created_by)
  WITH CHECK ((auth.jwt()->>'sub') = created_by);

-- Creator can DELETE their own shares
CREATE POLICY "Creator can delete their shares"
  ON shares FOR DELETE
  TO authenticated
  USING ((auth.jwt()->>'sub') = created_by);

-- Public can SELECT any non-revoked share by token (for share page rendering)
CREATE POLICY "Public can view shares by token"
  ON shares FOR SELECT
  TO authenticated, anon
  USING (revoked_at IS NULL);

-- ============================================================================
-- 4. CREDIT_TRANSACTIONS
--    user_id TEXT (Clerk ID)
--    INSERT is service-role only (audit log — app never lets users insert directly)
-- ============================================================================

ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own credit transactions" ON credit_transactions;

-- Users can read their own transaction history
CREATE POLICY "Users can view their own credit transactions"
  ON credit_transactions FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'sub') = user_id);

-- No INSERT policy for authenticated/anon — service role bypasses RLS.
-- This ensures only server-side code (service role) can write credit records.

-- ============================================================================
-- 5. AUTOMATION_SLOTS
--    user_id TEXT (Clerk ID)
-- ============================================================================

ALTER TABLE automation_slots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own automation slots" ON automation_slots;
DROP POLICY IF EXISTS "Users can create automation slots" ON automation_slots;
DROP POLICY IF EXISTS "Users can update their own automation slots" ON automation_slots;
DROP POLICY IF EXISTS "Users can delete their own automation slots" ON automation_slots;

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

-- ============================================================================
-- 6. USER_BRIEF_SUBSCRIPTIONS (renamed from user_tracker_subscriptions)
--    user_id TEXT (Clerk ID)
-- ============================================================================

ALTER TABLE user_brief_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own brief subscriptions" ON user_brief_subscriptions;
DROP POLICY IF EXISTS "Users can create brief subscriptions" ON user_brief_subscriptions;
DROP POLICY IF EXISTS "Users can remove their own brief subscriptions" ON user_brief_subscriptions;
-- Drop old pre-rename policy names (carried over by table rename)
DROP POLICY IF EXISTS "Users can view their own subscriptions" ON user_brief_subscriptions;
DROP POLICY IF EXISTS "Users can create subscriptions" ON user_brief_subscriptions;
DROP POLICY IF EXISTS "Users can remove their own subscriptions" ON user_brief_subscriptions;

CREATE POLICY "Users can view their own brief subscriptions"
  ON user_brief_subscriptions FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can create brief subscriptions"
  ON user_brief_subscriptions FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can remove their own brief subscriptions"
  ON user_brief_subscriptions FOR DELETE
  TO authenticated
  USING ((auth.jwt()->>'sub') = user_id);

-- ============================================================================
-- 7. USER_BRIEF_CLONES (renamed from user_tracker_clones)
--    user_id TEXT (Clerk ID)
-- ============================================================================

ALTER TABLE user_brief_clones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own brief clones" ON user_brief_clones;
DROP POLICY IF EXISTS "Users can create brief clones" ON user_brief_clones;
DROP POLICY IF EXISTS "Users can delete their own brief clones" ON user_brief_clones;

CREATE POLICY "Users can view their own brief clones"
  ON user_brief_clones FOR SELECT
  TO authenticated
  USING ((auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can create brief clones"
  ON user_brief_clones FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt()->>'sub') = user_id);

CREATE POLICY "Users can delete their own brief clones"
  ON user_brief_clones FOR DELETE
  TO authenticated
  USING ((auth.jwt()->>'sub') = user_id);

COMMIT;
