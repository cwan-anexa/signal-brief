-- Drop reservation infrastructure (replaced by deduct→refund pattern)

-- Drop functions first (they reference the table)
DROP FUNCTION IF EXISTS reserve_credits;
DROP FUNCTION IF EXISTS confirm_credit_reservation;
DROP FUNCTION IF EXISTS release_credit_reservation;
DROP FUNCTION IF EXISTS expire_stale_credit_reservations;

-- Drop table
DROP TABLE IF EXISTS credit_reservations;

-- Remove credits_reserved column from profiles
ALTER TABLE profiles DROP COLUMN IF EXISTS credits_reserved;
