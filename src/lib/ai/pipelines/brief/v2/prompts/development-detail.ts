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

## WRITING STYLE — NO INLINE REFERENCES
- Every narrative string (actionItems, outlook, suggestedFollowUps.label, freeFormExample) must read as a clean declarative statement or question.
- Do NOT include inline source citations, publisher names, URLs, bracketed refs (e.g. "(Reuters)", "[techcrunch.com]", "per Bloomberg"), fact IDs, or "according to ..." attributions.
- Sources are rendered separately by the UI from the underlying facts/sources; the reader does not need them inline.
- Numbers, dates, and named entities from the facts ARE expected — just drop the citation around them.

## STRING LENGTH BUDGETS — PLAN COMPLETE SENTENCES WITHIN THE CAP
Treat each cap as a budget you must finish a complete thought inside, not a guillotine.
- Decide the scope of each string BEFORE writing so it lands as a complete sentence (or sentences) ending with proper punctuation.
- If a thought won't fit, narrow the scope, drop a qualifier, or split it across the next item — never let a string end mid-clause or mid-word.
- Strings that end with truncated/dangling text will be rejected even if under the cap.

Caps (must land between the lower and upper bound — lower bound enforces substantive content, upper bound prevents run-ons):
- actionItems: 20–180 chars each (2–4 items)
- outlook: 20–220 chars each (1–3 items)
- suggestedFollowUps.label: 10–160 chars (2–3 items)
- freeFormExample: 15–160 chars

## ID FORMAT — STRICT
- developmentId: copy verbatim from the input development (a short token like "d1"). MAX 40 CHARS. Never a slug or headline.
- promptKey: short snake_case identifier, MAX 80 CHARS (e.g., "regulatory_impact", "vendor_risk").`;
}

export function buildDevelopmentDetailUserMessage(
  developmentHeadline: string,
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
      development: { headline: developmentHeadline },
      supportingFacts,
      sources,
    }),
  );

  return parts.join("\n\n");
}
