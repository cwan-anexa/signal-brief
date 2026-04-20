import { wrapUserContent } from "../../../security";
import type { EvidencePackOutput } from "../schemas/evidence-pack";

// Internal stage: input is pipeline-internal (B2 development + A facts/sources).
// User context (industry/role/companySize) is structured, not free-form.
// Anti-extraction directive intentionally omitted to save tokens.
export function buildDevelopmentDetailSystemPrompt(): string {
  return `Expand one development using ONLY the provided facts and sources.

## RULES
- Generate actionItems (2-4): specific, role-attributed tasks (e.g., "Engineering: Review API changes")
- Generate outlook (1-3): forward-looking signals and trends to monitor
- Generate suggestedFollowUps (2-3): questions with contextAnswerable flag
  - contextAnswerable: true = answerable from cached data (1 credit)
  - contextAnswerable: false = requires web search (10 credits)
- Generate freeFormExample: a concrete example question for the input placeholder
- Personalize actions/outlook to user context
- If information insufficient, note "not in evidence snapshot"
- Return JSON matching schema exactly

## ID FORMAT — STRICT
- developmentId: copy verbatim from the input development (a short token like "d1"). MAX 40 CHARS. Never a slug or headline.
- promptKey: short snake_case identifier, MAX 80 CHARS (e.g., "regulatory_impact", "vendor_risk").

## STRING LENGTH CAPS — DO NOT EXCEED
- actionItems ≤ 180 each (2–4 items)
- outlook ≤ 220 each (1–3 items)
- suggestedFollowUps.label ≤ 160 (2–3 items)
- freeFormExample ≤ 160
- Outputs that exceed any cap will be rejected.`;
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
