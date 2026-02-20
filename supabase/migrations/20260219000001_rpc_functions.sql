-- ============================================================================
-- RPC FUNCTIONS & GRANTS
-- All functions use RETURNS JSON to avoid Supabase CLI pgx driver bug
-- with RETURNS TABLE / RETURNS INT / RETURNS VOID.
-- Each GRANT follows its function immediately to avoid the CLI grouping
-- trailing statements into a single prepared-statement batch.
-- Signatures match production DB (source of truth for types.ts).
-- ============================================================================

-- Reserve credits atomically (TOCTOU-safe)
CREATE OR REPLACE FUNCTION reserve_credits(
  p_user_id     TEXT,
  p_amount      INT,
  p_action_type TEXT,
  p_related_id  TEXT    DEFAULT NULL,
  p_metadata    JSONB   DEFAULT NULL,
  p_ttl_minutes INT     DEFAULT 5
)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_reservation_id UUID;
  v_available      INT;
BEGIN
  SELECT flex_credits_remaining - credits_reserved INTO v_available
    FROM profiles WHERE user_id = p_user_id FOR UPDATE;

  IF v_available IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Profile not found', 'credits_available', 0);
  END IF;

  IF v_available < p_amount THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Insufficient credits',
      'credits_available', v_available,
      'credits_required', p_amount
    );
  END IF;

  INSERT INTO credit_reservations (user_id, amount, action_type, related_id, metadata, expires_at)
    VALUES (p_user_id, p_amount, p_action_type, p_related_id, p_metadata,
            now() + (p_ttl_minutes || ' minutes')::INTERVAL)
    RETURNING id INTO v_reservation_id;

  UPDATE profiles SET credits_reserved = credits_reserved + p_amount WHERE user_id = p_user_id;

  RETURN json_build_object(
    'success', true,
    'reservation_id', v_reservation_id,
    'credits_reserved', p_amount,
    'credits_available', v_available - p_amount
  );
END;
$$;

GRANT EXECUTE ON FUNCTION reserve_credits TO authenticated;

-- Confirm reservation: deduct credits after successful operation
CREATE OR REPLACE FUNCTION confirm_credit_reservation(
  p_reservation_id UUID,
  p_metadata       JSONB DEFAULT NULL
)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_user_id       TEXT;
  v_amount        INT;
  v_action_type   TEXT;
  v_related_id    TEXT;
  v_merged_meta   JSONB;
  v_transaction_id UUID;
  v_new_balance   INT;
BEGIN
  SELECT user_id, amount, action_type, related_id, metadata
    INTO v_user_id, v_amount, v_action_type, v_related_id, v_merged_meta
    FROM credit_reservations
    WHERE id = p_reservation_id AND status = 'reserved'
    FOR UPDATE;

  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Reservation not found or already resolved');
  END IF;

  -- Merge metadata: reservation metadata + confirm-time metadata
  IF p_metadata IS NOT NULL THEN
    v_merged_meta := COALESCE(v_merged_meta, '{}'::jsonb) || p_metadata;
  END IF;

  UPDATE credit_reservations
    SET status = 'confirmed', confirmed_at = now()
    WHERE id = p_reservation_id;

  UPDATE profiles SET
    flex_credits_remaining = flex_credits_remaining - v_amount,
    credits_reserved       = credits_reserved - v_amount,
    updated_at             = now()
  WHERE user_id = v_user_id
  RETURNING flex_credits_remaining INTO v_new_balance;

  INSERT INTO credit_transactions (user_id, amount, action_type, related_id, metadata)
    VALUES (v_user_id, -v_amount, v_action_type, v_related_id, v_merged_meta)
    RETURNING id INTO v_transaction_id;

  RETURN json_build_object(
    'success', true,
    'transaction_id', v_transaction_id,
    'new_balance', v_new_balance,
    'credits_deducted', v_amount
  );
END;
$$;

GRANT EXECUTE ON FUNCTION confirm_credit_reservation TO authenticated;

-- Release reservation: return credits after failed operation
CREATE OR REPLACE FUNCTION release_credit_reservation(
  p_reservation_id UUID,
  p_reason         TEXT DEFAULT NULL
)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_user_id   TEXT;
  v_amount    INT;
  v_available INT;
BEGIN
  SELECT user_id, amount INTO v_user_id, v_amount
    FROM credit_reservations
    WHERE id = p_reservation_id AND status = 'reserved'
    FOR UPDATE;

  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Reservation not found or already resolved');
  END IF;

  UPDATE credit_reservations
    SET status = 'released', released_at = now(),
        metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object('release_reason', COALESCE(p_reason, 'unknown'))
    WHERE id = p_reservation_id;

  UPDATE profiles
    SET credits_reserved = credits_reserved - v_amount, updated_at = now()
    WHERE user_id = v_user_id
    RETURNING flex_credits_remaining - credits_reserved INTO v_available;

  RETURN json_build_object(
    'success', true,
    'credits_released', v_amount,
    'credits_available', v_available
  );
END;
$$;

GRANT EXECUTE ON FUNCTION release_credit_reservation TO authenticated;

-- Expire stale reservations (called by cron or on-demand)
CREATE OR REPLACE FUNCTION expire_stale_credit_reservations()
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count INT;
BEGIN
  WITH expired AS (
    UPDATE credit_reservations
      SET status = 'expired'
      WHERE status = 'reserved' AND expires_at < now()
      RETURNING user_id, amount
  )
  UPDATE profiles p
    SET credits_reserved = credits_reserved - e.total, updated_at = now()
    FROM (SELECT user_id, SUM(amount)::INT AS total FROM expired GROUP BY user_id) e
    WHERE p.user_id = e.user_id;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN json_build_object('expired_count', v_count);
END;
$$;

GRANT EXECUTE ON FUNCTION expire_stale_credit_reservations TO service_role;

