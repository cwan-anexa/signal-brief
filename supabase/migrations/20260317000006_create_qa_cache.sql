CREATE TABLE qa_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES pipeline_runs(id) ON DELETE CASCADE,
  scope_type TEXT NOT NULL CHECK (scope_type IN ('digest', 'development')),
  scope_id TEXT,
  question_hash TEXT NOT NULL,
  answer JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (run_id, question_hash)
);
