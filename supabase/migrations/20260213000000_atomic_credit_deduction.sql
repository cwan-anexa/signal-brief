-- Migration: Atomic Credit Deduction for Digest Generation
--
-- Creates a PostgreSQL function that atomically:
-- 1. Checks credit balance
-- 2. Deducts credits
-- 3. Records transaction
--
-- All operations succeed or fail together (true atomicity)

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS atomic_deduct_credits_for_digest(UUID, INTEGER, TEXT, UUID, JSONB);

-- Create atomic credit deduction function
CREATE OR REPLACE FUNCTION atomic_deduct_credits_for_digest(
  p_user_id UUID,
  p_credits_required INTEGER,
  p_action_type TEXT,
  p_tracker_id UUID,
  p_metadata JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER  -- Run with function owner's privileges
AS $$
DECLARE
  v_current_balance INTEGER;
  v_new_balance INTEGER;
  v_transaction_id UUID;
BEGIN
  -- Lock the user's profile row for update (prevents race conditions)
  SELECT flex_credits_remaining INTO v_current_balance
  FROM profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  -- Check if profile exists
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'User profile not found'
    );
  END IF;

  -- Check if user has enough credits
  IF v_current_balance < p_credits_required THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', format('Insufficient credits. Required: %s, Available: %s', p_credits_required, v_current_balance),
      'credits_required', p_credits_required,
      'credits_available', v_current_balance
    );
  END IF;

  -- Calculate new balance
  v_new_balance := v_current_balance - p_credits_required;

  -- Deduct credits atomically
  UPDATE profiles
  SET flex_credits_remaining = v_new_balance,
      updated_at = NOW()
  WHERE user_id = p_user_id;

  -- Record the transaction
  INSERT INTO credit_transactions (
    user_id,
    amount,
    action_type,
    related_id,
    metadata,
    created_at
  ) VALUES (
    p_user_id,
    -p_credits_required,
    p_action_type,
    p_tracker_id,
    p_metadata,
    NOW()
  )
  RETURNING id INTO v_transaction_id;

  -- Return success with details
  RETURN jsonb_build_object(
    'success', true,
    'transaction_id', v_transaction_id,
    'new_balance', v_new_balance,
    'credits_deducted', p_credits_required
  );

EXCEPTION
  WHEN OTHERS THEN
    -- Any error triggers automatic rollback
    RETURN jsonb_build_object(
      'success', false,
      'error', SQLERRM,
      'error_detail', SQLSTATE
    );
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION atomic_deduct_credits_for_digest(UUID, INTEGER, TEXT, UUID, JSONB) TO authenticated;

-- Add comment
COMMENT ON FUNCTION atomic_deduct_credits_for_digest IS
  'Atomically deducts credits for digest generation. All operations (check, deduct, log) succeed or fail together.';
