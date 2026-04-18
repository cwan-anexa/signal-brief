/**
 * Unit tests for render-adapters.ts
 *
 * Seeded from the shared fixtures in v2/__tests__/fixtures/.
 * No DB, no I/O — pure field-mapping assertions.
 */

import {
  toBriefDeliveryResponse,
  toSignal,
  toDevelopmentDetail,
  type EvidenceSource,
} from "@/lib/ai/pipelines/brief/v2/playground/render-adapters";
import {
  BRIEF_OUTPUT_FIXTURE,
  EVIDENCE_PACK_OUTPUT_FIXTURE,
} from "@/lib/ai/pipelines/brief/v2/__tests__/fixtures";
import { BriefDeliveryResponseSchema, SignalSchema } from "@/contracts/digest";
import { DevelopmentDetailOutputSchema } from "@/lib/ai/pipelines/brief/v2/schemas/development-detail";
import type { DevelopmentDetailOutput } from "@/lib/ai/pipelines/brief/v2/schemas/development-detail";

// ---------------------------------------------------------------------------
// Shared fixtures
// ---------------------------------------------------------------------------

const EVIDENCE_SOURCES: EvidenceSource[] =
  EVIDENCE_PACK_OUTPUT_FIXTURE.sources.map((s) => ({
    sourceId: s.sourceId,
    url: s.url,
    title: s.title,
    publisher: s.publisher,
  }));

const SAMPLE_DETAIL_OUTPUT: DevelopmentDetailOutput = {
  developmentId: "dev-regulation",
  actionItems: [
    "Begin EU AI Act risk assessment for high-risk AI systems.",
    "Consult legal team on 90-day submission window.",
  ],
  outlook: ["Expect further APAC regulatory tightening through 2027."],
  suggestedFollowUps: [
    {
      label: "What are the highest-risk AI systems we operate?",
      promptKey: "highest_risk_systems",
      contextAnswerable: true,
    },
    {
      label: "How do APAC frameworks compare to EU AI Act?",
      promptKey: "apac_vs_eu",
      contextAnswerable: false,
    },
  ],
  freeFormExample: "How does this affect our hiring automation tools?",
};

// ---------------------------------------------------------------------------
// toBriefDeliveryResponse
// ---------------------------------------------------------------------------

describe("toBriefDeliveryResponse", () => {
  it("validates against BriefDeliveryResponseSchema with evidence sources", () => {
    const result = toBriefDeliveryResponse({
      briefOutput: BRIEF_OUTPUT_FIXTURE,
      evidenceSources: EVIDENCE_SOURCES,
    });

    const parsed = BriefDeliveryResponseSchema.safeParse(result);
    expect(parsed.success).toBe(true);
  });

  it("validates against BriefDeliveryResponseSchema without evidence sources", () => {
    const result = toBriefDeliveryResponse({
      briefOutput: BRIEF_OUTPUT_FIXTURE,
    });

    const parsed = BriefDeliveryResponseSchema.safeParse(result);
    expect(parsed.success).toBe(true);
  });

  it("produces one signal per developmentCard", () => {
    const result = toBriefDeliveryResponse({
      briefOutput: BRIEF_OUTPUT_FIXTURE,
      evidenceSources: EVIDENCE_SOURCES,
    });
    expect(result.signals).toHaveLength(
      BRIEF_OUTPUT_FIXTURE.developmentCards.length,
    );
  });

  it("sets placeholder IDs for briefId and trackerId", () => {
    const result = toBriefDeliveryResponse({
      briefOutput: BRIEF_OUTPUT_FIXTURE,
    });
    expect(result.id).toBe("playground");
    expect(result.trackerId).toBe("playground");
  });

  it("maps executiveSummary to the summary field", () => {
    const result = toBriefDeliveryResponse({
      briefOutput: BRIEF_OUTPUT_FIXTURE,
    });
    expect(result.summary).toEqual(BRIEF_OUTPUT_FIXTURE.executiveSummary);
  });

  it("emits valid ISO timestamp for generatedAt", () => {
    const result = toBriefDeliveryResponse({
      briefOutput: BRIEF_OUTPUT_FIXTURE,
    });
    expect(() => new Date(result.generatedAt).toISOString()).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// toSignal
// ---------------------------------------------------------------------------

describe("toSignal", () => {
  const card = BRIEF_OUTPUT_FIXTURE.developmentCards[0];

  it("validates against SignalSchema with evidence sources", () => {
    const result = toSignal({
      developmentCard: card,
      evidenceSources: EVIDENCE_SOURCES,
    });
    const parsed = SignalSchema.safeParse(result);
    expect(parsed.success).toBe(true);
  });

  it("validates against SignalSchema without evidence sources (placeholder)", () => {
    const result = toSignal({ developmentCard: card });
    const parsed = SignalSchema.safeParse(result);
    expect(parsed.success).toBe(true);
  });

  it("populates fullSummary from the card", () => {
    const result = toSignal({ developmentCard: card });
    expect(result.fullSummary).toEqual(card.fullSummary);
  });

  it("populates whyItMatters from the card", () => {
    const result = toSignal({ developmentCard: card });
    expect(result.whyItMatters).toEqual(card.whyItMatters);
  });

  it("populates significance from the card", () => {
    const result = toSignal({ developmentCard: card });
    expect(result.significance).toBe(card.significance);
  });

  it("uses importanceTier from card or defaults to medium", () => {
    const cardWithTier = { ...card, importanceTier: "high" as const };
    const result = toSignal({ developmentCard: cardWithTier });
    expect(result.importance).toBe("high");
  });

  it("resolves named sourceIds to evidence sources", () => {
    const result = toSignal({
      developmentCard: card,
      evidenceSources: EVIDENCE_SOURCES,
      sourceIds: ["src-1", "src-5"],
    });
    expect(result.sources[0].url).toBe(
      "https://reuters.com/tech/eu-ai-act-2026",
    );
    expect(result.sources[1].url).toBe("https://ft.com/ai-regulation-asia");
  });

  it("emits placeholder for missing source ID", () => {
    const result = toSignal({
      developmentCard: card,
      evidenceSources: EVIDENCE_SOURCES,
      sourceIds: ["src-1", "MISSING_ID"],
    });
    expect(result.sources[1].url).toMatch(/^https?:\/\//);
    expect(result.sources[1].publisher).toBe("(missing)");
  });

  it("leaves actionItems undefined (progressive — comes from Call C)", () => {
    const result = toSignal({
      developmentCard: card,
      evidenceSources: EVIDENCE_SOURCES,
    });
    expect(result.actionItems).toBeUndefined();
  });

  it("leaves outlook undefined (progressive — comes from Call C)", () => {
    const result = toSignal({
      developmentCard: card,
      evidenceSources: EVIDENCE_SOURCES,
    });
    expect(result.outlook).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// toDevelopmentDetail
// ---------------------------------------------------------------------------

describe("toDevelopmentDetail", () => {
  it("is a pass-through — returns input unchanged", () => {
    const result = toDevelopmentDetail(SAMPLE_DETAIL_OUTPUT);
    expect(result).toEqual(SAMPLE_DETAIL_OUTPUT);
  });

  it("output validates against DevelopmentDetailOutputSchema", () => {
    const result = toDevelopmentDetail(SAMPLE_DETAIL_OUTPUT);
    const parsed = DevelopmentDetailOutputSchema.safeParse(result);
    expect(parsed.success).toBe(true);
  });
});
