-- Grant execute permissions on add/reset credit functions.
-- Wrapped in DO block to work around Supabase CLI pgx driver bug
-- ("cannot insert multiple commands into a prepared statement").
DO $$ BEGIN
  EXECUTE 'GRANT EXECUTE ON FUNCTION add_credits_atomic(TEXT, INTEGER, TEXT, JSONB) TO authenticated';
  EXECUTE 'GRANT EXECUTE ON FUNCTION add_credits_atomic(TEXT, INTEGER, TEXT, JSONB) TO service_role';
  EXECUTE 'GRANT EXECUTE ON FUNCTION reset_monthly_credits_atomic(TEXT, INTEGER) TO authenticated';
  EXECUTE 'GRANT EXECUTE ON FUNCTION reset_monthly_credits_atomic(TEXT, INTEGER) TO service_role';
END $$;
