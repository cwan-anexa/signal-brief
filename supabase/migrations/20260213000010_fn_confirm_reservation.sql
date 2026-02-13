-- Confirm a credit reservation after a successful operation.
-- Converts reserved credits into an actual deduction:
-- decrements both credits_reserved and flex_credits_remaining,
-- logs the transaction, and marks the reservation as confirmed.
CREATE OR REPLACE FUNCTION confirm_credit_reservation(
  p_reservation_id UUID,
  p_metadata JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_reservation RECORD;
  v_new_balance INTEGER;
  v_transaction_id UUID;
  v_merged_metadata JSONB;
BEGIN
  SELECT * INTO v_reservation
  FROM credit_reservations
  WHERE id = p_reservation_id AND status = 'reserved'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Reservation not found or already processed'
    );
  END IF;

  IF v_reservation.expires_at < NOW() THEN
    UPDATE credit_reservations
    SET status = 'expired', released_at = NOW()
    WHERE id = p_reservation_id;

    UPDATE profiles
    SET credits_reserved = GREATEST(0, credits_reserved - v_reservation.amount)
    WHERE user_id = v_reservation.user_id;

    RETURN jsonb_build_object(
      'success', false,
      'error', 'Reservation has expired'
    );
  END IF;

  UPDATE profiles
  SET flex_credits_remaining = flex_credits_remaining - v_reservation.amount,
      credits_reserved = GREATEST(0, credits_reserved - v_reservation.amount),
      updated_at = NOW()
  WHERE user_id = v_reservation.user_id
  RETURNING flex_credits_remaining INTO v_new_balance;

  v_merged_metadata := COALESCE(v_reservation.metadata, '{}'::jsonb)
    || COALESCE(p_metadata, '{}'::jsonb)
    || jsonb_build_object('reservation_id', p_reservation_id);

  INSERT INTO credit_transactions (
    user_id, amount, action_type, related_id, metadata, created_at
  ) VALUES (
    v_reservation.user_id, -v_reservation.amount, v_reservation.action_type,
    v_reservation.related_id, v_merged_metadata, NOW()
  )
  RETURNING id INTO v_transaction_id;

  UPDATE credit_reservations
  SET status = 'confirmed',
      confirmed_at = NOW(),
      metadata = v_merged_metadata
  WHERE id = p_reservation_id;

  RETURN jsonb_build_object(
    'success', true,
    'transaction_id', v_transaction_id,
    'new_balance', v_new_balance,
    'credits_deducted', v_reservation.amount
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
