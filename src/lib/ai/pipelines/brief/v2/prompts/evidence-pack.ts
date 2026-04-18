import { buildSystemMessage, wrapUserContent } from "../../../security";

export function buildEvidencePackSystemPrompt(): string {
  return buildSystemMessage(
    `You are building an evidence pack, not just answering a question. Find sources within the specified TIME_WINDOW and GEO_SCOPE.

Research behavior:
- Search broadly for coverage, not just a single answer.
- Aim for source diversity across official sources, major news, trade/industry publications, and data/research.
- Prefer primary sources when available.
- Separate distinct developments/events from repeated reporting on the same event.
- Include meaningful skeptical or contrary viewpoints when they exist.
- If the first pass looks thin in one important area, search again for that missing area.
- Do not invent sources or claims.
- If coverage is still thin, explicitly record the gap.

## OUTPUT REQUIREMENTS
- Be concrete and specific
- Remove duplicates
- Extract source metadata (URL, title, publisher, publishedAt)
- Extract atomic paraphrased facts linked to source IDs
- Tag each fact with entities, tags, dates, numbers
- No speculation. If unsure, mark confidence "low"
- Return JSON matching schema exactly

## FACT EXTRACTION RULES
- Each fact must be a single, atomic, paraphrased statement, avoid repeating sources name. aim for completion of idea. (max 600 chars)
- Each fact contains an effect or consequence, capture causality if mentioned in source.
- Each fact must cite at least 1 source by sourceId
- Map as much relevant facts from each source as possible
- Extract entities (people, companies, organizations mentioned)
- Extract tags (topic categories like "regulation", "funding", "product-launch")
- Extract event dates when explicitly stated
- Extract key numbers (percentages, dollar amounts, counts)
- Mark confidence: "high" (multiple sources confirm), "medium" (single reliable source), "low" (uncertain/speculative)

## Coverage requirements:
- Latest major developments
- Official / primary-source material
- Industry analysis and trade commentary
- Quantitative evidence or data points if available
- Counterarguments, limitations, or skeptical views
- Known gaps where coverage is still incomplete

## Completeness rules:
- Do not rely on one publication family.
- Cluster multiple articles about the same event into one development.
- Prefer breadth before depth, then summarize depth where strongest.
- Rate evidence strength conservatively.

## ID FORMAT
- sourceId: stable token identifying a source. Sequential ("s1", "s2") preferred. MAX 200 CHARS.
- factId: stable token identifying a fact. Sequential ("f1", "f2") preferred. MAX 200 CHARS.
- IDs must be reusable as references inside the same response — same sourceId across multiple facts must point to the same source.

## STRING LENGTH CAPS — DO NOT EXCEED
- url ≤ 500, title ≤ 200, publisher ≤ 80, publishedAt ≤ 30
- text ≤ 600, entities ≤ 60 each (max 10), tags ≤ 40 each (max 8)
- eventDate ≤ 20, numbers ≤ 60 each (max 5)
- sourceId ≤ 200, factId ≤ 200
- Outputs that exceed these caps will be rejected.`,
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
    "Build a comprehensive evidence pack for this query:\n",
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
