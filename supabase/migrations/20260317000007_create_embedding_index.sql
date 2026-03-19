-- GIN indexes for keyword retrieval
CREATE INDEX idx_evidence_facts_entities ON evidence_facts USING GIN (entities);
CREATE INDEX idx_evidence_facts_tags ON evidence_facts USING GIN (tags);

-- ivfflat index for vector similarity search
-- Note: ivfflat requires some data to build properly. Use lists=1 for small datasets.
CREATE INDEX idx_evidence_facts_embedding ON evidence_facts
  USING ivfflat (embedding extensions.vector_cosine_ops) WITH (lists = 1);

-- Foreign key indexes for efficient JOINs
CREATE INDEX idx_evidence_sources_run_id ON evidence_sources (run_id);
CREATE INDEX idx_evidence_facts_run_id ON evidence_facts (run_id);
CREATE INDEX idx_developments_core_run_id ON developments_core (run_id);
CREATE INDEX idx_development_details_run_id ON development_details (run_id);
CREATE INDEX idx_qa_cache_run_id ON qa_cache (run_id);
CREATE INDEX idx_pipeline_runs_brief_id ON pipeline_runs (brief_id);
