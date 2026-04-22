-- Drop v1 pipeline legacy fields (2026-04-21)
--
-- Removes:
--   1. developments_core.preview_bullets column — no longer written by B1 stage
--      (preview bullets were a v1 concept; v2 uses fullSummary/whyItMatters
--      from the B2 stage instead).
--   2. signals[].bullets key from brief_deliveries.content JSONB — SignalSchema
--      in src/contracts/digest.ts no longer declares bullets and is strict, so
--      old content would fail validation without this strip.
--
-- Safe because:
--   - v1 pipeline is fully removed in this commit; nothing reads/writes these.
--   - content JSONB is idempotent — running this twice is a no-op.

-- 1. Drop the preview_bullets column from developments_core
ALTER TABLE developments_core DROP COLUMN IF EXISTS preview_bullets;

-- 2. Strip bullets key from each signal in brief_deliveries.content
-- Uses jsonb_agg + jsonb - operator to remove "bullets" from each signal object.
-- Only touches rows where content->'signals' exists and at least one signal has bullets.
UPDATE brief_deliveries
SET content = jsonb_set(
  content,
  '{signals}',
  (
    SELECT jsonb_agg(signal - 'bullets')
    FROM jsonb_array_elements(content->'signals') AS signal
  )
)
WHERE content ? 'signals'
  AND jsonb_typeof(content->'signals') = 'array'
  AND EXISTS (
    SELECT 1
    FROM jsonb_array_elements(content->'signals') AS signal
    WHERE signal ? 'bullets'
  );
