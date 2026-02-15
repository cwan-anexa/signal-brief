/**
 * Generate Digest Inngest Function Tests
 *
 * Tests idempotency, error handling, and successful digest generation
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// Mock logger and db client
jest.mock("@/lib/logging/logger");
jest.mock("@/lib/db/client");

// Import REAL classes first (before mocking the module)
import { DigestGenerationError, GenerationErrorCode } from "@/lib/services/digest-generation-service";

// Now mock only the function, not the entire module
jest.mock("@/lib/services/digest-generation-service", () => {
  // Get actual exports to preserve classes
  const actual = jest.requireActual("@/lib/services/digest-generation-service");
  return {
    ...actual,
    generateDigestWithContext: jest.fn(), // Only mock the function
  };
});

import { generateDigestWithContext } from "@/lib/services/digest-generation-service";
import { createLogger } from "@/lib/logging/logger";
import { getSupabaseServerClient } from "@/lib/db/client";
import { generateDigestHandler } from "../generate-digest";
import { NonRetriableError } from "inngest";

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
    // Mock Supabase client
    (getSupabaseServerClient as jest.Mock<any>).mockReturnValue({} as any);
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
    it("should skip generation if digest already exists (cache hit)", async () => {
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
        email_sent_at: null,
      };

      const mockTracker = {
        id: "tracker-456",
        title: "Test Tracker",
        description: "Test description",
        owner_user_id: "user-123",
        is_active: true,
        template_type: "competitor_moves",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      };

      (generateDigestWithContext as jest.Mock<any>).mockResolvedValue({
        digest: existingDigest,
        cacheHit: true,
        tracker: mockTracker,
      });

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

      // Should call core service
      expect(mockStep.run).toHaveBeenCalledWith("generate-digest", expect.any(Function));
      expect(generateDigestWithContext).toHaveBeenCalledWith(
        "tracker-456",
        "2026-01-30",
        expect.objectContaining({
          actor: null,
          requestId: "event-001",
        })
      );
    });

    it("should proceed with generation if digest does not exist (cache miss)", async () => {
      // Arrange
      const mockTracker = {
        id: "tracker-456",
        title: "Test Tracker",
        description: "Test description",
        owner_user_id: "user-123",
        is_active: true,
        template_type: "competitor_moves",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      };

      const savedDigest = {
        id: "digest-new-123",
        tracker_id: "tracker-456",
        run_date: "2026-01-30",
        status: "completed",
        content: {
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
            },
          ],
          summary: undefined,
          generatedAt: "2026-01-30T10:00:00Z",
        },
        sources: [{ url: "https://example.com", title: "Source 1", publisher: "Example" }],
        token_usage: 1500,
        created_at: "2026-01-30T10:00:00Z",
        updated_at: "2026-01-30T10:00:00Z",
        email_sent_at: null,
      };

      (generateDigestWithContext as jest.Mock<any>).mockResolvedValue({
        digest: savedDigest,
        cacheHit: false,
        tracker: mockTracker,
      });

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

      // Should call core service
      expect(mockStep.run).toHaveBeenCalledWith("generate-digest", expect.any(Function));
      expect(generateDigestWithContext).toHaveBeenCalledWith(
        "tracker-456",
        "2026-01-30",
        expect.objectContaining({
          actor: null,
          requestId: "event-002",
        })
      );
    });
  });

  describe("Error Handling", () => {
    it("should throw NonRetriableError when tracker not found", async () => {
      // Arrange
      const error = new DigestGenerationError(
        GenerationErrorCode.TRACKER_NOT_FOUND,
        "Tracker not found: non-existent-tracker"
      );

      (generateDigestWithContext as jest.Mock<any>).mockRejectedValue(error);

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
        NonRetriableError
      );

      expect(generateDigestWithContext).toHaveBeenCalledWith(
        "non-existent-tracker",
        "2026-01-30",
        expect.objectContaining({
          actor: null,
          requestId: "event-003",
        })
      );
    });

    it("should throw NonRetriableError when tracker is inactive", async () => {
      // Arrange
      const error = new DigestGenerationError(
        GenerationErrorCode.TRACKER_INACTIVE,
        "Tracker is inactive: Inactive Tracker"
      );

      (generateDigestWithContext as jest.Mock<any>).mockRejectedValue(error);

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
        NonRetriableError
      );
    });

    it("should throw NonRetriableError when tracker has no watch description", async () => {
      // Arrange
      const error = new DigestGenerationError(
        GenerationErrorCode.TRACKER_MISSING_DESCRIPTION,
        "Tracker has no watch description configured: Tracker Without Description"
      );

      (generateDigestWithContext as jest.Mock<any>).mockRejectedValue(error);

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
        NonRetriableError
      );
    });

    it("should throw retriable error for database errors", async () => {
      // Arrange
      const error = new DigestGenerationError(
        GenerationErrorCode.DATABASE_ERROR,
        "Database connection failed"
      );

      (generateDigestWithContext as jest.Mock<any>).mockRejectedValue(error);

      const mockEvent = {
        id: "event-006",
        data: {
          trackerId: "tracker-123",
          runDate: "2026-01-30",
        },
      };

      const mockStep = createMockStep();

      // Act & Assert - should throw the error (retriable)
      await expect(generateDigestHandler({ event: mockEvent, step: mockStep } as any)).rejects.toThrow(
        DigestGenerationError
      );
    });

    it("should throw retriable error for AI errors", async () => {
      // Arrange
      const error = new DigestGenerationError(
        GenerationErrorCode.AI_ERROR,
        "OpenAI rate limit exceeded"
      );

      (generateDigestWithContext as jest.Mock<any>).mockRejectedValue(error);

      const mockEvent = {
        id: "event-007",
        data: {
          trackerId: "tracker-123",
          runDate: "2026-01-30",
        },
      };

      const mockStep = createMockStep();

      // Act & Assert - should throw the error (retriable)
      await expect(generateDigestHandler({ event: mockEvent, step: mockStep } as any)).rejects.toThrow(
        DigestGenerationError
      );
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
          watchFor: "Track AI developments and Web3",
          geographicFocus: "US",
          timeframe: "7d",
        },
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      };

      const savedDigest = {
        id: "digest-saved-789",
        tracker_id: "tracker-123",
        run_date: "2026-01-30",
        status: "completed",
        content: {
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
          summary: "Weekly tech roundup",
          generatedAt: "2026-01-30T10:30:00Z",
        },
        sources: [{ url: "https://ai.example.com", title: "AI News", publisher: "TechCo" }],
        token_usage: 1500,
        created_at: "2026-01-30T10:30:00Z",
        updated_at: "2026-01-30T10:30:00Z",
        email_sent_at: null,
      };

      (generateDigestWithContext as jest.Mock<any>).mockResolvedValue({
        digest: savedDigest,
        cacheHit: false,
        tracker: mockTracker,
      });

      const mockEvent = {
        id: "event-008",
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

      // Verify core service was called
      expect(mockStep.run).toHaveBeenCalledWith("generate-digest", expect.any(Function));
      expect(generateDigestWithContext).toHaveBeenCalledWith(
        "tracker-123",
        "2026-01-30",
        expect.objectContaining({
          actor: null,
          requestId: "event-008",
        })
      );
    });
  });
});
