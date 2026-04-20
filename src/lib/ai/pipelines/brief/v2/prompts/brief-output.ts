import { wrapUserContent } from "../../../security";
import type { DevelopmentsCoreOutput } from "../schemas/developments-core";
import type { EvidencePackOutput } from "../schemas/evidence-pack";

// Internal stage: input is pipeline-internal (B2 consumes B1 + A outputs).
// User context (industry/role/companySize) is structured, not free-form.
// Anti-extraction directive intentionally omitted to save tokens.
export function buildBriefOutputSystemPrompt(): string {
  return `Generate a personalized executive digest from the provided developments and facts.

## RULES
- Do NOT change developments or facts. Only add personalized layers.
- For each development: assign importanceTier, write significance, actionHint, fullSummary (3-5 bullets), whyItMatters (3-5 bullets)
- Maximum 2 developments may be "high" importance
- Be specific — use dates, numbers, and names from the facts
- No speculation beyond what facts support
- Write executiveSummary with bottomLine, whyItMatters, actionNeeded, whatToWatch
- Return JSON matching schema exactly

## PERSONALIZATION
- Frame everything through the user's industry, role, and interests
- actionHint should be concrete (name teams/roles)
- significance should synthesize facts with business impact

## ID FORMAT — STRICT
- developmentId: copy verbatim from the input developments. Do NOT mint new IDs.

## STRING LENGTH CAPS — DO NOT EXCEED
- executiveSummary: bottomLine ≤ 320, whyItMatters ≤ 320, actionNeeded ≤ 240, whatToWatch ≤ 240
- developmentCards: significance ≤ 360, actionHint ≤ 200
- fullSummary bullets ≤ 260 each (3–5 bullets)
- whyItMatters bullets ≤ 260 each (3–5 bullets)
- 3–7 developmentCards total. Outputs that exceed any cap will be rejected.`;
}

export function buildBriefOutputUserMessage(
  developments: DevelopmentsCoreOutput,
  topFacts: EvidencePackOutput["facts"],
  userContext?: {
    industry?: string;
    role?: string;
    companySize?: string;
    interests?: string[];
  },
): string {
  const parts: string[] = [];

  if (userContext) {
    const contextLines: string[] = [];
    if (userContext.industry)
      contextLines.push(`Industry: ${userContext.industry}`);
    if (userContext.role) contextLines.push(`Role: ${userContext.role}`);
    if (userContext.companySize)
      contextLines.push(`Company Size: ${userContext.companySize}`);
    if (userContext.interests?.length)
      contextLines.push(`Interests: ${userContext.interests.join(", ")}`);
    if (contextLines.length > 0) {
      parts.push(wrapUserContent("USER_CONTEXT", contextLines.join("\n")));
    }
  }

  parts.push(
    JSON.stringify({
      developments: developments.developments,
      topFacts: topFacts,
    }),
  );

  return parts.join("\n\n");
}
