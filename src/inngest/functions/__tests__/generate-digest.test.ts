/**
 * Generate Digest Inngest Function Tests
 *
 * Tests idempotency, error handling, and successful digest generation
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import type { Mock } from "jest-mock";

// Mock dependencies before importing the function
jest.mock("@/lib/db/repositories/digest-repository");
jest.mock("@/lib/db/repositories/tracker-repository");
jest.mock("@/lib/ai/generate-digest");
jest.mock("@/lib/logging/logger");

// Mock Inngest client with createFunction
jest.mock("@/inngest/client", () => ({
  inngest: {
    createFunction: jest.fn((config, event, handler) => ({
      id: config.id,
      fn: handler,
      config,
      event,
    })),
  },
}));

import * as digestRepo from "@/lib/db/repositories/digest-repository";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import { generateDigest } from "@/lib/ai/generate-digest";
import { createLogger } from "@/lib/logging/logger";

describe("Generate Digest Inngest Function", () => {
  // Mock logger
  const mockLogger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (createLogger as Mock).mockReturnValue(mockLogger);
  });

  // Helper to create mock step.run that executes callbacks immediately
  const createMockStep = () => {
    const mockStep = {
      run: jest.fn(async (_name: string, callback: () => any) => {
        return await callback();
      }),
    };
    return mockStep;
  };

  describe("Idempotency", () => {
    it("should skip generation if digest already exists with status 'completed'", async () => {
      // Arrange
      const existingDigest = {
        id: "digest-123",
        tracker_id: "tracker-456",
        run_date: "2026-01-30",
        status: "completed",
        content: { stories: [] },
        sources: [],
        token_usage: 1000,
        created_at: "2026-01-30T10:00:00Z",
        updated_at: "2026-01-30T10:00:00Z",
      };

      (digestRepo.findByTrackerAndDate as Mock).mockResolvedValue(existingDigest);

      const mockEvent = {
        id: "event-001",
        data: {
          trackerId: "tracker-456",
          runDate: "2026-01-30",
        },
      };

      const mockStep = createMockStep();

      // Import the function dynamically (to ensure mocks are in place)
      const generateDigestFunction = (await import("../generate-digest")).default;
      const handler = generateDigestFunction.fn;

      // Act
      const result = await handler({ event: mockEvent, step: mockStep } as any);

      // Assert
      expect(result).toEqual({
        success: true,
        skipped: true,
        digestId: "digest-123",
        message: "Digest already exists",
      });

      // Should check for existing digest
      expect(mockStep.run).toHaveBeenCalledWith("check-existing", expect.any(Function));

      // Should NOT call generateDigest
      expect(generateDigest).not.toHaveBeenCalled();

      // Should NOT call upsert
      expect(digestRepo.upsert).not.toHaveBeenCalled();
    });

    it("should proceed with generation if digest exists but status is not 'completed'", async () => {
      // Arrange
      const pendingDigest = {
        id: "digest-123",
        tracker_id: "tracker-456",
        run_date: "2026-01-30",
        status: "pending",
        content: null,
        sources: null,
        token_usage: 0,
        created_at: "2026-01-30T10:00:00Z",
        updated_at: "2026-01-30T10:00:00Z",
      };

      const mockTracker = {
        id: "tracker-456",
        title: "Test Tracker",
        description: "Test description",
        owner_user_id: "user-123",
        is_active: true,
        template_type: "competitor_moves",
        settings: {
          topics: ["AI developments"],
          locale: "en-US",
          timeframe: "today",
          maxStories: 5,
        },
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      };

      const mockAiResponse = {
        id: "digest-ai-123",
        stories: [
          {
            id: "story-1",
            title: "Test Story",
            summary: ["Summary point 1"],
            whyItMatters: ["Why it matters 1"],
            sources: [{ url: "https://example.com", title: "Source 1", publisher: "Example" }],
            publishedAt: "2026-01-30T08:00:00Z",
            imageUrl: undefined,
            topics: undefined,
          },
        ],
        generatedAt: "2026-01-30T10:00:00Z",
        topics: ["AI developments"],
        locale: { country: "US" },
        timeframe: "today" as const,
        summary: undefined,
      };

      const savedDigest = {
        ...pendingDigest,
        status: "completed",
        content: {
          stories: mockAiResponse.stories,
          summary: mockAiResponse.summary,
          generatedAt: mockAiResponse.generatedAt,
        },
        sources: mockAiResponse.stories.flatMap((s) => s.sources),
      };

      (digestRepo.findByTrackerAndDate as Mock).mockResolvedValue(pendingDigest);
      (trackerRepo.findById as Mock).mockResolvedValue(mockTracker);
      (generateDigest as Mock).mockResolvedValue(mockAiResponse);
      (digestRepo.upsert as Mock).mockResolvedValue(savedDigest);

      const mockEvent = {
        id: "event-002",
        data: {
          trackerId: "tracker-456",
          runDate: "2026-01-30",
        },
      };

      const mockStep = createMockStep();

      // Import the function dynamically
      const generateDigestFunction = (await import("../generate-digest")).default;
      const handler = generateDigestFunction.fn;

      // Act
      const result = await handler({ event: mockEvent, step: mockStep } as any);

      // Assert
      expect(result).toEqual({
        success: true,
        skipped: false,
        digestId: savedDigest.id,
        message: "Digest generated and saved successfully",
      });

      // Should call all steps
      expect(mockStep.run).toHaveBeenCalledWith("check-existing", expect.any(Function));
      expect(mockStep.run).toHaveBeenCalledWith("load-tracker", expect.any(Function));
      expect(mockStep.run).toHaveBeenCalledWith("generate-content", expect.any(Function));
      expect(mockStep.run).toHaveBeenCalledWith("save-digest", expect.any(Function));

      // Should call generateDigest
      expect(generateDigest).toHaveBeenCalledWith({
        topics: ["AI developments"],
        locale: { country: "EN", region: "US" },
        timeframe: "today",
        maxStories: 5,
        requestId: "event-002",
      });

      // Should call upsert
      expect(digestRepo.upsert).toHaveBeenCalled();
    });
  });

  describe("Error Handling", () => {
    it("should throw NonRetriableError when tracker not found", async () => {
      // Arrange
      (digestRepo.findByTrackerAndDate as Mock).mockResolvedValue(null);
      (trackerRepo.findById as Mock).mockResolvedValue(null);

      const mockEvent = {
        id: "event-003",
        data: {
          trackerId: "non-existent-tracker",
          runDate: "2026-01-30",
        },
      };

      const mockStep = createMockStep();

      // Import the function dynamically
      const generateDigestFunction = (await import("../generate-digest")).default;
      const handler = generateDigestFunction.fn;

      // Act & Assert
      await expect(handler({ event: mockEvent, step: mockStep } as any)).rejects.toThrow(
        "Tracker not found"
      );

      expect(trackerRepo.findById).toHaveBeenCalledWith("non-existent-tracker");
      expect(generateDigest).not.toHaveBeenCalled();
    });

    it("should throw NonRetriableError when tracker is inactive", async () => {
      // Arrange
      const inactiveTracker = {
        id: "tracker-789",
        title: "Inactive Tracker",
        description: "Test description",
        owner_user_id: "user-123",
        is_active: false, // INACTIVE
        template_type: "competitor_moves",
        settings: {
          topics: ["AI developments"],
          locale: "en-US",
          timeframe: "today",
          maxStories: 5,
        },
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      };

      (digestRepo.findByTrackerAndDate as Mock).mockResolvedValue(null);
      (trackerRepo.findById as Mock).mockResolvedValue(inactiveTracker);

      const mockEvent = {
        id: "event-004",
        data: {
          trackerId: "tracker-789",
          runDate: "2026-01-30",
        },
      };

      const mockStep = createMockStep();

      // Import the function dynamically
      const generateDigestFunction = (await import("../generate-digest")).default;
      const handler = generateDigestFunction.fn;

      // Act & Assert
      await expect(handler({ event: mockEvent, step: mockStep } as any)).rejects.toThrow(
        "Tracker is inactive"
      );

      expect(generateDigest).not.toHaveBeenCalled();
    });

    it("should throw NonRetriableError when tracker has no topics", async () => {
      // Arrange
      const trackerWithoutTopics = {
        id: "tracker-999",
        title: "Tracker Without Topics",
        description: "Test description",
        owner_user_id: "user-123",
        is_active: true,
        template_type: "competitor_moves",
        settings: {
          topics: [], // NO TOPICS
          locale: "en-US",
          timeframe: "today",
          maxStories: 5,
        },
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      };

      (digestRepo.findByTrackerAndDate as Mock).mockResolvedValue(null);
      (trackerRepo.findById as Mock).mockResolvedValue(trackerWithoutTopics);

      const mockEvent = {
        id: "event-005",
        data: {
          trackerId: "tracker-999",
          runDate: "2026-01-30",
        },
      };

      const mockStep = createMockStep();

      // Import the function dynamically
      const generateDigestFunction = (await import("../generate-digest")).default;
      const handler = generateDigestFunction.fn;

      // Act & Assert
      await expect(handler({ event: mockEvent, step: mockStep } as any)).rejects.toThrow(
        "Tracker has no topics configured"
      );

      expect(generateDigest).not.toHaveBeenCalled();
    });
  });

  describe("Successful Generation", () => {
    it("should generate and save digest successfully", async () => {
      // Arrange
      const mockTracker = {
        id: "tracker-123",
        title: "Tech News Tracker",
        description: "Track tech news",
        owner_user_id: "user-456",
        is_active: true,
        template_type: "competitor_moves",
        settings: {
          topics: ["AI developments", "Web3"],
          locale: "en-US",
          timeframe: "7d",
          maxStories: 3,
        },
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      };

      const mockAiResponse = {
        id: "digest-ai-456",
        stories: [
          {
            id: "story-1",
            title: "AI Breakthrough",
            summary: ["Major AI advancement"],
            whyItMatters: ["Could change industry"],
            sources: [{ url: "https://ai.example.com", title: "AI News", publisher: "TechCo" }],
            publishedAt: "2026-01-30T08:00:00Z",
            imageUrl: "https://example.com/image.jpg",
            topics: ["AI"],
          },
        ],
        generatedAt: "2026-01-30T10:30:00Z",
        topics: ["AI developments", "Web3"],
        locale: { country: "US" },
        timeframe: "7d" as const,
        summary: "Weekly tech roundup",
      };

      const savedDigest = {
        id: "digest-saved-789",
        tracker_id: "tracker-123",
        run_date: "2026-01-30",
        status: "completed",
        content: {
          stories: mockAiResponse.stories,
          summary: mockAiResponse.summary,
          generatedAt: mockAiResponse.generatedAt,
        },
        sources: mockAiResponse.stories.flatMap((s) => s.sources),
        token_usage: 0,
        created_at: "2026-01-30T10:30:00Z",
        updated_at: "2026-01-30T10:30:00Z",
      };

      (digestRepo.findByTrackerAndDate as Mock).mockResolvedValue(null);
      (trackerRepo.findById as Mock).mockResolvedValue(mockTracker);
      (generateDigest as Mock).mockResolvedValue(mockAiResponse);
      (digestRepo.upsert as Mock).mockResolvedValue(savedDigest);

      const mockEvent = {
        id: "event-006",
        data: {
          trackerId: "tracker-123",
          runDate: "2026-01-30",
        },
      };

      const mockStep = createMockStep();

      // Import the function dynamically
      const generateDigestFunction = (await import("../generate-digest")).default;
      const handler = generateDigestFunction.fn;

      // Act
      const result = await handler({ event: mockEvent, step: mockStep } as any);

      // Assert
      expect(result).toEqual({
        success: true,
        skipped: false,
        digestId: "digest-saved-789",
        message: "Digest generated and saved successfully",
      });

      // Verify all steps were executed
      expect(mockStep.run).toHaveBeenCalledTimes(4);
      expect(mockStep.run).toHaveBeenCalledWith("check-existing", expect.any(Function));
      expect(mockStep.run).toHaveBeenCalledWith("load-tracker", expect.any(Function));
      expect(mockStep.run).toHaveBeenCalledWith("generate-content", expect.any(Function));
      expect(mockStep.run).toHaveBeenCalledWith("save-digest", expect.any(Function));

      // Verify generateDigest was called with correct parameters
      expect(generateDigest).toHaveBeenCalledWith({
        topics: ["AI developments", "Web3"],
        locale: { country: "EN", region: "US" },
        timeframe: "7d",
        maxStories: 3,
        requestId: "event-006",
      });

      // Verify upsert was called
      expect(digestRepo.upsert).toHaveBeenCalledWith({
        tracker_id: "tracker-123",
        run_date: "2026-01-30",
        status: "completed",
        content: {
          stories: mockAiResponse.stories,
          summary: mockAiResponse.summary,
          generatedAt: mockAiResponse.generatedAt,
        },
        sources: expect.any(Array),
        token_usage: 0,
      });
    });
  });
});
