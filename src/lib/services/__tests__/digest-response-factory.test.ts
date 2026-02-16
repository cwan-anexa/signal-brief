/**
 * DigestResponse Factory Unit Tests
 *
 * Tests the digest response factory module with comprehensive coverage of:
 * - Valid input produces correct DigestResponse
 * - Invalid content throws Error
 * - Missing watchFor in settings throws Error
 * - Curated tracker sets isCuratedTracker: true
 * - Fallback to tracker.title when content.trackerTitle is missing
 * - Fallback to digest.created_at when content.generatedAt is missing
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import type { Digest } from "@/lib/db/repositories/digest-repository";
import type { Tracker } from "@/lib/db/repositories/tracker-repository";
import type { DigestContent } from "@/lib/db/types/digest-types";

// Mock dependencies
jest.mock("@/lib/services/settings-extractor");
jest.mock("@/lib/db/types/digest-types");
jest.mock("@/contracts/digest", () => ({
  ...jest.requireActual("@/contracts/digest"),
  DigestResponseSchema: {
    parse: jest.fn((data) => data), // Pass-through by default
  },
}));

describe("DigestResponse Factory", () => {
  let buildDigestResponse: (digest: Digest, tracker: Tracker) => unknown;
  let extractDigestSettings: jest.Mock;
  let isValidDigestContent: jest.Mock;
  let DigestResponseSchema: { parse: jest.Mock };

  beforeEach(async () => {
    jest.clearAllMocks();

    // Import mocked modules
    const settingsExtractorModule = await import("@/lib/services/settings-extractor");
    extractDigestSettings = settingsExtractorModule.extractDigestSettings;

    const digestTypesModule = await import("@/lib/db/types/digest-types");
    isValidDigestContent = digestTypesModule.isValidDigestContent;

    const contractsModule = await import("@/contracts/digest");
    DigestResponseSchema = contractsModule.DigestResponseSchema;

    // Import service
    const factoryModule = await import("../digest-response-factory");
    buildDigestResponse = factoryModule.buildDigestResponse;
  });

  const mockDigest: Digest = {
    id: "digest-123",
    tracker_id: "tracker-456",
    content: {
      trackerTitle: "AI Regulation Tracker",
      trackerDescription: "Tracking AI regulation developments",
      developments: [
        {
          id: "dev-1",
          title: "New EU AI Act regulations",
          bullets: ["Key point 1", "Key point 2"],
          fullSummary: ["Detail 1", "Detail 2", "Detail 3"],
          whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
          sources: [{ url: "https://example.com", title: "Source 1", publisher: "Publisher 1" }],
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
    } as DigestContent,
    created_at: "2024-02-15T09:00:00.000Z",
    updated_at: "2024-02-15T09:00:00.000Z",
    email_sent_at: null,
  };

  const mockTracker: Tracker = {
    id: "tracker-456",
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

  describe("buildDigestResponse", () => {
    it("should build valid DigestResponse from valid inputs", () => {
      // Arrange
      (isValidDigestContent as jest.Mock as jest.Mock).mockReturnValue(true);
      (extractDigestSettings as jest.Mock as jest.Mock).mockReturnValue(mockNormalizedSettings);
      (DigestResponseSchema.parse as jest.Mock as jest.Mock).mockImplementation((data) => data);

      // Act
      const result = buildDigestResponse(mockDigest, mockTracker);

      // Assert
      expect(isValidDigestContent).toHaveBeenCalledWith(mockDigest.content);
      expect(extractDigestSettings).toHaveBeenCalledWith(mockTracker.settings);
      expect(result).toMatchObject({
        id: "digest-123",
        trackerId: "tracker-456",
        trackerTitle: "AI Regulation Tracker",
        trackerDescription: "Tracking AI regulation developments",
        isCuratedTracker: false,
        developments: mockDigest.content.developments,
        generatedAt: "2024-02-15T10:00:00.000Z",
        topics: ["AI regulation developments"],
        geographicFocus: "United States",
        timeframe: "today",
      });
    });

    it("should throw Error when digest content is invalid", () => {
      // Arrange
      (isValidDigestContent as jest.Mock).mockReturnValue(false);

      // Act & Assert
      expect(() => buildDigestResponse(mockDigest, mockTracker)).toThrow(
        "Invalid digest content structure for digest digest-123"
      );
      expect(extractDigestSettings).not.toHaveBeenCalled();
    });

    it("should throw Error when watchFor is missing in settings", () => {
      // Arrange
      (isValidDigestContent as jest.Mock).mockReturnValue(true);
      (extractDigestSettings as jest.Mock).mockImplementation(() => {
        throw new Error("Invalid settings: 'watchFor' field is required and must be a non-empty string");
      });

      // Act & Assert
      expect(() => buildDigestResponse(mockDigest, mockTracker)).toThrow(
        "Invalid settings: 'watchFor' field is required and must be a non-empty string"
      );
    });

    it("should set isCuratedTracker to true for curated trackers", () => {
      // Arrange
      const curatedTracker: Tracker = { ...mockTracker, is_curated: true };
      (isValidDigestContent as jest.Mock).mockReturnValue(true);
      (extractDigestSettings as jest.Mock).mockReturnValue(mockNormalizedSettings);
      (DigestResponseSchema.parse as jest.Mock).mockImplementation((data) => data);

      // Act
      const result = buildDigestResponse(mockDigest, curatedTracker);

      // Assert
      expect(result.isCuratedTracker).toBe(true);
    });

    it("should fall back to tracker.title when content.trackerTitle is missing", () => {
      // Arrange
      const digestWithoutTitle: Digest = {
        ...mockDigest,
        content: {
          ...mockDigest.content,
          trackerTitle: undefined,
        } as DigestContent,
      };
      (isValidDigestContent as jest.Mock).mockReturnValue(true);
      (extractDigestSettings as jest.Mock).mockReturnValue(mockNormalizedSettings);
      (DigestResponseSchema.parse as jest.Mock).mockImplementation((data) => data);

      // Act
      const result = buildDigestResponse(digestWithoutTitle, mockTracker);

      // Assert
      expect(result.trackerTitle).toBe("AI Regulation");
    });

    it("should fall back to digest.created_at when content.generatedAt is missing", () => {
      // Arrange
      const digestWithoutGeneratedAt: Digest = {
        ...mockDigest,
        content: {
          ...mockDigest.content,
          generatedAt: undefined,
        } as DigestContent,
      };
      (isValidDigestContent as jest.Mock).mockReturnValue(true);
      (extractDigestSettings as jest.Mock).mockReturnValue(mockNormalizedSettings);
      (DigestResponseSchema.parse as jest.Mock).mockImplementation((data) => data);

      // Act
      const result = buildDigestResponse(digestWithoutGeneratedAt, mockTracker);

      // Assert
      expect(result.generatedAt).toBe("2024-02-15T09:00:00.000Z");
    });

    it("should use geographicFocus from enrichedContext when available", () => {
      // Arrange
      (isValidDigestContent as jest.Mock).mockReturnValue(true);
      (extractDigestSettings as jest.Mock).mockReturnValue(mockNormalizedSettings);
      (DigestResponseSchema.parse as jest.Mock).mockImplementation((data) => data);

      // Act
      const result = buildDigestResponse(mockDigest, mockTracker);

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
      (isValidDigestContent as jest.Mock).mockReturnValue(true);
      (extractDigestSettings as jest.Mock).mockReturnValue(settingsWithRegion);
      (DigestResponseSchema.parse as jest.Mock).mockImplementation((data) => data);

      // Act
      const result = buildDigestResponse(mockDigest, mockTracker);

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
      (isValidDigestContent as jest.Mock).mockReturnValue(true);
      (extractDigestSettings as jest.Mock).mockReturnValue(settingsWithoutRegion);
      (DigestResponseSchema.parse as jest.Mock).mockImplementation((data) => data);

      // Act
      const result = buildDigestResponse(mockDigest, mockTracker);

      // Assert
      expect(result.geographicFocus).toBe("US");
    });

    it("should throw when DigestResponseSchema validation fails", () => {
      // Arrange
      (isValidDigestContent as jest.Mock).mockReturnValue(true);
      (extractDigestSettings as jest.Mock).mockReturnValue(mockNormalizedSettings);
      (DigestResponseSchema.parse as jest.Mock).mockImplementation(() => {
        throw new Error("Schema validation failed: invalid data");
      });

      // Act & Assert
      expect(() => buildDigestResponse(mockDigest, mockTracker)).toThrow(
        "Schema validation failed: invalid data"
      );
    });
  });
});
