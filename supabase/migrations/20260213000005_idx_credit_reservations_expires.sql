-- Partial index for cron job that expires stale reservations.
CREATE INDEX IF NOT EXISTS idx_credit_reservations_expires
  ON credit_reservations(expires_at) WHERE status = 'reserved';
