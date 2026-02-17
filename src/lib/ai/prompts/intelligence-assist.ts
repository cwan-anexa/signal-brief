/**
 * Intelligence Assist Prompt Template
 *
 * Generates structured prompts for Intelligence Assist queries on development pages.
 * This feature replaces the generic chat interface with a decision-first analysis framework.
 *
 * Key Design Principles:
 * 1. Decision-first: Analysis → Implications → Bottom Line (executive brief format)
 * 2. User-contextualized: Incorporates industry, role, company size when available
 * 3. Two-tier system: Instant (context-only) vs Deep (with live web search)
 * 4. Multi-turn aware: Handles conversation history for follow-ups
 * 5. Follow-up generation: Suggests 2-3 contextAnswerable-tagged questions
 *
 * @see docs/design/ux/Legacy/development-page-design.md (Intelligence Assist API, lines 548-577)
 */

import type { ConversationMessage } from "@/contracts/intelligence-assist";

/**
 * Development data structure (from digest JSONB)
 */
export interface DevelopmentData {
  id: string;
  title: string;
  fullSummary?: string[];
  whyItMatters?: string[];
  significance?: string;
  actionHint?: string;
  importance?: "high" | "medium" | "low";
  sources?: Array<{
    url?: string;
    title?: string;
    publisher?: string;
  }>;
}

/**
 * User profile data (for personalization)
 */
export interface UserProfile {
  industry?: string;
  role?: string;
  companySize?: string;
}

/**
 * Parameters for building the Intelligence Assist prompt
 */
export interface IntelligenceAssistPromptParams {
  /** Development being analyzed */
  development: DevelopmentData;
  /** Tracker context (the intelligence recipe) */
  trackerDescription: string;
  /** User's question or selected prompt */
  query: string;
  /** Query tier: "instant" (context-only) or "deep" (web-search) */
  tier: "instant" | "deep";
  /** User profile for personalization (optional) */
  userProfile?: UserProfile;
  /** Conversation history for multi-turn interactions (optional) */
  conversationHistory?: ConversationMessage[];
}

/**
 * Builds an Intelligence Assist prompt with dynamic inputs
 *
 * @param params - Configuration for the intelligence assist prompt
 * @returns Formatted prompt string for AI consumption
 *
 * @example
 * ```ts
 * const prompt = buildIntelligenceAssistPrompt({
 *   development: {
 *     id: "dev_123",
 *     title: "FDA Approves First AI Diagnostic Tool",
 *     fullSummary: ["FDA granted 510(k) clearance...", "..."],
 *     whyItMatters: ["This approval sets a regulatory precedent...", "..."],
 *     significance: "First AI diagnostic cleared for clinical use",
 *     sources: [{ url: "https://...", title: "...", publisher: "..." }]
 *   },
 *   trackerDescription: "Track AI developments in healthcare",
 *   query: "What's the competitive impact on our cardiology AI product?",
 *   tier: "instant",
 *   userProfile: { industry: "Healthcare", role: "Product", companySize: "51-500" }
 * });
 * ```
 */
export function buildIntelligenceAssistPrompt(
  params: IntelligenceAssistPromptParams
): string {
  const {
    development,
    trackerDescription,
    query,
    tier,
    userProfile,
    conversationHistory = [],
  } = params;

  // Format development context
  const developmentContext = formatDevelopmentContext(development);

  // Format user profile (if available)
  const profileContext = formatUserProfile(userProfile);

  // Format conversation history (if any)
  const historyContext = formatConversationHistory(conversationHistory);

  // Tier-specific instructions
  const tierInstructions = formatTierInstructions(tier);

  return `You are a senior business intelligence analyst providing decision-first analysis for an executive intelligence platform.

## CONTEXT

### Tracker Focus
${trackerDescription}

### Development Being Analyzed
${developmentContext}

${profileContext}

${historyContext}

## YOUR TASK

Answer the user's question using the structured Intelligence Brief format:

**User Question:**
${query}

${tierInstructions}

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

${tier === "deep" ? `
### WEB SOURCES (Deep Research Only)
Cite any web sources you consulted with publisher, title, and URL.
Format: [Publisher] Title (URL)
` : ""}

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

${userProfile ? `
- **Personalization**: Frame all analysis through the lens of a ${userProfile.role || "professional"} in ${userProfile.industry || "their industry"} at a ${formatCompanySize(userProfile.companySize)} company
- **Peer tone**: Address the user as a peer professional, not a generic audience
- **Actionable**: Provide concrete next steps relevant to their role and context
` : `
- **Professional tone**: Address user as a business professional
- **Actionable**: Provide concrete next steps when possible
`}
- **Concrete over abstract**: Name teams, roles, timelines, dollar figures
- **Synthesis over summary**: Do the thinking for the reader
- **Brevity**: Respect executive time - be concise but comprehensive
- **Confidence calibration**: Use qualifying language if uncertain ("appears to", "reportedly", "according to")
- **No speculation**: Stay grounded in provided context${tier === "deep" ? " and web research results" : ""}

${tier === "instant" ? `
## CONSTRAINTS (Instant Analysis)

- ONLY use the development data provided above (cached digest content)
- DO NOT make claims requiring external information
- If the answer requires web research, say so explicitly and suggest upgrading to Deep Research
- Keep analysis brief (max 1000 tokens)
` : `
## CONSTRAINTS (Deep Research)

- Use the web_search tool to gather real-time information
- Cite all web sources consulted
- Cross-reference multiple sources when possible
- Maximum 2000 tokens
`}`;
}

/**
 * Formats development data into readable context
 */
function formatDevelopmentContext(development: DevelopmentData): string {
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

  if (development.sources) {
    parts.push(`**Sources (${development.sources.length}):**`);
    if (development.sources.length > 0) {
      development.sources.forEach((source, idx) => {
        const publisher = source.publisher ? `[${source.publisher}] ` : "";
        const title = source.title || "Source";
        const url = source.url || "";
        parts.push(`${idx + 1}. ${publisher}${title} (${url})`);
      });
    }
  }

  return parts.join("\n");
}

/**
 * Formats user profile into personalization context
 */
function formatUserProfile(userProfile?: UserProfile): string {
  if (!userProfile || (!userProfile.industry && !userProfile.role && !userProfile.companySize)) {
    return "";
  }

  const parts: string[] = ["### User Profile"];

  if (userProfile.industry) {
    parts.push(`- **Industry:** ${userProfile.industry}`);
  }

  if (userProfile.role) {
    parts.push(`- **Role:** ${userProfile.role}`);
  }

  if (userProfile.companySize) {
    parts.push(`- **Company Size:** ${formatCompanySize(userProfile.companySize)}`);
  }

  return parts.join("\n");
}

/**
 * Formats conversation history for multi-turn interactions
 */
function formatConversationHistory(conversationHistory: ConversationMessage[]): string {
  if (conversationHistory.length === 0) {
    return "";
  }

  const parts: string[] = ["### Conversation History"];

  conversationHistory.forEach((message, idx) => {
    const role = message.role === "user" ? "User" : "Assistant";
    parts.push(`**${role} (Turn ${idx + 1}):** ${message.content}`);
  });

  return parts.join("\n\n");
}

/**
 * Formats tier-specific instructions
 */
function formatTierInstructions(tier: "instant" | "deep"): string {
  if (tier === "instant") {
    return `**Query Tier:** Instant Analysis (context-only, no web search)
- Use ONLY the cached development data provided above
- If the question requires external information, acknowledge this limitation
- Suggest upgrading to Deep Research (10 credits) for questions requiring live web data`;
  } else {
    return `**Query Tier:** Deep Research (with live web search)
- Use the web_search tool to gather real-time information beyond cached data
- Cross-reference multiple sources for accuracy
- Cite all web sources consulted in the WEB SOURCES section`;
  }
}

/**
 * Formats company size for human readability
 */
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

/**
 * Example usage for testing and documentation
 *
 * @internal
 */
export function getExamplePrompt(): string {
  return buildIntelligenceAssistPrompt({
    development: {
      id: "dev_fda_ai_cardio",
      title: "FDA Approves First AI Diagnostic Tool for Heart Disease",
      fullSummary: [
        "The FDA granted 510(k) clearance to CardioAI, an AI-powered diagnostic tool that analyzes echocardiograms to detect heart disease with 94% accuracy, according to clinical trials involving 10,000 patients across 50 hospitals.",
        "MedTech Corp's CEO announced plans to deploy the tool in 200 US hospitals by Q3 2025, starting with partnerships at Mayo Clinic and Cleveland Clinic.",
      ],
      whyItMatters: [
        "This approval sets a regulatory precedent for AI diagnostics, likely accelerating FDA reviews for similar tools in oncology and neurology.",
        "MedTech Corp gains first-mover advantage in a cardiac AI market projected to reach $2.3B by 2028 (Bloomberg Intelligence).",
      ],
      significance:
        "First AI diagnostic cleared for clinical cardiology use, potentially reducing diagnostic wait times by 40%.",
      actionHint:
        "Cardiology and radiology departments should evaluate integration timelines.",
      importance: "high",
      sources: [
        {
          url: "https://techcrunch.com/2025/01/28/fda-approves-cardioai",
          title: "FDA Clears First AI Heart Disease Diagnostic",
          publisher: "TechCrunch",
        },
        {
          url: "https://reuters.com/healthcare/fda-ai-approval-2025",
          title: "MedTech Corp Wins FDA Approval for AI Tool",
          publisher: "Reuters",
        },
      ],
    },
    trackerDescription:
      "Track AI developments in healthcare, focusing on FDA approvals, clinical trials, and AI diagnostic tools",
    query: "What's the competitive impact on our cardiology AI product roadmap?",
    tier: "instant",
    userProfile: {
      industry: "Healthcare",
      role: "Product",
      companySize: "51-500",
    },
  });
}
