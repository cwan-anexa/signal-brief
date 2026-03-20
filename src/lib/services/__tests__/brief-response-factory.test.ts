/**
 * BriefResponse Factory Unit Tests
 *
 * Tests the brief response factory module with comprehensive coverage of:
 * - Valid input produces correct BriefResponse
 * - Invalid content throws Error
 * - Missing watchFor in settings throws Error
 * - Curated brief config sets isCuratedTracker: true
 * - Fallback to briefConfig.title when content.trackerTitle is missing
 * - Fallback to brief.created_at when content.generatedAt is missing
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import type { Brief } from "@/lib/db/repositories/brief-repository";
import type { BriefConfig } from "@/lib/db/repositories/brief-config-repository";
import type { BriefContent } from "@/lib/db/types/brief-types";

// Mock dependencies
jest.mock("@/lib/services/settings-extractor");
jest.mock("@/lib/db/types/brief-types");

describe("BriefResponse Factory", () => {
  let buildBriefResponse: (brief: Brief, briefConfig: BriefConfig) => unknown;
  let extractBriefSettings: jest.Mock;
  let isValidBriefContent: jest.Mock;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Import mocked modules
    const settingsExtractorModule =
      await import("@/lib/services/settings-extractor");
    extractBriefSettings = settingsExtractorModule.extractBriefSettings;

    const briefTypesModule = await import("@/lib/db/types/brief-types");
    isValidBriefContent = briefTypesModule.isValidBriefContent;

    // Import service
    const factoryModule = await import("../brief-response-factory");
    buildBriefResponse = factoryModule.buildBriefResponse;
  });

  const mockBrief: Brief = {
    id: "brief-123",
    tracker_id: "briefconfig-456",
    content: {
      trackerTitle: "AI Regulation BriefConfig",
      trackerDescription: "Tracking AI regulation developments",
      signals: [
        {
          id: "dev-1",
          title: "New EU AI Act regulations",
          bullets: ["Key point 1", "Key point 2"],
          fullSummary: ["Detail 1", "Detail 2", "Detail 3"],
          whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
          sources: [
            {
              url: "https://example.com",
              title: "Source 1",
              publisher: "Publisher 1",
            },
          ],
          sourceCount: 1,
        },
      ],
      generatedAt: "2024-02-15T10:00:00.000Z",
      summary: {
        bottomLine: "Bottom line summary",
        whyItMatters: "Why it matters",
        actionNeeded: "Action needed",
        whatToWatch: "What to watch",
      },
    } as BriefContent,
    created_at: "2024-02-15T09:00:00.000Z",
    updated_at: "2024-02-15T09:00:00.000Z",
    email_sent_at: null,
  };

  const mockBriefConfig: BriefConfig = {
    id: "briefconfig-456",
    user_id: "user-789",
    title: "AI Regulation",
    description: "Track AI regulations",
    settings: {
      watchFor: "AI regulation developments",
      whyItMatters: "Impacts product roadmap",
      industry: "Technology",
      actionsFor: "Product team",
      geographicFocus: "United States",
    },
    automation_slot: null,
    created_at: "2024-01-01T00:00:00.000Z",
    updated_at: "2024-01-01T00:00:00.000Z",
    is_curated: false,
  };

  const mockNormalizedSettings = {
    trackerDescription: "AI regulation developments",
    enrichedContext: {
      whyItMatters: "Impacts product roadmap",
      industry: "Technology",
      actionsFor: "Product team",
      geographicFocus: "United States",
    },
    topics: ["AI regulation developments"],
    locale: {
      country: "US",
    },
    timeframe: "today" as const,
    maxStories: 5,
  };

  describe("buildBriefResponse", () => {
    it("should build valid BriefResponse from valid inputs", () => {
      // Arrange
      (isValidBriefContent as jest.Mock as jest.Mock).mockReturnValue(true);
      (extractBriefSettings as jest.Mock as jest.Mock).mockReturnValue(
        mockNormalizedSettings,
      );

      // Act
      const result = buildBriefResponse(mockBrief, mockBriefConfig);

      // Assert
      expect(isValidBriefContent).toHaveBeenCalledWith(mockBrief.content);
      expect(extractBriefSettings).toHaveBeenCalledWith(
        mockBriefConfig.settings,
      );
      expect(result).toMatchObject({
        id: "brief-123",
        trackerId: "briefconfig-456",
        trackerTitle: "AI Regulation BriefConfig",
        trackerDescription: "Tracking AI regulation developments",
        isCuratedTracker: false,
        signals: mockBrief.content.signals,
        generatedAt: "2024-02-15T10:00:00.000Z",
        topics: ["AI regulation developments"],
        geographicFocus: "United States",
        timeframe: "today",
      });
    });

    it("should throw Error when brief content is invalid", () => {
      // Arrange
      (isValidBriefContent as jest.Mock).mockReturnValue(false);

      // Act & Assert
      expect(() => buildBriefResponse(mockBrief, mockBriefConfig)).toThrow(
        "Invalid brief delivery content structure for brief brief-123",
      );
      expect(extractBriefSettings).not.toHaveBeenCalled();
    });

    it("should throw Error when watchFor is missing in settings", () => {
      // Arrange
      (isValidBriefContent as jest.Mock).mockReturnValue(true);
      (extractBriefSettings as jest.Mock).mockImplementation(() => {
        throw new Error(
          "Invalid settings: 'watchFor' field is required and must be a non-empty string",
        );
      });

      // Act & Assert
      expect(() => buildBriefResponse(mockBrief, mockBriefConfig)).toThrow(
        "Invalid settings: 'watchFor' field is required and must be a non-empty string",
      );
    });

    it("should set isCuratedTracker to true for curated brief configs", () => {
      // Arrange
      const curatedBriefConfig: BriefConfig = {
        ...mockBriefConfig,
        is_curated: true,
      };
      (isValidBriefContent as jest.Mock).mockReturnValue(true);
      (extractBriefSettings as jest.Mock).mockReturnValue(
        mockNormalizedSettings,
      );

      // Act
      const result = buildBriefResponse(mockBrief, curatedBriefConfig);

      // Assert
      expect(result.isCuratedTracker).toBe(true);
    });

    it("should fall back to briefConfig.title when content.trackerTitle is missing", () => {
      // Arrange
      const briefWithoutTitle: Brief = {
        ...mockBrief,
        content: {
          ...mockBrief.content,
          trackerTitle: undefined,
        } as BriefContent,
      };
      (isValidBriefContent as jest.Mock).mockReturnValue(true);
      (extractBriefSettings as jest.Mock).mockReturnValue(
        mockNormalizedSettings,
      );

      // Act
      const result = buildBriefResponse(briefWithoutTitle, mockBriefConfig);

      // Assert
      expect(result.trackerTitle).toBe("AI Regulation");
    });

    it("should fall back to brief.created_at when content.generatedAt is missing", () => {
      // Arrange
      const briefWithoutGeneratedAt: Brief = {
        ...mockBrief,
        content: {
          ...mockBrief.content,
          generatedAt: undefined,
        } as BriefContent,
      };
      (isValidBriefContent as jest.Mock).mockReturnValue(true);
      (extractBriefSettings as jest.Mock).mockReturnValue(
        mockNormalizedSettings,
      );

      // Act
      const result = buildBriefResponse(
        briefWithoutGeneratedAt,
        mockBriefConfig,
      );

      // Assert
      expect(result.generatedAt).toBe("2024-02-15T09:00:00.000Z");
    });

    it("should use geographicFocus from enrichedContext when available", () => {
      // Arrange
      (isValidBriefContent as jest.Mock).mockReturnValue(true);
      (extractBriefSettings as jest.Mock).mockReturnValue(
        mockNormalizedSettings,
      );

      // Act
      const result = buildBriefResponse(mockBrief, mockBriefConfig);

      // Assert
      expect(result.geographicFocus).toBe("United States");
    });

    it("should construct geographicFocus from locale.country and locale.region when enrichedContext is missing", () => {
      // Arrange
      const settingsWithRegion = {
        ...mockNormalizedSettings,
        enrichedContext: {
          ...mockNormalizedSettings.enrichedContext,
          geographicFocus: undefined,
        },
        locale: {
          country: "US",
          region: "California",
        },
      };
      (isValidBriefContent as jest.Mock).mockReturnValue(true);
      (extractBriefSettings as jest.Mock).mockReturnValue(settingsWithRegion);

      // Act
      const result = buildBriefResponse(mockBrief, mockBriefConfig);

      // Assert
      expect(result.geographicFocus).toBe("US:California");
    });

    it("should use only locale.country when region is missing", () => {
      // Arrange
      const settingsWithoutRegion = {
        ...mockNormalizedSettings,
        enrichedContext: {
          ...mockNormalizedSettings.enrichedContext,
          geographicFocus: undefined,
        },
      };
      (isValidBriefContent as jest.Mock).mockReturnValue(true);
      (extractBriefSettings as jest.Mock).mockReturnValue(
        settingsWithoutRegion,
      );

      // Act
      const result = buildBriefResponse(mockBrief, mockBriefConfig);

      // Assert
      expect(result.geographicFocus).toBe("US");
    });

    it("should throw when BriefResponseSchema validation fails due to invalid data", () => {
      // Arrange: provide a brief with an empty signal id, which fails KeyDevelopmentSchema
      const briefWithInvalidSignal: Brief = {
        ...mockBrief,
        content: {
          ...mockBrief.content,
          signals: [
            {
              ...mockBrief.content.signals![0],
              id: "", // violates z.string().min(1)
            },
          ],
        } as BriefContent,
      };
      (isValidBriefContent as jest.Mock).mockReturnValue(true);
      (extractBriefSettings as jest.Mock).mockReturnValue(
        mockNormalizedSettings,
      );

      // Act & Assert: real Zod schema rejects the empty id
      expect(() =>
        buildBriefResponse(briefWithInvalidSignal, mockBriefConfig),
      ).toThrow();
    });
  });
});
