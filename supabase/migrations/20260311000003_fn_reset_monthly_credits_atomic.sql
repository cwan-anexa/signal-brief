-- Atomic monthly credit reset function.
-- Resets a user's credit balance and advances the next reset date.
CREATE OR REPLACE FUNCTION reset_monthly_credits_atomic(
  p_user_id TEXT,
  p_new_allowance INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_transaction_id UUID;
BEGIN
  SELECT 1
  FROM profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'User profile not found'
    );
  END IF;

  UPDATE profiles
  SET flex_credits_remaining = p_new_allowance,
      credits_reset_date = NOW() + INTERVAL '1 month',
      updated_at = NOW()
  WHERE user_id = p_user_id;

  INSERT INTO credit_transactions (
    user_id, amount, action_type, metadata, created_at
  ) VALUES (
    p_user_id, p_new_allowance, 'monthly_reset', jsonb_build_object('new_allowance', p_new_allowance), NOW()
  )
  RETURNING id INTO v_transaction_id;

  RETURN jsonb_build_object(
    'success', true,
    'transaction_id', v_transaction_id,
    'new_balance', p_new_allowance
  );

EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', SQLERRM,
      'error_detail', SQLSTATE
    );
END;
$$;
