-- Expand Curated Trackers Library (35 additional trackers)
-- Expands from 15 to ~50 trackers with diverse professional categories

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
  -- Business Intelligence (5 trackers)
  (
    null,
    'Market Share Shifts',
    'Track competitive market share changes across industries',
    'daily_digest',
    '{"topics": ["market share analysis", "competitive positioning", "industry market leaders", "market dynamics"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Business Intelligence',
    'Monitor competitive positioning and market share trends'
  ),
  (
    null,
    'Corporate Earnings Reports',
    'Stay informed on quarterly earnings and financial results',
    'daily_digest',
    '{"topics": ["earnings reports", "quarterly results", "financial performance", "corporate guidance"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Business Intelligence',
    'Track corporate financial performance and earnings trends'
  ),
  (
    null,
    'Customer Experience Trends',
    'Monitor innovations in CX, service design, and customer success',
    'daily_digest',
    '{"topics": ["customer experience", "CX innovation", "customer success", "service design"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Business Intelligence',
    'Stay ahead of customer experience and service trends'
  ),
  (
    null,
    'Business Model Innovation',
    'Track new business models and monetization strategies',
    'daily_digest',
    '{"topics": ["business model innovation", "subscription economy", "platform business", "monetization strategies"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Business Intelligence',
    'Discover emerging business models and revenue strategies'
  ),
  (
    null,
    'Enterprise Software Adoption',
    'Monitor enterprise technology adoption and digital transformation',
    'daily_digest',
    '{"topics": ["enterprise software", "digital transformation", "enterprise adoption", "IT spending"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Business Intelligence',
    'Track enterprise technology trends and adoption patterns'
  ),

  -- Finance & Economics (5 trackers)
  (
    null,
    'Central Bank Policy',
    'Track Federal Reserve and global central bank decisions',
    'daily_digest',
    '{"topics": ["Federal Reserve", "central bank policy", "interest rates", "monetary policy"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Finance & Economics',
    'Monitor central bank decisions and monetary policy changes'
  ),
  (
    null,
    'IPO Pipeline',
    'Track companies preparing for public listings and IPO activity',
    'daily_digest',
    '{"topics": ["IPO filings", "S-1 filings", "public offerings", "IPO market"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Finance & Economics',
    'Stay informed on upcoming IPOs and public market activity'
  ),
  (
    null,
    'Banking & Fintech',
    'Monitor innovations in banking, payments, and financial services',
    'daily_digest',
    '{"topics": ["fintech innovation", "digital banking", "payment systems", "embedded finance"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Finance & Economics',
    'Track fintech trends and banking industry transformation'
  ),
  (
    null,
    'Economic Indicators',
    'Track key economic data releases and forecasts',
    'daily_digest',
    '{"topics": ["GDP reports", "unemployment data", "inflation reports", "economic indicators"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Finance & Economics',
    'Monitor critical economic data and forecasts'
  ),
  (
    null,
    'Commodity Markets',
    'Track price movements in oil, metals, and agricultural commodities',
    'daily_digest',
    '{"topics": ["commodity prices", "oil markets", "precious metals", "agricultural commodities"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Finance & Economics',
    'Stay informed on commodity market trends and price shifts'
  ),

  -- Legal & Compliance (4 trackers)
  (
    null,
    'Privacy Law Updates',
    'Track data privacy legislation and regulatory changes',
    'daily_digest',
    '{"topics": ["data privacy laws", "GDPR updates", "CCPA", "privacy regulation"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Legal & Compliance',
    'Monitor data privacy regulation and compliance requirements'
  ),
  (
    null,
    'Labor Law Changes',
    'Stay informed on employment law and workplace regulation updates',
    'daily_digest',
    '{"topics": ["labor law", "employment regulation", "workplace compliance", "HR legislation"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Legal & Compliance',
    'Track employment law changes affecting your workforce'
  ),
  (
    null,
    'Antitrust & Competition',
    'Monitor antitrust cases and competition policy developments',
    'daily_digest',
    '{"topics": ["antitrust cases", "competition law", "regulatory enforcement", "monopoly investigations"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Legal & Compliance',
    'Stay current on antitrust enforcement and competition policy'
  ),
  (
    null,
    'Patent Filings & IP',
    'Track significant patent filings and intellectual property developments',
    'daily_digest',
    '{"topics": ["patent filings", "intellectual property", "IP litigation", "patent disputes"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Legal & Compliance',
    'Monitor patent activity and IP developments in your industry'
  ),

  -- E-commerce & Retail (4 trackers)
  (
    null,
    'Retail Technology',
    'Track innovations in retail tech, POS systems, and store automation',
    'daily_digest',
    '{"topics": ["retail technology", "store automation", "POS systems", "retail innovation"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'E-commerce & Retail',
    'Stay ahead of retail technology and automation trends'
  ),
  (
    null,
    'D2C Brand Strategies',
    'Monitor direct-to-consumer brand launches and strategies',
    'daily_digest',
    '{"topics": ["direct to consumer", "D2C brands", "brand launches", "D2C strategy"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'E-commerce & Retail',
    'Track D2C brand innovations and go-to-market strategies'
  ),
  (
    null,
    'Omnichannel Retail',
    'Track trends in unified commerce and omnichannel experiences',
    'daily_digest',
    '{"topics": ["omnichannel retail", "unified commerce", "BOPIS", "retail integration"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'E-commerce & Retail',
    'Monitor omnichannel retail strategies and innovations'
  ),
  (
    null,
    'Amazon Marketplace',
    'Track Amazon seller policies, features, and marketplace changes',
    'daily_digest',
    '{"topics": ["Amazon seller", "marketplace changes", "Amazon policies", "FBA updates"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'E-commerce & Retail',
    'Stay informed on Amazon marketplace and seller updates'
  ),

  -- Healthcare & Biotech (4 trackers)
  (
    null,
    'Digital Health Innovation',
    'Monitor telemedicine, health apps, and digital therapeutics',
    'daily_digest',
    '{"topics": ["digital health", "telemedicine", "health technology", "digital therapeutics"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Healthcare & Biotech',
    'Track digital health innovations and telehealth trends'
  ),
  (
    null,
    'Gene Therapy & CRISPR',
    'Track breakthroughs in gene editing and gene therapy research',
    'daily_digest',
    '{"topics": ["gene therapy", "CRISPR", "gene editing", "genetic medicine"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Healthcare & Biotech',
    'Monitor gene therapy research and CRISPR developments'
  ),
  (
    null,
    'Hospital Systems & Healthcare Delivery',
    'Monitor trends in hospital operations and care delivery models',
    'daily_digest',
    '{"topics": ["hospital systems", "healthcare delivery", "value-based care", "hospital management"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Healthcare & Biotech',
    'Track healthcare delivery innovation and hospital trends'
  ),
  (
    null,
    'Medical Device Innovation',
    'Track new medical device approvals and healthcare technology',
    'daily_digest',
    '{"topics": ["medical devices", "FDA device approvals", "health technology", "medical equipment"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Healthcare & Biotech',
    'Monitor medical device innovation and regulatory approvals'
  ),

  -- Education & Skills (3 trackers)
  (
    null,
    'EdTech Innovation',
    'Track educational technology trends and online learning platforms',
    'daily_digest',
    '{"topics": ["edtech", "online learning", "educational technology", "e-learning platforms"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Education & Skills',
    'Stay current on educational technology and learning innovation'
  ),
  (
    null,
    'Skills Gap & Training',
    'Monitor workforce skills trends and corporate training initiatives',
    'daily_digest',
    '{"topics": ["skills gap", "workforce training", "upskilling", "corporate learning"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Education & Skills',
    'Track workforce development and corporate training trends'
  ),
  (
    null,
    'Higher Education Trends',
    'Monitor changes in universities, enrollment, and degree programs',
    'daily_digest',
    '{"topics": ["higher education", "university trends", "college enrollment", "degree programs"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Education & Skills',
    'Stay informed on higher education industry changes'
  ),

  -- Real Estate (3 trackers)
  (
    null,
    'Commercial Real Estate',
    'Track office, retail, and industrial property market trends',
    'daily_digest',
    '{"topics": ["commercial real estate", "office space", "retail property", "industrial real estate"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Real Estate',
    'Monitor commercial property markets and CRE trends'
  ),
  (
    null,
    'PropTech Innovation',
    'Track property technology and real estate innovation',
    'daily_digest',
    '{"topics": ["proptech", "real estate technology", "property management software", "smart buildings"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Real Estate',
    'Stay ahead of property technology and real estate innovation'
  ),
  (
    null,
    'UK Property Market',
    'Monitor UK housing market trends and property policy',
    'daily_digest',
    '{"topics": ["UK property market", "UK housing", "property prices UK", "UK mortgage rates"], "locale": "en-GB", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Real Estate',
    'Track UK residential and commercial property trends'
  ),

  -- Energy & Utilities (3 trackers)
  (
    null,
    'Grid Modernization',
    'Track smart grid technology and electricity infrastructure updates',
    'daily_digest',
    '{"topics": ["smart grid", "grid modernization", "electricity infrastructure", "power grid"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Energy & Utilities',
    'Monitor power grid innovation and infrastructure upgrades'
  ),
  (
    null,
    'Battery & Energy Storage',
    'Track battery technology and energy storage developments',
    'daily_digest',
    '{"topics": ["battery technology", "energy storage", "lithium batteries", "grid storage"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Energy & Utilities',
    'Stay current on battery innovation and energy storage'
  ),
  (
    null,
    'Oil & Gas Markets',
    'Monitor petroleum industry trends and energy policy',
    'daily_digest',
    '{"topics": ["oil and gas", "petroleum industry", "energy policy", "fossil fuels"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Energy & Utilities',
    'Track oil and gas market dynamics and energy policy'
  ),

  -- Transportation & Logistics (2 trackers)
  (
    null,
    'Electric Vehicles',
    'Track EV market trends, charging infrastructure, and auto innovation',
    'daily_digest',
    '{"topics": ["electric vehicles", "EV market", "charging infrastructure", "automotive innovation"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Transportation & Logistics',
    'Monitor electric vehicle adoption and automotive innovation'
  ),
  (
    null,
    'Autonomous Vehicles',
    'Track self-driving technology and autonomous vehicle developments',
    'daily_digest',
    '{"topics": ["autonomous vehicles", "self-driving cars", "AV technology", "autonomous trucking"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Transportation & Logistics',
    'Stay informed on autonomous vehicle technology and regulation'
  ),

  -- Food & Agriculture (2 trackers)
  (
    null,
    'AgTech & Precision Farming',
    'Track agricultural technology and precision farming innovations',
    'daily_digest',
    '{"topics": ["agtech", "precision agriculture", "farming technology", "agricultural innovation"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Food & Agriculture',
    'Monitor agricultural technology and farming innovation'
  ),
  (
    null,
    'Alternative Proteins',
    'Track plant-based foods, lab-grown meat, and protein innovation',
    'daily_digest',
    '{"topics": ["alternative proteins", "plant-based food", "cultivated meat", "food technology"], "locale": "en-US", "timeframe": "7d"}'::jsonb,
    true,
    'weekly',
    false,
    'Food & Agriculture',
    'Stay current on alternative protein and food tech innovation'
  );

comment on table trackers is 'Curated tracker library expanded to ~50 professional-focused trackers across diverse categories';
