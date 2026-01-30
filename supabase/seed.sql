-- ============================================================================
-- SEED DATA FOR LOCAL DEVELOPMENT
-- ============================================================================
-- This file is applied after migrations when running `supabase db reset`

-- Clear existing data (safe for local development only)
TRUNCATE trackers, digests, shares CASCADE;

-- ============================================================================
-- TRACKERS
-- ============================================================================

INSERT INTO trackers (id, owner_user_id, title, description, template_type, settings, is_active, created_at, updated_at)
VALUES
  -- Tech news tracker
  (
    '11111111-1111-1111-1111-111111111111',
    NULL,  -- No auth yet
    'Tech & AI Daily',
    'Latest developments in technology and artificial intelligence',
    'daily_digest',
    jsonb_build_object(
      'topics', jsonb_build_array('Technology', 'Artificial Intelligence', 'Startups'),
      'locale', 'en-US',
      'timeframe', 'today',
      'maxStories', 10
    ),
    true,
    now() - interval '7 days',
    now() - interval '1 day'
  ),

  -- Business tracker
  (
    '22222222-2222-2222-2222-222222222222',
    NULL,
    'Markets & Economy',
    'Financial markets, economics, and business news',
    'daily_digest',
    jsonb_build_object(
      'topics', jsonb_build_array('Business', 'Finance', 'Economics'),
      'locale', 'en-US',
      'timeframe', 'today',
      'maxStories', 8
    ),
    true,
    now() - interval '5 days',
    now() - interval '2 hours'
  ),

  -- Inactive tracker (for testing filtering)
  (
    '33333333-3333-3333-3333-333333333333',
    NULL,
    'Crypto Watch (Paused)',
    'Cryptocurrency and blockchain news',
    'daily_digest',
    jsonb_build_object(
      'topics', jsonb_build_array('Cryptocurrency', 'Blockchain'),
      'locale', 'en-US',
      'timeframe', 'this-week',
      'maxStories', 5
    ),
    false,  -- Inactive
    now() - interval '30 days',
    now() - interval '15 days'
  );


-- ============================================================================
-- DIGESTS
-- ============================================================================

INSERT INTO digests (id, tracker_id, run_date, status, content, sources, token_usage, created_at, updated_at)
VALUES
  -- Recent successful digest for Tech tracker
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '11111111-1111-1111-1111-111111111111',
    CURRENT_DATE,
    'completed',
    jsonb_build_object(
      'headline', 'AI Breakthroughs and Tech Innovations Dominate Headlines',
      'summary', 'Major developments in artificial intelligence continue to reshape the tech landscape, while new startup funding rounds signal strong investor confidence.',
      'stories', jsonb_build_array(
        jsonb_build_object(
          'id', 'story-tech-001',
          'title', 'OpenAI Announces GPT-5 with Enhanced Reasoning',
          'summary', 'The latest model shows significant improvements in complex reasoning tasks and multimodal understanding.',
          'sentiment', 'positive',
          'relevance', 0.95,
          'url', 'https://example.com/gpt5-announcement'
        ),
        jsonb_build_object(
          'id', 'story-tech-002',
          'title', 'Quantum Computing Startup Raises $100M Series B',
          'summary', 'Quantum innovations attract major venture capital as practical applications emerge.',
          'sentiment', 'positive',
          'relevance', 0.87,
          'url', 'https://example.com/quantum-funding'
        ),
        jsonb_build_object(
          'id', 'story-tech-003',
          'title', 'Apple Vision Pro Sales Exceed Expectations',
          'summary', 'Early adoption rates suggest strong demand for spatial computing devices.',
          'sentiment', 'neutral',
          'relevance', 0.82,
          'url', 'https://example.com/vision-pro-sales'
        )
      )
    ),
    jsonb_build_array(
      jsonb_build_object('name', 'TechCrunch', 'url', 'https://techcrunch.com', 'fetchedAt', now()),
      jsonb_build_object('name', 'The Verge', 'url', 'https://theverge.com', 'fetchedAt', now()),
      jsonb_build_object('name', 'Hacker News', 'url', 'https://news.ycombinator.com', 'fetchedAt', now())
    ),
    12500,
    now() - interval '3 hours',
    now() - interval '3 hours'
  ),

  -- Yesterday's digest for Tech tracker
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '11111111-1111-1111-1111-111111111111',
    CURRENT_DATE - 1,
    'completed',
    jsonb_build_object(
      'headline', 'Tech Giants Face Regulatory Scrutiny',
      'summary', 'Antitrust concerns and privacy regulations dominate discussions in the tech sector.',
      'stories', jsonb_build_array(
        jsonb_build_object(
          'id', 'story-tech-004',
          'title', 'EU Proposes Stricter AI Regulations',
          'summary', 'New framework aims to balance innovation with safety and privacy concerns.',
          'sentiment', 'neutral',
          'relevance', 0.91,
          'url', 'https://example.com/eu-ai-regulations'
        )
      )
    ),
    jsonb_build_array(
      jsonb_build_object('name', 'Reuters', 'url', 'https://reuters.com', 'fetchedAt', now() - interval '1 day')
    ),
    8200,
    now() - interval '1 day' - interval '2 hours',
    now() - interval '1 day' - interval '2 hours'
  ),

  -- Today's digest for Business tracker
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '22222222-2222-2222-2222-222222222222',
    CURRENT_DATE,
    'completed',
    jsonb_build_object(
      'headline', 'Markets Rally on Strong Economic Data',
      'summary', 'Positive employment figures and corporate earnings drive investor optimism.',
      'stories', jsonb_build_array(
        jsonb_build_object(
          'id', 'story-biz-001',
          'title', 'S&P 500 Reaches New All-Time High',
          'summary', 'Broad market gains reflect confidence in economic recovery.',
          'sentiment', 'positive',
          'relevance', 0.93,
          'url', 'https://example.com/sp500-ath'
        ),
        jsonb_build_object(
          'id', 'story-biz-002',
          'title', 'Fed Signals Potential Rate Cuts',
          'summary', 'Central bank hints at monetary policy shift amid cooling inflation.',
          'sentiment', 'positive',
          'relevance', 0.88,
          'url', 'https://example.com/fed-rates'
        )
      )
    ),
    jsonb_build_array(
      jsonb_build_object('name', 'Bloomberg', 'url', 'https://bloomberg.com', 'fetchedAt', now()),
      jsonb_build_object('name', 'WSJ', 'url', 'https://wsj.com', 'fetchedAt', now())
    ),
    9800,
    now() - interval '4 hours',
    now() - interval '4 hours'
  ),

  -- Processing digest (for testing status filtering)
  (
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    '22222222-2222-2222-2222-222222222222',
    CURRENT_DATE - 2,
    'processing',
    NULL,
    NULL,
    NULL,
    now() - interval '2 days',
    now() - interval '2 days'
  ),

  -- Failed digest (for testing error handling)
  (
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    '11111111-1111-1111-1111-111111111111',
    CURRENT_DATE - 7,
    'failed',
    jsonb_build_object(
      'error', 'API rate limit exceeded',
      'retryAfter', now() + interval '1 hour'
    ),
    NULL,
    0,
    now() - interval '7 days',
    now() - interval '7 days'
  );


-- ============================================================================
-- SHARES
-- ============================================================================

INSERT INTO shares (id, digest_id, share_token, story_id, created_by, expires_at, revoked_at, created_at)
VALUES
  -- Full digest share (no expiration)
  (
    'ffffffff-ffff-ffff-ffff-ffffffffffff',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'tech-daily-2026-01-29',
    NULL,  -- Entire digest
    NULL,
    NULL,  -- Never expires
    NULL,
    now() - interval '2 hours'
  ),

  -- Individual story share
  (
    '11111111-2222-3333-4444-555555555555',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'gpt5-story-share',
    'story-tech-001',  -- Specific story
    NULL,
    NULL,
    NULL,
    now() - interval '1 hour'
  ),

  -- Expiring share
  (
    '22222222-3333-4444-5555-666666666666',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'markets-temp-share',
    NULL,
    NULL,
    now() + interval '7 days',  -- Expires in 7 days
    NULL,
    now() - interval '30 minutes'
  ),

  -- Revoked share (for testing access control)
  (
    '33333333-4444-5555-6666-777777777777',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'revoked-share-test',
    NULL,
    NULL,
    NULL,
    now() - interval '1 hour',  -- Was revoked 1 hour ago
    now() - interval '2 days'
  );


-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Display seed data summary
DO $$
BEGIN
  RAISE NOTICE '=== Seed Data Summary ===';
  RAISE NOTICE 'Trackers: % (% active)',
    (SELECT COUNT(*) FROM trackers),
    (SELECT COUNT(*) FROM trackers WHERE is_active);
  RAISE NOTICE 'Digests: % (% completed, % processing, % failed)',
    (SELECT COUNT(*) FROM digests),
    (SELECT COUNT(*) FROM digests WHERE status = 'completed'),
    (SELECT COUNT(*) FROM digests WHERE status = 'processing'),
    (SELECT COUNT(*) FROM digests WHERE status = 'failed');
  RAISE NOTICE 'Shares: % (% active, % revoked)',
    (SELECT COUNT(*) FROM shares),
    (SELECT COUNT(*) FROM shares WHERE revoked_at IS NULL),
    (SELECT COUNT(*) FROM shares WHERE revoked_at IS NOT NULL);
  RAISE NOTICE '========================';
END $$;
