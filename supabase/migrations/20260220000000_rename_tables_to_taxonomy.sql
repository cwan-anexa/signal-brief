-- ============================================================================
-- Internal Taxonomy Migration: Tracker/Digest/Development → Brief/Signal
--
-- This migration renames tables and columns to match the product taxonomy.
-- Safe to run on a db-reset since no production data exists.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. RENAME TABLES
-- ============================================================================

ALTER TABLE trackers RENAME TO briefs;
ALTER TABLE digests RENAME TO brief_deliveries;
ALTER TABLE user_tracker_subscriptions RENAME TO user_brief_subscriptions;
ALTER TABLE user_tracker_clones RENAME TO user_brief_clones;

-- ============================================================================
-- 2. RENAME COLUMNS
-- ============================================================================

-- brief_deliveries: tracker_id → brief_id
ALTER TABLE brief_deliveries RENAME COLUMN tracker_id TO brief_id;

-- automation_slots: tracker_id → brief_id
ALTER TABLE automation_slots RENAME COLUMN tracker_id TO brief_id;

-- user_brief_subscriptions: tracker_id → brief_id
ALTER TABLE user_brief_subscriptions RENAME COLUMN tracker_id TO brief_id;

-- user_brief_clones: rename all tracker references
ALTER TABLE user_brief_clones RENAME COLUMN cloned_from_curated_tracker_id TO cloned_from_curated_brief_id;
ALTER TABLE user_brief_clones RENAME COLUMN user_tracker_id TO user_brief_id;

-- briefs: rename digest-related columns
ALTER TABLE briefs RENAME COLUMN last_digest_id TO last_brief_delivery_id;
ALTER TABLE briefs RENAME COLUMN last_digest_generated_at TO last_brief_delivery_generated_at;
ALTER TABLE briefs RENAME COLUMN unread_development_count TO unread_signal_count;

-- shares: development_id → signal_id, digest_id → brief_delivery_id
ALTER TABLE shares RENAME COLUMN development_id TO signal_id;
ALTER TABLE shares RENAME COLUMN digest_id TO brief_delivery_id;

-- ============================================================================
-- 3. RENAME TRIGGERS (bound to table names — recreate against renamed tables)
-- ============================================================================

DROP TRIGGER IF EXISTS update_trackers_updated_at ON briefs;
CREATE TRIGGER update_briefs_updated_at
  BEFORE UPDATE ON briefs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_digests_updated_at ON brief_deliveries;
CREATE TRIGGER update_brief_deliveries_updated_at
  BEFORE UPDATE ON brief_deliveries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 4. RENAME INDEXES
-- ============================================================================

-- briefs (was trackers)
DROP INDEX IF EXISTS idx_trackers_owner;
CREATE INDEX idx_briefs_owner ON briefs(owner_user_id) WHERE owner_user_id IS NOT NULL;

DROP INDEX IF EXISTS idx_trackers_active;
CREATE INDEX idx_briefs_active ON briefs(is_active) WHERE is_active = true;

-- brief_deliveries (was digests)
DROP INDEX IF EXISTS idx_digests_tracker_date;
CREATE INDEX idx_brief_deliveries_brief_date ON brief_deliveries(brief_id, run_date DESC);

DROP INDEX IF EXISTS idx_digests_status;
CREATE INDEX idx_brief_deliveries_status ON brief_deliveries(status) WHERE status != 'completed';

-- ============================================================================
-- 5. RECREATE TRIGGER FUNCTION with updated table/column names
-- ============================================================================

CREATE OR REPLACE FUNCTION update_tracker_status_on_digest_completion()
RETURNS TRIGGER AS $$
DECLARE
  signal_count INT;
  source_count INT;
BEGIN
  IF new.status = 'completed' AND (old.status IS NULL OR old.status != 'completed') THEN
    -- Count signals from content (support both old 'developments' and new 'signals' key)
    signal_count := COALESCE(
      jsonb_array_length(new.content->'signals'),
      jsonb_array_length(new.content->'developments'),
      0
    );

    source_count := COALESCE(
      jsonb_array_length(new.sources),
      0
    );

    UPDATE briefs
    SET
      last_brief_delivery_id = new.id,
      last_brief_delivery_generated_at = new.updated_at,
      unread_signal_count = signal_count,
      last_digest_source_count = source_count
    WHERE id = new.brief_id;
  END IF;

  RETURN new;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 6. MIGRATE JSONB: developments[] → signals[] in brief_deliveries.content
-- ============================================================================

UPDATE brief_deliveries
SET content = jsonb_set(
  content - 'developments',
  '{signals}',
  content -> 'developments'
)
WHERE content ? 'developments';

COMMIT;
