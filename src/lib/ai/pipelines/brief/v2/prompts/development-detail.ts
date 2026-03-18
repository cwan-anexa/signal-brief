import { buildSystemMessage, wrapUserContent } from "../../../security";
import type { EvidencePackOutput } from "../schemas/evidence-pack";

export function buildDevelopmentDetailSystemPrompt(): string {
  return buildSystemMessage(
    `Expand one development using ONLY the provided facts and sources.

## RULES
- Generate actionItems (2-4): specific, role-attributed tasks (e.g., "Engineering: Review API changes")
- Generate outlook (1-3): forward-looking signals and trends to monitor
- Generate suggestedFollowUps (2-3): questions with contextAnswerable flag
  - contextAnswerable: true = answerable from cached data (1 credit)
  - contextAnswerable: false = requires web search (10 credits)
- Generate freeFormExample: a concrete example question for the input placeholder
- Personalize actions/outlook to user context
- If information insufficient, note "not in evidence snapshot"
- Return JSON matching schema exactly`,
  );
}

export function buildDevelopmentDetailUserMessage(
  developmentHeadline: string,
  developmentBullets: string[],
  supportingFacts: EvidencePackOutput["facts"],
  sources: EvidencePackOutput["sources"],
  userContext?: { industry?: string; role?: string; companySize?: string },
): string {
  const parts: string[] = [];

  if (userContext) {
    const contextLines: string[] = [];
    if (userContext.industry)
      contextLines.push(`Industry: ${userContext.industry}`);
    if (userContext.role) contextLines.push(`Role: ${userContext.role}`);
    if (userContext.companySize)
      contextLines.push(`Company Size: ${userContext.companySize}`);
    if (contextLines.length > 0) {
      parts.push(wrapUserContent("USER_CONTEXT", contextLines.join("\n")));
    }
  }

  parts.push(
    JSON.stringify({
      development: {
        headline: developmentHeadline,
        bullets: developmentBullets,
      },
      supportingFacts,
      sources,
    }),
  );

  return parts.join("\n\n");
}
