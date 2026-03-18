import { EvidencePackOutputSchema } from "../schemas/evidence-pack";
import { DevelopmentsCoreOutputSchema } from "../schemas/developments-core";
import { DigestOutputSchemaV2 } from "../schemas/digest-output";
import { DevelopmentDetailOutputSchema } from "../schemas/development-detail";
import { QAResponseSchema } from "../schemas/qa-response";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeSource(overrides?: object) {
  return {
    sourceId: "src-1",
    url: "https://example.com/article",
    title: "Article Title",
    publisher: "Example News",
    publishedAt: "2025-03-17",
    ...overrides,
  };
}

function makeFact(overrides?: object) {
  return {
    factId: "fact-1",
    text: "The Federal Reserve held rates at 5.25%.",
    sourceIds: ["src-1"],
    entities: ["Federal Reserve"],
    tags: ["monetary-policy"],
    eventDate: "2025-03-17",
    numbers: ["5.25%"],
    confidence: "high" as const,
    ...overrides,
  };
}

function makeEvidencePackOutput(overrides?: object) {
  return {
    sources: Array.from({ length: 3 }, (_, i) =>
      makeSource({ sourceId: `src-${i + 1}` }),
    ),
    facts: Array.from({ length: 10 }, (_, i) =>
      makeFact({ factId: `fact-${i + 1}` }),
    ),
    ...overrides,
  };
}

function makeDevelopment(overrides?: object) {
  return {
    developmentId: "dev-1",
    headlineNeutral: "Central bank keeps rates unchanged",
    previewBulletsNeutral: ["Rates held", "Markets respond"],
    evidenceFactIds: ["fact-1", "fact-2", "fact-3", "fact-4"],
    sourceIds: ["src-1"],
    sourceCount: 1,
    ...overrides,
  };
}

function makeDevelopmentCard(overrides?: object) {
  return {
    developmentId: "dev-1",
    importanceTier: "high" as const,
    significance: "This signals a pause in rate hikes.",
    actionHint: "Review bond allocations.",
    fullSummary: ["Line one", "Line two", "Line three"],
    whyItMatters: ["Reason one", "Reason two", "Reason three"],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// EvidencePackOutputSchema
// ---------------------------------------------------------------------------

describe("EvidencePackOutputSchema", () => {
  it("should parse valid evidence pack output", () => {
    const result = EvidencePackOutputSchema.safeParse(makeEvidencePackOutput());
    expect(result.success).toBe(true);
  });

  it("should reject sources below minimum count of 3", () => {
    const result = EvidencePackOutputSchema.safeParse(
      makeEvidencePackOutput({
        sources: [makeSource()],
      }),
    );
    expect(result.success).toBe(false);
  });

  it("should reject facts below minimum count of 10", () => {
    const result = EvidencePackOutputSchema.safeParse(
      makeEvidencePackOutput({
        facts: Array.from({ length: 5 }, (_, i) =>
          makeFact({ factId: `fact-${i}` }),
        ),
      }),
    );
    expect(result.success).toBe(false);
  });

  it("should reject confidence values outside the enum", () => {
    const result = EvidencePackOutputSchema.safeParse(
      makeEvidencePackOutput({
        facts: Array.from({ length: 10 }, (_, i) =>
          makeFact({ factId: `fact-${i}`, confidence: "uncertain" }),
        ),
      }),
    );
    expect(result.success).toBe(false);
  });

  it("should accept nullable publishedAt on sources", () => {
    const result = EvidencePackOutputSchema.safeParse(
      makeEvidencePackOutput({
        sources: Array.from({ length: 3 }, (_, i) =>
          makeSource({ sourceId: `src-${i}`, publishedAt: null }),
        ),
      }),
    );
    expect(result.success).toBe(true);
  });

  it("should reject a source URL exceeding 500 characters", () => {
    const result = EvidencePackOutputSchema.safeParse(
      makeEvidencePackOutput({
        sources: Array.from({ length: 3 }, (_, i) =>
          makeSource({ sourceId: `src-${i}`, url: "a".repeat(501) }),
        ),
      }),
    );
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// DevelopmentsCoreOutputSchema
// ---------------------------------------------------------------------------

describe("DevelopmentsCoreOutputSchema", () => {
  it("should parse valid developments core output", () => {
    const result = DevelopmentsCoreOutputSchema.safeParse({
      developments: Array.from({ length: 3 }, (_, i) =>
        makeDevelopment({ developmentId: `dev-${i}` }),
      ),
    });
    expect(result.success).toBe(true);
  });

  it("should reject fewer than 3 developments", () => {
    const result = DevelopmentsCoreOutputSchema.safeParse({
      developments: [makeDevelopment()],
    });
    expect(result.success).toBe(false);
  });

  it("should reject more than 7 developments", () => {
    const result = DevelopmentsCoreOutputSchema.safeParse({
      developments: Array.from({ length: 8 }, (_, i) =>
        makeDevelopment({ developmentId: `dev-${i}` }),
      ),
    });
    expect(result.success).toBe(false);
  });

  it("should reject development with fewer than 2 preview bullets", () => {
    const result = DevelopmentsCoreOutputSchema.safeParse({
      developments: Array.from({ length: 3 }, (_, i) =>
        makeDevelopment({
          developmentId: `dev-${i}`,
          previewBulletsNeutral: ["only one bullet"],
        }),
      ),
    });
    expect(result.success).toBe(false);
  });

  it("should reject development with fewer than 4 evidence fact IDs", () => {
    const result = DevelopmentsCoreOutputSchema.safeParse({
      developments: Array.from({ length: 3 }, (_, i) =>
        makeDevelopment({
          developmentId: `dev-${i}`,
          evidenceFactIds: ["fact-1", "fact-2"],
        }),
      ),
    });
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// DigestOutputSchemaV2
// ---------------------------------------------------------------------------

describe("DigestOutputSchemaV2", () => {
  it("should parse valid digest output", () => {
    const result = DigestOutputSchemaV2.safeParse({
      executiveSummary: {
        bottomLine: "Rates unchanged.",
        whyItMatters: "Signals pause in tightening.",
        actionNeeded: "Review bond positions.",
        whatToWatch: "Next FOMC meeting.",
      },
      developmentCards: Array.from({ length: 3 }, (_, i) =>
        makeDevelopmentCard({ developmentId: `dev-${i}` }),
      ),
    });
    expect(result.success).toBe(true);
  });

  it("should reject fewer than 3 development cards", () => {
    const result = DigestOutputSchemaV2.safeParse({
      executiveSummary: {
        bottomLine: "B",
        whyItMatters: "W",
        actionNeeded: "A",
        whatToWatch: "W",
      },
      developmentCards: [makeDevelopmentCard()],
    });
    expect(result.success).toBe(false);
  });

  it("should reject importanceTier outside the enum", () => {
    const result = DigestOutputSchemaV2.safeParse({
      executiveSummary: {
        bottomLine: "B",
        whyItMatters: "W",
        actionNeeded: "A",
        whatToWatch: "W",
      },
      developmentCards: Array.from({ length: 3 }, (_, i) =>
        makeDevelopmentCard({
          developmentId: `dev-${i}`,
          importanceTier: "critical",
        }),
      ),
    });
    expect(result.success).toBe(false);
  });

  it("should reject a development card with fewer than 3 fullSummary items", () => {
    const result = DigestOutputSchemaV2.safeParse({
      executiveSummary: {
        bottomLine: "B",
        whyItMatters: "W",
        actionNeeded: "A",
        whatToWatch: "W",
      },
      developmentCards: Array.from({ length: 3 }, (_, i) =>
        makeDevelopmentCard({
          developmentId: `dev-${i}`,
          fullSummary: ["only one"],
        }),
      ),
    });
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// DevelopmentDetailOutputSchema
// ---------------------------------------------------------------------------

describe("DevelopmentDetailOutputSchema", () => {
  it("should parse valid development detail output", () => {
    const result = DevelopmentDetailOutputSchema.safeParse({
      developmentId: "dev-1",
      actionItems: ["Review exposure", "Consult advisor"],
      outlook: ["Short term stable"],
      suggestedFollowUps: [
        {
          label: "Impact on bonds?",
          promptKey: "bonds-impact",
          contextAnswerable: true,
        },
        { label: "Timeline?", promptKey: "timeline", contextAnswerable: false },
      ],
      freeFormExample: "What happens to mortgages?",
    });
    expect(result.success).toBe(true);
  });

  it("should reject fewer than 2 action items", () => {
    const result = DevelopmentDetailOutputSchema.safeParse({
      developmentId: "dev-1",
      actionItems: ["Only one"],
      outlook: ["stable"],
      suggestedFollowUps: [
        { label: "Q1", promptKey: "k1", contextAnswerable: true },
        { label: "Q2", promptKey: "k2", contextAnswerable: true },
      ],
      freeFormExample: "Example",
    });
    expect(result.success).toBe(false);
  });

  it("should reject fewer than 2 suggested follow-ups", () => {
    const result = DevelopmentDetailOutputSchema.safeParse({
      developmentId: "dev-1",
      actionItems: ["Action one", "Action two"],
      outlook: ["stable"],
      suggestedFollowUps: [
        { label: "Only one", promptKey: "k1", contextAnswerable: true },
      ],
      freeFormExample: "Example",
    });
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// QAResponseSchema
// ---------------------------------------------------------------------------

describe("QAResponseSchema", () => {
  it("should parse valid QA response", () => {
    const result = QAResponseSchema.safeParse({
      analysis: "The Fed held rates steady signaling a pause in tightening.",
      implications: ["Bond prices stabilize", "Dollar weakens slightly"],
      bottomLine: "No immediate rate changes expected.",
      usedFactIds: ["fact-1", "fact-2"],
      needsWeb: false,
      suggestedWebQueries: null,
      followUps: [
        { question: "What happens next meeting?", contextAnswerable: true },
        { question: "Impact on equities?", contextAnswerable: false },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("should accept null implications", () => {
    const result = QAResponseSchema.safeParse({
      analysis: "Analysis here.",
      implications: null,
      bottomLine: "Bottom line.",
      usedFactIds: [],
      needsWeb: false,
      suggestedWebQueries: null,
      followUps: [
        { question: "Q1?", contextAnswerable: true },
        { question: "Q2?", contextAnswerable: false },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("should reject fewer than 2 follow-up questions", () => {
    const result = QAResponseSchema.safeParse({
      analysis: "Analysis.",
      implications: null,
      bottomLine: "Bottom line.",
      usedFactIds: [],
      needsWeb: false,
      suggestedWebQueries: null,
      followUps: [{ question: "Only one?", contextAnswerable: true }],
    });
    expect(result.success).toBe(false);
  });

  it("should reject analysis exceeding 2000 characters", () => {
    const result = QAResponseSchema.safeParse({
      analysis: "x".repeat(2001),
      implications: null,
      bottomLine: "Bottom line.",
      usedFactIds: [],
      needsWeb: false,
      suggestedWebQueries: null,
      followUps: [
        { question: "Q1?", contextAnswerable: true },
        { question: "Q2?", contextAnswerable: false },
      ],
    });
    expect(result.success).toBe(false);
  });
});
