-- ============================================================================
-- RLS: Pipeline tables are server-only — service role has full access.
-- Authenticated/anon roles have no direct access; all reads/writes go through
-- the service role client in API routes.
-- ============================================================================

BEGIN;

-- Enable RLS on all pipeline tables
ALTER TABLE pipeline_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence_facts ENABLE ROW LEVEL SECURITY;
ALTER TABLE developments_core ENABLE ROW LEVEL SECURITY;
ALTER TABLE digest_outputs ENABLE ROW LEVEL SECURITY;
ALTER TABLE development_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE qa_cache ENABLE ROW LEVEL SECURITY;

-- Service role can do everything (these tables are server-only)
CREATE POLICY "service_role_all" ON pipeline_runs FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "service_role_all" ON evidence_sources FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "service_role_all" ON evidence_facts FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "service_role_all" ON developments_core FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "service_role_all" ON digest_outputs FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "service_role_all" ON development_details FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
CREATE POLICY "service_role_all" ON qa_cache FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

COMMIT;
