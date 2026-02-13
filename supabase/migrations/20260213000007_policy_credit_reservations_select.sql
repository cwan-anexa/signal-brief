CREATE POLICY "Users can view own reservations"
  ON credit_reservations FOR SELECT
  USING (auth.uid() = user_id);
