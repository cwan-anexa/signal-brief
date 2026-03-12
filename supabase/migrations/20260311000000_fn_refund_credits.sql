-- Refund credits: adds credits back to a user's balance with audit linkage.
-- Used when an operation fails after credits were deducted.
CREATE OR REPLACE FUNCTION refund_credits(
  p_user_id TEXT,
  p_amount INTEGER,
  p_action_type TEXT,
  p_related_id UUID DEFAULT NULL,
  p_reason TEXT DEFAULT 'operation_failed',
  p_original_transaction_id UUID DEFAULT NULL,
  p_metadata JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_balance INTEGER;
  v_new_balance INTEGER;
  v_transaction_id UUID;
  v_full_metadata JSONB;
BEGIN
  SELECT flex_credits_remaining INTO v_current_balance
  FROM profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF p_amount <= 0 THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Refund amount must be positive'
    );
  END IF;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'User profile not found'
    );
  END IF;

  v_new_balance := v_current_balance + p_amount;

  UPDATE profiles
  SET flex_credits_remaining = v_new_balance,
      updated_at = NOW()
  WHERE user_id = p_user_id;

  -- Build metadata with audit linkage
  v_full_metadata := COALESCE(p_metadata, '{}'::jsonb)
    || jsonb_build_object('reason', p_reason);

  IF p_original_transaction_id IS NOT NULL THEN
    v_full_metadata := v_full_metadata
      || jsonb_build_object('original_transaction_id', p_original_transaction_id);
  END IF;

  INSERT INTO credit_transactions (
    user_id, amount, action_type, related_id, metadata, created_at
  ) VALUES (
    p_user_id, p_amount, 'refund_' || p_action_type, p_related_id, v_full_metadata, NOW()
  )
  RETURNING id INTO v_transaction_id;

  RETURN jsonb_build_object(
    'success', true,
    'new_balance', v_new_balance,
    'refund_transaction_id', v_transaction_id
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
