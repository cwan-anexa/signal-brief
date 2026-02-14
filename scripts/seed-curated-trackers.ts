/**
 * Seed Curated Trackers Script
 *
 * Generates 50 high-quality curated trackers across diverse industries and topics.
 * Run with: pnpm tsx scripts/seed-curated-trackers.ts
 */

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

// Load environment variables from .env.local
dotenv.config({ path: path.join(process.cwd(), ".env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Missing required environment variables:");
  console.error("  - NEXT_PUBLIC_SUPABASE_URL:", supabaseUrl ? "✓" : "✗");
  console.error("  - SUPABASE_SECRET_KEY:", supabaseServiceKey ? "✓" : "✗");
  console.error("\nMake sure .env.local exists and contains these variables.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

interface CuratedTracker {
  title: string;
  description: string;
  topics: string[];
  locale: string;
  timeframe: string;
  generation_cadence: string;
  is_featured: boolean;
  template_category: string;
  template_outcome: string;
}

const CURATED_TRACKERS: CuratedTracker[] = [
  // Featured Trackers (Top-tier, shown prominently)
  {
    title: "AI & Machine Learning",
    description: "Track breakthroughs in artificial intelligence and machine learning research",
    topics: ["artificial intelligence", "machine learning", "AI breakthroughs", "neural networks"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: true,
    template_category: "Technology",
    template_outcome: "Stay current on AI breakthroughs and research developments",
  },
  {
    title: "Climate Tech & Clean Energy",
    description: "Monitor innovations in climate technology and clean energy",
    topics: ["climate technology", "clean energy", "sustainability", "renewable energy"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: true,
    template_category: "Climate",
    template_outcome: "Track clean energy innovations and climate policy changes",
  },
  {
    title: "SaaS Market Trends",
    description: "Stay informed on B2B software and SaaS industry trends",
    topics: ["SaaS market", "B2B software", "enterprise software", "cloud computing"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: true,
    template_category: "Market Intelligence",
    template_outcome: "Monitor SaaS industry trends and market movements",
  },
  {
    title: "Cybersecurity Threats",
    description: "Track emerging cybersecurity threats and attack patterns",
    topics: ["cybersecurity", "data breaches", "ransomware", "security incidents"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: true,
    template_category: "Security",
    template_outcome: "Stay ahead of cybersecurity threats and vulnerabilities",
  },

  // Technology & Innovation
  {
    title: "Quantum Computing Advances",
    description: "Monitor breakthroughs in quantum computing research and applications",
    topics: ["quantum computing", "quantum supremacy", "quantum algorithms", "quantum hardware"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Technology",
    template_outcome: "Track quantum computing developments and commercial applications",
  },
  {
    title: "5G & Edge Computing",
    description: "Track 5G rollouts and edge computing infrastructure developments",
    topics: ["5G networks", "edge computing", "network infrastructure", "telecom"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Technology",
    template_outcome: "Monitor 5G deployment and edge computing trends",
  },
  {
    title: "Robotics & Automation",
    description: "Follow advances in robotics and industrial automation",
    topics: ["robotics", "industrial automation", "autonomous systems", "robot AI"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Technology",
    template_outcome: "Stay current on robotics innovations and automation trends",
  },
  {
    title: "AR/VR & Metaverse",
    description: "Track augmented reality, virtual reality, and metaverse developments",
    topics: ["augmented reality", "virtual reality", "metaverse", "spatial computing"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Technology",
    template_outcome: "Monitor AR/VR innovations and metaverse platforms",
  },
  {
    title: "Web3 & Blockchain",
    description: "Monitor blockchain technology and Web3 ecosystem developments",
    topics: ["blockchain", "Web3", "smart contracts", "decentralized apps"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Technology",
    template_outcome: "Track blockchain innovations and Web3 adoption",
  },

  // Business & Market Intelligence
  {
    title: "Tech IPOs & Public Filings",
    description: "Track technology company IPOs and SEC filings",
    topics: ["tech IPOs", "S-1 filings", "public offerings", "SPAC mergers"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Intelligence",
    template_outcome: "Monitor tech company public market activity",
  },
  {
    title: "Startup Funding Rounds",
    description: "Track venture capital activity and startup investments",
    topics: ["startup funding", "venture capital", "Series A", "seed funding"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Signals",
    template_outcome: "Monitor startup investment activity and funding trends",
  },
  {
    title: "M&A Activity in Tech",
    description: "Monitor mergers and acquisitions in the technology sector",
    topics: ["tech acquisitions", "mergers and acquisitions", "M&A tech", "corporate deals"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Signals",
    template_outcome: "Track M&A activity and consolidation trends in tech",
  },
  {
    title: "E-commerce Trends",
    description: "Monitor online retail trends and e-commerce innovations",
    topics: ["e-commerce", "online retail", "direct-to-consumer", "retail tech"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Intelligence",
    template_outcome: "Track e-commerce market shifts and consumer behavior",
  },
  {
    title: "Supply Chain Disruptions",
    description: "Track global supply chain issues and logistics updates",
    topics: ["supply chain disruptions", "logistics", "shipping delays", "port congestion"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Operations",
    template_outcome: "Stay ahead of supply chain issues affecting your business",
  },
  {
    title: "Real Estate Tech (PropTech)",
    description: "Monitor innovations in property technology and real estate",
    topics: ["PropTech", "real estate technology", "smart buildings", "real estate platforms"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Intelligence",
    template_outcome: "Track PropTech innovations and real estate market trends",
  },

  // Healthcare & Life Sciences
  {
    title: "FDA Drug Approvals",
    description: "Monitor new drug approvals and clinical trial results",
    topics: ["FDA approvals", "drug development", "clinical trials", "pharmaceutical"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Healthcare",
    template_outcome: "Track FDA approvals and pharmaceutical developments",
  },
  {
    title: "Gene Therapy & CRISPR",
    description: "Track advances in gene editing and gene therapy research",
    topics: ["gene therapy", "CRISPR", "gene editing", "genetic medicine"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Healthcare",
    template_outcome: "Monitor gene therapy breakthroughs and clinical applications",
  },
  {
    title: "Digital Health & Telemedicine",
    description: "Monitor digital health innovations and telehealth trends",
    topics: ["digital health", "telemedicine", "health tech", "remote patient monitoring"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Healthcare",
    template_outcome: "Track digital health innovations and telehealth adoption",
  },
  {
    title: "Mental Health Services",
    description: "Track mental health services and workplace wellness trends",
    topics: ["mental health", "workplace wellness", "therapy apps", "mental health policy"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Healthcare",
    template_outcome: "Monitor mental health services and wellness initiatives",
  },

  // Financial Services & FinTech
  {
    title: "Crypto Regulation",
    description: "Track regulatory developments in cryptocurrency markets",
    topics: ["crypto regulation", "SEC cryptocurrency", "digital assets policy", "blockchain regulation"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Regulation Watch",
    template_outcome: "Monitor cryptocurrency and digital asset regulation",
  },
  {
    title: "Banking & FinTech",
    description: "Monitor financial technology innovations and banking trends",
    topics: ["FinTech", "digital banking", "payment systems", "open banking"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Intelligence",
    template_outcome: "Track FinTech innovations and banking industry shifts",
  },
  {
    title: "ESG & Impact Investing",
    description: "Track environmental, social, and governance investment trends",
    topics: ["ESG investing", "impact investing", "sustainable finance", "green bonds"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Intelligence",
    template_outcome: "Monitor ESG trends and sustainable investing developments",
  },
  {
    title: "Central Bank Policies",
    description: "Monitor Federal Reserve and central bank policy decisions",
    topics: ["Federal Reserve", "central banks", "monetary policy", "interest rates"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Intelligence",
    template_outcome: "Track central bank decisions and monetary policy shifts",
  },

  // Regulation & Compliance
  {
    title: "Data Privacy & GDPR",
    description: "Track data privacy regulations and compliance requirements",
    topics: ["data privacy", "GDPR", "CCPA", "privacy regulations"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Regulation Watch",
    template_outcome: "Stay compliant with evolving privacy regulations",
  },
  {
    title: "EU Tech Regulation",
    description: "Track regulatory developments in European tech policy",
    topics: ["EU tech regulation", "Digital Markets Act", "Digital Services Act", "EU digital policy"],
    locale: "en-GB",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Regulation Watch",
    template_outcome: "Stay current on EU technology regulation and policy",
  },
  {
    title: "AI Ethics & Governance",
    description: "Monitor AI regulation, ethics policies, and governance frameworks",
    topics: ["AI regulation", "AI ethics", "algorithmic accountability", "AI governance"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Regulation Watch",
    template_outcome: "Track AI ethics policies and regulatory developments",
  },
  {
    title: "Antitrust & Big Tech",
    description: "Track antitrust investigations and Big Tech regulation",
    topics: ["antitrust", "Big Tech regulation", "FTC investigations", "monopoly cases"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Regulation Watch",
    template_outcome: "Monitor antitrust actions affecting tech companies",
  },

  // Workplace & HR
  {
    title: "Remote Work Trends",
    description: "Track policies and trends in remote and hybrid work",
    topics: ["remote work", "hybrid work", "work from home policy", "return to office"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Workplace",
    template_outcome: "Monitor remote work policies and workplace trends",
  },
  {
    title: "Tech Layoffs & Hiring",
    description: "Monitor employment trends in the tech industry",
    topics: ["tech layoffs", "hiring freezes", "tech recruiting", "job market"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Job Market",
    template_outcome: "Track tech industry employment and hiring trends",
  },
  {
    title: "DEI & Workplace Culture",
    description: "Track diversity, equity, and inclusion initiatives in business",
    topics: ["diversity equity inclusion", "workplace culture", "DEI programs", "corporate diversity"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Workplace",
    template_outcome: "Monitor DEI trends and workplace culture shifts",
  },
  {
    title: "Labor Unions & Organizing",
    description: "Track labor union activity and workplace organizing efforts",
    topics: ["labor unions", "union organizing", "collective bargaining", "worker rights"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Workplace",
    template_outcome: "Monitor labor organizing and union activity",
  },

  // Energy & Infrastructure
  {
    title: "Electric Vehicles & Batteries",
    description: "Track EV market trends and battery technology advances",
    topics: ["electric vehicles", "EV market", "battery technology", "charging infrastructure"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Climate",
    template_outcome: "Monitor EV adoption and battery innovation",
  },
  {
    title: "Nuclear Energy",
    description: "Track nuclear power developments and small modular reactors",
    topics: ["nuclear energy", "SMR reactors", "nuclear fusion", "nuclear policy"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Climate",
    template_outcome: "Monitor nuclear energy developments and policy",
  },
  {
    title: "Infrastructure Investment",
    description: "Track infrastructure spending and construction projects",
    topics: ["infrastructure", "construction", "public works", "infrastructure bill"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Intelligence",
    template_outcome: "Monitor infrastructure investment and project awards",
  },

  // Media & Entertainment
  {
    title: "Streaming Wars",
    description: "Track streaming service competition and content strategies",
    topics: ["streaming services", "content strategy", "cord cutting", "streaming wars"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Intelligence",
    template_outcome: "Monitor streaming market dynamics and content trends",
  },
  {
    title: "Gaming Industry",
    description: "Track video game industry trends and esports developments",
    topics: ["video games", "esports", "game development", "gaming platforms"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Intelligence",
    template_outcome: "Monitor gaming industry trends and platform shifts",
  },
  {
    title: "Creator Economy",
    description: "Track trends in content creation and influencer marketing",
    topics: ["creator economy", "influencer marketing", "content creators", "social commerce"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Intelligence",
    template_outcome: "Monitor creator economy trends and platform policies",
  },

  // Security & Defense
  {
    title: "Cybersecurity Vulnerabilities",
    description: "Stay informed on critical security vulnerabilities and patches",
    topics: ["security vulnerabilities", "CVE", "security patches", "zero-day exploits"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Security",
    template_outcome: "Monitor critical security issues and advisories",
  },
  {
    title: "Space Industry",
    description: "Track commercial space activity and satellite launches",
    topics: ["space industry", "satellite launches", "SpaceX", "commercial spaceflight"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Technology",
    template_outcome: "Monitor commercial space developments and launches",
  },

  // Education & Research
  {
    title: "EdTech & Online Learning",
    description: "Monitor education technology and online learning trends",
    topics: ["EdTech", "online learning", "educational platforms", "digital education"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Intelligence",
    template_outcome: "Track EdTech innovations and online education trends",
  },
  {
    title: "Academic Research Breakthroughs",
    description: "Track significant research publications and scientific discoveries",
    topics: ["academic research", "scientific discoveries", "peer-reviewed studies", "research breakthroughs"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Technology",
    template_outcome: "Stay current on research breakthroughs across disciplines",
  },

  // Consumer & Retail
  {
    title: "Product Recalls & Safety",
    description: "Monitor consumer product recalls and safety alerts",
    topics: ["product recalls", "safety alerts", "consumer protection", "FDA recalls"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Consumer",
    template_outcome: "Stay informed on product recalls and safety issues",
  },
  {
    title: "Fast Fashion & Sustainability",
    description: "Track fashion industry sustainability efforts and trends",
    topics: ["sustainable fashion", "fast fashion", "textile innovation", "circular economy"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Climate",
    template_outcome: "Monitor fashion industry sustainability and innovation",
  },
  {
    title: "Food Tech & Agriculture",
    description: "Track innovations in food technology and sustainable agriculture",
    topics: ["food tech", "AgTech", "sustainable agriculture", "alternative protein"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Technology",
    template_outcome: "Monitor food tech innovations and AgTech developments",
  },

  // Regional & Specific Markets
  {
    title: "China Tech Policy",
    description: "Track Chinese technology regulation and market developments",
    topics: ["China tech policy", "Chinese regulation", "China tech sector", "Great Firewall"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Regulation Watch",
    template_outcome: "Monitor China's tech policy and regulatory environment",
  },
  {
    title: "India Digital Economy",
    description: "Track India's digital transformation and tech ecosystem",
    topics: ["India digital economy", "Indian startups", "digital India", "India tech"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Intelligence",
    template_outcome: "Monitor India's digital economy and startup ecosystem",
  },
  {
    title: "Latin America FinTech",
    description: "Track financial technology developments in Latin America",
    topics: ["Latin America FinTech", "LATAM digital payments", "Brazilian tech", "Mexican FinTech"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Market Intelligence",
    template_outcome: "Monitor FinTech innovation in Latin America",
  },

  // Additional High-Value Trackers
  {
    title: "Developer Tools & Platforms",
    description: "Track new developer tools, frameworks, and platform updates",
    topics: ["developer tools", "software frameworks", "DevOps", "platform updates"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Technology",
    template_outcome: "Stay current on developer tools and platform changes",
  },
  {
    title: "API Economy & Integrations",
    description: "Monitor API marketplace trends and integration platforms",
    topics: ["API economy", "API marketplaces", "integration platforms", "API management"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Technology",
    template_outcome: "Track API economy trends and integration innovations",
  },
  {
    title: "Semiconductor & Chip Manufacturing",
    description: "Track semiconductor industry developments and chip shortages",
    topics: ["semiconductor", "chip manufacturing", "chip shortage", "TSMC", "Intel"],
    locale: "en-US",
    timeframe: "7d",
    generation_cadence: "weekly",
    is_featured: false,
    template_category: "Technology",
    template_outcome: "Monitor chip industry trends and supply chain developments",
  },
];

async function seedCuratedTrackers() {
  console.log(`🌱 Seeding ${CURATED_TRACKERS.length} curated trackers...`);

  for (const tracker of CURATED_TRACKERS) {
    try {
      // Check if tracker already exists
      const { data: existing } = await supabase
        .from("trackers")
        .select("id, title")
        .eq("title", tracker.title)
        .eq("is_curated", true)
        .single();

      if (existing) {
        console.log(`⏭️  Skipping "${tracker.title}" (already exists)`);
        continue;
      }

      // Insert tracker
      const { data, error } = await supabase
        .from("trackers")
        .insert({
          owner_user_id: null, // System-owned
          title: tracker.title,
          description: tracker.description,
          template_type: "daily_digest",
          settings: {
            topics: tracker.topics,
            locale: tracker.locale,
            timeframe: tracker.timeframe,
          },
          is_curated: true,
          generation_cadence: tracker.generation_cadence,
          is_featured: tracker.is_featured,
          template_category: tracker.template_category,
          template_outcome: tracker.template_outcome,
          is_active: true,
        })
        .select()
        .single();

      if (error) {
        console.error(`❌ Error creating "${tracker.title}":`, error.message);
      } else {
        console.log(`✅ Created "${tracker.title}" (${data.id})`);
      }
    } catch (err) {
      console.error(`❌ Exception creating "${tracker.title}":`, err);
    }
  }

  console.log("\n🎉 Seeding complete!");
}

seedCuratedTrackers()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
