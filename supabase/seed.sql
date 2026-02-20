-- ============================================================================
-- SEED DATA (runs after migrations on every `supabase db reset`)
-- Rule: migrations = schema only. This file = all data.
-- ============================================================================

-- ============================================================================
-- SCHEMA SUPPLEMENT
-- atomic_deduct_credits_for_digest cannot be applied via the Supabase CLI's
-- pgx prepared-statement runner (CLI bug with PL/pgSQL). Wrapping in DO+EXECUTE
-- makes pgx see a single statement.
-- ============================================================================

DO $do$
BEGIN
  EXECUTE $fn$
    CREATE OR REPLACE FUNCTION atomic_deduct_credits_for_digest(
      p_user_id          TEXT,
      p_credits_required INT,
      p_action_type      TEXT,
      p_tracker_id       TEXT,
      p_metadata         JSONB DEFAULT NULL
    )
    RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
    DECLARE
      v_new_balance    INT;
      v_current        INT;
      v_transaction_id UUID;
    BEGIN
      SELECT flex_credits_remaining INTO v_current
        FROM profiles WHERE user_id = p_user_id;

      UPDATE profiles
        SET flex_credits_remaining = flex_credits_remaining - p_credits_required,
            updated_at = now()
        WHERE user_id = p_user_id
          AND flex_credits_remaining >= p_credits_required;

      IF NOT FOUND THEN
        RETURN json_build_object(
          'success', false,
          'error', 'Insufficient credits or user not found',
          'credits_available', COALESCE(v_current, 0)
        );
      END IF;

      SELECT flex_credits_remaining INTO v_new_balance
        FROM profiles WHERE user_id = p_user_id;

      INSERT INTO credit_transactions (user_id, amount, action_type, related_id, metadata)
        VALUES (p_user_id, -p_credits_required, p_action_type, p_tracker_id, p_metadata)
        RETURNING id INTO v_transaction_id;

      RETURN json_build_object(
        'success', true,
        'transaction_id', v_transaction_id,
        'new_balance', v_new_balance,
        'credits_deducted', p_credits_required
      );
    END;
    $$
  $fn$;

  EXECUTE 'GRANT EXECUTE ON FUNCTION atomic_deduct_credits_for_digest TO authenticated';
END
$do$;

-- ============================================================================
-- DATA
-- ============================================================================

TRUNCATE trackers, digests, shares CASCADE;

-- ============================================================================
-- CURATED TRACKERS  (system-owned, owner_user_id = NULL)
-- These are the public template library available to all users.
-- ============================================================================

INSERT INTO trackers (owner_user_id, title, description, template_type, settings, is_curated, generation_cadence, is_featured, template_category, template_outcome)
VALUES
  -- Featured (shown prominently on Explore page)
  (NULL, 'AI & Machine Learning',       'Track breakthroughs in artificial intelligence and machine learning research',    'daily_digest', '{"topics":["artificial intelligence","machine learning","AI breakthroughs","neural networks"],"locale":"en-US","timeframe":"7d"}', true, 'weekly', true,  'Technology',           'Stay current on AI breakthroughs and research developments'),
  (NULL, 'Climate Tech & Clean Energy', 'Monitor innovations in climate technology and clean energy',                      'daily_digest', '{"topics":["climate technology","clean energy","sustainability","renewable energy"],"locale":"en-US","timeframe":"7d"}',       true, 'weekly', true,  'Climate',              'Track clean energy innovations and climate policy changes'),
  (NULL, 'SaaS Market Trends',          'Stay informed on B2B software and SaaS industry trends',                         'daily_digest', '{"topics":["SaaS market","B2B software","enterprise software","cloud computing"],"locale":"en-US","timeframe":"7d"}',           true, 'weekly', true,  'Market Intelligence',  'Monitor SaaS industry trends and market movements'),
  (NULL, 'Competitor Pricing Changes',  'Track competitor pricing updates and promotional strategies',                     'daily_digest', '{"topics":["competitor pricing","pricing announcements","discount strategies","SaaS pricing"],"locale":"en-US","timeframe":"7d"}',true, 'weekly', true,  'Competitive Intel',    'Stay ahead of competitor pricing moves and promotions'),

  -- Technology
  (NULL, 'Tech Layoffs & Hiring',       'Monitor employment trends in the tech industry',                                  'daily_digest', '{"topics":["tech layoffs","hiring freezes","tech recruiting","job market"],"locale":"en-US","timeframe":"7d"}',                 true, 'weekly', false, 'Job Market',           'Track tech industry employment and hiring trends'),
  (NULL, 'Security Advisories',         'Stay informed on critical security vulnerabilities and patches',                  'daily_digest', '{"topics":["security vulnerabilities","CVE","security patches","cybersecurity"],"locale":"en-US","timeframe":"7d"}',            true, 'weekly', false, 'Security',             'Monitor critical security issues and advisories'),
  (NULL, 'EU Tech Regulation',          'Track regulatory developments in European tech policy',                           'daily_digest', '{"topics":["EU tech regulation","GDPR","Digital Markets Act","EU digital policy"],"locale":"en-GB","timeframe":"7d"}',          true, 'weekly', false, 'Regulation Watch',     'Stay current on EU technology regulation and policy'),

  -- Market Signals
  (NULL, 'Startup Funding Rounds',      'Track venture capital activity and startup investments',                          'daily_digest', '{"topics":["startup funding","venture capital","Series A","seed funding"],"locale":"en-US","timeframe":"7d"}',                   true, 'weekly', false, 'Market Signals',       'Monitor startup investment activity and funding trends'),
  (NULL, 'M&A Activity in Tech',        'Monitor mergers and acquisitions in the technology sector',                       'daily_digest', '{"topics":["tech acquisitions","mergers and acquisitions","M&A tech","corporate deals"],"locale":"en-US","timeframe":"7d"}',     true, 'weekly', false, 'Market Signals',       'Track M&A activity and consolidation trends in tech'),

  -- Regulation Watch
  (NULL, 'BC Housing Policy',           'Track housing policy updates in British Columbia',                                'daily_digest', '{"topics":["BC housing policy","Vancouver real estate","zoning changes","housing affordability"],"locale":"en-CA","timeframe":"7d"}',true,'weekly',false, 'Regulation Watch',    'Stay informed on BC housing policy and regulation changes'),
  (NULL, 'FDA Drug Approvals',          'Monitor new drug approvals and clinical trial results',                           'daily_digest', '{"topics":["FDA approvals","drug development","clinical trials","pharmaceutical"],"locale":"en-US","timeframe":"7d"}',            true, 'weekly', false, 'Healthcare',           'Track FDA approvals and pharmaceutical developments'),
  (NULL, 'Crypto Regulation',           'Track regulatory developments in cryptocurrency markets',                         'daily_digest', '{"topics":["crypto regulation","SEC cryptocurrency","digital assets policy","blockchain regulation"],"locale":"en-US","timeframe":"7d"}',true,'weekly',false,'Regulation Watch',  'Monitor cryptocurrency and digital asset regulation'),

  -- Operations
  (NULL, 'Supply Chain Disruptions',    'Track global supply chain issues and logistics updates',                          'daily_digest', '{"topics":["supply chain disruptions","logistics","shipping delays","port congestion"],"locale":"en-US","timeframe":"7d"}',       true, 'weekly', false, 'Operations',           'Stay ahead of supply chain issues affecting your business'),
  (NULL, 'Remote Work Trends',          'Track policies and trends in remote and hybrid work',                             'daily_digest', '{"topics":["remote work","hybrid work","work from home policy","return to office"],"locale":"en-US","timeframe":"7d"}',           true, 'weekly', false, 'Workplace',            'Monitor remote work policies and workplace trends'),
  (NULL, 'Product Recalls & Safety',    'Monitor consumer product recalls and safety alerts',                              'daily_digest', '{"topics":["product recalls","safety alerts","consumer protection","FDA recalls"],"locale":"en-US","timeframe":"7d"}',            true, 'weekly', false, 'Consumer',             'Stay informed on product recalls and safety issues'),

  -- Business Intelligence
  (NULL, 'Market Share Shifts',         'Track competitive market share changes across industries',                        'daily_digest', '{"topics":["market share analysis","competitive positioning","industry market leaders","market dynamics"],"locale":"en-US","timeframe":"7d"}', true,'weekly',false,'Business Intelligence','Monitor competitive positioning and market share trends'),
  (NULL, 'Corporate Earnings Reports',  'Stay informed on quarterly earnings and financial results',                       'daily_digest', '{"topics":["earnings reports","quarterly results","financial performance","corporate guidance"],"locale":"en-US","timeframe":"7d"}', true,'weekly',false,'Business Intelligence','Track corporate financial performance and earnings trends'),
  (NULL, 'Customer Experience Trends',  'Monitor innovations in CX, service design, and customer success',                'daily_digest', '{"topics":["customer experience","CX innovation","customer success","service design"],"locale":"en-US","timeframe":"7d"}',          true, 'weekly', false, 'Business Intelligence','Stay ahead of customer experience and service trends'),
  (NULL, 'Business Model Innovation',   'Track new business models and monetization strategies',                           'daily_digest', '{"topics":["business model innovation","subscription economy","platform business","monetization strategies"],"locale":"en-US","timeframe":"7d"}',true,'weekly',false,'Business Intelligence','Discover emerging business models and revenue strategies'),
  (NULL, 'Enterprise Software Adoption','Monitor enterprise technology adoption and digital transformation',               'daily_digest', '{"topics":["enterprise software","digital transformation","enterprise adoption","IT spending"],"locale":"en-US","timeframe":"7d"}', true,'weekly',false,'Business Intelligence','Track enterprise technology trends and adoption patterns'),

  -- Finance & Economics
  (NULL, 'Central Bank Policy',         'Track Federal Reserve and global central bank decisions',                         'daily_digest', '{"topics":["Federal Reserve","central bank policy","interest rates","monetary policy"],"locale":"en-US","timeframe":"7d"}',        true, 'weekly', false, 'Finance & Economics',  'Monitor central bank decisions and monetary policy changes'),
  (NULL, 'IPO Pipeline',                'Track companies preparing for public listings and IPO activity',                  'daily_digest', '{"topics":["IPO filings","S-1 filings","public offerings","IPO market"],"locale":"en-US","timeframe":"7d"}',                       true, 'weekly', false, 'Finance & Economics',  'Stay informed on upcoming IPOs and public market activity'),
  (NULL, 'Banking & Fintech',           'Monitor innovations in banking, payments, and financial services',                'daily_digest', '{"topics":["fintech innovation","digital banking","payment systems","embedded finance"],"locale":"en-US","timeframe":"7d"}',        true, 'weekly', false, 'Finance & Economics',  'Track fintech trends and banking industry transformation'),
  (NULL, 'Economic Indicators',         'Track key economic data releases and forecasts',                                  'daily_digest', '{"topics":["GDP reports","unemployment data","inflation reports","economic indicators"],"locale":"en-US","timeframe":"7d"}',        true, 'weekly', false, 'Finance & Economics',  'Monitor critical economic data and forecasts'),
  (NULL, 'Commodity Markets',           'Track price movements in oil, metals, and agricultural commodities',              'daily_digest', '{"topics":["commodity prices","oil markets","precious metals","agricultural commodities"],"locale":"en-US","timeframe":"7d"}',       true, 'weekly', false, 'Finance & Economics',  'Stay informed on commodity market trends and price shifts'),

  -- Legal & Compliance
  (NULL, 'Privacy Law Updates',         'Track data privacy legislation and regulatory changes',                           'daily_digest', '{"topics":["data privacy laws","GDPR updates","CCPA","privacy regulation"],"locale":"en-US","timeframe":"7d"}',                    true, 'weekly', false, 'Legal & Compliance',   'Monitor data privacy regulation and compliance requirements'),
  (NULL, 'Labor Law Changes',           'Stay informed on employment law and workplace regulation updates',                 'daily_digest', '{"topics":["labor law","employment regulation","workplace compliance","HR legislation"],"locale":"en-US","timeframe":"7d"}',         true, 'weekly', false, 'Legal & Compliance',   'Track employment law changes affecting your workforce'),
  (NULL, 'Antitrust & Competition',     'Monitor antitrust cases and competition policy developments',                     'daily_digest', '{"topics":["antitrust cases","competition law","regulatory enforcement","monopoly investigations"],"locale":"en-US","timeframe":"7d"}',true,'weekly',false,'Legal & Compliance',  'Stay current on antitrust enforcement and competition policy'),
  (NULL, 'Patent Filings & IP',         'Track significant patent filings and intellectual property developments',          'daily_digest', '{"topics":["patent filings","intellectual property","IP litigation","patent disputes"],"locale":"en-US","timeframe":"7d"}',          true, 'weekly', false, 'Legal & Compliance',   'Monitor patent activity and IP developments in your industry'),

  -- E-commerce & Retail
  (NULL, 'Retail Technology',           'Track innovations in retail tech, POS systems, and store automation',             'daily_digest', '{"topics":["retail technology","store automation","POS systems","retail innovation"],"locale":"en-US","timeframe":"7d"}',            true, 'weekly', false, 'E-commerce & Retail',  'Stay ahead of retail technology and automation trends'),
  (NULL, 'D2C Brand Strategies',        'Monitor direct-to-consumer brand launches and strategies',                        'daily_digest', '{"topics":["direct to consumer","D2C brands","brand launches","D2C strategy"],"locale":"en-US","timeframe":"7d"}',                  true, 'weekly', false, 'E-commerce & Retail',  'Track D2C brand innovations and go-to-market strategies'),
  (NULL, 'Omnichannel Retail',          'Track trends in unified commerce and omnichannel experiences',                    'daily_digest', '{"topics":["omnichannel retail","unified commerce","BOPIS","retail integration"],"locale":"en-US","timeframe":"7d"}',                true, 'weekly', false, 'E-commerce & Retail',  'Monitor omnichannel retail strategies and innovations'),
  (NULL, 'Amazon Marketplace',          'Track Amazon seller policies, features, and marketplace changes',                 'daily_digest', '{"topics":["Amazon seller","marketplace changes","Amazon policies","FBA updates"],"locale":"en-US","timeframe":"7d"}',               true, 'weekly', false, 'E-commerce & Retail',  'Stay informed on Amazon marketplace and seller updates'),

  -- Healthcare & Biotech
  (NULL, 'Digital Health Innovation',   'Monitor telemedicine, health apps, and digital therapeutics',                     'daily_digest', '{"topics":["digital health","telemedicine","health technology","digital therapeutics"],"locale":"en-US","timeframe":"7d"}',           true, 'weekly', false, 'Healthcare & Biotech', 'Track digital health innovations and telehealth trends'),
  (NULL, 'Gene Therapy & CRISPR',       'Track breakthroughs in gene editing and gene therapy research',                   'daily_digest', '{"topics":["gene therapy","CRISPR","gene editing","genetic medicine"],"locale":"en-US","timeframe":"7d"}',                           true, 'weekly', false, 'Healthcare & Biotech', 'Monitor gene therapy research and CRISPR developments'),
  (NULL, 'Hospital Systems & Care',     'Monitor trends in hospital operations and care delivery models',                  'daily_digest', '{"topics":["hospital systems","healthcare delivery","value-based care","hospital management"],"locale":"en-US","timeframe":"7d"}',   true, 'weekly', false, 'Healthcare & Biotech', 'Track healthcare delivery innovation and hospital trends'),
  (NULL, 'Medical Device Innovation',   'Track new medical device approvals and healthcare technology',                    'daily_digest', '{"topics":["medical devices","FDA device approvals","health technology","medical equipment"],"locale":"en-US","timeframe":"7d"}',      true, 'weekly', false, 'Healthcare & Biotech', 'Monitor medical device innovation and regulatory approvals'),

  -- Education & Skills
  (NULL, 'EdTech Innovation',           'Track educational technology trends and online learning platforms',                'daily_digest', '{"topics":["edtech","online learning","educational technology","e-learning platforms"],"locale":"en-US","timeframe":"7d"}',           true, 'weekly', false, 'Education & Skills',   'Stay current on educational technology and learning innovation'),
  (NULL, 'Skills Gap & Training',       'Monitor workforce skills trends and corporate training initiatives',               'daily_digest', '{"topics":["skills gap","workforce training","upskilling","corporate learning"],"locale":"en-US","timeframe":"7d"}',                  true, 'weekly', false, 'Education & Skills',   'Track workforce development and corporate training trends'),
  (NULL, 'Higher Education Trends',     'Monitor changes in universities, enrollment, and degree programs',                 'daily_digest', '{"topics":["higher education","university trends","college enrollment","degree programs"],"locale":"en-US","timeframe":"7d"}',         true, 'weekly', false, 'Education & Skills',   'Stay informed on higher education industry changes'),

  -- Real Estate
  (NULL, 'Commercial Real Estate',      'Track office, retail, and industrial property market trends',                     'daily_digest', '{"topics":["commercial real estate","office space","retail property","industrial real estate"],"locale":"en-US","timeframe":"7d"}',   true, 'weekly', false, 'Real Estate',          'Monitor commercial property markets and CRE trends'),
  (NULL, 'PropTech Innovation',         'Track property technology and real estate innovation',                             'daily_digest', '{"topics":["proptech","real estate technology","property management software","smart buildings"],"locale":"en-US","timeframe":"7d"}',  true, 'weekly', false, 'Real Estate',          'Stay ahead of property technology and real estate innovation'),
  (NULL, 'UK Property Market',          'Monitor UK housing market trends and property policy',                             'daily_digest', '{"topics":["UK property market","UK housing","property prices UK","UK mortgage rates"],"locale":"en-GB","timeframe":"7d"}',            true, 'weekly', false, 'Real Estate',          'Track UK residential and commercial property trends'),

  -- Energy & Utilities
  (NULL, 'Grid Modernization',          'Track smart grid technology and electricity infrastructure updates',               'daily_digest', '{"topics":["smart grid","grid modernization","electricity infrastructure","power grid"],"locale":"en-US","timeframe":"7d"}',           true, 'weekly', false, 'Energy & Utilities',   'Monitor power grid innovation and infrastructure upgrades'),
  (NULL, 'Battery & Energy Storage',    'Track battery technology and energy storage developments',                        'daily_digest', '{"topics":["battery technology","energy storage","lithium batteries","grid storage"],"locale":"en-US","timeframe":"7d"}',              true, 'weekly', false, 'Energy & Utilities',   'Stay current on battery innovation and energy storage'),
  (NULL, 'Oil & Gas Markets',           'Monitor petroleum industry trends and energy policy',                              'daily_digest', '{"topics":["oil and gas","petroleum industry","energy policy","fossil fuels"],"locale":"en-US","timeframe":"7d"}',                     true, 'weekly', false, 'Energy & Utilities',   'Track oil and gas market dynamics and energy policy'),

  -- Transportation & Logistics
  (NULL, 'Electric Vehicles',           'Track EV market trends, charging infrastructure, and auto innovation',            'daily_digest', '{"topics":["electric vehicles","EV market","charging infrastructure","automotive innovation"],"locale":"en-US","timeframe":"7d"}',      true, 'weekly', false, 'Transportation & Logistics','Monitor electric vehicle adoption and automotive innovation'),
  (NULL, 'Autonomous Vehicles',         'Track self-driving technology and autonomous vehicle developments',               'daily_digest', '{"topics":["autonomous vehicles","self-driving cars","AV technology","autonomous trucking"],"locale":"en-US","timeframe":"7d"}',        true, 'weekly', false, 'Transportation & Logistics','Stay informed on autonomous vehicle technology and regulation'),

  -- Food & Agriculture
  (NULL, 'AgTech & Precision Farming',  'Track agricultural technology and precision farming innovations',                 'daily_digest', '{"topics":["agtech","precision agriculture","farming technology","agricultural innovation"],"locale":"en-US","timeframe":"7d"}',         true, 'weekly', false, 'Food & Agriculture',   'Monitor agricultural technology and farming innovation'),
  (NULL, 'Alternative Proteins',        'Track plant-based foods, lab-grown meat, and protein innovation',                 'daily_digest', '{"topics":["alternative proteins","plant-based food","cultivated meat","food technology"],"locale":"en-US","timeframe":"7d"}',           true, 'weekly', false, 'Food & Agriculture',   'Stay current on alternative protein and food tech innovation');


-- ============================================================================
-- DEV FIXTURES  (sample user trackers, digests, shares for local testing)
-- ============================================================================

INSERT INTO trackers (id, owner_user_id, title, description, template_type, settings, is_active, created_at, updated_at)
VALUES
  ('11111111-1111-1111-1111-111111111111', NULL, 'Tech & AI Daily',       'Latest developments in technology and artificial intelligence', 'daily_digest',
    '{"topics":["Technology","Artificial Intelligence","Startups"],"locale":"en-US","timeframe":"today","maxStories":10}', true,  now() - INTERVAL '7 days', now() - INTERVAL '1 day'),
  ('22222222-2222-2222-2222-222222222222', NULL, 'Markets & Economy',     'Financial markets, economics, and business news',                'daily_digest',
    '{"topics":["Business","Finance","Economics"],"locale":"en-US","timeframe":"today","maxStories":8}',                   true,  now() - INTERVAL '5 days', now() - INTERVAL '2 hours'),
  ('33333333-3333-3333-3333-333333333333', NULL, 'Crypto Watch (Paused)', 'Cryptocurrency and blockchain news',                            'daily_digest',
    '{"topics":["Cryptocurrency","Blockchain"],"locale":"en-US","timeframe":"this-week","maxStories":5}',                  false, now() - INTERVAL '30 days', now() - INTERVAL '15 days');

INSERT INTO digests (id, tracker_id, run_date, status, content, sources, token_usage, created_at, updated_at)
VALUES
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '11111111-1111-1111-1111-111111111111',
    CURRENT_DATE, 'completed',
    '{"headline":"AI Breakthroughs and Tech Innovations Dominate Headlines","summary":"Major developments in artificial intelligence continue to reshape the tech landscape.","developments":[{"id":"dev-tech-001","title":"OpenAI Announces GPT-5 with Enhanced Reasoning","bullets":["OpenAI releases GPT-5 with major improvements in reasoning","New model excels at complex multimodal tasks"],"sourceCount":1}]}',
    '[{"name":"TechCrunch","url":"https://techcrunch.com"}]',
    12500, now() - INTERVAL '3 hours', now() - INTERVAL '3 hours'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '11111111-1111-1111-1111-111111111111',
    CURRENT_DATE - 1, 'completed',
    '{"headline":"Tech Giants Face Regulatory Scrutiny","summary":"Antitrust concerns and privacy regulations dominate discussions.","developments":[{"id":"dev-tech-004","title":"EU Proposes Stricter AI Regulations","bullets":["EU introduces comprehensive AI regulatory framework"],"sourceCount":1}]}',
    '[{"name":"Reuters","url":"https://reuters.com"}]',
    8200,  now() - INTERVAL '1 day 2 hours', now() - INTERVAL '1 day 2 hours'
  ),
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    '22222222-2222-2222-2222-222222222222',
    CURRENT_DATE, 'completed',
    '{"headline":"Markets Rally on Strong Economic Data","summary":"Positive employment figures and corporate earnings drive investor optimism.","developments":[{"id":"dev-biz-001","title":"S&P 500 Reaches New All-Time High","bullets":["S&P 500 hits record high on strong earnings"],"sourceCount":1}]}',
    '[{"name":"Bloomberg","url":"https://bloomberg.com"}]',
    9800,  now() - INTERVAL '4 hours', now() - INTERVAL '4 hours'
  ),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '22222222-2222-2222-2222-222222222222', CURRENT_DATE - 2, 'processing', NULL, NULL, NULL, now() - INTERVAL '2 days', now() - INTERVAL '2 days'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '11111111-1111-1111-1111-111111111111', CURRENT_DATE - 7, 'failed',     '{"error":"API rate limit exceeded"}', NULL, 0, now() - INTERVAL '7 days', now() - INTERVAL '7 days');

INSERT INTO shares (id, digest_id, share_token, development_id, created_by, expires_at, revoked_at, created_at)
VALUES
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'tech-daily-2026-01-29',  NULL,          NULL, NULL,                       NULL,                       now() - INTERVAL '2 hours'),
  ('11111111-2222-3333-4444-555555555555', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'gpt5-development-share', 'dev-tech-001',NULL, NULL,                       NULL,                       now() - INTERVAL '1 hour'),
  ('22222222-3333-4444-5555-666666666666', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'markets-temp-share',     NULL,          NULL, now() + INTERVAL '7 days',  NULL,                       now() - INTERVAL '30 minutes'),
  ('33333333-4444-5555-6666-777777777777', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'revoked-share-test',     NULL,          NULL, NULL,                       now() - INTERVAL '1 hour',  now() - INTERVAL '2 days');

-- ============================================================================
-- SUMMARY
-- ============================================================================
DO $$
BEGIN
  RAISE NOTICE '=== Seed Data Summary ===';
  RAISE NOTICE 'Curated trackers: % (% featured)', (SELECT COUNT(*) FROM trackers WHERE is_curated), (SELECT COUNT(*) FROM trackers WHERE is_featured);
  RAISE NOTICE 'Dev trackers: %',  (SELECT COUNT(*) FROM trackers WHERE NOT is_curated);
  RAISE NOTICE 'Digests: % (% completed, % processing, % failed)', (SELECT COUNT(*) FROM digests), (SELECT COUNT(*) FROM digests WHERE status='completed'), (SELECT COUNT(*) FROM digests WHERE status='processing'), (SELECT COUNT(*) FROM digests WHERE status='failed');
  RAISE NOTICE 'Shares: % (% active, % revoked)', (SELECT COUNT(*) FROM shares), (SELECT COUNT(*) FROM shares WHERE revoked_at IS NULL), (SELECT COUNT(*) FROM shares WHERE revoked_at IS NOT NULL);
  RAISE NOTICE '========================';
END $$;
