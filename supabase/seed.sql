-- ============================================================================
-- SEED DATA FOR LOCAL DEVELOPMENT
-- ============================================================================
-- This file is applied after migrations when running `supabase db reset`

-- Clear existing data (safe for local development only)
TRUNCATE briefs, brief_deliveries, shares CASCADE;

-- ============================================================================
-- BRIEFS (was: trackers)
-- ============================================================================

INSERT INTO briefs (id, owner_user_id, title, description, template_type, settings, is_active, created_at, updated_at)
VALUES
  -- Tech news brief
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

  -- Business brief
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

  -- Inactive brief (for testing filtering)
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
-- BRIEF DELIVERIES (was: digests)
-- ============================================================================

INSERT INTO brief_deliveries (id, brief_id, run_date, status, content, sources, token_usage, created_at, updated_at)
VALUES
  -- Recent successful delivery for Tech brief
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '11111111-1111-1111-1111-111111111111',
    CURRENT_DATE,
    'completed',
    jsonb_build_object(
      'headline', 'AI Breakthroughs and Tech Innovations Dominate Headlines',
      'summary', 'Major developments in artificial intelligence continue to reshape the tech landscape, while new startup funding rounds signal strong investor confidence.',
      'signals', jsonb_build_array(
        jsonb_build_object(
          'id', 'dev-tech-001',
          'title', 'OpenAI Announces GPT-5 with Enhanced Reasoning',
          'bullets', jsonb_build_array(
            'OpenAI releases GPT-5 with major improvements in reasoning',
            'New model excels at complex multimodal tasks'
          ),
          'fullSummary', jsonb_build_array(
            'The latest model shows significant improvements in complex reasoning tasks and multimodal understanding.',
            'GPT-5 represents a major leap forward in AI capabilities.'
          ),
          'whyItMatters', jsonb_build_array(
            'Advances AI capabilities for enterprise applications',
            'Sets new benchmark for language model performance'
          ),
          'sources', jsonb_build_array(
            jsonb_build_object(
              'url', 'https://example.com/gpt5-announcement',
              'title', 'OpenAI Announces GPT-5',
              'publisher', 'TechCrunch'
            )
          ),
          'sourceCount', 1
        ),
        jsonb_build_object(
          'id', 'dev-tech-002',
          'title', 'Quantum Computing Startup Raises $100M Series B',
          'bullets', jsonb_build_array(
            'Quantum startup secures $100M in Series B funding',
            'Practical applications emerging in multiple industries'
          ),
          'fullSummary', jsonb_build_array(
            'Quantum innovations attract major venture capital as practical applications emerge.',
            'The funding round signals growing investor confidence in quantum computing.'
          ),
          'whyItMatters', jsonb_build_array(
            'Demonstrates growing commercial viability of quantum tech',
            'Could accelerate practical quantum computing adoption'
          ),
          'sources', jsonb_build_array(
            jsonb_build_object(
              'url', 'https://example.com/quantum-funding',
              'title', 'Quantum Startup Raises $100M',
              'publisher', 'The Verge'
            )
          ),
          'sourceCount', 1
        ),
        jsonb_build_object(
          'id', 'dev-tech-003',
          'title', 'Apple Vision Pro Sales Exceed Expectations',
          'bullets', jsonb_build_array(
            'Vision Pro early sales surpass analyst predictions',
            'Strong demand for spatial computing devices'
          ),
          'fullSummary', jsonb_build_array(
            'Early adoption rates suggest strong demand for spatial computing devices.',
            'Apple Vision Pro is gaining traction faster than expected.'
          ),
          'whyItMatters', jsonb_build_array(
            'Validates spatial computing as viable consumer market',
            'May accelerate AR/VR industry development'
          ),
          'sources', jsonb_build_array(
            jsonb_build_object(
              'url', 'https://example.com/vision-pro-sales',
              'title', 'Vision Pro Exceeds Expectations',
              'publisher', 'Hacker News'
            )
          ),
          'sourceCount', 1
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

  -- Yesterday's delivery for Tech brief
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '11111111-1111-1111-1111-111111111111',
    CURRENT_DATE - 1,
    'completed',
    jsonb_build_object(
      'headline', 'Tech Giants Face Regulatory Scrutiny',
      'summary', 'Antitrust concerns and privacy regulations dominate discussions in the tech sector.',
      'signals', jsonb_build_array(
        jsonb_build_object(
          'id', 'dev-tech-004',
          'title', 'EU Proposes Stricter AI Regulations',
          'bullets', jsonb_build_array(
            'EU introduces comprehensive AI regulatory framework',
            'Balances innovation with safety and privacy'
          ),
          'fullSummary', jsonb_build_array(
            'New framework aims to balance innovation with safety and privacy concerns.',
            'The regulations target high-risk AI applications.'
          ),
          'whyItMatters', jsonb_build_array(
            'Sets global precedent for AI governance',
            'May impact AI development strategies worldwide'
          ),
          'sources', jsonb_build_array(
            jsonb_build_object(
              'url', 'https://example.com/eu-ai-regulations',
              'title', 'EU AI Regulations Announced',
              'publisher', 'Reuters'
            )
          ),
          'sourceCount', 1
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

  -- Today's delivery for Business brief
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '22222222-2222-2222-2222-222222222222',
    CURRENT_DATE,
    'completed',
    jsonb_build_object(
      'headline', 'Markets Rally on Strong Economic Data',
      'summary', 'Positive employment figures and corporate earnings drive investor optimism.',
      'signals', jsonb_build_array(
        jsonb_build_object(
          'id', 'dev-biz-001',
          'title', 'S&P 500 Reaches New All-Time High',
          'bullets', jsonb_build_array(
            'S&P 500 hits record high on strong earnings',
            'Broad market gains signal economic confidence'
          ),
          'fullSummary', jsonb_build_array(
            'Broad market gains reflect confidence in economic recovery.',
            'The rally is driven by strong corporate earnings and positive economic indicators.'
          ),
          'whyItMatters', jsonb_build_array(
            'Signals robust economic recovery momentum',
            'Boosts investor confidence in equity markets'
          ),
          'sources', jsonb_build_array(
            jsonb_build_object(
              'url', 'https://example.com/sp500-ath',
              'title', 'S&P 500 Record High',
              'publisher', 'Bloomberg'
            )
          ),
          'sourceCount', 1
        ),
        jsonb_build_object(
          'id', 'dev-biz-002',
          'title', 'Fed Signals Potential Rate Cuts',
          'bullets', jsonb_build_array(
            'Federal Reserve hints at upcoming rate cuts',
            'Monetary policy shift driven by cooling inflation'
          ),
          'fullSummary', jsonb_build_array(
            'Central bank hints at monetary policy shift amid cooling inflation.',
            'Fed officials suggest rates may be adjusted in coming months.'
          ),
          'whyItMatters', jsonb_build_array(
            'Could stimulate economic growth and borrowing',
            'May impact investment strategies across asset classes'
          ),
          'sources', jsonb_build_array(
            jsonb_build_object(
              'url', 'https://example.com/fed-rates',
              'title', 'Fed Rate Cut Signals',
              'publisher', 'WSJ'
            )
          ),
          'sourceCount', 1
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

  -- Processing delivery (for testing status filtering)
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

  -- Failed delivery (for testing error handling)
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

INSERT INTO shares (id, brief_delivery_id, share_token, signal_id, created_by, expires_at, revoked_at, created_at)
VALUES
  -- Full brief delivery share (no expiration)
  (
    'ffffffff-ffff-ffff-ffff-ffffffffffff',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'tech-daily-2026-01-29',
    NULL,  -- Entire delivery
    NULL,
    NULL,  -- Never expires
    NULL,
    now() - interval '2 hours'
  ),

  -- Individual signal share
  (
    '11111111-2222-3333-4444-555555555555',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'gpt5-signal-share',
    'dev-tech-001',  -- Specific signal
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

DO $$
BEGIN
  RAISE NOTICE '=== Seed Data Summary ===';
  RAISE NOTICE 'Briefs: % (% active)',
    (SELECT COUNT(*) FROM briefs),
    (SELECT COUNT(*) FROM briefs WHERE is_active);
  RAISE NOTICE 'Brief Deliveries: % (% completed, % processing, % failed)',
    (SELECT COUNT(*) FROM brief_deliveries),
    (SELECT COUNT(*) FROM brief_deliveries WHERE status = 'completed'),
    (SELECT COUNT(*) FROM brief_deliveries WHERE status = 'processing'),
    (SELECT COUNT(*) FROM brief_deliveries WHERE status = 'failed');
  RAISE NOTICE 'Shares: % (% active, % revoked)',
    (SELECT COUNT(*) FROM shares),
    (SELECT COUNT(*) FROM shares WHERE revoked_at IS NULL),
    (SELECT COUNT(*) FROM shares WHERE revoked_at IS NOT NULL);
  RAISE NOTICE '========================';
END $$;
