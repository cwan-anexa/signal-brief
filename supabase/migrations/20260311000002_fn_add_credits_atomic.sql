-- Atomic credit addition function.
-- Adds credits to a user's balance within a row-level lock.
CREATE OR REPLACE FUNCTION add_credits_atomic(
  p_user_id TEXT,
  p_amount INTEGER,
  p_action_type TEXT,
  p_metadata JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_new_balance INTEGER;
  v_transaction_id UUID;
BEGIN
  SELECT flex_credits_remaining INTO v_new_balance
  FROM profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF p_amount <= 0 THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Amount must be positive'
    );
  END IF;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'User profile not found'
    );
  END IF;

  v_new_balance := v_new_balance + p_amount;

  UPDATE profiles
  SET flex_credits_remaining = v_new_balance,
      updated_at = NOW()
  WHERE user_id = p_user_id;

  INSERT INTO credit_transactions (
    user_id, amount, action_type, metadata, created_at
  ) VALUES (
    p_user_id, p_amount, p_action_type, p_metadata, NOW()
  )
  RETURNING id INTO v_transaction_id;

  RETURN jsonb_build_object(
    'success', true,
    'transaction_id', v_transaction_id,
    'new_balance', v_new_balance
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
