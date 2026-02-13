-- Service role (used by SECURITY DEFINER functions) can manage all reservations.
CREATE POLICY "Service role manages reservations"
  ON credit_reservations FOR ALL
  USING (auth.role() = 'service_role');
