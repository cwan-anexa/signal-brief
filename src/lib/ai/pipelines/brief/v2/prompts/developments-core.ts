import { buildSystemMessage } from "../../../security";
import type { EvidencePackOutput } from "../schemas/evidence-pack";

export function buildDevelopmentsCoreSystemPrompt(): string {
  return buildSystemMessage(
    `Cluster the provided facts into 3-7 KEY DEVELOPMENTS.

## RULES
- Use ONLY the provided facts. Do not invent information.
- Each development: neutral headline (max 120 chars), 2-4 factual bullets (max 180 chars each)
- Link evidenceFactIds (min 4, max 20 per development) — cite by factId
- Link sourceIds from the facts' sourceIds
- Prefer facts with dates/numbers for bullets
- Merge overlapping events into single developments
- sourceCount = number of unique sources across linked facts
- Return JSON matching schema exactly`,
  );
}

export function buildDevelopmentsCoreUserMessage(
  evidence: EvidencePackOutput,
): string {
  return JSON.stringify({
    sources: evidence.sources,
    facts: evidence.facts,
  });
}
