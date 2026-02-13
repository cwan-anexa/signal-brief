-- Add credits_reserved column to track in-flight reservation amounts.
-- Available balance = flex_credits_remaining - credits_reserved.
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS credits_reserved INTEGER NOT NULL DEFAULT 0;
