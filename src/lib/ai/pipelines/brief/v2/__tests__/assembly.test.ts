import { assembleV2Output } from "../assembly";
import type { DevelopmentsCoreOutput } from "../schemas/developments-core";
import type { DigestOutputV2 } from "../schemas/digest-output";
import type { EvidenceSourceRow } from "../types";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeDevelopmentsCore(overrides?: object): DevelopmentsCoreOutput {
  return {
    developments: [
      {
        developmentId: "dev-1",
        headlineNeutral: "Central bank holds rates",
        previewBulletsNeutral: ["Rates unchanged", "Markets calm"],
        evidenceFactIds: ["fact-1", "fact-2", "fact-3", "fact-4"],
        sourceIds: ["src-1", "src-2"],
        sourceCount: 2,
      },
      {
        developmentId: "dev-2",
        headlineNeutral: "Tech layoffs continue",
        previewBulletsNeutral: ["1000 jobs cut", "Shares drop 3%"],
        evidenceFactIds: ["fact-5", "fact-6", "fact-7", "fact-8"],
        sourceIds: ["src-3"],
        sourceCount: 1,
      },
      {
        developmentId: "dev-3",
        headlineNeutral: "Oil prices rise",
        previewBulletsNeutral: ["OPEC cuts supply", "Brent above $90"],
        evidenceFactIds: ["fact-9", "fact-10", "fact-11", "fact-12"],
        sourceIds: ["src-1"],
        sourceCount: 1,
      },
    ],
    ...overrides,
  };
}

function makeDigestOutput(overrides?: object): DigestOutputV2 {
  return {
    executiveSummary: {
      bottomLine: "Mixed macro signals.",
      whyItMatters: "Impacts investment decisions.",
      actionNeeded: "Review portfolio.",
      whatToWatch: "Next FOMC meeting.",
    },
    developmentCards: [
      {
        developmentId: "dev-1",
        importanceTier: "high",
        significance: "Signals end of tightening cycle.",
        actionHint: "Review bond positions.",
        fullSummary: ["Fed paused", "Inflation cooling", "Growth stable"],
        whyItMatters: [
          "Bond market rallies",
          "Dollar weakens",
          "Risk-on sentiment",
        ],
      },
      {
        developmentId: "dev-2",
        importanceTier: "medium",
        significance: "Sector-specific downturn.",
        actionHint: "Monitor tech exposure.",
        fullSummary: ["Layoffs accelerate", "Cost cuts begin", "Hiring freeze"],
        whyItMatters: [
          "Consumer spending risk",
          "Unemployment creep",
          "Sector rotation",
        ],
      },
      {
        developmentId: "dev-3",
        importanceTier: "low",
        significance: "Supply-side driven.",
        actionHint: "Watch energy sector.",
        fullSummary: ["OPEC meets", "Cuts agreed", "Brent rises"],
        whyItMatters: [
          "Inflation risk",
          "Transport costs up",
          "Energy equities",
        ],
      },
    ],
    ...overrides,
  };
}

function makeSourceRow(overrides?: object): EvidenceSourceRow {
  return {
    id: "uuid-1",
    run_id: "run-abc",
    source_id: "src-1",
    url: "https://example.com/article1",
    title: "Article One",
    publisher: "Reuters",
    published_at: "2025-03-17",
    created_at: "2025-03-17T00:00:00Z",
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("assembleV2Output", () => {
  it("should produce one Signal per development", () => {
    const result = assembleV2Output({
      developmentsCore: makeDevelopmentsCore(),
      digestOutput: makeDigestOutput(),
      sources: [
        makeSourceRow({ source_id: "src-1", url: "https://example.com/1" }),
        makeSourceRow({
          id: "uuid-2",
          source_id: "src-2",
          url: "https://example.com/2",
        }),
        makeSourceRow({
          id: "uuid-3",
          source_id: "src-3",
          url: "https://example.com/3",
        }),
      ],
    });

    expect(result.signals).toHaveLength(3);
  });

  it("should generate deterministic IDs for the same input", () => {
    const input = {
      developmentsCore: makeDevelopmentsCore(),
      digestOutput: makeDigestOutput(),
      sources: [
        makeSourceRow({ source_id: "src-1", url: "https://example.com/1" }),
        makeSourceRow({
          id: "uuid-2",
          source_id: "src-2",
          url: "https://example.com/2",
        }),
        makeSourceRow({
          id: "uuid-3",
          source_id: "src-3",
          url: "https://example.com/3",
        }),
      ],
    };

    const result1 = assembleV2Output(input);
    const result2 = assembleV2Output(input);

    expect(result1.signals[0].id).toBe(result2.signals[0].id);
    expect(result1.signals[0].id).toMatch(/^dev_[a-f0-9]{12}$/);
  });

  it("should map digest card fields onto each signal", () => {
    const result = assembleV2Output({
      developmentsCore: makeDevelopmentsCore(),
      digestOutput: makeDigestOutput(),
      sources: [
        makeSourceRow({ source_id: "src-1" }),
        makeSourceRow({
          id: "uuid-2",
          source_id: "src-2",
          url: "https://example.com/2",
        }),
        makeSourceRow({
          id: "uuid-3",
          source_id: "src-3",
          url: "https://example.com/3",
        }),
      ],
    });

    const signal = result.signals[0];
    expect(signal.importance).toBe("high");
    expect(signal.significance).toBe("Signals end of tightening cycle.");
    expect(signal.fullSummary).toHaveLength(3);
    expect(signal.whyItMatters).toHaveLength(3);
  });

  it("should fall back gracefully when digest card is missing for a development", () => {
    const digestOutputMissingCard = makeDigestOutput();
    // Remove the card for dev-2
    digestOutputMissingCard.developmentCards =
      digestOutputMissingCard.developmentCards.filter(
        (c) => c.developmentId !== "dev-2",
      );

    const result = assembleV2Output({
      developmentsCore: makeDevelopmentsCore(),
      digestOutput: digestOutputMissingCard,
      sources: [
        makeSourceRow({ source_id: "src-1" }),
        makeSourceRow({
          id: "uuid-2",
          source_id: "src-2",
          url: "https://example.com/2",
        }),
        makeSourceRow({
          id: "uuid-3",
          source_id: "src-3",
          url: "https://example.com/3",
        }),
      ],
    });

    const devTwoSignal = result.signals.find(
      (s) => s.title === "Tech layoffs continue",
    );
    expect(devTwoSignal).toBeDefined();
    expect(devTwoSignal?.fullSummary).toEqual([]);
    expect(devTwoSignal?.importance).toBe("medium");
  });

  it("should fall back to placeholder URL when a source ID is not in the sources list", () => {
    const result = assembleV2Output({
      developmentsCore: makeDevelopmentsCore(),
      digestOutput: makeDigestOutput(),
      sources: [], // no sources at all
    });

    expect(result.signals[0].sources[0].url).toBe("https://unknown");
  });

  it("should resolve sources correctly from the source map", () => {
    const result = assembleV2Output({
      developmentsCore: makeDevelopmentsCore(),
      digestOutput: makeDigestOutput(),
      sources: [
        makeSourceRow({
          source_id: "src-1",
          url: "https://reuters.com/rates",
          publisher: "Reuters",
        }),
        makeSourceRow({
          id: "uuid-2",
          source_id: "src-2",
          url: "https://ft.com/rates",
          publisher: "FT",
        }),
        makeSourceRow({
          id: "uuid-3",
          source_id: "src-3",
          url: "https://bloomberg.com/tech",
          publisher: "Bloomberg",
        }),
      ],
    });

    const dev1Sources = result.signals[0].sources;
    expect(dev1Sources.map((s) => s.url)).toContain(
      "https://reuters.com/rates",
    );
    expect(dev1Sources.map((s) => s.url)).toContain("https://ft.com/rates");
  });

  it("should include executiveSummary in the assembled output", () => {
    const result = assembleV2Output({
      developmentsCore: makeDevelopmentsCore(),
      digestOutput: makeDigestOutput(),
      sources: [makeSourceRow({ source_id: "src-1" })],
    });

    expect(result.summary?.bottomLine).toBe("Mixed macro signals.");
    expect(result.summary?.actionNeeded).toBe("Review portfolio.");
  });

  it("should include trackerTitle and trackerDescription when provided", () => {
    const result = assembleV2Output({
      developmentsCore: makeDevelopmentsCore(),
      digestOutput: makeDigestOutput(),
      sources: [],
      trackerTitle: "Market Brief",
      trackerDescription: "Daily market overview",
    });

    expect(result.trackerTitle).toBe("Market Brief");
    expect(result.trackerDescription).toBe("Daily market overview");
  });
});
