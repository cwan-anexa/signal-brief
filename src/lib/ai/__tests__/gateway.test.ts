import { createAIGateway } from "../gateway";
import type {
  BriefGenerationInput,
  TitleGenerationInput,
  AnalysisInput,
  DevelopmentDetailInput,
} from "../gateway-types";

// ---------------------------------------------------------------------------
// Minimal mock pipelines
// ---------------------------------------------------------------------------

const mockBriefResult = {
  id: "digest_abc123",
  developments: [],
  generatedAt: "2024-01-01T00:00:00.000Z",
};

const mockBriefPipeline = {
  execute: jest.fn().mockResolvedValue(mockBriefResult),
};

const mockTitlePipeline = {
  execute: jest.fn().mockResolvedValue("Generated Title"),
};

const mockAnalysisPipeline = {
  execute: jest.fn().mockResolvedValue({
    analysis: "analysis text",
    bottomLine: "bottom line",
  }),
};

const mockDevDetailPipeline = {
  execute: jest.fn().mockResolvedValue({ enrichedContent: {} }),
};

// ---------------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------------

const briefInput: BriefGenerationInput = {
  trackerDescription: "AI in healthcare",
  geographicFocus: "US",
  timeframe: "24h",
  requestId: "req-1",
};

const titleInput: TitleGenerationInput = {
  watchFor: "AI in healthcare",
};

const analysisInput: AnalysisInput = {
  development: { id: "dev-1", title: "AI breakthrough" },
  trackerDescription: "AI in healthcare",
  query: "What does this mean?",
  tier: "instant",
};

const devDetailInput: DevelopmentDetailInput = {
  developmentId: "dev-1",
  trackerDescription: "AI in healthcare",
  requestId: "req-1",
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("createAIGateway", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should create a gateway with no arguments", () => {
    const gateway = createAIGateway();
    expect(gateway).toBeDefined();
    expect(typeof gateway.generateBrief).toBe("function");
    expect(typeof gateway.generateTitle).toBe("function");
    expect(typeof gateway.generateAnalysis).toBe("function");
    expect(typeof gateway.generateDevelopmentDetail).toBe("function");
  });

  it("should use the provided brief pipeline when passed explicitly", async () => {
    const gateway = createAIGateway({ brief: mockBriefPipeline });
    const result = await gateway.generateBrief(briefInput);
    expect(mockBriefPipeline.execute).toHaveBeenCalledWith(briefInput);
    expect(result).toBe(mockBriefResult);
  });

  it("should delegate generateBrief to the brief pipeline's execute", async () => {
    const gateway = createAIGateway({ brief: mockBriefPipeline });
    await gateway.generateBrief(briefInput);
    expect(mockBriefPipeline.execute).toHaveBeenCalledTimes(1);
    expect(mockBriefPipeline.execute).toHaveBeenCalledWith(briefInput);
  });

  it("should delegate generateTitle to the title pipeline's execute", async () => {
    const gateway = createAIGateway({ title: mockTitlePipeline });
    const result = await gateway.generateTitle(titleInput);
    expect(mockTitlePipeline.execute).toHaveBeenCalledWith(titleInput);
    expect(result).toBe("Generated Title");
  });

  it("should delegate generateAnalysis to the analysis pipeline's execute", async () => {
    const gateway = createAIGateway({ analysis: mockAnalysisPipeline });
    const result = await gateway.generateAnalysis(analysisInput);
    expect(mockAnalysisPipeline.execute).toHaveBeenCalledWith(analysisInput);
    expect(result).toEqual({
      analysis: "analysis text",
      bottomLine: "bottom line",
    });
  });

  it("should throw a helpful error when unconfigured developmentDetail is called", () => {
    const gateway = createAIGateway();
    expect(() => gateway.generateDevelopmentDetail(devDetailInput)).toThrow(
      /developmentDetail/,
    );
  });

  it("should throw an error that mentions createAIGateway when developmentDetail is unconfigured", () => {
    const gateway = createAIGateway();
    expect(() => gateway.generateDevelopmentDetail(devDetailInput)).toThrow(
      /createAIGateway/,
    );
  });

  it("should use provided developmentDetail pipeline when wired in", async () => {
    const gateway = createAIGateway({
      developmentDetail: mockDevDetailPipeline,
    });
    const result = await gateway.generateDevelopmentDetail(devDetailInput);
    expect(mockDevDetailPipeline.execute).toHaveBeenCalledWith(devDetailInput);
    expect(result).toEqual({ enrichedContent: {} });
  });

  it("should pass input through to the brief pipeline unchanged", async () => {
    const customInput: BriefGenerationInput = {
      ...briefInput,
      maxStories: 7,
      geographicFocus: "GLOBAL",
    };
    const gateway = createAIGateway({ brief: mockBriefPipeline });
    await gateway.generateBrief(customInput);
    expect(mockBriefPipeline.execute).toHaveBeenCalledWith(
      expect.objectContaining({ maxStories: 7, geographicFocus: "GLOBAL" }),
    );
  });
});
