-- ============================================================================
-- Performance Indexes for Common Query Patterns
--
-- NOTE: CREATE INDEX CONCURRENTLY cannot run inside a transaction block.
-- Supabase migrations run in transactions by default; CONCURRENTLY is
-- therefore omitted here to ensure compatibility. These indexes are safe
-- to create without CONCURRENTLY on a fresh/reset database (dev/staging).
-- For production deployment on a live database with existing data, run
-- these statements manually outside a transaction with CONCURRENTLY.
-- ============================================================================

BEGIN;

-- briefs: list a user's briefs sorted by most recently created
CREATE INDEX IF NOT EXISTS idx_briefs_owner_created
  ON briefs(owner_user_id, created_at DESC);

-- brief_deliveries: fetch completed runs for a brief by date (most common query)
CREATE INDEX IF NOT EXISTS idx_brief_deliveries_completed
  ON brief_deliveries(brief_id, run_date) WHERE status = 'completed';

-- credit_transactions: user's transaction history filtered/sorted by action and time
CREATE INDEX IF NOT EXISTS idx_credit_transactions_user_action
  ON credit_transactions(user_id, action_type, created_at DESC);

COMMIT;
