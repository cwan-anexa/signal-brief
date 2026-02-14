-- Get all digests generated for curated trackers today
SELECT 
  d.id,
  d.tracker_id,
  t.title as tracker_title,
  d.run_date,
  d.status,
  d.created_at,
  jsonb_array_length(d.content->'developments') as development_count
FROM digests d
JOIN trackers t ON d.tracker_id = t.id
WHERE t.is_curated = true
  AND d.run_date = '2026-02-14'
  AND d.status = 'completed'
ORDER BY d.created_at DESC;