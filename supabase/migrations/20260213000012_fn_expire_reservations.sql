-- Expire stale credit reservations (safety net for server crashes).
-- Finds all reservations past their TTL and releases them.
-- Called by pg_cron (every 2 min) once available, or manually.
-- Uses SKIP LOCKED to avoid blocking concurrent operations.
CREATE OR REPLACE FUNCTION expire_stale_credit_reservations()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_expired_count INTEGER := 0;
  v_reservation RECORD;
BEGIN
  FOR v_reservation IN
    SELECT id, user_id, amount
    FROM credit_reservations
    WHERE status = 'reserved' AND expires_at < NOW()
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE profiles
    SET credits_reserved = GREATEST(0, credits_reserved - v_reservation.amount),
        updated_at = NOW()
    WHERE user_id = v_reservation.user_id;

    UPDATE credit_reservations
    SET status = 'expired',
        released_at = NOW(),
        metadata = COALESCE(metadata, '{}'::jsonb)
          || jsonb_build_object('release_reason', 'expired_by_cron')
    WHERE id = v_reservation.id;

    v_expired_count := v_expired_count + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'expired_count', v_expired_count
  );
END;
$$;
