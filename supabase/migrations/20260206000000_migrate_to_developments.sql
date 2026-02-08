-- Migration: Story → Development Architecture
-- This migration updates the database schema to reflect the new development-centric architecture

-- ============================================================================
-- 1. RENAME COLUMNS
-- ============================================================================

-- Update shares table: story_id → development_id
ALTER TABLE shares
  RENAME COLUMN story_id TO development_id;

-- ============================================================================
-- 2. UPDATE COMMENTS
-- ============================================================================

-- Update table comments
COMMENT ON TABLE digests IS 'Generated digest content with development clusters and source attribution';
COMMENT ON TABLE shares IS 'Public sharing tokens for digests or individual developments';

-- Update column comments
COMMENT ON COLUMN shares.development_id IS 'Optional: specific development ID within digest to share (null = share entire digest)';
COMMENT ON COLUMN digests.content IS 'JSONB containing developments array with bullets, fullSummary, whyItMatters, sources, and sourceCount';

-- ============================================================================
-- 3. CLEAR OLD DIGEST DATA
-- ============================================================================

-- Since we removed backward compatibility and the app hasn't gone public,
-- clear all existing digests to prevent issues with old "stories" structure
TRUNCATE TABLE digests CASCADE;

-- This also clears shares table due to CASCADE (shares reference digests)

-- ============================================================================
-- 4. ADD HELPFUL INDEXES
-- ============================================================================

-- Index for development shares (when sharing specific developments)
CREATE INDEX IF NOT EXISTS idx_shares_development
  ON shares(development_id)
  WHERE development_id IS NOT NULL AND revoked_at IS NULL;

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Show updated table structure
DO $$
BEGIN
  RAISE NOTICE 'Migration completed successfully!';
  RAISE NOTICE 'shares.story_id → shares.development_id';
  RAISE NOTICE 'All old digest data cleared';
  RAISE NOTICE 'Ready for development-centric architecture';
END $$;
