import { buildSystemMessage, wrapUserContent } from "../../../security";

export function buildQAResponseSystemPrompt(): string {
  return buildSystemMessage(
    `Answer the user's question using ONLY the provided context and facts.

## RULES
- Cite usedFactIds for every claim you make
- If the question cannot be answered from provided facts, set needsWeb=true
- When needsWeb=true, propose 1-3 suggestedWebQueries for follow-up research
- Generate 2-3 follow-up questions with contextAnswerable flag
- analysis: 2-4 sentences synthesizing the answer
- bottomLine: 1-2 sentence BLUF summary
- implications: optional, 1-4 specific impacts with quantification
- Return JSON matching schema exactly`,
  );
}

export function buildQAResponseUserMessage(
  question: string,
  retrievedFacts: Array<{ factId: string; text: string; score: number }>,
  digestContext?: {
    executiveSummary?: Record<string, string>;
    developmentHeadline?: string;
  },
  conversationHistory?: Array<{ role: string; content: string }>,
): string {
  const parts: string[] = [];

  if (digestContext) {
    parts.push(
      wrapUserContent("DIGEST_CONTEXT", JSON.stringify(digestContext)),
    );
  }

  if (conversationHistory?.length) {
    parts.push(
      wrapUserContent(
        "CONVERSATION_HISTORY",
        conversationHistory
          .map((m, i) => `${m.role} (Turn ${i + 1}): ${m.content}`)
          .join("\n\n"),
      ),
    );
  }

  parts.push(
    wrapUserContent(
      "RETRIEVED_FACTS",
      retrievedFacts
        .map((f) => `[${f.factId}] (score: ${f.score.toFixed(2)}) ${f.text}`)
        .join("\n"),
    ),
  );

  parts.push(wrapUserContent("QUESTION", question));

  return parts.join("\n\n");
}
