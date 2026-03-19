-- ============================================================================
-- Hybrid fact retrieval: vector similarity + keyword (entity/tag) overlap
-- + optional development membership boosting.
--
-- Scoring weights:
--   With development_id: 0.5 vector + 0.3 keyword + 0.2 membership
--   Without development_id: 0.7 vector + 0.3 keyword
--
-- Returns JSON array of scored fact rows, ordered by descending score.
-- RETURNS JSON (not TABLE/VOID) — required by Supabase CLI pgx driver.
-- ============================================================================

DO $do$
BEGIN
  EXECUTE $fn$
    CREATE OR REPLACE FUNCTION retrieve_relevant_facts(
      p_run_id UUID,
      p_query_embedding extensions.vector(1536),
      p_entity_filter TEXT[] DEFAULT '{}',
      p_tag_filter TEXT[] DEFAULT '{}',
      p_development_id TEXT DEFAULT NULL,
      p_limit INTEGER DEFAULT 20
    )
    RETURNS JSON
    LANGUAGE plpgsql
    AS $$
    DECLARE
      result JSON;
    BEGIN
      SELECT json_agg(scored_facts)
      INTO result
      FROM (
        SELECT
          ef.id,
          ef.fact_id,
          ef.text,
          ef.source_ids,
          ef.entities,
          ef.tags,
          ef.confidence,
          CASE
            WHEN p_development_id IS NOT NULL THEN
              0.5 * (1 - (ef.embedding <=> p_query_embedding))
              + 0.3 * (
                COALESCE(array_length(
                  ARRAY(SELECT unnest(ef.entities) INTERSECT SELECT unnest(p_entity_filter)), 1
                ), 0)
                + COALESCE(array_length(
                  ARRAY(SELECT unnest(ef.tags) INTERSECT SELECT unnest(p_tag_filter)), 1
                ), 0)
              ) / GREATEST(
                COALESCE(array_length(p_entity_filter, 1), 0) + COALESCE(array_length(p_tag_filter, 1), 0), 1
              )
              + 0.2 * CASE
                WHEN EXISTS (
                  SELECT 1 FROM developments_core dc
                  WHERE dc.run_id = p_run_id
                    AND dc.development_id = p_development_id
                    AND ef.fact_id = ANY(dc.evidence_fact_ids)
                ) THEN 1.0
                ELSE 0.0
              END
            ELSE
              0.7 * (1 - (ef.embedding <=> p_query_embedding))
              + 0.3 * (
                COALESCE(array_length(
                  ARRAY(SELECT unnest(ef.entities) INTERSECT SELECT unnest(p_entity_filter)), 1
                ), 0)
                + COALESCE(array_length(
                  ARRAY(SELECT unnest(ef.tags) INTERSECT SELECT unnest(p_tag_filter)), 1
                ), 0)
              ) / GREATEST(
                COALESCE(array_length(p_entity_filter, 1), 0) + COALESCE(array_length(p_tag_filter, 1), 0), 1
              )
          END AS score
        FROM evidence_facts ef
        WHERE ef.run_id = p_run_id
          AND ef.embedding IS NOT NULL
        ORDER BY score DESC
        LIMIT p_limit
      ) scored_facts;

      RETURN COALESCE(result, '[]'::json);
    END;
    $$;

    GRANT EXECUTE ON FUNCTION retrieve_relevant_facts TO service_role;
  $fn$;
END $do$;
