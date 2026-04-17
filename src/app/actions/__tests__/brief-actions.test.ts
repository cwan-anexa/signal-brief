/**
 * Brief Actions Tests
 * Tests for generateBriefAction Server Action
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { BriefDeliveryResponseSchema } from "@/contracts/digest";
import {
  makeBriefConfig,
  makeBrief,
  createMockRateLimitResult,
} from "@/test-utils";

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
jest.mock("@/lib/services/brief-service");
// Preserve classes when mocking brief-generation-service
jest.mock("@/lib/services/brief-generation-service", () => {
  const actual = jest.requireActual("@/lib/services/brief-generation-service");
  return {
    ...actual,
    generateBriefWithContext: jest.fn(),
  };
});
jest.mock("@/lib/db/repositories/brief-config-repository");
jest.mock("@/lib/db/repositories/credit-repository");
jest.mock("@/lib/auth/get-user");
jest.mock("@/lib/rate-limit", () => ({
  checkRateLimit: jest.fn(),
  DIGEST_GENERATION_RATE_LIMITS: {},
}));
jest.mock("@/lib/supabase/server", () => ({
  createServerClient: jest.fn().mockResolvedValue({
    from: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest
      .fn()
      .mockResolvedValue({
        data: { first_brief_used: true, subscription_tier: "pro" },
        error: null,
      }),
  }),
}));

describe("generateBriefAction", () => {
  let generateBriefAction: any;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Import action
    const actionsModule = await import("../brief-actions");
    generateBriefAction = actionsModule.generateBriefAction;

    // Setup default rate limit mock (can be overridden in individual tests)
    const rateLimit = await import("@/lib/rate-limit");
    (rateLimit.checkRateLimit as jest.Mock).mockResolvedValue(
      createMockRateLimitResult({ limit: 50, remaining: 50 }),
    );
  });

  const mockDevelopmentResponse = {
    id: "digest_test123",
    signals: [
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

    const result = await generateBriefAction(
      "550e8400-e29b-41d4-a716-446655440000",
    );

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

    const result = await generateBriefAction("");

    expect(result.success).toBe(false);
    expect(result.code).toBe("BAD_REQUEST");
    expect(result.error).toContain("brief_config_id is required");
  });

  it("validates tracker_id is a valid UUID", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    const result = await generateBriefAction("not-a-uuid");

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

    const { getCachedBrief } = await import("@/lib/services/brief-service");
    (getCachedBrief as jest.Mock).mockResolvedValue(
      makeBrief({
        id: "digest_cached",
        content: {
          signals: mockDevelopmentResponse.signals,
          generatedAt: "2026-02-09T10:00:00.000Z",
        },
        created_at: "2026-02-09T10:00:00Z",
      }),
    );

    const briefConfigRepo =
      await import("@/lib/db/repositories/brief-config-repository");
    (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
      makeBriefConfig({
        id: "550e8400-e29b-41d4-a716-446655440000",
        title: "AI Tracker",
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
      }),
    );

    const creditRepo = await import("@/lib/db/repositories/credit-repository");
    (creditRepo.getCreditBalance as jest.Mock).mockResolvedValue({
      remaining: 42,
    });

    const result = await generateBriefAction(
      "550e8400-e29b-41d4-a716-446655440000",
    );

    expect(result.success).toBe(true);
    expect(result.cache_hit).toBe(true);
    expect(result.credits_deducted).toBe(0);
    expect(result.credits_remaining).toBe(42);
  });

  it("generates new digest with credit deduction flow", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    const { getCachedBrief } = await import("@/lib/services/brief-service");
    (getCachedBrief as jest.Mock).mockResolvedValue(null);

    const briefConfigRepo =
      await import("@/lib/db/repositories/brief-config-repository");
    (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
      makeBriefConfig({
        id: "550e8400-e29b-41d4-a716-446655440000",
        title: "AI Tracker",
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
      }),
    );

    const { generateBriefWithContext } =
      await import("@/lib/services/brief-generation-service");
    (generateBriefWithContext as jest.Mock).mockResolvedValue({
      brief: makeBrief({
        id: "digest_new",
        tracker_id: "550e8400-e29b-41d4-a716-446655440000",
        content: {
          signals: mockDevelopmentResponse.signals,
          generatedAt: "2026-02-09T10:00:00.000Z",
        },
        created_at: "2026-02-09T10:00:00Z",
      }),
      cacheHit: false,
      briefConfig: makeBriefConfig({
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
    (creditRepo.deductCredits as jest.Mock).mockResolvedValue({
      success: true,
      transaction_id: "txn_123",
      new_balance: 34,
    });

    const result = await generateBriefAction(
      "550e8400-e29b-41d4-a716-446655440000",
    );

    expect(result.success).toBe(true);
    expect(result.cache_hit).toBe(false);
    expect(result.credits_deducted).toBe(8);
    expect(result.credits_remaining).toBe(34);

    // Verify deduct → generate flow
    expect(creditRepo.deductCredits).toHaveBeenCalledWith(
      expect.anything(),
      "user_123",
      "manual_refresh",
      "550e8400-e29b-41d4-a716-446655440000",
      expect.objectContaining({
        tracker_title: "AI Tracker",
      }),
    );
  });

  it("refunds credits on generation failure", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    const { getCachedBrief } = await import("@/lib/services/brief-service");
    (getCachedBrief as jest.Mock).mockResolvedValue(null);

    const briefConfigRepo =
      await import("@/lib/db/repositories/brief-config-repository");
    (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
      makeBriefConfig({
        id: "550e8400-e29b-41d4-a716-446655440000",
        title: "AI Tracker",
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
      }),
    );

    const { generateBriefWithContext } =
      await import("@/lib/services/brief-generation-service");
    (generateBriefWithContext as jest.Mock).mockRejectedValue(
      new Error("OpenAI API error"),
    );

    const creditRepo = await import("@/lib/db/repositories/credit-repository");
    (creditRepo.deductCredits as jest.Mock).mockResolvedValue({
      success: true,
      transaction_id: "txn_123",
      new_balance: 34,
    });
    (creditRepo.refundCredits as jest.Mock).mockResolvedValue({
      success: true,
      new_balance: 42,
      refund_transaction_id: "refund_123",
    });

    const result = await generateBriefAction(
      "550e8400-e29b-41d4-a716-446655440000",
    );

    expect(result.success).toBe(false);
    expect(result.code).toBe("INTERNAL_ERROR");

    // Verify credits were refunded
    expect(creditRepo.refundCredits).toHaveBeenCalledWith(
      expect.anything(),
      "user_123",
      8,
      "manual_refresh",
      "550e8400-e29b-41d4-a716-446655440000",
      "OpenAI API error",
      "txn_123",
    );
  });

  it("rejects generation when insufficient credits", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    const briefConfigRepo =
      await import("@/lib/db/repositories/brief-config-repository");
    (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
      makeBriefConfig({
        id: "550e8400-e29b-41d4-a716-446655440000",
        title: "AI Tracker",
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
      }),
    );

    const { getCachedBrief } = await import("@/lib/services/brief-service");
    (getCachedBrief as jest.Mock).mockResolvedValue(null);

    const creditRepo = await import("@/lib/db/repositories/credit-repository");
    (creditRepo.deductCredits as jest.Mock).mockResolvedValue({
      success: false,
      error: "Insufficient credits",
      new_balance: 5,
    });

    const result = await generateBriefAction(
      "550e8400-e29b-41d4-a716-446655440000",
    );

    expect(result.success).toBe(false);
    expect(result.code).toBe("INSUFFICIENT_CREDITS");
    expect(result.credits_required).toBe(8);
    expect(result.credits_available).toBe(5);
  });

  it("validates response against BriefDeliveryResponseSchema", async () => {
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    const briefConfigRepo =
      await import("@/lib/db/repositories/brief-config-repository");
    (briefConfigRepo.findById as jest.Mock).mockResolvedValue(
      makeBriefConfig({
        id: "550e8400-e29b-41d4-a716-446655440000",
        title: "AI Tracker",
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
      }),
    );

    const { getCachedBrief } = await import("@/lib/services/brief-service");
    (getCachedBrief as jest.Mock).mockResolvedValue(null);

    // Mock generateBriefWithContext instead of getOrGenerateBrief
    const { generateBriefWithContext } =
      await import("@/lib/services/brief-generation-service");
    (generateBriefWithContext as jest.Mock).mockResolvedValue({
      brief: makeBrief({
        id: "digest_test123",
        tracker_id: "550e8400-e29b-41d4-a716-446655440000",
        content: {
          signals: mockDevelopmentResponse.signals,
          generatedAt: "2026-02-09T10:00:00.000Z",
        },
        created_at: "2026-02-09T10:00:00Z",
      }),
      cacheHit: false,
      briefConfig: makeBriefConfig({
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
    (creditRepo.deductCredits as jest.Mock).mockResolvedValue({
      success: true,
      transaction_id: "txn_123",
      new_balance: 34,
    });

    const result = await generateBriefAction(
      "550e8400-e29b-41d4-a716-446655440000",
    );

    expect(result.success).toBe(true);

    // Validate against Zod schema
    const validationResult = BriefDeliveryResponseSchema.safeParse(result.data);
    expect(validationResult.success).toBe(true);
  });
});
