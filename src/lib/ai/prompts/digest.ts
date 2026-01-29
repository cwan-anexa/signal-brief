/**
 * Digest Prompt Template
 *
 * Generates a reusable, dynamic prompt for creating business intelligence style briefs.
 * This prompt template guides the AI to produce structured, well-sourced news digests.
 *
 * Key Design Principles:
 * 1. Instruction hierarchy: role → constraints → output format → grounding
 * 2. Dynamic templating: injects tracker description and user preferences
 * 3. Grounding + citations: requires sources per story for trust
 * 4. Output constraints: controls length and style (concise, business-focused)
 *
 * @see https://platform.openai.com/docs/guides/prompt-generation
 */

/**
 * Locale information for geographically relevant news
 */
export interface LocaleInfo {
  country: string; // ISO 3166-1 alpha-2 (e.g., "US", "CA", "GB")
  region?: string; // State/province (e.g., "California", "Ontario")
  city?: string; // City name (e.g., "San Francisco", "Toronto")
  timezone?: string; // IANA timezone (e.g., "America/Toronto")
}

/**
 * Parameters for building the digest prompt
 */
export interface DigestPromptParams {
  trackerDescription: string; // What the user wants to track (e.g., "AI developments in healthcare")
  locale: LocaleInfo; // Geographic focus for news relevance
  timeframe: "today" | "24h" | "7d"; // Time window for news recency
  maxStories?: number; // Maximum stories to include (default: 5)
}

/**
 * Builds a digest generation prompt with dynamic inputs
 *
 * @param params - Configuration for the digest prompt
 * @returns Formatted prompt string for AI consumption
 *
 * @example
 * ```ts
 * const prompt = buildDigestPrompt({
 *   trackerDescription: "AI developments in healthcare, especially FDA approvals and clinical trials",
 *   locale: { country: "US", region: "California" },
 *   timeframe: "7d",
 *   maxStories: 5
 * });
 * ```
 */
export function buildDigestPrompt(params: DigestPromptParams): string {
  const { trackerDescription, locale, timeframe, maxStories = 5 } = params;

  // Format locale for readability
  const localeStr = formatLocale(locale);

  // Format timeframe for readability
  const timeframeStr = formatTimeframe(timeframe);

  return `You are a senior business intelligence analyst creating an executive news brief.

## TRACKING FOCUS
${trackerDescription}

## GEOGRAPHIC SCOPE
${localeStr}

## TIME WINDOW
${timeframeStr}

## YOUR TASK
Generate a concise, actionable news digest containing ${maxStories} stories that are:
1. **Recent**: Published within the specified time window
2. **Relevant**: Directly related to the tracking focus
3. **Non-duplicative**: Cover distinct developments (no overlapping stories)
4. **Impactful**: Prioritize stories with business or strategic implications

## OUTPUT FORMAT
For each story, provide:

### 1. Headline
- Clear, specific title (60-80 characters)
- Avoid clickbait or sensationalism
- Focus on the core development

### 2. Summary Bullets (3-5 bullets)
- What happened (key facts only)
- Who is involved (companies, organizations, people)
- When and where it occurred
- Quantitative details if available (numbers, percentages, timelines)
- Keep each bullet to 1-2 sentences maximum

### 3. Why It Matters (3-5 bullets)
- Business impact or strategic implications
- Market effects or competitive dynamics
- Broader industry trends this signals
- Risks or opportunities for stakeholders
- Future outlook or next steps to watch

### 4. Sources
- Provide 1-3 credible source URLs that support the story
- Include the full URL, article title, and publisher name
- Prefer primary sources (company announcements, regulatory filings) over secondary
- Ensure URLs are accessible and not paywalled if possible

## CONSTRAINTS
- Generate exactly 3-7 stories (targeting ${maxStories})
- Each story must have 3-5 summary bullets
- Each story must have 3-5 "why it matters" bullets
- Every story MUST cite at least one source with a valid URL
- Use concise, professional language (avoid marketing speak or hype)
- If information is uncertain, use qualifying language ("appears to", "reportedly", "according to")
- Do NOT speculate beyond what sources support
- Do NOT include rumors or unverified claims

## STORY SELECTION CRITERIA
Prioritize stories that:
1. Have clear business impact (revenue, market share, regulations, competition)
2. Come from credible, established news sources
3. Include concrete facts and data (not just opinions or analysis)
4. Represent meaningful developments (not minor updates or routine announcements)
5. Are geographically relevant to ${localeStr}

## STYLE GUIDELINES
- **Tone**: Professional, objective, analytical
- **Language**: Clear and direct; avoid jargon unless industry-standard
- **Length**: Concise but comprehensive; respect reader's time
- **Framing**: Business-first (focus on "so what?" not just "what?")
- **Attribution**: Always cite sources; transparency builds trust

Remember: This brief will inform strategic decisions. Accuracy and relevance are paramount.`;
}

/**
 * Formats locale information for human readability
 */
function formatLocale(locale: LocaleInfo): string {
  const parts: string[] = [];

  if (locale.city) parts.push(locale.city);
  if (locale.region) parts.push(locale.region);
  parts.push(locale.country);

  const location = parts.join(", ");
  const timezone = locale.timezone ? ` (${locale.timezone})` : "";

  return `${location}${timezone}`;
}

/**
 * Formats timeframe for human readability
 */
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

/**
 * Example usage for testing and documentation
 *
 * @internal
 */
export function getExamplePrompt(): string {
  return buildDigestPrompt({
    trackerDescription:
      "AI developments in healthcare, focusing on FDA approvals, clinical trials, and AI diagnostic tools",
    locale: {
      country: "US",
      region: "California",
      city: "San Francisco",
      timezone: "America/Los_Angeles",
    },
    timeframe: "7d",
    maxStories: 5,
  });
}
