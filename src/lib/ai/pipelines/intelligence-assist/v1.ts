import type { ChatCompletionTool } from "openai/resources/chat/completions";
import type { AnalysisPipeline } from "../types";
import type { AnalysisInput, AnalysisResult } from "../../gateway-types";
import { chatCompletion } from "../../provider/openai-chat";
import { buildSystemMessage, wrapUserContent } from "../security";
import { parseIntelligenceResponse } from "./response-parser";
import { AI_MODEL } from "../../config";

// ============================================================================
// Pipeline
// ============================================================================

export class AnalysisPipelineV1 implements AnalysisPipeline {
  async execute(input: AnalysisInput): Promise<AnalysisResult> {
    const {
      development,
      trackerDescription,
      query,
      tier,
      userProfile,
      conversationHistory,
    } = input;

    // Build system message (instructions + security)
    const systemPrompt = buildAnalysisSystemPrompt(tier, userProfile);
    const systemMessage = buildSystemMessage(systemPrompt);

    // Build user message (data only, wrapped in boundary markers)
    const userMessage = buildAnalysisUserMessage(
      development,
      trackerDescription,
      query,
      userProfile,
      conversationHistory,
    );

    // Tier-specific config
    const config =
      tier === "instant"
        ? { model: "gpt-4o-mini" as const, maxTokens: 1000, temperature: 0.3 }
        : {
            model: AI_MODEL,
            maxTokens: 2000,
            temperature: 0.3,
            // web_search is an OpenAI Responses API tool — not a standard ChatCompletionTool
            tools: [{ type: "web_search" }] as unknown as ChatCompletionTool[],
          };

    // Call OpenAI via provider
    const { content } = await chatCompletion(
      [
        { role: "system", content: systemMessage },
        { role: "user", content: userMessage },
      ],
      config,
    );

    // Parse response
    const parsed = parseIntelligenceResponse(content, tier);

    return {
      analysis: parsed.analysis,
      implications: parsed.implications?.length
        ? parsed.implications
        : undefined,
      bottomLine: parsed.bottomLine,
      webSources: parsed.webSources?.length ? parsed.webSources : undefined,
      followUps: parsed.followUps?.length ? parsed.followUps : undefined,
    };
  }
}

// ============================================================================
// System prompt builder
// ============================================================================

function buildAnalysisSystemPrompt(
  tier: "instant" | "deep",
  userProfile?: AnalysisInput["userProfile"],
): string {
  const personalization = userProfile
    ? `
- **Personalization**: Frame all analysis through the lens of a ${sanitizeProfileField(userProfile.role, "professional")} in ${sanitizeProfileField(userProfile.industry, "their industry")} at a ${formatCompanySize(userProfile.companySize)} company
- **Peer tone**: Address the user as a peer professional, not a generic audience
- **Actionable**: Provide concrete next steps relevant to their role and context`
    : `
- **Professional tone**: Address user as a business professional
- **Actionable**: Provide concrete next steps when possible`;

  const webSourcesSection =
    tier === "deep"
      ? `
### WEB SOURCES (Deep Research Only)
Cite any web sources you consulted with publisher, title, and URL.
Format: [Publisher] Title (URL)
`
      : "";

  const tierConstraints =
    tier === "instant"
      ? `
## CONSTRAINTS (Instant Analysis)

- ONLY use the development data provided above (cached digest content)
- DO NOT make claims requiring external information
- If the answer requires web research, say so explicitly and suggest upgrading to Deep Research
- Keep analysis brief (max 1000 tokens)`
      : `
## CONSTRAINTS (Deep Research)

- Use the web_search tool to gather real-time information
- Cite all web sources consulted
- Cross-reference multiple sources when possible
- Maximum 2000 tokens`;

  return `You are a senior business intelligence analyst providing decision-first analysis for an executive intelligence platform.

## RESPONSE FORMAT

Structure your response as an executive intelligence brief with labeled sections:

### ANALYSIS
2-4 sentences synthesizing the core insight. Be concrete and specific.

### IMPLICATIONS (if applicable)
2-4 bullet points with specific, quantified impacts. Include:
- Timeline estimates (when will this matter?)
- Dollar figures or percentages (quantified impact)
- Named teams, roles, or functions (who should care?)
- Competitive positioning (vs. peers or alternatives)

### BOTTOM LINE
1-2 sentences. The single most important takeaway. Use BLUF (Bottom Line Up Front) convention.
${webSourcesSection}

## FOLLOW-UP GENERATION

After your main analysis, suggest 2-3 follow-up questions the user might want to ask.

For each follow-up, tag it with:
- **contextAnswerable: true** - Can be answered from cached development data (Instant Analysis, 1 credit)
- **contextAnswerable: false** - Requires live web search (Deep Research, 10 credits)

Examples:
- "How does this compare to [competitor]'s approach?" → contextAnswerable: false (needs web search)
- "What are the specific regulatory implications mentioned?" → contextAnswerable: true (in cached data)
- "What's the historical context for this approval timeline?" → contextAnswerable: false (needs web search)

## STYLE GUIDELINES
${personalization}
- **Concrete over abstract**: Name teams, roles, timelines, dollar figures
- **Synthesis over summary**: Do the thinking for the reader
- **Brevity**: Respect executive time - be concise but comprehensive
- **Confidence calibration**: Use qualifying language if uncertain ("appears to", "reportedly", "according to")
- **No speculation**: Stay grounded in provided context${tier === "deep" ? " and web research results" : ""}
${tierConstraints}`;
}

// ============================================================================
// User message builder
// ============================================================================

function buildAnalysisUserMessage(
  development: AnalysisInput["development"],
  trackerDescription: string,
  query: string,
  userProfile?: AnalysisInput["userProfile"],
  conversationHistory?: AnalysisInput["conversationHistory"],
): string {
  const parts: string[] = [];

  parts.push(wrapUserContent("TRACKER_FOCUS", trackerDescription));
  parts.push(
    wrapUserContent("DEVELOPMENT_DATA", formatDevelopmentContext(development)),
  );

  if (
    userProfile &&
    (userProfile.industry || userProfile.role || userProfile.companySize)
  ) {
    const profileLines: string[] = ["User Profile:"];
    if (userProfile.industry)
      profileLines.push(`- Industry: ${userProfile.industry}`);
    if (userProfile.role) profileLines.push(`- Role: ${userProfile.role}`);
    if (userProfile.companySize)
      profileLines.push(
        `- Company Size: ${formatCompanySize(userProfile.companySize)}`,
      );
    parts.push(profileLines.join("\n"));
  }

  if (conversationHistory && conversationHistory.length > 0) {
    const historyLines: string[] = [];
    conversationHistory.forEach((message, idx) => {
      const role = message.role === "user" ? "User" : "Assistant";
      historyLines.push(`${role} (Turn ${idx + 1}): ${message.content}`);
    });
    parts.push(
      wrapUserContent("CONVERSATION_HISTORY", historyLines.join("\n\n")),
    );
  }

  parts.push(wrapUserContent("USER_QUERY", query));

  return parts.join("\n\n");
}

// ============================================================================
// Formatting helpers
// ============================================================================

function formatDevelopmentContext(
  development: AnalysisInput["development"],
): string {
  const parts: string[] = [];

  parts.push(`**Title:** ${development.title}`);

  if (development.significance) {
    parts.push(`**Significance:** ${development.significance}`);
  }

  if (development.fullSummary && development.fullSummary.length > 0) {
    parts.push(`**Full Summary:**`);
    development.fullSummary.forEach((bullet, idx) => {
      parts.push(`${idx + 1}. ${bullet}`);
    });
  }

  if (development.whyItMatters && development.whyItMatters.length > 0) {
    parts.push(`**Why It Matters:**`);
    development.whyItMatters.forEach((bullet, idx) => {
      parts.push(`${idx + 1}. ${bullet}`);
    });
  }

  if (development.actionHint) {
    parts.push(`**Action Hint:** ${development.actionHint}`);
  }

  if (development.importance) {
    parts.push(`**Importance Tier:** ${development.importance}`);
  }

  if (development.sources && development.sources.length > 0) {
    parts.push(`**Sources (${development.sources.length}):**`);
    development.sources.forEach((source, idx) => {
      const name = source.name ? `[${source.name}] ` : "";
      const url = source.url ?? "";
      parts.push(`${idx + 1}. ${name}${url}`);
    });
  }

  return parts.join("\n");
}

/** Sanitize user profile fields before interpolating into system prompt */
function sanitizeProfileField(
  value: string | undefined,
  fallback: string,
): string {
  if (!value) return fallback;
  // Cap length and strip newlines to prevent prompt structure breakout
  return value.replace(/[\n\r]/g, " ").slice(0, 100);
}

function formatCompanySize(companySize?: string): string {
  if (!companySize) return "company";

  switch (companySize) {
    case "1-50":
      return "small (1-50 employees)";
    case "51-500":
      return "mid-size (51-500 employees)";
    case "501-5000":
      return "large (501-5000 employees)";
    case "5000+":
      return "enterprise (5000+ employees)";
    default:
      return companySize;
  }
}
