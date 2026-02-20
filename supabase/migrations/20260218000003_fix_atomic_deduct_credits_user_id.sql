-- =====================================================================
-- Fix atomic_deduct_credits_for_digest: p_user_id UUID → TEXT for Clerk
-- =====================================================================
-- Updates the legacy credit deduction function to accept Clerk user IDs.
-- =====================================================================

CREATE OR REPLACE FUNCTION atomic_deduct_credits_for_digest(
  p_user_id TEXT,
  p_credits_required INTEGER,
  p_action_type TEXT,
  p_tracker_id UUID,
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
BEGIN
  SELECT flex_credits_remaining INTO v_current_balance
  FROM profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'User profile not found'
    );
  END IF;

  IF v_current_balance < p_credits_required THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', format('Insufficient credits. Required: %s, Available: %s', p_credits_required, v_current_balance),
      'credits_required', p_credits_required,
      'credits_available', v_current_balance
    );
  END IF;

  v_new_balance := v_current_balance - p_credits_required;

  UPDATE profiles
  SET flex_credits_remaining = v_new_balance,
      updated_at = NOW()
  WHERE user_id = p_user_id;

  INSERT INTO credit_transactions (
    user_id, amount, action_type, related_id, metadata, created_at
  ) VALUES (
    p_user_id, -p_credits_required, p_action_type, p_tracker_id, p_metadata, NOW()
  )
  RETURNING id INTO v_transaction_id;

  RETURN jsonb_build_object(
    'success', true,
    'transaction_id', v_transaction_id,
    'new_balance', v_new_balance,
    'credits_deducted', p_credits_required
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
