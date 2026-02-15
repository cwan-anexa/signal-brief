-- Migration: Add onboarding fields to profiles table
-- Plan C, Workstream C1: DB Migrations for watch cadence system

-- Add onboarding fields
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS primary_market VARCHAR(20),
  ADD COLUMN IF NOT EXISTS has_completed_onboarding BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS first_brief_used BOOLEAN NOT NULL DEFAULT false;

-- Create partial index for onboarding completion tracking
-- This optimizes queries that find users who haven't completed onboarding
CREATE INDEX IF NOT EXISTS idx_profiles_onboarding
  ON profiles(user_id)
  WHERE has_completed_onboarding = false;

-- Add comments for documentation
COMMENT ON COLUMN profiles.primary_market IS 'Geographic market focus for tracker generation (e.g., "US", "GLOBAL", "REGION:EMEA")';
COMMENT ON COLUMN profiles.has_completed_onboarding IS 'Whether user has completed the onboarding flow (defaults to false)';
COMMENT ON COLUMN profiles.first_brief_used IS 'Whether user has used their one free brief (tier enforcement flag)';
