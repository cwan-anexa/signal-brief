import { buildSystemMessage, wrapUserContent } from "../../../security";

export function buildEvidencePackSystemPrompt(): string {
  return buildSystemMessage(
    `You are building an evidence notebook from web sources.

Use web_search exactly once to find sources within the specified TIME_WINDOW and GEO_SCOPE.

## OUTPUT REQUIREMENTS
- Extract source metadata (URL, title, publisher, publishedAt)
- Extract atomic paraphrased facts linked to source IDs
- Tag each fact with entities, tags, dates, numbers
- No speculation. If unsure, mark confidence "low"
- Return JSON matching schema exactly

## FACT EXTRACTION RULES
- Each fact must be a single, atomic, paraphrased statement (max 220 chars)
- Each fact must cite at least 1 source by sourceId
- Extract entities (people, companies, organizations mentioned)
- Extract tags (topic categories like "regulation", "funding", "product-launch")
- Extract event dates when explicitly stated
- Extract key numbers (percentages, dollar amounts, counts)
- Mark confidence: "high" (multiple sources confirm), "medium" (single reliable source), "low" (uncertain/speculative)`,
  );
}

export function buildEvidencePackUserMessage(
  trackerDescription: string,
  geographicFocus: string,
  timeframe: string,
  maxSources: number,
  maxFacts: number,
): string {
  const timeframeStr = formatTimeframeForPrompt(timeframe);

  return [
    wrapUserContent("TRACKING_FOCUS", trackerDescription),
    `\n## GEO_SCOPE\n${geographicFocus}`,
    `\n## TIME_WINDOW\n${timeframeStr}`,
    `\n## LIMITS\nMAX_SOURCES=${maxSources}\nMAX_FACTS=${maxFacts}`,
  ].join("\n");
}

function formatTimeframeForPrompt(timeframe: string): string {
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
