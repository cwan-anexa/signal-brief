-- Allow anyone (authenticated or anonymous) to read curated trackers and their digests.
--
-- Problem: The existing RLS policy on `trackers` only matches rows where
-- owner_user_id equals the caller's JWT sub claim. Curated trackers have
-- owner_user_id = NULL, so they are invisible through the RLS-aware client.
-- The same issue cascades to `digests` whose policy joins through trackers.
--
-- Fix: Add SELECT policies for curated content on both tables.

-- 1. Curated trackers are a public catalog — anyone can browse them
CREATE POLICY "Anyone can view curated trackers"
  ON trackers FOR SELECT
  TO authenticated, anon
  USING (is_curated = true AND owner_user_id IS NULL);

-- 2. Digests for curated trackers are visible to any user
CREATE POLICY "Anyone can view digests for curated trackers"
  ON digests FOR SELECT
  TO authenticated, anon
  USING (
    tracker_id IN (
      SELECT id FROM trackers
      WHERE is_curated = true AND owner_user_id IS NULL
    )
  );
