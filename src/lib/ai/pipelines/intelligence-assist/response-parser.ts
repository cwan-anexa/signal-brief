import type { FollowUp, WebSource } from "@/contracts/intelligence-assist";

/**
 * Parse structured Intelligence Assist response from AI.
 * Extracts ANALYSIS, IMPLICATIONS, BOTTOM LINE, WEB SOURCES, FOLLOW-UPS sections.
 */
export function parseIntelligenceResponse(
  response: string,
  tier: "instant" | "deep",
): {
  analysis: string;
  implications?: string[];
  bottomLine: string;
  webSources?: WebSource[];
  followUps?: FollowUp[];
} {
  // Parse structured response (ANALYSIS → IMPLICATIONS → BOTTOM LINE → WEB SOURCES → FOLLOW-UPS)
  const sections = {
    analysis: "",
    implications: [] as string[],
    bottomLine: "",
    webSources: [] as WebSource[],
    followUps: [] as FollowUp[],
  };

  // Extract ANALYSIS section
  const analysisMatch = response.match(
    /ANALYSIS[:\n]+([\s\S]*?)(?=IMPLICATIONS|BOTTOM LINE|WEB SOURCES|FOLLOW-?UPS?|$)/i,
  );
  if (analysisMatch) {
    sections.analysis = analysisMatch[1].trim();
  }

  // Extract IMPLICATIONS section
  const implicationsMatch = response.match(
    /IMPLICATIONS[:\n]+([\s\S]*?)(?=BOTTOM LINE|WEB SOURCES|FOLLOW-?UPS?|$)/i,
  );
  if (implicationsMatch) {
    const implText = implicationsMatch[1].trim();
    sections.implications = implText
      .split(/\n/)
      .map((line) => line.replace(/^[-•*]\s*/, "").trim())
      .filter((line) => line.length > 0);
  }

  // Extract BOTTOM LINE section
  const bottomLineMatch = response.match(
    /BOTTOM LINE[:\n]+([\s\S]*?)(?=WEB SOURCES|FOLLOW-?UPS?|$)/i,
  );
  if (bottomLineMatch) {
    sections.bottomLine = bottomLineMatch[1].trim();
  }

  // Extract WEB SOURCES section (deep tier only)
  if (tier === "deep") {
    const webSourcesMatch = response.match(
      /WEB SOURCES[:\n]+([\s\S]*?)(?=FOLLOW-?UPS?|$)/i,
    );
    if (webSourcesMatch) {
      const sourcesText = webSourcesMatch[1].trim();
      // Parse format: "- [Title](url) - Publisher"
      const sourceLines = sourcesText.split(/\n/).filter((line) => line.trim());
      sections.webSources = sourceLines
        .map((line) => {
          const match = line.match(/\[([^\]]+)\]\(([^)]+)\)(?:\s*-\s*(.+))?/);
          if (match) {
            const source: WebSource = {
              url: match[2],
              title: match[1],
              publisher: match[3]?.trim(),
            };
            return source;
          }
          return null;
        })
        .filter((s): s is WebSource => s !== null);
    }
  }

  // Extract FOLLOW-UPS section
  const followUpsMatch = response.match(/FOLLOW-?UPS?[:\n]+([\s\S]*?)$/i);
  if (followUpsMatch) {
    const followUpsText = followUpsMatch[1].trim();
    const followUpLines = followUpsText
      .split(/\n/)
      .filter((line) => line.trim());
    sections.followUps = followUpLines.map((line) => {
      const cleanLine = line.replace(/^[-•*]\s*/, "").trim();
      // Check if marked as context-answerable
      const isContextAnswerable =
        cleanLine.includes("[Context]") || cleanLine.includes("(Context)");
      const question = cleanLine
        .replace(/\[Context\]|\(Context\)/gi, "")
        .trim();
      return {
        question,
        contextAnswerable: isContextAnswerable,
      };
    });
  }

  // Fallback: if no structured sections found, use entire response as analysis
  if (!sections.analysis && !sections.bottomLine) {
    sections.analysis = response;
    sections.bottomLine = "See analysis above for details.";
  }

  return sections;
}
