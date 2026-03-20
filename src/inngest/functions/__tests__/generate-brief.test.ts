/**
 * Generate Digest Inngest Function Tests
 *
 * Tests idempotency, error handling, and successful digest generation
 * Uses InngestTestEngine from @inngest/test for proper Inngest function testing.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { InngestTestEngine } from "@inngest/test";

// Mock logger and db client
jest.mock("@/lib/logging/logger");
jest.mock("@/lib/db/client");

// Import REAL classes first (before mocking the module)
import {
  BriefGenerationError,
  GenerationErrorCode,
} from "@/lib/services/brief-generation-service";

// Now mock only the function, not the entire module
jest.mock("@/lib/services/brief-generation-service", () => {
  // Get actual exports to preserve classes
  const actual = jest.requireActual("@/lib/services/brief-generation-service");
  return {
    ...actual,
    generateBriefWithContext: jest.fn(), // Only mock the function
  };
});

import { generateBriefWithContext } from "@/lib/services/brief-generation-service";
import { createLogger } from "@/lib/logging/logger";
import { getSupabaseServerClient } from "@/lib/db/client";
import { wireLoggerMock } from "@/test-utils";
import generateBrief from "../generate-brief"; // default export

describe("Generate Brief Inngest Function", () => {
  let mockLogger: ReturnType<typeof wireLoggerMock>;

  beforeEach(() => {
    jest.clearAllMocks();
    mockLogger = wireLoggerMock(createLogger as jest.Mock);
    // Mock Supabase client
    (getSupabaseServerClient as jest.Mock<any>).mockReturnValue({} as any);
  });

  // Create a fresh engine per test to avoid step mock cache pollution
  const makeEngine = () => new InngestTestEngine({ function: generateBrief });

  describe("Idempotency", () => {
    it("should skip generation if digest already exists (cache hit)", async () => {
      // Arrange
      const existingDigest = {
        id: "digest-123",
        tracker_id: "tracker-456",
        run_date: "2026-01-30",
        status: "completed",
        content: { signals: [] },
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

      (generateBriefWithContext as jest.Mock<any>).mockResolvedValue({
        brief: existingDigest,
        cacheHit: true,
        briefConfig: mockTracker,
      });

      // Act
      const { result, ctx } = await makeEngine().execute({
        events: [
          {
            id: "event-001",
            name: "brief/generate.requested",
            data: { briefConfigId: "tracker-456", runDate: "2026-01-30" },
          },
        ],
      });

      // Assert
      expect(result).toEqual({
        success: true,
        skipped: true,
        briefId: "digest-123",
        message: "Brief already exists",
      });

      // Should call core service
      expect(ctx.step.run).toHaveBeenCalledWith(
        "generate-brief",
        expect.any(Function),
      );
      expect(generateBriefWithContext).toHaveBeenCalledWith(
        "tracker-456",
        "2026-01-30",
        expect.objectContaining({
          actor: null,
          requestId: "event-001",
        }),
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
          signals: [
            {
              id: "dev-1",
              title: "Test Development",
              bullets: ["Bullet 1", "Bullet 2"],
              fullSummary: [
                "Summary point 1",
                "Summary point 2",
                "Summary point 3",
              ],
              whyItMatters: [
                "Why it matters 1",
                "Why it matters 2",
                "Why it matters 3",
              ],
              sources: [
                {
                  url: "https://example.com",
                  title: "Source 1",
                  publisher: "Example",
                },
              ],
              sourceCount: 1,
              publishedAt: "2026-01-30T08:00:00Z",
            },
          ],
          summary: undefined,
          generatedAt: "2026-01-30T10:00:00Z",
        },
        sources: [
          {
            url: "https://example.com",
            title: "Source 1",
            publisher: "Example",
          },
        ],
        token_usage: 1500,
        created_at: "2026-01-30T10:00:00Z",
        updated_at: "2026-01-30T10:00:00Z",
        email_sent_at: null,
      };

      (generateBriefWithContext as jest.Mock<any>).mockResolvedValue({
        brief: savedDigest,
        cacheHit: false,
        briefConfig: mockTracker,
      });

      // Act
      const { result, ctx } = await makeEngine().execute({
        events: [
          {
            id: "event-002",
            name: "brief/generate.requested",
            data: { briefConfigId: "tracker-456", runDate: "2026-01-30" },
          },
        ],
      });

      // Assert
      expect(result).toEqual({
        success: true,
        skipped: false,
        briefId: savedDigest.id,
        message: "Brief generated and saved successfully",
      });

      // Should call core service
      expect(ctx.step.run).toHaveBeenCalledWith(
        "generate-brief",
        expect.any(Function),
      );
      expect(generateBriefWithContext).toHaveBeenCalledWith(
        "tracker-456",
        "2026-01-30",
        expect.objectContaining({
          actor: null,
          requestId: "event-002",
        }),
      );
    });
  });

  describe("Error Handling", () => {
    it("should throw NonRetriableError when tracker not found", async () => {
      const err = new BriefGenerationError(
        GenerationErrorCode.TRACKER_NOT_FOUND,
        "Tracker not found: non-existent-tracker",
      );

      (generateBriefWithContext as jest.Mock<any>).mockRejectedValue(err);

      const { error } = await makeEngine().execute({
        events: [
          {
            id: "event-003",
            name: "brief/generate.requested",
            data: {
              briefConfigId: "non-existent-tracker",
              runDate: "2026-01-30",
            },
          },
        ],
      });

      // Config errors are wrapped in NonRetriableError (serialized by InngestTestEngine)
      expect(error).toBeDefined();
      expect((error as Error).message).toMatch(/Tracker not found/);
      expect((error as any).stack).toMatch(/^NonRetriableError:/);

      expect(generateBriefWithContext).toHaveBeenCalledWith(
        "non-existent-tracker",
        "2026-01-30",
        expect.objectContaining({
          actor: null,
          requestId: "event-003",
        }),
      );
    });

    it("should throw NonRetriableError when tracker is inactive", async () => {
      const err = new BriefGenerationError(
        GenerationErrorCode.TRACKER_INACTIVE,
        "Tracker is inactive: Inactive Tracker",
      );

      (generateBriefWithContext as jest.Mock<any>).mockRejectedValue(err);

      const { error } = await makeEngine().execute({
        events: [
          {
            id: "event-004",
            name: "brief/generate.requested",
            data: { briefConfigId: "tracker-789", runDate: "2026-01-30" },
          },
        ],
      });

      expect(error).toBeDefined();
      expect((error as any).stack).toMatch(/^NonRetriableError:/);
    });

    it("should throw NonRetriableError when tracker has no watch description", async () => {
      const err = new BriefGenerationError(
        GenerationErrorCode.TRACKER_MISSING_DESCRIPTION,
        "Tracker has no watch description configured: Tracker Without Description",
      );

      (generateBriefWithContext as jest.Mock<any>).mockRejectedValue(err);

      const { error } = await makeEngine().execute({
        events: [
          {
            id: "event-005",
            name: "brief/generate.requested",
            data: { briefConfigId: "tracker-999", runDate: "2026-01-30" },
          },
        ],
      });

      expect(error).toBeDefined();
      expect((error as any).stack).toMatch(/^NonRetriableError:/);
    });

    it("should throw retriable error for database errors", async () => {
      const err = new BriefGenerationError(
        GenerationErrorCode.DATABASE_ERROR,
        "Database connection failed",
      );

      (generateBriefWithContext as jest.Mock<any>).mockRejectedValue(err);

      const { error } = await makeEngine().execute({
        events: [
          {
            id: "event-006",
            name: "brief/generate.requested",
            data: { briefConfigId: "tracker-123", runDate: "2026-01-30" },
          },
        ],
      });

      // DATABASE_ERROR is retriable: thrown as-is, NOT NonRetriableError
      expect(error).toBeDefined();
      expect((error as any).stack).not.toMatch(/^NonRetriableError:/);
      expect((error as Error).message).toMatch(/Database connection failed/);
    });

    it("should throw retriable error for AI errors", async () => {
      const err = new BriefGenerationError(
        GenerationErrorCode.AI_ERROR,
        "OpenAI rate limit exceeded",
      );

      (generateBriefWithContext as jest.Mock<any>).mockRejectedValue(err);

      const { error } = await makeEngine().execute({
        events: [
          {
            id: "event-007",
            name: "brief/generate.requested",
            data: { briefConfigId: "tracker-123", runDate: "2026-01-30" },
          },
        ],
      });

      // AI_ERROR is retriable: thrown as-is, NOT NonRetriableError
      expect(error).toBeDefined();
      expect((error as any).stack).not.toMatch(/^NonRetriableError:/);
      expect((error as Error).message).toMatch(/OpenAI rate limit/);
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
          signals: [
            {
              id: "dev-1",
              title: "AI Breakthrough",
              bullets: ["Major AI advancement", "Industry impact"],
              fullSummary: [
                "Major AI advancement",
                "Could change industry",
                "Full details here",
              ],
              whyItMatters: [
                "Could change industry",
                "Sets new standard",
                "Impacts multiple sectors",
              ],
              sources: [
                {
                  url: "https://ai.example.com",
                  title: "AI News",
                  publisher: "TechCo",
                },
              ],
              sourceCount: 1,
              publishedAt: "2026-01-30T08:00:00Z",
              imageUrl: "https://example.com/image.jpg",
              topics: ["AI"],
            },
          ],
          summary: "Weekly tech roundup",
          generatedAt: "2026-01-30T10:30:00Z",
        },
        sources: [
          {
            url: "https://ai.example.com",
            title: "AI News",
            publisher: "TechCo",
          },
        ],
        token_usage: 1500,
        created_at: "2026-01-30T10:30:00Z",
        updated_at: "2026-01-30T10:30:00Z",
        email_sent_at: null,
      };

      (generateBriefWithContext as jest.Mock<any>).mockResolvedValue({
        brief: savedDigest,
        cacheHit: false,
        briefConfig: mockTracker,
      });

      // Act
      const { result, ctx } = await makeEngine().execute({
        events: [
          {
            id: "event-008",
            name: "brief/generate.requested",
            data: { briefConfigId: "tracker-123", runDate: "2026-01-30" },
          },
        ],
      });

      // Assert
      expect(result).toEqual({
        success: true,
        skipped: false,
        briefId: "digest-saved-789",
        message: "Brief generated and saved successfully",
      });

      // Verify core service was called
      expect(ctx.step.run).toHaveBeenCalledWith(
        "generate-brief",
        expect.any(Function),
      );
      expect(generateBriefWithContext).toHaveBeenCalledWith(
        "tracker-123",
        "2026-01-30",
        expect.objectContaining({
          actor: null,
          requestId: "event-008",
        }),
      );
    });
  });
});
