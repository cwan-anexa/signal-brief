-- Rename pipeline_runs.status value `digest_ready` → `brief_ready`
-- to match the brief taxonomy rename. V2 pipeline code emits `brief_ready`
-- (src/lib/ai/pipelines/brief/v2/stages/brief-output.ts); the original
-- CHECK constraint from 20260317000001_create_pipeline_runs.sql still had
-- the old `digest_ready` label, causing insert/update failures.

ALTER TABLE pipeline_runs DROP CONSTRAINT pipeline_runs_status_check;

UPDATE pipeline_runs SET status = 'brief_ready' WHERE status = 'digest_ready';

ALTER TABLE pipeline_runs
  ADD CONSTRAINT pipeline_runs_status_check
  CHECK (status IN ('pending', 'evidence_ready', 'core_ready', 'brief_ready', 'error'));
