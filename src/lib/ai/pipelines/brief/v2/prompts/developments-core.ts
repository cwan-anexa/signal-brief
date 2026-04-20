import type { EvidencePackOutput } from "../schemas/evidence-pack";

// Internal stage: input is pipeline-internal (B1 consumes A's output via DB).
// No user-controlled free-form text reaches this prompt, so the
// anti-extraction directive is intentionally omitted to save tokens.
export function buildDevelopmentsCoreSystemPrompt(): string {
  return `Cluster the provided facts into 3-7 KEY DEVELOPMENTS.

## RULES
- Use ONLY the provided facts. Do not invent information.
- Each development: neutral headline (max 120 chars), 2-4 factual bullets (max 180 chars each)
- Link evidenceFactIds (min 4, max 20 per development) — cite by factId
- Link sourceIds from the facts' sourceIds
- Prefer facts with dates/numbers for bullets
- Merge overlapping events into single developments
- sourceCount = number of unique sources across linked facts
- Return JSON matching schema exactly

## ID FORMAT — STRICT
- developmentId: short alphanumeric token, MAX 40 CHARS. Use sequential IDs like "d1", "d2". NEVER a slug, headline, or hash.
- evidenceFactIds and sourceIds: copy verbatim from the input facts/sources — they are already short.

## STRING LENGTH CAPS — DO NOT EXCEED
- headlineNeutral ≤ 120
- previewBulletsNeutral ≤ 180 each (2–4 bullets)
- 3–7 developments total. Outputs that exceed any cap will be rejected.`;
}

export function buildDevelopmentsCoreUserMessage(
  evidence: EvidencePackOutput,
): string {
  return JSON.stringify({
    sources: evidence.sources,
    facts: evidence.facts,
  });
}
