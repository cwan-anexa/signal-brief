-- Migration: Add user context fields for Intelligence Assist personalization
-- WS2: DB Migration for profile context fields

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS industry VARCHAR(100),
  ADD COLUMN IF NOT EXISTS role VARCHAR(100),
  ADD COLUMN IF NOT EXISTS company_size VARCHAR(20);

-- Add comments for documentation
COMMENT ON COLUMN profiles.industry IS 'User industry for Intelligence Assist personalization';
COMMENT ON COLUMN profiles.role IS 'User role for Intelligence Assist personalization';
COMMENT ON COLUMN profiles.company_size IS 'Company size for Intelligence Assist personalization';
