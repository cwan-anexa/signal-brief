-- Migration: Add title source tracking to trackers table
-- Plan C, Workstream C1: Title provenance for AI-generated vs user-edited titles

-- Add title_source column with CHECK constraint
ALTER TABLE trackers
  ADD COLUMN IF NOT EXISTS title_source VARCHAR(20) DEFAULT 'user_edited'
  CHECK (title_source IN ('ai_generated', 'user_edited', 'curated'));

-- Add comment for documentation
COMMENT ON COLUMN trackers.title_source IS 'Provenance of tracker title: ai_generated (from AI suggestions), user_edited (manually entered/modified), curated (from curated tracker template)';
