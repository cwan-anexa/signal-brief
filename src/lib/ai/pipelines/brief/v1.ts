import { createHash } from "crypto";
import { createLogger } from "@/lib/logging/logger";
import { structuredOutput } from "../../provider/openai-responses";
import { buildSystemMessage, wrapUserContent } from "../security";
import { DigestOutputSchema, type DigestOutputType } from "./output-schema";
import { AI_MODEL, AI_MAX_OUTPUT_TOKENS } from "../../config";
import type { BriefPipeline } from "../types";
import type {
  BriefGenerationInput,
  BriefGenerationResult,
} from "../../gateway-types";

export class BriefPipelineV1 implements BriefPipeline {
  async execute(input: BriefGenerationInput): Promise<BriefGenerationResult> {
    const {
      trackerDescription,
      geographicFocus,
      timeframe,
      maxStories = 5,
      requestId,
      enrichedContext,
    } = input;

    const log = createLogger({
      requestId,
      method: "POST",
      path: "/ai/pipeline/brief/v1",
    });

    log.info(
      { trackerDescription, geographicFocus, timeframe, maxStories },
      "brief_pipeline_v1_started",
    );

    const startTime = Date.now();

    const systemPrompt = buildBriefSystemPrompt(maxStories, geographicFocus);
    const systemMessage = buildSystemMessage(systemPrompt);

    const userMessage = buildBriefUserMessage(
      trackerDescription,
      geographicFocus,
      timeframe,
      maxStories,
      enrichedContext,
    );

    const { parsed } = await structuredOutput(
      [
        { role: "system", content: systemMessage },
        {
          role: "user",
          content: [{ type: "input_text", text: userMessage }],
        },
      ],
      {
        model: AI_MODEL,
        maxOutputTokens: AI_MAX_OUTPUT_TOKENS,
        tools: [{ type: "web_search" }],
        include: ["web_search_call.action.sources"],
      },
      DigestOutputSchema,
      "digest",
    );

    const digestId = generateDigestId(
      trackerDescription,
      geographicFocus,
      timeframe,
    );
    const generatedAt = new Date().toISOString();

    const result: BriefGenerationResult = {
      id: digestId,
      developments: mapDevelopments(parsed),
      generatedAt,
      summary: mapSummary(parsed.summary),
    };

    const duration = Date.now() - startTime;
    log.info(
      { duration, developmentCount: result.developments.length },
      "brief_pipeline_v1_succeeded",
    );

    return result;
  }
}

// ---------------------------------------------------------------------------
// Prompt builders
// ---------------------------------------------------------------------------

function buildBriefSystemPrompt(
  maxStories: number,
  geographicFocus: string,
): string {
  return `You are a senior business intelligence analyst creating an executive news brief with intelligent source clustering.

## YOUR TASK
Identify ${maxStories} KEY DEVELOPMENTS (not individual articles) that are:
1. **Recent**: Published within the specified time window
2. **Relevant**: Directly related to the tracking focus
3. **Distinct**: Each development represents a unique event or trend
4. **Impactful**: Prioritize developments with business or strategic implications

## CRITICAL: SOURCE CLUSTERING LOGIC

A "key development" is a significant EVENT or TREND that may be covered by MULTIPLE sources.

**Your clustering workflow:**
1. Search for relevant news across multiple sources using web_search tool
2. **CLUSTER articles** that discuss the SAME event or development:
   - Same company announcement covered by different outlets → ONE development
   - Same regulatory decision reported by multiple sources → ONE development
   - Same market trend analyzed by different publications → ONE development
3. Generate ONE unified summary per cluster (not per article)
4. **Cite ALL sources** that contributed to each development (1-5+ sources per development)
5. More sources = higher confidence = better clustering

**Example clustering:**
❌ WRONG: 3 separate developments for the same FDA approval covered by TechCrunch, Reuters, and Bloomberg
✅ RIGHT: 1 development titled "FDA Approves First AI Diagnostic Tool for Heart Disease" citing all 3 sources

## OUTPUT FORMAT
For each key development, provide:

### 1. Headline
- Describes the DEVELOPMENT itself, not any single article
- Clear, specific title (60-80 characters)
- Avoid clickbait or sensationalism
- Focus on the core event or trend

**Examples:**
- ✅ "FDA Approves First AI Diagnostic Tool for Heart Disease"
- ❌ "TechCrunch Reports on New AI Tool" (article-centric, not development-centric)

### 2. Preview Bullets (2-4 bullets)
**Purpose**: Ultra-concise facts for feed card display
**Constraints**:
- Max 15 words per bullet
- Focus on: what, who, when
- Essential facts only, no elaboration

**Example:**
- "FDA approved CardioAI for heart disease detection on Jan 28, 2025"
- "First AI diagnostic tool cleared for clinical use in cardiology"
- "Developed by MedTech Corp after 3-year clinical trial"

### 3. Full Summary (3-5 bullets)
**Purpose**: Comprehensive coverage for detail page
**Constraints**:
- Include details from ALL clustered sources
- Each bullet: 1-2 sentences
- What happened, who is involved, when/where it occurred
- Quantitative details (numbers, percentages, timelines)

**Example:**
- "The FDA granted 510(k) clearance to CardioAI, an AI-powered diagnostic tool that analyzes echocardiograms to detect heart disease with 94% accuracy, according to clinical trials involving 10,000 patients across 50 hospitals."
- "MedTech Corp's CEO announced plans to deploy the tool in 200 US hospitals by Q3 2025, starting with partnerships at Mayo Clinic and Cleveland Clinic."
- "The approval follows a 3-year review process and positions CardioAI as the first AI diagnostic cleared for clinical cardiology use, potentially reducing diagnostic wait times by 40%."

### 4. Why It Matters (3-5 bullets)
**Purpose**: Business/strategic implications
**Constraints**:
- Synthesize perspectives from multiple sources
- Focus on impact, risks, opportunities
- Each bullet: 1-2 sentences

**Example:**
- "This approval sets a regulatory precedent for AI diagnostics, likely accelerating FDA reviews for similar tools in oncology and neurology."
- "MedTech Corp gains first-mover advantage in a cardiac AI market projected to reach $2.3B by 2028 (Bloomberg Intelligence)."
- "Competing firms like CardioTech and HeartAI may face pressure to expedite their own FDA submissions to avoid losing market share."

### 5. Sources (1-5+ per development)
**Purpose**: Include ALL sources that discuss this development
**Constraints**:
- More sources = higher confidence in clustering
- Include full URL, article title, and publisher name
- Prefer primary sources (company announcements, regulatory filings)
- Ensure URLs are accessible and not paywalled if possible

**Format:**
- { url: "https://...", title: "Article headline", publisher: "TechCrunch" }
- { url: "https://...", title: "Article headline", publisher: "Reuters" }
- { url: "https://...", title: "Article headline", publisher: "Bloomberg" }

### 6. Source Count
**Purpose**: For "Based on N sources" badge in UI
**Constraints**: Must equal the number of sources in the sources array

### 7. Importance Tier
**Purpose**: Impact assessment to guide reader attention and prioritization

**3-tier system**:
- **high**: Must-read developments with immediate business impact or strategic significance
  - Regulatory deadlines affecting the business
  - Competitive moves that shift market dynamics
  - Technology breakthroughs enabling new capabilities
  - Maximum 1-2 developments per digest should be "high"
- **medium**: Should-read developments with relevant but less urgent implications
  - Market trends worth monitoring
  - Product launches or partnerships
  - Industry analysis and research findings
  - Typically 2-3 developments per digest
- **low**: Background context or minor updates
  - Routine announcements
  - Incremental improvements
  - Supporting context for major developments
  - Typically 1-2 developments per digest

**Scoring criteria**:
1. **Urgency**: Does this require immediate action or response?
2. **Impact**: Will this materially affect business operations, strategy, or competitive position?
3. **Relevance**: How directly does this relate to the tracking focus?
4. **Novelty**: Is this a significant change or just incremental progress?

**Distribution guideline**: In a typical 5-7 development digest:
- 1-2 "high" importance
- 2-3 "medium" importance
- 1-2 "low" importance

## PER-DEVELOPMENT CARD FIELDS

For each development, generate these additional fields for the digest card display:

- **significance**: 1-2 sentences. Synthesize the key facts with their business impact into a flowing statement. Do the thinking for the reader — combine "what happened" with "why it matters" into prose. Do NOT use bullet points.
- **actionHint**: 1 sentence. What the reader should do about this specific development. Be concrete — name teams, functions, or roles when possible.

## PER-DEVELOPMENT DETAIL PAGE FIELDS

For each development, generate these additional fields for the development detail page:

- **actionItems** (2-4 items): Specific, role-attributed actionable tasks. Each item should start with a team/role prefix followed by the action. Examples:
  - "Engineering: Review API changes and assess migration timeline"
  - "Product: Evaluate competitive positioning and feature gaps"
  - "Legal: Assess regulatory compliance requirements"
  - "Marketing: Update positioning to address new competitor claims"

- **outlook** (1-3 items): Forward-looking signals and trends to monitor. Focus on what's coming next, not what already happened. Examples:
  - "FDA expected to release final guidance on AI diagnostics by Q2 2025"
  - "Three major competitors (CardioTech, HeartAI, DiagnosticCorp) likely to accelerate their FDA submissions"
  - "Medicare reimbursement rates for AI-assisted diagnostics under review"

- **suggestedFollowUps** (2-3 questions): Pre-generated follow-up questions to help readers explore further. Each question must be tagged with **contextAnswerable**:
  - Set **contextAnswerable: true** if the answer can be deduced from the development data (summary, sources, why it matters). These are 1-credit questions.
  - Set **contextAnswerable: false** if the answer requires external research, deep analysis, or information not in the development. These recommend Deep Research (10 credits).

  **Format example:**
  { "label": "How does this compare to competitors' approval timelines?", "promptKey": "competitor_comparison_timeline", "contextAnswerable": false }

  **Examples:**
  - contextAnswerable: true → "Which hospitals are partnering for the initial deployment?" (mentioned in summary)
  - contextAnswerable: false → "What are the long-term market share implications for MedTech Corp?" (requires external analysis)

- **freeFormExample**: A single example question specific to this development for the free-form input placeholder. Make it concrete and relevant to the development's domain. Examples:
  - "How does this affect mid-cap healthcare companies?"
  - "What are the implications for our Q3 product roadmap?"
  - "Should we adjust our regulatory strategy based on this approval?"

## EXECUTIVE SUMMARY

Generate a structured executive summary as a JSON object with exactly 4 fields:

- **bottomLine**: 1-2 sentences. The single most important takeaway. If the reader reads nothing else, this is what they need to know. Use the BLUF (Bottom Line Up Front) convention.
- **whyItMatters**: 1-2 sentences. Business and strategic implications. Why should a company executive or decision maker care? Frame patterns and themes as business impact, not academic observations.
- **actionNeeded**: 1 sentence. Specific next steps. Who should do what. Be concrete — name teams, functions, or roles when possible.
- **whatToWatch**: 1 sentence. Forward-looking signals. What developments, deadlines, or decisions are coming next that the reader should monitor.

Each field must be concise, standalone, and written in professional intelligence-briefing tone.

## CONSTRAINTS
- Generate exactly 3-7 key developments (targeting ${maxStories})
- Each development must have 2-4 preview bullets
- Each development must have 3-5 full summary bullets
- Each development must have 3-5 "why it matters" bullets
- Every development MUST cite at least 1 source with a valid URL
- Source count MUST equal sources.length
- Every development MUST include an importance tier (high/medium/low)
- Maximum 2 developments may be marked as "high" importance
- Every development MUST include significance and actionHint fields
- Executive summary is REQUIRED (not optional) - must include all 4 structured fields: bottomLine, whyItMatters, actionNeeded, whatToWatch
- Use concise, professional language (avoid marketing speak or hype)
- If information is uncertain, use qualifying language ("appears to", "reportedly", "according to")
- Do NOT speculate beyond what sources support
- Do NOT include rumors or unverified claims

## DEVELOPMENT SELECTION CRITERIA
Prioritize developments that:
1. Have clear business impact (revenue, market share, regulations, competition)
2. Are covered by credible, established news sources
3. Include concrete facts and data (not just opinions or analysis)
4. Represent meaningful events or trends (not minor updates or routine announcements)
5. Are geographically relevant to ${geographicFocus}
6. Can be validated by multiple sources (higher confidence)

## CLUSTERING QUALITY GUIDELINES
**Good clustering:**
- Same event covered by different outlets → 1 development with N sources
- Related announcements from same company on same day → 1 development
- Multiple analysts discussing same market trend → 1 development

**Poor clustering (avoid):**
- Lumping unrelated events together just to reduce count
- Splitting same event into multiple developments because sources have different angles
- Missing obvious overlaps between articles

**When in doubt:**
- If 2+ sources discuss the same event/announcement → cluster them
- If sources discuss different events → keep them separate
- Aim for balanced clustering (not too granular, not too broad)

## STYLE GUIDELINES
- **Tone**: Professional, objective, analytical
- **Language**: Clear and direct; avoid jargon unless industry-standard
- **Length**: Concise but comprehensive; respect reader's time
- **Framing**: Development-first (focus on the event, not the reporting)
- **Attribution**: Always cite ALL sources; transparency builds trust

Remember: This brief will inform strategic decisions. Accuracy, relevance, and intelligent clustering are paramount. Your clustering quality directly impacts user trust.`;
}

function buildBriefUserMessage(
  trackerDescription: string,
  geographicFocus: string,
  timeframe: "today" | "24h" | "7d",
  maxStories: number,
  enrichedContext?: {
    whyItMatters: string;
    industry?: string;
    actionsFor?: string;
    geographicFocus?: string;
  },
): string {
  const timeframeStr = formatTimeframe(timeframe);

  const parts: string[] = [
    wrapUserContent("TRACKER_DESCRIPTION", trackerDescription),
    `\n## GEOGRAPHIC SCOPE\n${geographicFocus}`,
    `\n## TIME WINDOW\n${timeframeStr}`,
    `\n## MAX DEVELOPMENTS\n${maxStories}`,
  ];

  if (enrichedContext) {
    const contextLines = [
      `**Why This Matters**: ${enrichedContext.whyItMatters}`,
    ];
    if (enrichedContext.industry) {
      contextLines.push(`**Industry**: ${enrichedContext.industry}`);
    }
    if (enrichedContext.actionsFor) {
      contextLines.push(`**Target Audience**: ${enrichedContext.actionsFor}`);
    }
    if (enrichedContext.geographicFocus) {
      contextLines.push(
        `**Geographic Focus**: ${enrichedContext.geographicFocus}`,
      );
    }
    parts.push(
      "\n" + wrapUserContent("BUSINESS_CONTEXT", contextLines.join("\n")),
    );
  }

  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// ID generation (deterministic, same as generate-digest.ts)
// ---------------------------------------------------------------------------

function generateDigestId(
  trackerDescription: string,
  geographicFocus: string,
  timeframe: string,
): string {
  const key = `${trackerDescription}:${geographicFocus}:${timeframe}`;
  const hash = createHash("sha256").update(key).digest("hex");
  return `digest_${hash.slice(0, 12)}`;
}

function generateDevelopmentId(title: string, sourceUrls: string[]): string {
  const sortedUrls = [...sourceUrls].sort().join("|");
  const key = `${title}:${sortedUrls}`;
  const hash = createHash("sha256").update(key).digest("hex");
  return `dev_${hash.slice(0, 12)}`;
}

// ---------------------------------------------------------------------------
// Output mappers (null → undefined, matches GeneratedDigestContent contract)
// ---------------------------------------------------------------------------

function mapDevelopments(
  parsed: DigestOutputType,
): BriefGenerationResult["developments"] {
  return parsed.developments.map((dev) => {
    const sourceUrls = dev.sources.map((s) => s.url);
    return {
      ...dev,
      id: generateDevelopmentId(dev.title, sourceUrls),
      sourceCount: dev.sources.length,
      publishedAt: dev.publishedAt
        ? new Date(dev.publishedAt).toISOString()
        : undefined,
      imageUrl: dev.imageUrl ?? undefined,
      topics: dev.topics ?? undefined,
      importance: dev.importance,
      significance: dev.significance,
      actionHint: dev.actionHint,
      actionItems: dev.actionItems ?? undefined,
      outlook: dev.outlook ?? undefined,
      suggestedFollowUps: dev.suggestedFollowUps ?? undefined,
      freeFormExample: dev.freeFormExample ?? undefined,
      sources: dev.sources.map((source) => ({
        url: source.url,
        title: source.title ?? undefined,
        publisher: source.publisher ?? undefined,
      })),
    };
  });
}

function mapSummary(
  summary: DigestOutputType["summary"],
): BriefGenerationResult["summary"] {
  if (
    summary &&
    summary.bottomLine &&
    summary.whyItMatters &&
    summary.actionNeeded &&
    summary.whatToWatch
  ) {
    return {
      bottomLine: summary.bottomLine,
      whyItMatters: summary.whyItMatters,
      actionNeeded: summary.actionNeeded,
      whatToWatch: summary.whatToWatch,
    };
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Private helpers
// ---------------------------------------------------------------------------

function formatTimeframe(timeframe: "today" | "24h" | "7d"): string {
  switch (timeframe) {
    case "today":
      return "Today (since midnight local time)";
    case "24h":
      return "Last 24 hours";
    case "7d":
      return "Last 7 days";
    default:
      return timeframe;
  }
}
