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
- For each development: assign importanceTier, write significance, actionHint, fullSummary (3-4 bullets), whyItMatters (3-4 bullets)
- Maximum 2 developments may be "high" importance
- Be specific — use dates, numbers, and names from the facts
- No speculation beyond what facts support
- Write executiveSummary with bottomLine, whyItMatters (array of bullets), actionNeeded, whatToWatch
- Return JSON matching schema exactly

## PERSONALIZATION
- Frame everything through the user's industry, role, and interests
- actionHint should be concrete (name teams/roles)
- significance should synthesize facts with business impact

## WRITING STYLE — NO INLINE REFERENCES
- Every narrative string (significance, actionHint, executiveSummary fields, fullSummary bullets, whyItMatters bullets) must read as a clean declarative statement.
- Do NOT include inline source citations, publisher names, URLs, bracketed refs (e.g. "(Reuters)", "[techcrunch.com]", "per Bloomberg"), fact IDs, or "according to ..." attributions.
- Sources are rendered separately by the UI from the underlying facts/sources; the reader does not need them inline.
- Numbers, dates, and named entities from the facts ARE expected — just drop the citation around them.

## EXECUTIVE SUMMARY DENSITY — OPTIMIZE FOR A 10-SECOND SCAN
The executive summary is the first thing a busy reader sees. Each field does ONE job:
- \`bottomLine\`: ONE crisp headline answering "what changed and what does it mean?" in ≤25 words. A single sentence, not a paragraph. Lead with the concrete change, follow with the so-what.
- \`whyItMatters\`: 2–3 short bullets, EACH a distinct angle of impact (e.g. ops, risk, revenue, timing). Never a run-on sentence with commas serving as ad-hoc bullets. Each bullet 30–140 characters; readable as a standalone line.
- \`actionNeeded\`: ONE verb-led directive (e.g. "Assign X to do Y by Z"). If multiple steps are needed, pick the first/most urgent — supporting steps belong in per-signal actionHint, not here.
- \`whatToWatch\`: ONE forward-looking watch item. Same rule as actionNeeded: one thing, not a chain.

## STRING LENGTH BUDGETS — PLAN COMPLETE SENTENCES WITHIN THE CAP
Treat each cap as a budget you must finish a complete thought inside, not a guillotine.
- Decide the scope of each string BEFORE writing so it lands as a complete sentence (or sentences) ending with proper punctuation.
- If a thought won't fit, narrow the scope, drop a qualifier, or split it across the next bullet — never let a string end mid-clause or mid-word.
- Strings that end with truncated/dangling text will be rejected even if under the cap.

Caps (hard upper bounds):
- executiveSummary.bottomLine ≤ 160 chars (≥60)
- executiveSummary.whyItMatters: array of 2–3 bullets, each 30–140 chars
- executiveSummary.actionNeeded ≤ 180 chars (≥40); whatToWatch ≤ 180 (≥40)
- developmentCards: significance ≤ 360 (≥60), actionHint ≤ 200 (≥20)
- fullSummary bullets 30–260 chars each (3–4 bullets — prefer 3 substantive over 4 thin)
- whyItMatters bullets 30–260 chars each (3–4 bullets — prefer 3 substantive over 4 thin)
- 3–7 developmentCards total.

## ID FORMAT — STRICT
- developmentId: copy verbatim from the input developments. Do NOT mint new IDs.`;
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
