import { EvidencePackOutputSchema } from "../schemas/evidence-pack";
import { DevelopmentsCoreOutputSchema } from "../schemas/developments-core";
import { BriefOutputSchemaV2 } from "../schemas/brief-output";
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
    significance:
      "The Federal Reserve's decision to hold rates steady at 5.25% signals an extended pause in the tightening cycle.",
    actionHint:
      "Review bond allocations with your portfolio manager this week.",
    fullSummary: [
      "Fed kept the federal funds target unchanged at 5.25% at its March meeting.",
      "Chair Powell cited softening inflation data as justification for the pause.",
      "Forward guidance signals the committee expects at least two holds before any cut.",
    ],
    whyItMatters: [
      "Bond yields are likely to stabilize as rate uncertainty decreases near term.",
      "Fixed-income allocations benefit from the implied duration tailwind this quarter.",
      "Currency strategists should expect continued dollar firmness versus major pairs.",
    ],
    ...overrides,
  };
}

function makeExecutiveSummary(overrides?: object) {
  return {
    bottomLine:
      "Fed holds rates at 5.25%, signaling an extended pause in the tightening cycle.",
    whyItMatters: [
      "Bond yields stabilize as near-term rate uncertainty falls.",
      "Fixed-income allocations gain a duration tailwind this quarter.",
      "Equity volatility typically compresses once the rate path flattens.",
    ],
    actionNeeded:
      "Brief your CIO on portfolio duration positioning before next week's allocation call.",
    whatToWatch:
      "Next FOMC meeting minutes for any shift in the committee's rate path language.",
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
// BriefOutputSchemaV2
// ---------------------------------------------------------------------------

describe("BriefOutputSchemaV2", () => {
  const validBrief = () => ({
    executiveSummary: makeExecutiveSummary(),
    developmentCards: Array.from({ length: 3 }, (_, i) =>
      makeDevelopmentCard({ developmentId: `dev-${i}` }),
    ),
  });

  it("should parse valid brief output", () => {
    const result = BriefOutputSchemaV2.safeParse(validBrief());
    expect(result.success).toBe(true);
  });

  it("should reject fewer than 3 development cards", () => {
    const result = BriefOutputSchemaV2.safeParse({
      ...validBrief(),
      developmentCards: [makeDevelopmentCard()],
    });
    expect(result.success).toBe(false);
  });

  it("should reject importanceTier outside the enum", () => {
    const result = BriefOutputSchemaV2.safeParse({
      ...validBrief(),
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
    const result = BriefOutputSchemaV2.safeParse({
      ...validBrief(),
      developmentCards: Array.from({ length: 3 }, (_, i) =>
        makeDevelopmentCard({
          developmentId: `dev-${i}`,
          fullSummary: [
            "One complete sentence that meets the minimum length floor.",
          ],
        }),
      ),
    });
    expect(result.success).toBe(false);
  });

  describe("executiveSummary.whyItMatters — bullet array shape", () => {
    it("should reject a legacy string (must be an array now)", () => {
      const result = BriefOutputSchemaV2.safeParse({
        ...validBrief(),
        executiveSummary: makeExecutiveSummary({
          whyItMatters:
            "This is a legacy paragraph shape that should be rejected.",
        }),
      });
      expect(result.success).toBe(false);
    });

    it("should reject fewer than 2 bullets", () => {
      const result = BriefOutputSchemaV2.safeParse({
        ...validBrief(),
        executiveSummary: makeExecutiveSummary({
          whyItMatters: ["Only one bullet is not enough for this field."],
        }),
      });
      expect(result.success).toBe(false);
    });

    it("should reject more than 3 bullets", () => {
      const result = BriefOutputSchemaV2.safeParse({
        ...validBrief(),
        executiveSummary: makeExecutiveSummary({
          whyItMatters: [
            "Bullet one of four exceeds the expected cap for this field.",
            "Bullet two of four would make the exec summary too dense.",
            "Bullet three of four is still within reason for most readers.",
            "Bullet four should trigger a schema rejection at the writer.",
          ],
        }),
      });
      expect(result.success).toBe(false);
    });
  });

  describe("Truncation detection — complete-phrase refinement", () => {
    const truncatedExamples = [
      // Mid-clause endings we saw in the PDF
      "…teacher tools, L",
      "Signals pause before July 30, 202",
      "Engineering and vendor owners will confirm (",
      // Stray CJK at the tail (max_output_tokens cut mid-UTF-8)
      "For education teams, this creates continuity,替",
      // Dangling conjunctions
      "Review exposure across fixed income and",
      "The committee will likely pause while",
      // Trailing open bracket — model trailed off into a sub-clause
      "Map current workloads to AWS Bedrock and identify fit points as the planning[",
    ];

    truncatedExamples.forEach((truncated) => {
      it(`should reject executiveSummary.actionNeeded ending with "${truncated.slice(
        -12,
      )}"`, () => {
        const result = BriefOutputSchemaV2.safeParse({
          executiveSummary: makeExecutiveSummary({ actionNeeded: truncated }),
          developmentCards: Array.from({ length: 3 }, (_, i) =>
            makeDevelopmentCard({ developmentId: `dev-${i}` }),
          ),
        });
        expect(result.success).toBe(false);
      });
    });

    it("should reject a developmentCard actionHint ending with an open paren", () => {
      const result = BriefOutputSchemaV2.safeParse({
        executiveSummary: makeExecutiveSummary(),
        developmentCards: Array.from({ length: 3 }, (_, i) =>
          makeDevelopmentCard({
            developmentId: `dev-${i}`,
            actionHint: "Coordinate with your engineering or vendor owners (",
          }),
        ),
      });
      expect(result.success).toBe(false);
    });

    it("should reject a fullSummary bullet ending with a stray CJK character", () => {
      const result = BriefOutputSchemaV2.safeParse({
        executiveSummary: makeExecutiveSummary(),
        developmentCards: Array.from({ length: 3 }, (_, i) =>
          makeDevelopmentCard({
            developmentId: `dev-${i}`,
            fullSummary: [
              "Fed kept the federal funds target unchanged at 5.25% this month.",
              "Powell cited softening inflation data as justification for the pause.",
              "Forward guidance signals the committee expects more holds before any cut,替",
            ],
          }),
        ),
      });
      expect(result.success).toBe(false);
    });
  });
});

// ---------------------------------------------------------------------------
// DevelopmentDetailOutputSchema
// ---------------------------------------------------------------------------

describe("DevelopmentDetailOutputSchema", () => {
  const validDetail = () => ({
    developmentId: "dev-1",
    actionItems: [
      "Review fixed-income exposure with your portfolio manager this week.",
      "Consult your external advisor on duration positioning for the next 90 days.",
    ],
    outlook: [
      "Short-term rates are likely to stay stable through the next two FOMC meetings.",
    ],
    suggestedFollowUps: [
      {
        label: "What is the expected impact on bond prices this quarter?",
        promptKey: "bonds-impact",
        contextAnswerable: true,
      },
      {
        label: "What's the timeline for the next policy decision cycle?",
        promptKey: "timeline",
        contextAnswerable: false,
      },
    ],
    freeFormExample: "What happens to long-duration mortgage rates?",
  });

  it("should parse valid development detail output", () => {
    const result = DevelopmentDetailOutputSchema.safeParse(validDetail());
    expect(result.success).toBe(true);
  });

  it("should reject fewer than 2 action items", () => {
    const result = DevelopmentDetailOutputSchema.safeParse({
      ...validDetail(),
      actionItems: [
        "Only one action item will not meet the minimum count of two.",
      ],
    });
    expect(result.success).toBe(false);
  });

  it("should reject fewer than 2 suggested follow-ups", () => {
    const result = DevelopmentDetailOutputSchema.safeParse({
      ...validDetail(),
      suggestedFollowUps: [
        {
          label: "Only one follow-up is insufficient for this field.",
          promptKey: "k1",
          contextAnswerable: true,
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("should reject action items ending with dangling conjunctions", () => {
    const result = DevelopmentDetailOutputSchema.safeParse({
      ...validDetail(),
      actionItems: [
        "Review your fixed-income exposure across bonds and",
        "Consult your advisor on duration positioning for the next 90 days.",
      ],
    });
    expect(result.success).toBe(false);
  });

  it("should reject outlook items with stray CJK tail bytes", () => {
    const result = DevelopmentDetailOutputSchema.safeParse({
      ...validDetail(),
      outlook: [
        "Short-term rates are likely to stay stable through the next cycle,替",
      ],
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
