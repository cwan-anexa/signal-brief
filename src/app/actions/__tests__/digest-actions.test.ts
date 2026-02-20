/**
 * Digest Actions Tests
 * Tests for generateDigestAction Server Action
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { DigestResponseSchema } from "@/contracts/digest";
import { makeTracker, makeDigest, createMockRateLimitResult } from "@/test-utils";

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
jest.mock("@/lib/services/digest-service");
// Preserve classes when mocking digest-generation-service
jest.mock("@/lib/services/digest-generation-service", () => {
  const actual = jest.requireActual("@/lib/services/digest-generation-service");
  return {
    ...actual,
    generateDigestWithContext: jest.fn(),
  };
});
jest.mock("@/lib/db/repositories/tracker-repository");
jest.mock("@/lib/db/repositories/credit-repository");
jest.mock("@/lib/db/repositories/digest-repository");
jest.mock("@/lib/auth/get-user");
jest.mock("@/lib/rate-limit", () => ({
  checkRateLimit: jest.fn(),
  recordAttempt: jest.fn(),
  DIGEST_GENERATION_RATE_LIMITS: {},
}));
jest.mock("@/lib/supabase/server", () => ({
  createServerClient: jest.fn().mockResolvedValue({
    from: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: { first_brief_used: true, subscription_tier: "pro" }, error: null }),
  }),
}));

describe("generateDigestAction", () => {
  let generateDigestAction: any;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Import action
    const actionsModule = await import("../digest-actions");
    generateDigestAction = actionsModule.generateDigestAction;

    // Setup default rate limit mock (can be overridden in individual tests)
    const rateLimit = await import("@/lib/rate-limit");
    (rateLimit.checkRateLimit as jest.Mock).mockResolvedValue(
      createMockRateLimitResult({ limit: 50, remaining: 50 })
    );

    // Default: no in-flight digest (findByTrackerAndDate returns null)
    const digestRepo = await import("@/lib/db/repositories/digest-repository");
    (digestRepo.findByTrackerAndDate as jest.Mock).mockResolvedValue(null);
  });

  const mockDevelopmentResponse = {
    id: "digest_test123",
    developments: [
      {
        id: "dev_abc123",
        title: "AI Breakthrough in Healthcare",
        bullets: [
          "AI achieves 95% accuracy in early detection",
          "FDA approves first AI diagnostic tool",
        ],
        fullSummary: [
          "Full summary line one",
          "Full summary line two",
          "Full summary line three",
        ],
        whyItMatters: [
          "Could save thousands of lives",
          "Sets precedent for AI in healthcare",
          "May accelerate regulatory approvals",
        ],
        sources: [
          {
            url: "https://techcrunch.com/article1",
            title: "AI Cancer Detection Breakthrough",
            publisher: "TechCrunch",
          },
          {
            url: "https://reuters.com/article2",
            title: "FDA Approves AI Tool",
            publisher: "Reuters",
          },
        ],
        sourceCount: 2,
        publishedAt: "2026-02-09T10:00:00Z",
        imageUrl: "https://example.com/image.jpg",
        topics: ["AI", "Healthcare"],
      },
    ],
    generatedAt: "2026-02-09T10:00:00Z",
    topics: ["AI", "Technology"],
    geographicFocus: "EN",
    timeframe: "today" as const,
    summary: "Today's AI developments",
  };

  it("requires authentication", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "anon",
      anonId: "anon_123",
    });

    const result = await generateDigestAction("550e8400-e29b-41d4-a716-446655440000");

    expect(result.success).toBe(false);
    expect(result.code).toBe("UNAUTHORIZED");
    expect(result.error).toContain("must be signed in");
  });

  it("validates tracker_id is required", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    const result = await generateDigestAction("");

    expect(result.success).toBe(false);
    expect(result.code).toBe("BAD_REQUEST");
    expect(result.error).toContain("tracker_id is required");
  });

  it("validates tracker_id is a valid UUID", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    const result = await generateDigestAction("not-a-uuid");

    expect(result.success).toBe(false);
    expect(result.code).toBe("BAD_REQUEST");
    expect(result.error).toContain("valid UUID");
  });

  it("returns cached digest without generating (free)", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    const { getCachedDigest } = await import("@/lib/services/digest-service");
    (getCachedDigest as jest.Mock).mockResolvedValue(
      makeDigest({
        id: "digest_cached",
        content: {
          developments: mockDevelopmentResponse.developments,
          generatedAt: "2026-02-09T10:00:00.000Z",
        },
        created_at: "2026-02-09T10:00:00Z",
      })
    );

    const trackerRepo = await import("@/lib/db/repositories/tracker-repository");
    (trackerRepo.findById as jest.Mock).mockResolvedValue(
      makeTracker({
        id: "550e8400-e29b-41d4-a716-446655440000",
        title: "AI Tracker",
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
      })
    );

    const creditRepo = await import("@/lib/db/repositories/credit-repository");
    (creditRepo.getCreditBalance as jest.Mock).mockResolvedValue({
      remaining: 42,
    });

    const result = await generateDigestAction("550e8400-e29b-41d4-a716-446655440000");

    expect(result.success).toBe(true);
    expect(result.cache_hit).toBe(true);
    expect(result.credits_deducted).toBe(0);
    expect(result.credits_remaining).toBe(42);
  });

  it("generates new digest with credit reservation flow", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    const { getCachedDigest } = await import("@/lib/services/digest-service");
    (getCachedDigest as jest.Mock).mockResolvedValue(null);

    const trackerRepo = await import("@/lib/db/repositories/tracker-repository");
    (trackerRepo.findById as jest.Mock).mockResolvedValue(
      makeTracker({
        id: "550e8400-e29b-41d4-a716-446655440000",
        title: "AI Tracker",
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
      })
    );

    const { generateDigestWithContext } = await import(
      "@/lib/services/digest-generation-service"
    );
    (generateDigestWithContext as jest.Mock).mockResolvedValue({
      digest: makeDigest({
        id: "digest_new",
        tracker_id: "550e8400-e29b-41d4-a716-446655440000",
        content: {
          developments: mockDevelopmentResponse.developments,
          generatedAt: "2026-02-09T10:00:00.000Z",
        },
        created_at: "2026-02-09T10:00:00Z",
      }),
      cacheHit: false,
      tracker: makeTracker({
        id: "550e8400-e29b-41d4-a716-446655440000",
        title: "AI Tracker",
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI developments",
          whyItMatters: "AI is reshaping industry",
          geographicFocus: "US",
        },
      }),
    });

    const creditRepo = await import("@/lib/db/repositories/credit-repository");
    (creditRepo.reserveCredits as jest.Mock).mockResolvedValue({
      success: true,
      reservation_id: "res_123",
      credits_available: 42,
    });
    (creditRepo.confirmReservation as jest.Mock).mockResolvedValue({
      success: true,
      new_balance: 34,
      credits_deducted: 8,
      transaction_id: "txn_123",
    });

    const result = await generateDigestAction("550e8400-e29b-41d4-a716-446655440000");

    expect(result.success).toBe(true);
    expect(result.cache_hit).toBe(false);
    expect(result.credits_deducted).toBe(8);
    expect(result.credits_remaining).toBe(34);

    // Verify reserve → generate → confirm flow
    expect(creditRepo.reserveCredits).toHaveBeenCalledWith(
      expect.anything(),
      "user_123",
      "manual_refresh",
      "550e8400-e29b-41d4-a716-446655440000",
      expect.objectContaining({
        tracker_title: "AI Tracker",
      })
    );
    expect(creditRepo.confirmReservation).toHaveBeenCalledWith(
      expect.anything(),
      "res_123",
      expect.objectContaining({
        digest_id: "digest_new",
        cache_hit: false,
      })
    );
  });

  it("releases credits on generation failure", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    const { getCachedDigest } = await import("@/lib/services/digest-service");
    (getCachedDigest as jest.Mock).mockResolvedValue(null);

    const trackerRepo = await import("@/lib/db/repositories/tracker-repository");
    (trackerRepo.findById as jest.Mock).mockResolvedValue(
      makeTracker({
        id: "550e8400-e29b-41d4-a716-446655440000",
        title: "AI Tracker",
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
      })
    );

    const { generateDigestWithContext } = await import(
      "@/lib/services/digest-generation-service"
    );
    (generateDigestWithContext as jest.Mock).mockRejectedValue(
      new Error("OpenAI API error")
    );

    const creditRepo = await import("@/lib/db/repositories/credit-repository");
    (creditRepo.reserveCredits as jest.Mock).mockResolvedValue({
      success: true,
      reservation_id: "res_123",
      credits_available: 42,
    });
    (creditRepo.releaseReservation as jest.Mock).mockResolvedValue({
      credits_released: 8,
    });

    const result = await generateDigestAction("550e8400-e29b-41d4-a716-446655440000");

    expect(result.success).toBe(false);
    expect(result.code).toBe("INTERNAL_ERROR");

    // Verify credits were released
    expect(creditRepo.releaseReservation).toHaveBeenCalledWith(
      expect.anything(),
      "res_123",
      "OpenAI API error"
    );
  });

  it("rejects generation when insufficient credits", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    const trackerRepo = await import("@/lib/db/repositories/tracker-repository");
    (trackerRepo.findById as jest.Mock).mockResolvedValue(
      makeTracker({
        id: "550e8400-e29b-41d4-a716-446655440000",
        title: "AI Tracker",
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
      })
    );

    const { getCachedDigest } = await import("@/lib/services/digest-service");
    (getCachedDigest as jest.Mock).mockResolvedValue(null);

    const creditRepo = await import("@/lib/db/repositories/credit-repository");
    (creditRepo.reserveCredits as jest.Mock).mockResolvedValue({
      success: false,
      error: "Insufficient credits",
      credits_available: 5,
    });

    const result = await generateDigestAction("550e8400-e29b-41d4-a716-446655440000");

    expect(result.success).toBe(false);
    expect(result.code).toBe("INSUFFICIENT_CREDITS");
    expect(result.credits_required).toBe(8);
    expect(result.credits_available).toBe(5);
  });

  // --- T1: GENERATION_IN_PROGRESS guard ---

  it("returns GENERATION_IN_PROGRESS when existing digest has status processing", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    // Cache miss
    const { getCachedDigest } = await import("@/lib/services/digest-service");
    (getCachedDigest as jest.Mock).mockResolvedValue(null);

    // In-flight digest with status "processing"
    const digestRepo = await import("@/lib/db/repositories/digest-repository");
    (digestRepo.findByTrackerAndDate as jest.Mock).mockResolvedValue({
      id: "digest_inflight",
      tracker_id: "550e8400-e29b-41d4-a716-446655440000",
      status: "processing",
    });

    const result = await generateDigestAction("550e8400-e29b-41d4-a716-446655440000");

    expect(result.success).toBe(false);
    expect(result.code).toBe("GENERATION_IN_PROGRESS");
  });

  it("returns GENERATION_IN_PROGRESS when existing digest has status pending", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    // Cache miss
    const { getCachedDigest } = await import("@/lib/services/digest-service");
    (getCachedDigest as jest.Mock).mockResolvedValue(null);

    // In-flight digest with status "pending"
    const digestRepo = await import("@/lib/db/repositories/digest-repository");
    (digestRepo.findByTrackerAndDate as jest.Mock).mockResolvedValue({
      id: "digest_pending",
      tracker_id: "550e8400-e29b-41d4-a716-446655440000",
      status: "pending",
    });

    const result = await generateDigestAction("550e8400-e29b-41d4-a716-446655440000");

    expect(result.success).toBe(false);
    expect(result.code).toBe("GENERATION_IN_PROGRESS");
  });

  it("does not return GENERATION_IN_PROGRESS for completed digest (proceeds to cache/generation)", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    const { getCachedDigest } = await import("@/lib/services/digest-service");
    (getCachedDigest as jest.Mock).mockResolvedValue(
      makeDigest({
        id: "digest_cached",
        content: {
          developments: mockDevelopmentResponse.developments,
          generatedAt: "2026-02-09T10:00:00.000Z",
        },
        created_at: "2026-02-09T10:00:00Z",
      })
    );

    const trackerRepo = await import("@/lib/db/repositories/tracker-repository");
    (trackerRepo.findById as jest.Mock).mockResolvedValue(
      makeTracker({
        id: "550e8400-e29b-41d4-a716-446655440000",
        title: "AI Tracker",
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
      })
    );

    const creditRepo = await import("@/lib/db/repositories/credit-repository");
    (creditRepo.getCreditBalance as jest.Mock).mockResolvedValue({
      remaining: 42,
    });

    const result = await generateDigestAction("550e8400-e29b-41d4-a716-446655440000");

    // Cache hit returns success — not GENERATION_IN_PROGRESS
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.cache_hit).toBe(true);
    }
  });

  it("validates response against DigestResponseSchema", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    const trackerRepo = await import("@/lib/db/repositories/tracker-repository");
    (trackerRepo.findById as jest.Mock).mockResolvedValue(
      makeTracker({
        id: "550e8400-e29b-41d4-a716-446655440000",
        title: "AI Tracker",
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
      })
    );

    const { getCachedDigest } = await import("@/lib/services/digest-service");
    (getCachedDigest as jest.Mock).mockResolvedValue(null);

    // Mock generateDigestWithContext instead of getOrGenerateDigest
    const { generateDigestWithContext } = await import(
      "@/lib/services/digest-generation-service"
    );
    (generateDigestWithContext as jest.Mock).mockResolvedValue({
      digest: makeDigest({
        id: "digest_test123",
        tracker_id: "550e8400-e29b-41d4-a716-446655440000",
        content: {
          developments: mockDevelopmentResponse.developments,
          generatedAt: "2026-02-09T10:00:00.000Z",
        },
        created_at: "2026-02-09T10:00:00Z",
      }),
      cacheHit: false,
      tracker: makeTracker({
        id: "550e8400-e29b-41d4-a716-446655440000",
        title: "AI Tracker",
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI developments",
          whyItMatters: "AI is reshaping industry",
          geographicFocus: "US",
        },
      }),
    });

    const creditRepo = await import("@/lib/db/repositories/credit-repository");
    (creditRepo.reserveCredits as jest.Mock).mockResolvedValue({
      success: true,
      reservation_id: "res_123",
      credits_available: 42,
    });
    (creditRepo.confirmReservation as jest.Mock).mockResolvedValue({
      success: true,
      new_balance: 34,
      credits_deducted: 8,
      transaction_id: "txn_123",
    });

    const result = await generateDigestAction("550e8400-e29b-41d4-a716-446655440000");

    expect(result.success).toBe(true);

    // Validate against Zod schema
    const validationResult = DigestResponseSchema.safeParse(result.data);
    expect(validationResult.success).toBe(true);
  });
});
