/**
 * Digest Generation Service Unit Tests
 *
 * Tests the core digest generation service with mocked dependencies.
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

jest.mock("@/lib/db/repositories/tracker-repository");
jest.mock("@/lib/db/repositories/digest-repository", () => ({
  ...jest.requireActual("@/lib/db/repositories/digest-repository"),
  findByBriefAndDate: jest.fn(),
  findByTrackerAndDate: jest.fn(),
}));
jest.mock("@/lib/services/digest-service");
jest.mock("@/lib/monitoring/sentry");

describe("Digest Generation Service", () => {
  let generateDigestWithContext: any;
  let DigestGenerationError: any;
  let GenerationErrorCode: any;
  let trackerRepo: any;
  let digestRepo: any;
  let digestService: any;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Import mocked modules
    trackerRepo = await import("@/lib/db/repositories/tracker-repository");
    digestRepo = await import("@/lib/db/repositories/digest-repository");
    digestService = await import("@/lib/services/digest-service");

    // Import service
    const serviceModule = await import("../digest-generation-service");
    generateDigestWithContext = serviceModule.generateDigestWithContext;
    DigestGenerationError = serviceModule.DigestGenerationError;
    GenerationErrorCode = serviceModule.GenerationErrorCode;
  });

  const mockSupabase = {} as SupabaseClient<Database>;
  const mockTracker = {
    id: "tracker-123",
    title: "Tech News Tracker",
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

  const mockDigest = {
    id: "digest-789",
    tracker_id: "tracker-123",
    run_date: "2026-02-14",
    status: "completed",
    content: {
      signals: [],
      summary: "Test digest",
      generatedAt: "2026-02-14T10:00:00Z",
    },
    sources: [],
    token_usage: 1000,
    created_at: "2026-02-14T10:00:00Z",
    updated_at: "2026-02-14T10:00:00Z",
    email_sent_at: null,
  };

  describe("User Actor - Ownership Validation", () => {
    it("should allow user to generate digest for their own tracker", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };

      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);
      (digestRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);
      (digestService.getOrGenerateDigest as jest.Mock).mockResolvedValue({
        digest: mockDigest,
        cacheHit: false,
      });

      const result = await generateDigestWithContext(
        "tracker-123",
        "2026-02-14",
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-001",
        },
      );

      expect(result.digest.id).toBe("digest-789");
      expect(result.cacheHit).toBe(false);
      expect(result.tracker.id).toBe("tracker-123");
    });

    it("should allow user to access curated tracker (no owner)", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const curatedTracker = { ...mockTracker, owner_user_id: null };

      (trackerRepo.findById as jest.Mock).mockResolvedValue(curatedTracker);
      (digestRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);
      (digestService.getOrGenerateDigest as jest.Mock).mockResolvedValue({
        digest: mockDigest,
        cacheHit: false,
      });

      const result = await generateDigestWithContext(
        "tracker-123",
        "2026-02-14",
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-002",
        },
      );

      expect(result.digest.id).toBe("digest-789");
    });

    it("should reject user accessing another user's private tracker", async () => {
      const userActor = { actorType: "user" as const, userId: "user-999" };

      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);

      await expect(
        generateDigestWithContext("tracker-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-003",
        }),
      ).rejects.toThrow(DigestGenerationError);

      await expect(
        generateDigestWithContext("tracker-123", "2026-02-14", {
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
    it("should allow system to access any user-owned tracker", async () => {
      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);
      (digestRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);
      (digestService.getOrGenerateDigest as jest.Mock).mockResolvedValue({
        digest: mockDigest,
        cacheHit: false,
      });

      const result = await generateDigestWithContext(
        "tracker-123",
        "2026-02-14",
        {
          actor: null, // System actor
          supabase: mockSupabase,
          requestId: "req-004",
        },
      );

      expect(result.digest.id).toBe("digest-789");
      expect(result.tracker.owner_user_id).toBe("user-456");
    });

    it("should allow system to access curated trackers", async () => {
      const curatedTracker = { ...mockTracker, owner_user_id: null };

      (trackerRepo.findById as jest.Mock).mockResolvedValue(curatedTracker);
      (digestRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);
      (digestService.getOrGenerateDigest as jest.Mock).mockResolvedValue({
        digest: mockDigest,
        cacheHit: false,
      });

      const result = await generateDigestWithContext(
        "tracker-123",
        "2026-02-14",
        {
          actor: null,
          supabase: mockSupabase,
          requestId: "req-005",
        },
      );

      expect(result.digest.id).toBe("digest-789");
    });
  });

  describe("Cache Handling", () => {
    it("should return cached digest without generating", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const cachedDigest = { ...mockDigest, status: "completed" };

      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);
      (digestRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(
        cachedDigest,
      );

      const result = await generateDigestWithContext(
        "tracker-123",
        "2026-02-14",
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-006",
        },
      );

      expect(result.digest.id).toBe("digest-789");
      expect(result.cacheHit).toBe(true);
      expect(digestService.getOrGenerateDigest).not.toHaveBeenCalled();
    });

    it("should skip incomplete digests and regenerate", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const incompleteDigest = { ...mockDigest, status: "processing" };

      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);
      (digestRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(
        incompleteDigest,
      );
      (digestService.getOrGenerateDigest as jest.Mock).mockResolvedValue({
        digest: mockDigest,
        cacheHit: false,
      });

      const result = await generateDigestWithContext(
        "tracker-123",
        "2026-02-14",
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-007",
        },
      );

      expect(result.cacheHit).toBe(false);
      expect(digestService.getOrGenerateDigest).toHaveBeenCalled();
    });
  });

  describe("Tracker Validation", () => {
    it("should reject non-existent tracker", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };

      (trackerRepo.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        generateDigestWithContext("tracker-999", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-008",
        }),
      ).rejects.toThrow(DigestGenerationError);

      await expect(
        generateDigestWithContext("tracker-999", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-008",
        }),
      ).rejects.toMatchObject({
        code: GenerationErrorCode.BRIEF_NOT_FOUND,
      });
    });

    it("should reject inactive tracker", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const inactiveTracker = { ...mockTracker, is_active: false };

      (trackerRepo.findById as jest.Mock).mockResolvedValue(inactiveTracker);

      await expect(
        generateDigestWithContext("tracker-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-009",
        }),
      ).rejects.toThrow(DigestGenerationError);

      await expect(
        generateDigestWithContext("tracker-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-009",
        }),
      ).rejects.toMatchObject({
        code: GenerationErrorCode.BRIEF_INACTIVE,
      });
    });

    it("should reject tracker with no watch description", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const trackerNoDescription = {
        ...mockTracker,
        settings: {
          ...mockTracker.settings,
          watchFor: "",
        },
      };

      (trackerRepo.findById as jest.Mock).mockResolvedValue(
        trackerNoDescription,
      );
      (digestRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);

      await expect(
        generateDigestWithContext("tracker-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-010",
        }),
      ).rejects.toThrow(DigestGenerationError);

      await expect(
        generateDigestWithContext("tracker-123", "2026-02-14", {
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

      (trackerRepo.findById as jest.Mock).mockRejectedValue(dbError);

      await expect(
        generateDigestWithContext("tracker-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-011",
        }),
      ).rejects.toThrow(DigestGenerationError);

      await expect(
        generateDigestWithContext("tracker-123", "2026-02-14", {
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

      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);
      (digestRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);
      (digestService.getOrGenerateDigest as jest.Mock).mockRejectedValue(
        aiError,
      );

      await expect(
        generateDigestWithContext("tracker-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-012",
        }),
      ).rejects.toThrow(DigestGenerationError);

      await expect(
        generateDigestWithContext("tracker-123", "2026-02-14", {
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

      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);
      (digestRepo.findByBriefAndDate as jest.Mock).mockRejectedValue(
        cacheError,
      );

      await expect(
        generateDigestWithContext("tracker-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-013",
        }),
      ).rejects.toThrow(DigestGenerationError);

      await expect(
        generateDigestWithContext("tracker-123", "2026-02-14", {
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

      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);
      (digestRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(
        mockDigest,
      );

      const result = await generateDigestWithContext(
        "tracker-123",
        new Date("2026-02-14T15:30:00Z"),
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-014",
        },
      );

      expect(result.digest.id).toBe("digest-789");
      expect(digestRepo.findByBriefAndDate).toHaveBeenCalledWith(
        "tracker-123",
        expect.any(String),
      );
    });

    it("should handle YYYY-MM-DD strings", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };

      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);
      (digestRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(
        mockDigest,
      );

      const result = await generateDigestWithContext(
        "tracker-123",
        "2026-02-14",
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-015",
        },
      );

      expect(result.digest.id).toBe("digest-789");
    });
  });

  describe("DigestGenerationError", () => {
    it("should create error with code and message", () => {
      const error = new DigestGenerationError(
        GenerationErrorCode.TRACKER_NOT_FOUND,
        "Tracker not found",
      );

      expect(error.code).toBe(GenerationErrorCode.TRACKER_NOT_FOUND);
      expect(error.message).toBe("Tracker not found");
      expect(error.name).toBe("DigestGenerationError");
      expect(error.cause).toBeUndefined();
    });

    it("should create error with cause", () => {
      const cause = new Error("Database error");
      const error = new DigestGenerationError(
        GenerationErrorCode.DATABASE_ERROR,
        "Failed to load tracker",
        cause,
      );

      expect(error.code).toBe(GenerationErrorCode.DATABASE_ERROR);
      expect(error.message).toBe("Failed to load tracker");
      expect(error.cause).toBe(cause);
    });
  });

  describe("Enriched Context Support", () => {
    it("should handle enriched tracker settings", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const enrichedTracker = {
        ...mockTracker,
        settings: {
          watchFor: "AI regulation developments",
          whyItMatters: "Critical for product compliance",
          industry: "Technology",
          actionsFor: "Product Managers",
          geographicFocus: "United States",
        },
      };

      (trackerRepo.findById as jest.Mock).mockResolvedValue(enrichedTracker);
      (digestRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);
      (digestService.getOrGenerateDigest as jest.Mock).mockResolvedValue({
        digest: mockDigest,
        cacheHit: false,
      });

      const result = await generateDigestWithContext(
        "tracker-123",
        "2026-02-14",
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-enriched-001",
        },
      );

      expect(result.digest.id).toBe("digest-789");
      expect(digestService.getOrGenerateDigest).toHaveBeenCalled();
    });

    it("should reject enriched tracker with missing watchFor", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };
      const invalidTracker = {
        ...mockTracker,
        settings: {
          whyItMatters: "Some reason",
          industry: "Technology",
          // Missing watchFor
        },
      };

      (trackerRepo.findById as jest.Mock).mockResolvedValue(invalidTracker);
      (digestRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);

      await expect(
        generateDigestWithContext("tracker-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-enriched-002",
        }),
      ).rejects.toThrow(DigestGenerationError);

      await expect(
        generateDigestWithContext("tracker-123", "2026-02-14", {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-enriched-002",
        }),
      ).rejects.toMatchObject({
        code: GenerationErrorCode.TRACKER_MISSING_TOPICS,
      });
    });

    it("should handle legacy tracker settings without enriched context", async () => {
      const userActor = { actorType: "user" as const, userId: "user-456" };

      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);
      (digestRepo.findByBriefAndDate as jest.Mock).mockResolvedValue(null);
      (digestService.getOrGenerateDigest as jest.Mock).mockResolvedValue({
        digest: mockDigest,
        cacheHit: false,
      });

      const result = await generateDigestWithContext(
        "tracker-123",
        "2026-02-14",
        {
          actor: userActor,
          supabase: mockSupabase,
          requestId: "req-legacy-001",
        },
      );

      expect(result.digest.id).toBe("digest-789");
      expect(digestService.getOrGenerateDigest).toHaveBeenCalled();
    });
  });
});
