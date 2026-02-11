-- Seed Curated Trackers
-- System-owned trackers available to all users for browsing and cloning

insert into trackers (
  owner_user_id,
  title,
  description,
  template_type,
  settings,
  is_curated,
  generation_cadence,
  is_featured,
  template_category,
  template_outcome
) values
  -- Featured Trackers (shown prominently)
  (
    null,
    'AI & Machine Learning',
    'Track breakthroughs in artificial intelligence and machine learning research',
    'daily_digest',
    '{"topics": ["artificial intelligence", "machine learning", "AI breakthroughs", "neural networks"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    true,
    'Technology',
    'Stay current on AI breakthroughs and research developments'
  ),
  (
    null,
    'Climate Tech & Clean Energy',
    'Monitor innovations in climate technology and clean energy',
    'daily_digest',
    '{"topics": ["climate technology", "clean energy", "sustainability", "renewable energy"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    true,
    'Climate',
    'Track clean energy innovations and climate policy changes'
  ),
  (
    null,
    'SaaS Market Trends',
    'Stay informed on B2B software and SaaS industry trends',
    'daily_digest',
    '{"topics": ["SaaS market", "B2B software", "enterprise software", "cloud computing"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    true,
    'Market Intelligence',
    'Monitor SaaS industry trends and market movements'
  ),
  (
    null,
    'Competitor Pricing Changes',
    'Track competitor pricing updates and promotional strategies',
    'daily_digest',
    '{"topics": ["competitor pricing", "pricing announcements", "discount strategies", "SaaS pricing"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    true,
    'Competitive Intel',
    'Stay ahead of competitor pricing moves and promotions'
  ),

  -- Additional Curated Trackers
  (
    null,
    'Tech Layoffs & Hiring',
    'Monitor employment trends in the tech industry',
    'daily_digest',
    '{"topics": ["tech layoffs", "hiring freezes", "tech recruiting", "job market"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Job Market',
    'Track tech industry employment and hiring trends'
  ),
  (
    null,
    'Security Advisories',
    'Stay informed on critical security vulnerabilities and patches',
    'daily_digest',
    '{"topics": ["security vulnerabilities", "CVE", "security patches", "cybersecurity"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Security',
    'Monitor critical security issues and advisories'
  ),
  (
    null,
    'Startup Funding Rounds',
    'Track venture capital activity and startup investments',
    'daily_digest',
    '{"topics": ["startup funding", "venture capital", "Series A", "seed funding"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Market Signals',
    'Monitor startup investment activity and funding trends'
  ),
  (
    null,
    'BC Housing Policy',
    'Track housing policy updates in British Columbia',
    'daily_digest',
    '{"topics": ["BC housing policy", "Vancouver real estate", "zoning changes", "housing affordability"], "locale": "en-CA", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Regulation Watch',
    'Stay informed on BC housing policy and regulation changes'
  ),
  (
    null,
    'FDA Drug Approvals',
    'Monitor new drug approvals and clinical trial results',
    'daily_digest',
    '{"topics": ["FDA approvals", "drug development", "clinical trials", "pharmaceutical"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Healthcare',
    'Track FDA approvals and pharmaceutical developments'
  ),
  (
    null,
    'Crypto Regulation',
    'Track regulatory developments in cryptocurrency markets',
    'daily_digest',
    '{"topics": ["crypto regulation", "SEC cryptocurrency", "digital assets policy", "blockchain regulation"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Regulation Watch',
    'Monitor cryptocurrency and digital asset regulation'
  ),
  (
    null,
    'Supply Chain Disruptions',
    'Track global supply chain issues and logistics updates',
    'daily_digest',
    '{"topics": ["supply chain disruptions", "logistics", "shipping delays", "port congestion"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Operations',
    'Stay ahead of supply chain issues affecting your business'
  ),
  (
    null,
    'M&A Activity in Tech',
    'Monitor mergers and acquisitions in the technology sector',
    'daily_digest',
    '{"topics": ["tech acquisitions", "mergers and acquisitions", "M&A tech", "corporate deals"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Market Signals',
    'Track M&A activity and consolidation trends in tech'
  ),
  (
    null,
    'Product Recalls & Safety',
    'Monitor consumer product recalls and safety alerts',
    'daily_digest',
    '{"topics": ["product recalls", "safety alerts", "consumer protection", "FDA recalls"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Consumer',
    'Stay informed on product recalls and safety issues'
  ),
  (
    null,
    'Remote Work Trends',
    'Track policies and trends in remote and hybrid work',
    'daily_digest',
    '{"topics": ["remote work", "hybrid work", "work from home policy", "return to office"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Workplace',
    'Monitor remote work policies and workplace trends'
  ),
  (
    null,
    'EU Tech Regulation',
    'Track regulatory developments in European tech policy',
    'daily_digest',
    '{"topics": ["EU tech regulation", "GDPR", "Digital Markets Act", "EU digital policy"], "locale": "en-GB", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Regulation Watch',
    'Stay current on EU technology regulation and policy'
  );

comment on column trackers.is_curated is 'System-owned curated trackers are free to browse and clone';
