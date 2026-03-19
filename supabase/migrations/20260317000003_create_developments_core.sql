CREATE TABLE developments_core (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES pipeline_runs(id) ON DELETE CASCADE,
  development_id TEXT NOT NULL,
  headline_neutral TEXT NOT NULL,
  preview_bullets TEXT[] NOT NULL DEFAULT '{}',
  evidence_fact_ids TEXT[] NOT NULL DEFAULT '{}',
  source_ids TEXT[] NOT NULL DEFAULT '{}',
  source_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
