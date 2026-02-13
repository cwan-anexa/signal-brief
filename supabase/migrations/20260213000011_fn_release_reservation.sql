-- Release a credit reservation after a failed operation.
-- Returns reserved credits to the available pool:
-- decrements credits_reserved (does NOT touch flex_credits_remaining),
-- and marks the reservation as released with a reason.
CREATE OR REPLACE FUNCTION release_credit_reservation(
  p_reservation_id UUID,
  p_reason TEXT DEFAULT 'operation_failed'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_reservation RECORD;
  v_available INTEGER;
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

  UPDATE profiles
  SET credits_reserved = GREATEST(0, credits_reserved - v_reservation.amount),
      updated_at = NOW()
  WHERE user_id = v_reservation.user_id;

  SELECT (flex_credits_remaining - GREATEST(0, credits_reserved))
  INTO v_available
  FROM profiles
  WHERE user_id = v_reservation.user_id;

  UPDATE credit_reservations
  SET status = 'released',
      released_at = NOW(),
      metadata = COALESCE(metadata, '{}'::jsonb)
        || jsonb_build_object('release_reason', p_reason)
  WHERE id = p_reservation_id;

  RETURN jsonb_build_object(
    'success', true,
    'credits_released', v_reservation.amount,
    'credits_available', v_available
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
