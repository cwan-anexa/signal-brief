-- =====================================================================
-- Fix shares.created_by: UUID → TEXT for Clerk Integration
-- =====================================================================
-- The 20260216000001 migration converted user_id columns to TEXT for
-- Clerk IDs but missed shares.created_by, which is still uuid.
-- Clerk user IDs (e.g., "user_39r1aH3AL4xJcv2bF6vNGGqPY9r") are not
-- valid UUIDs and fail with: invalid input syntax for type uuid
-- =====================================================================

ALTER TABLE shares ALTER COLUMN created_by TYPE TEXT;

COMMENT ON COLUMN shares.created_by IS 'Clerk user ID of share creator (e.g., "user_2abc123xyz"). NULL for anonymous shares.';
