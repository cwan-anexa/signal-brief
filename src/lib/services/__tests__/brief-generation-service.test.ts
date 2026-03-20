/**
 * Brief Generation Service Unit Tests
 *
 * Tests the core brief generation service with mocked dependencies.
 * Covers actor-based context, ownership validation, cache handling, and error scenarios.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";

// Mock dependencies
jest.mock("@/lib/env", () => ({
  clientEnv: {
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: "https://test.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-anon-key",
  },
  serverEnv: {
    SUPABASE_SERVICE_ROLE_KEY: "test-service-role-key",
    DATABASE_URL: "postgresql://test",
    OPENAI_API_KEY: "test-openai-key",
  },
}));

jest.mock("@/lib/db/repositories/brief-config-repository");
jest.mock("@/lib/db/repositories/brief-repository", () => ({
  ...jest.requireActual("@/lib/db/repositories/brief-repository"),
  findByBriefAndDate: jest.fn(),
}));
jest.mock("@/lib/services/brief-service");
jest.mock("@/lib/monitoring/sentry");

describe("Brief Generation Service", () => {
  let generateBriefWithContext: any;
  let BriefGenerationError: any;
  let GenerationErrorCode: any;
  let briefConfigRepo: any;
  let briefRepo: any;
  let briefService: any;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Import mocked modules
    briefConfigRepo =
      await import("@/lib/db/repositories/brief-config-repository");
    briefRepo = await import("@/lib/db/repositories/brief-repository");
    briefService = await import("@/lib/services/brief-service");

    // Import service
    const serviceModule = await import("../brief-generation-service");
    generateBriefWithContext = serviceModule.generateBriefWithContext;
    BriefGenerationError = serviceModule.BriefGenerationError;
    GenerationErrorCode = serviceModule.GenerationErrorCode;
  });

  const mockSupabase = {} as SupabaseClient<Database>;
  const mockBriefConfig = {
    id: "briefconfig-123",
    title: "Tech News BriefConfig",
    description: "Latest tech updates",
    owner_user_id: "user-456",
    is_active: true,
    settings: {
      watchFor: "Track AI and Web3 developments",
      whyItMatters: "Stay ahead in tech innovation",
      industry: "Technology",
      actionsFor: "CTO",
      geographicFocus: "US",
    },
    template_type: "daily_digest",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  };

  const mockBrief = {
    id: "brief-789",
    tracker_id: "briefconfig-123",
    run_date: "2026-02-14",
    status: "completed",
    content: {
      signals: [],
      summary: "Test brief",
      generatedAt: "2026-02-14T10:00:00Z",
    },
    sources: [],
    token_usage: 1000,
    created_at: "2026-02-14T10:00:00Z",
    updated_at: "2026-02-14T10:00:00Z",
    email_sent_at: null,
  };

  describe("User Actor - Ownership Validation", () => {
    it("should allow user to generate brief for their own brief config", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        mockBriefConfig,
      );
      (briefRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);
      (briefService.getOrGenerateBrief as jest.Mock).mockResolvedValue({
        brief: mockBrief,
        cacheHit: false,
      });

      const result = await generateBriefWithContext(
        "briefconfig-123",
        "2026-02-14",
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-001",
        },
      );

      expect(result.brief.id).toBe("brief-789");
      expect(result.cacheHit).toBe(false);
      expect(result.briefConfig.id).toBe("briefconfig-123");
    });

    it("should allow user to access curated brief config (no owner)", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const curatedBriefConfig = { ...mockBriefConfig, owner_user_id: null };

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        curatedBriefConfig,
      );
      (briefRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);
      (briefService.getOrGenerateBrief as jest.Mock).mockResolvedValue({
        brief: mockBrief,
        cacheHit: false,
      });

      const result = await generateBriefWithContext(
        "briefconfig-123",
        "2026-02-14",
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-002",
        },
      );

      expect(result.brief.id).toBe("brief-789");
    });

    it("should reject user accessing another user's private brief config", async () => {
      const userActor = { actorType: "user" as const, userId: "user-999" };

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        mockBriefConfig,
      );

      await expect(
        generateBriefWithContext("briefconfig-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-003",
        }),
      ).rejects.toThrow(BriefGenerationError);

      await expect(
        generateBriefWithContext("briefconfig-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-003",
        }),
      ).rejects.toMatchObject({
        code: GenerationErrorCode.BRIEF_FORBIDDEN,
        message: expect.stringContaining("permission"),
      });
    });
  });

  describe("System Actor - No Ownership Validation", () => {
    it("should allow system to access any user-owned brief config", async () => {
      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        mockBriefConfig,
      );
      (briefRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);
      (briefService.getOrGenerateBrief as jest.Mock).mockResolvedValue({
        brief: mockBrief,
        cacheHit: false,
      });

      const result = await generateBriefWithContext(
        "briefconfig-123",
        "2026-02-14",
        {
          actor: null, // System actor
          supabase: mockSupabase,
          requestId: "req-004",
        },
      );

      expect(result.brief.id).toBe("brief-789");
      expect(result.briefConfig.owner_user_id).toBe("user-456");
    });

    it("should allow system to access curated brief configs", async () => {
      const curatedBriefConfig = { ...mockBriefConfig, owner_user_id: null };

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        curatedBriefConfig,
      );
      (briefRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);
      (briefService.getOrGenerateBrief as jest.Mock).mockResolvedValue({
        brief: mockBrief,
        cacheHit: false,
      });

      const result = await generateBriefWithContext(
        "briefconfig-123",
        "2026-02-14",
        {
          actor: null,
          supabase: mockSupabase,
          requestId: "req-005",
        },
      );

      expect(result.brief.id).toBe("brief-789");
    });
  });

  describe("Cache Handling", () => {
    it("should return cached brief without generating", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const cachedBrief = { ...mockBrief, status: "completed" };

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        mockBriefConfig,
      );
      (briefRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(
        cachedBrief,
      );

      const result = await generateBriefWithContext(
        "briefconfig-123",
        "2026-02-14",
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-006",
        },
      );

      expect(result.brief.id).toBe("brief-789");
      expect(result.cacheHit).toBe(true);
      expect(briefService.getOrGenerateBrief).not.toHaveBeenCalled();
    });

    it("should skip incomplete briefs and regenerate", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const incompleteBrief = { ...mockBrief, status: "processing" };

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        mockBriefConfig,
      );
      (briefRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(
        incompleteBrief,
      );
      (briefService.getOrGenerateBrief as jest.Mock).mockResolvedValue({
        brief: mockBrief,
        cacheHit: false,
      });

      const result = await generateBriefWithContext(
        "briefconfig-123",
        "2026-02-14",
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-007",
        },
      );

      expect(result.cacheHit).toBe(false);
      expect(briefService.getOrGenerateBrief).toHaveBeenCalled();
    });
  });

  describe("BriefConfig Validation", () => {
    it("should reject non-existent brief config", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        generateBriefWithContext("briefconfig-999", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-008",
        }),
      ).rejects.toThrow(BriefGenerationError);

      await expect(
        generateBriefWithContext("briefconfig-999", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-008",
        }),
      ).rejects.toMatchObject({
        code: GenerationErrorCode.BRIEF_NOT_FOUND,
      });
    });

    it("should reject inactive brief config", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const inactiveBriefConfig = { ...mockBriefConfig, is_active: false };

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        inactiveBriefConfig,
      );

      await expect(
        generateBriefWithContext("briefconfig-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-009",
        }),
      ).rejects.toThrow(BriefGenerationError);

      await expect(
        generateBriefWithContext("briefconfig-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-009",
        }),
      ).rejects.toMatchObject({
        code: GenerationErrorCode.BRIEF_INACTIVE,
      });
    });

    it("should reject brief config with no watch description", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const briefConfigNoDescription = {
        ...mockBriefConfig,
        settings: {
          ...mockBriefConfig.settings,
          watchFor: "",
        },
      };

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        briefConfigNoDescription,
      );
      (briefRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);

      await expect(
        generateBriefWithContext("briefconfig-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-010",
        }),
      ).rejects.toThrow(BriefGenerationError);

      await expect(
        generateBriefWithContext("briefconfig-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-010",
        }),
      ).rejects.toMatchObject({
        code: GenerationErrorCode.BRIEF_MISSING_DESCRIPTION,
      });
    });
  });

  describe("Error Handling", () => {
    it("should wrap database errors with DATABASE_ERROR code", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const dbError = new Error("Database connection failed");

      (briefConfigRepo.findById as jest.Mock).mockRejectedValue(dbError);

      await expect(
        generateBriefWithContext("briefconfig-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-011",
        }),
      ).rejects.toThrow(BriefGenerationError);

      await expect(
        generateBriefWithContext("briefconfig-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-011",
        }),
      ).rejects.toMatchObject({
        code: GenerationErrorCode.DATABASE_ERROR,
        cause: dbError,
      });
    });

    it("should wrap generation errors with AI_ERROR code", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const aiError = new Error("OpenAI rate limit exceeded");

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        mockBriefConfig,
      );
      (briefRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);
      (briefService.getOrGenerateBrief as jest.Mock).mockRejectedValue(aiError);

      await expect(
        generateBriefWithContext("briefconfig-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-012",
        }),
      ).rejects.toThrow(BriefGenerationError);

      await expect(
        generateBriefWithContext("briefconfig-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-012",
        }),
      ).rejects.toMatchObject({
        code: GenerationErrorCode.AI_ERROR,
        cause: aiError,
      });
    });

    it("should wrap cache check errors with DATABASE_ERROR code", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const cacheError = new Error("Cache query failed");

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        mockBriefConfig,
      );
      (briefRepo.findByBriefAndDate as jest.Mock).mockRejectedValue(cacheError);

      await expect(
        generateBriefWithContext("briefconfig-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-013",
        }),
      ).rejects.toThrow(BriefGenerationError);

      await expect(
        generateBriefWithContext("briefconfig-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-013",
        }),
      ).rejects.toMatchObject({
        code: GenerationErrorCode.DATABASE_ERROR,
      });
    });
  });

  describe("Date Normalization", () => {
    it("should handle Date objects", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        mockBriefConfig,
      );
      (briefRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(mockBrief);

      const result = await generateBriefWithContext(
        "briefconfig-123",
        new Date("2026-02-14T15:30:00Z"),
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-014",
        },
      );

      expect(result.brief.id).toBe("brief-789");
      expect(briefRepo.findByBriefAndDate).toHaveBeenCalledWith(
        "briefconfig-123",
        expect.any(String),
      );
    });

    it("should handle YYYY-MM-DD strings", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        mockBriefConfig,
      );
      (briefRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(mockBrief);

      const result = await generateBriefWithContext(
        "briefconfig-123",
        "2026-02-14",
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-015",
        },
      );

      expect(result.brief.id).toBe("brief-789");
    });
  });

  describe("BriefGenerationError", () => {
    it("should create error with code and message", () => {
      const error = new BriefGenerationError(
        GenerationErrorCode.TRACKER_NOT_FOUND,
        "BriefConfig not found",
      );

      expect(error.code).toBe(GenerationErrorCode.TRACKER_NOT_FOUND);
      expect(error.message).toBe("BriefConfig not found");
      expect(error.name).toBe("BriefGenerationError");
      expect(error.cause).toBeUndefined();
    });

    it("should create error with cause", () => {
      const cause = new Error("Database error");
      const error = new BriefGenerationError(
        GenerationErrorCode.DATABASE_ERROR,
        "Failed to load brief config",
        cause,
      );

      expect(error.code).toBe(GenerationErrorCode.DATABASE_ERROR);
      expect(error.message).toBe("Failed to load brief config");
      expect(error.cause).toBe(cause);
    });
  });

  describe("Enriched Context Support", () => {
    it("should handle enriched brief config settings", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const enrichedBriefConfig = {
        ...mockBriefConfig,
        settings: {
          watchFor: "AI regulation developments",
          whyItMatters: "Critical for product compliance",
          industry: "Technology",
          actionsFor: "Product Managers",
          geographicFocus: "United States",
        },
      };

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        enrichedBriefConfig,
      );
      (briefRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);
      (briefService.getOrGenerateBrief as jest.Mock).mockResolvedValue({
        brief: mockBrief,
        cacheHit: false,
      });

      const result = await generateBriefWithContext(
        "briefconfig-123",
        "2026-02-14",
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-enriched-001",
        },
      );

      expect(result.brief.id).toBe("brief-789");
      expect(briefService.getOrGenerateBrief).toHaveBeenCalled();
    });

    it("should reject enriched brief config with missing watchFor", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const invalidBriefConfig = {
        ...mockBriefConfig,
        settings: {
          whyItMatters: "Some reason",
          industry: "Technology",
          // Missing watchFor
        },
      };

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        invalidBriefConfig,
      );
      (briefRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);

      await expect(
        generateBriefWithContext("briefconfig-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-enriched-002",
        }),
      ).rejects.toThrow(BriefGenerationError);

      await expect(
        generateBriefWithContext("briefconfig-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-enriched-002",
        }),
      ).rejects.toMatchObject({
        code: GenerationErrorCode.TRACKER_MISSING_TOPICS,
      });
    });

    it("should handle legacy brief config settings without enriched context", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };

      (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
        mockBriefConfig,
      );
      (briefRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);
      (briefService.getOrGenerateBrief as jest.Mock).mockResolvedValue({
        brief: mockBrief,
        cacheHit: false,
      });

      const result = await generateBriefWithContext(
        "briefconfig-123",
        "2026-02-14",
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-legacy-001",
        },
      );

      expect(result.brief.id).toBe("brief-789");
      expect(briefService.getOrGenerateBrief).toHaveBeenCalled();
    });
  });
});
