/**
 * Generate Digest Inngest Function Tests
 *
 * Tests idempotency, error handling, and successful digest generation
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// Mock dependencies before importing the function
jest.mock("@/lib/db/repositories/digest-repository");
jest.mock("@/lib/db/repositories/tracker-repository");
jest.mock("@/lib/ai/generate-digest");
jest.mock("@/lib/logging/logger");

import * as digestRepo from "@/lib/db/repositories/digest-repository";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import { generateDigest } from "@/lib/ai/generate-digest";
import { createLogger } from "@/lib/logging/logger";
import { generateDigestHandler } from "../generate-digest";

describe("Generate Digest Inngest Function", () => {
  // Mock logger
  const mockLogger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (createLogger as jest.Mock<any>).mockReturnValue(mockLogger);
  });

  // Helper to create mock step.run that executes callbacks immediately
  const createMockStep = () => {
    const mockStep = {
      run: jest.fn(async (_name: string, callback: () => any) => {
        return await callback();
      }),
      sendEvent: jest.fn(),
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
        content: { developments: [] },
        sources: [],
        token_usage: 1000,
        created_at: "2026-01-30T10:00:00Z",
        updated_at: "2026-01-30T10:00:00Z",
      };

      (digestRepo.findByTrackerAndDate as jest.Mock<any>).mockResolvedValue(existingDigest);

      const mockEvent = {
        id: "event-001",
        data: {
          trackerId: "tracker-456",
          runDate: "2026-01-30",
        },
      };

      const mockStep = createMockStep();

      // Act
      const result = await generateDigestHandler({ event: mockEvent, step: mockStep } as any);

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
      expect(generateDigest as jest.Mock<any>).not.toHaveBeenCalled();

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
        developments: [
          {
            id: "dev-1",
            title: "Test Development",
            bullets: ["Bullet 1", "Bullet 2"],
            fullSummary: ["Summary point 1", "Summary point 2", "Summary point 3"],
            whyItMatters: ["Why it matters 1", "Why it matters 2", "Why it matters 3"],
            sources: [{ url: "https://example.com", title: "Source 1", publisher: "Example" }],
            sourceCount: 1,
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
          developments: mockAiResponse.developments,
          summary: mockAiResponse.summary,
          generatedAt: mockAiResponse.generatedAt,
        },
        sources: mockAiResponse.developments.flatMap((d) => d.sources),
      };

      (digestRepo.findByTrackerAndDate as jest.Mock<any>).mockResolvedValue(pendingDigest);
      (trackerRepo.findById as jest.Mock<any>).mockResolvedValue(mockTracker);
      (generateDigest as jest.Mock<any>).mockResolvedValue(mockAiResponse);
      (digestRepo.upsert as jest.Mock<any>).mockResolvedValue(savedDigest);

      const mockEvent = {
        id: "event-002",
        data: {
          trackerId: "tracker-456",
          runDate: "2026-01-30",
        },
      };

      const mockStep = createMockStep();

      // Act
      const result = await generateDigestHandler({ event: mockEvent, step: mockStep } as any);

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
      expect(generateDigest as jest.Mock<any>).toHaveBeenCalledWith({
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
      (digestRepo.findByTrackerAndDate as jest.Mock<any>).mockResolvedValue(null);
      (trackerRepo.findById as jest.Mock<any>).mockResolvedValue(null);

      const mockEvent = {
        id: "event-003",
        data: {
          trackerId: "non-existent-tracker",
          runDate: "2026-01-30",
        },
      };

      const mockStep = createMockStep();

      // Act & Assert
      await expect(generateDigestHandler({ event: mockEvent, step: mockStep } as any)).rejects.toThrow(
        "Tracker not found"
      );

      expect(trackerRepo.findById as jest.Mock<any>).toHaveBeenCalledWith("non-existent-tracker");
      expect(generateDigest as jest.Mock<any>).not.toHaveBeenCalled();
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

      (digestRepo.findByTrackerAndDate as jest.Mock<any>).mockResolvedValue(null);
      (trackerRepo.findById as jest.Mock<any>).mockResolvedValue(inactiveTracker);

      const mockEvent = {
        id: "event-004",
        data: {
          trackerId: "tracker-789",
          runDate: "2026-01-30",
        },
      };

      const mockStep = createMockStep();

      // Act & Assert
      await expect(generateDigestHandler({ event: mockEvent, step: mockStep } as any)).rejects.toThrow(
        "Tracker is inactive"
      );

      expect(generateDigest as jest.Mock<any>).not.toHaveBeenCalled();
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

      (digestRepo.findByTrackerAndDate as jest.Mock<any>).mockResolvedValue(null);
      (trackerRepo.findById as jest.Mock<any>).mockResolvedValue(trackerWithoutTopics);

      const mockEvent = {
        id: "event-005",
        data: {
          trackerId: "tracker-999",
          runDate: "2026-01-30",
        },
      };

      const mockStep = createMockStep();

      // Act & Assert
      await expect(generateDigestHandler({ event: mockEvent, step: mockStep } as any)).rejects.toThrow(
        "Tracker has no topics configured"
      );

      expect(generateDigest as jest.Mock<any>).not.toHaveBeenCalled();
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
        developments: [
          {
            id: "dev-1",
            title: "AI Breakthrough",
            bullets: ["Major AI advancement", "Industry impact"],
            fullSummary: ["Major AI advancement", "Could change industry", "Full details here"],
            whyItMatters: ["Could change industry", "Sets new standard", "Impacts multiple sectors"],
            sources: [{ url: "https://ai.example.com", title: "AI News", publisher: "TechCo" }],
            sourceCount: 1,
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
          developments: mockAiResponse.developments,
          summary: mockAiResponse.summary,
          generatedAt: mockAiResponse.generatedAt,
        },
        sources: mockAiResponse.developments.flatMap((d) => d.sources),
        token_usage: 0,
        created_at: "2026-01-30T10:30:00Z",
        updated_at: "2026-01-30T10:30:00Z",
      };

      (digestRepo.findByTrackerAndDate as jest.Mock<any>).mockResolvedValue(null);
      (trackerRepo.findById as jest.Mock<any>).mockResolvedValue(mockTracker);
      (generateDigest as jest.Mock<any>).mockResolvedValue(mockAiResponse);
      (digestRepo.upsert as jest.Mock<any>).mockResolvedValue(savedDigest);

      const mockEvent = {
        id: "event-006",
        data: {
          trackerId: "tracker-123",
          runDate: "2026-01-30",
        },
      };

      const mockStep = createMockStep();

      // Act
      const result = await generateDigestHandler({ event: mockEvent, step: mockStep } as any);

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
        content: expect.any(Object),
        sources: expect.any(Array),
        token_usage: 0,
      } as any);
    });
  });
});
