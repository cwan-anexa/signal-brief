-- =====================================================================
-- Fix RPC Function Signatures: user_id UUID → TEXT for Clerk Integration
-- =====================================================================
-- After migrating user_id columns to TEXT (20260216000001_migrate_user_id_to_text),
-- these RPC functions still had UUID parameters, causing type errors.
-- This migration updates function signatures to accept TEXT user IDs.
-- =====================================================================

-- Fix reserve_credits function
CREATE OR REPLACE FUNCTION reserve_credits(
  p_user_id TEXT,
  p_amount INTEGER,
  p_action_type TEXT,
  p_related_id UUID DEFAULT NULL,
  p_metadata JSONB DEFAULT NULL,
  p_ttl_minutes INTEGER DEFAULT 5
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_remaining INTEGER;
  v_reserved INTEGER;
  v_available INTEGER;
  v_reservation_id UUID;
BEGIN
  SELECT flex_credits_remaining, credits_reserved
  INTO v_remaining, v_reserved
  FROM profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'User profile not found'
    );
  END IF;

  v_available := v_remaining - v_reserved;

  IF v_available < p_amount THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', format('Insufficient credits. Required: %s, Available: %s (remaining: %s, reserved: %s)',
                      p_amount, v_available, v_remaining, v_reserved),
      'credits_required', p_amount,
      'credits_available', v_available
    );
  END IF;

  UPDATE profiles
  SET credits_reserved = credits_reserved + p_amount,
      updated_at = NOW()
  WHERE user_id = p_user_id;

  INSERT INTO credit_reservations (
    user_id, amount, action_type, related_id,
    status, metadata, created_at, expires_at
  ) VALUES (
    p_user_id, p_amount, p_action_type, p_related_id,
    'reserved', p_metadata, NOW(),
    NOW() + (p_ttl_minutes || ' minutes')::INTERVAL
  )
  RETURNING id INTO v_reservation_id;

  RETURN jsonb_build_object(
    'success', true,
    'reservation_id', v_reservation_id,
    'credits_reserved', p_amount,
    'credits_available', v_available - p_amount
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
