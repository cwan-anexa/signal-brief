-- Grant execute permissions on add/reset credit functions.
GRANT EXECUTE ON FUNCTION add_credits_atomic(TEXT, INTEGER, TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION add_credits_atomic(TEXT, INTEGER, TEXT, JSONB) TO service_role;

GRANT EXECUTE ON FUNCTION reset_monthly_credits_atomic(TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION reset_monthly_credits_atomic(TEXT, INTEGER) TO service_role;
