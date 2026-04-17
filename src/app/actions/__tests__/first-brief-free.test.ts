/**
 * First Brief Free Logic Tests
 * Tests for first-brief-free feature in digest generation
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// Mock all dependencies before importing action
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
jest.mock("@/lib/services/brief-generation-service");
jest.mock("@/lib/db/repositories/brief-config-repository");
jest.mock("@/lib/db/repositories/credit-repository");
jest.mock("@/lib/auth/get-user");
jest.mock("@/lib/rate-limit");
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/monitoring/sentry", () => ({
  setSentryRequestContext: jest.fn(),
  captureException: jest.fn(),
}));

describe("First Brief Free Logic", () => {
  let generateBriefAction: any;
  let mockSupabaseClient: any;
  let getOrGenerateDigest: any;
  let getCachedBrief: any;
  let findById: any;
  let deductCredits: any;
  let refundCredits: any;
  let getCreditBalance: any;
  let getActor: any;
  let checkRateLimit: any;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Create mock Supabase client with chainable methods
    mockSupabaseClient = {
      from: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn(),
      update: jest.fn().mockReturnThis(),
      auth: {
        getUser: jest.fn(),
      },
    };

    // Mock supabase/server to return our mock client
    const { createServerClient } = await import("@/lib/supabase/server");
    (createServerClient as jest.Mock).mockResolvedValue(mockSupabaseClient);

    // Get mocked modules
    const briefService = await import("@/lib/services/brief-service");
    getCachedBrief = briefService.getCachedBrief as jest.Mock;

    const briefGenService =
      await import("@/lib/services/brief-generation-service");
    getOrGenerateDigest = briefGenService.generateBriefWithContext as jest.Mock;

    const briefConfigRepoModule =
      await import("@/lib/db/repositories/brief-config-repository");
    findById = briefConfigRepoModule.findById as jest.Mock;

    const creditRepoModule =
      await import("@/lib/db/repositories/credit-repository");
    deductCredits = creditRepoModule.deductCredits as jest.Mock;
    refundCredits = creditRepoModule.refundCredits as jest.Mock;
    getCreditBalance = creditRepoModule.getCreditBalance as jest.Mock;

    const authModule = await import("@/lib/auth/get-user");
    getActor = authModule.getActor as jest.Mock;

    const rateLimitModule = await import("@/lib/rate-limit");
    checkRateLimit = rateLimitModule.checkRateLimit as jest.Mock;

    // Import action after mocks
    const actionsModule = await import("../brief-actions");
    generateBriefAction = actionsModule.generateBriefAction;

    // Default authenticated user
    getActor.mockResolvedValue({
      actorType: "user",
      userId: "user-123",
    });

    // Default rate limit not exceeded
    checkRateLimit.mockResolvedValue({
      exceeded: false,
      used: 0,
      limit: 10,
      tier: "pro",
    });

    // Default: no cached digest
    getCachedBrief.mockResolvedValue(null);

    // Default credit balance
    getCreditBalance.mockResolvedValue({
      remaining: 100,
    });
  });

  describe("First brief is free (first_brief_used = false)", () => {
    it("skips credit deduction when first_brief_used is false", async () => {
      const trackerId = "550e8400-e29b-41d4-a716-446655440000";

      // Mock profile: first brief NOT used yet
      mockSupabaseClient.single.mockResolvedValue({
        data: {
          first_brief_used: false,
          subscription_tier: "free",
        },
        error: null,
      });

      // Mock tracker (user-owned)
      findById.mockResolvedValue({
        id: trackerId,
        owner_user_id: "user-123",
        title: "Test Tracker",
        description: "Test description",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
        is_active: true,
      });

      // Mock digest generation
      getOrGenerateDigest.mockResolvedValue({
        brief: {
          id: "digest-1",
          content: {
            trackerTitle: "Test Tracker",
            signals: [
              {
                id: "dev-1",
                title: "Development 1",
                bullets: ["Bullet 1", "Bullet 2"],
                fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
                whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
                sources: [
                  {
                    url: "https://example.com",
                    title: "Source",
                    publisher: "Publisher",
                  },
                ],
                sourceCount: 1,
              },
            ],
            generatedAt: "2026-02-14T10:00:00Z",
          },
          created_at: "2026-02-14T10:00:00Z",
        },
        cacheHit: false,
        briefConfig: {
          id: trackerId,
          title: "Test Tracker",
          owner_user_id: "user-123",
          settings: {
            watchFor: "Track AI developments",
            geographicFocus: "US",
            timeframe: "7d",
          },
        },
      });

      const result = await generateBriefAction(trackerId);

      // Should NOT deduct credits
      expect(deductCredits).not.toHaveBeenCalled();

      // Should still generate digest
      expect(getOrGenerateDigest).toHaveBeenCalled();

      // Should succeed with no credits deducted
      expect(result.success).toBe(true);
      expect(result.credits_deducted).toBe(0);
    });

    it("sets first_brief_used to true after successful generation", async () => {
      const trackerId = "550e8400-e29b-41d4-a716-446655440001";

      // Mock profile: first brief NOT used yet
      mockSupabaseClient.single.mockResolvedValue({
        data: {
          first_brief_used: false,
          subscription_tier: "free",
        },
        error: null,
      });

      // Mock successful update
      mockSupabaseClient.update.mockReturnValue({
        eq: jest.fn().mockResolvedValue({
          data: null,
          error: null,
        }),
      });

      // Mock tracker (user-owned)
      findById.mockResolvedValue({
        id: trackerId,
        owner_user_id: "user-123",
        title: "Test Tracker",
        description: "Test description",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
        is_active: true,
      });

      // Mock digest generation
      getOrGenerateDigest.mockResolvedValue({
        brief: {
          id: "digest-1",
          content: {
            trackerTitle: "Test Tracker",
            signals: [
              {
                id: "dev-1",
                title: "Development 1",
                bullets: ["Bullet 1", "Bullet 2"],
                fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
                whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
                sources: [
                  {
                    url: "https://example.com",
                    title: "Source",
                    publisher: "Publisher",
                  },
                ],
                sourceCount: 1,
              },
            ],
            generatedAt: "2026-02-14T10:00:00Z",
          },
          created_at: "2026-02-14T10:00:00Z",
        },
        cacheHit: false,
        briefConfig: {
          id: trackerId,
          title: "Test Tracker",
          owner_user_id: "user-123",
          settings: {
            watchFor: "Track AI developments",
            geographicFocus: "US",
            timeframe: "7d",
          },
        },
      });

      const result = await generateBriefAction(trackerId);

      // Should set first_brief_used flag
      expect(mockSupabaseClient.from).toHaveBeenCalledWith("profiles");
      expect(mockSupabaseClient.update).toHaveBeenCalledWith({
        first_brief_used: true,
      });

      expect(result.success).toBe(true);
    });

    it("does not fail request if flag update fails", async () => {
      const trackerId = "550e8400-e29b-41d4-a716-446655440002";

      // Mock profile: first brief NOT used yet
      mockSupabaseClient.single.mockResolvedValue({
        data: {
          first_brief_used: false,
          subscription_tier: "free",
        },
        error: null,
      });

      // Mock update failure
      mockSupabaseClient.update.mockReturnValue({
        eq: jest.fn().mockResolvedValue({
          data: null,
          error: { message: "Update failed" },
        }),
      });

      // Mock tracker (user-owned)
      findById.mockResolvedValue({
        id: trackerId,
        owner_user_id: "user-123",
        title: "Test Tracker",
        description: "Test description",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
        is_active: true,
      });

      // Mock digest generation
      getOrGenerateDigest.mockResolvedValue({
        brief: {
          id: "digest-1",
          content: {
            trackerTitle: "Test Tracker",
            signals: [
              {
                id: "dev-1",
                title: "Development 1",
                bullets: ["Bullet 1", "Bullet 2"],
                fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
                whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
                sources: [
                  {
                    url: "https://example.com",
                    title: "Source",
                    publisher: "Publisher",
                  },
                ],
                sourceCount: 1,
              },
            ],
            generatedAt: "2026-02-14T10:00:00Z",
          },
          created_at: "2026-02-14T10:00:00Z",
        },
        cacheHit: false,
        briefConfig: {
          id: trackerId,
          title: "Test Tracker",
          owner_user_id: "user-123",
          settings: {
            watchFor: "Track AI developments",
            geographicFocus: "US",
            timeframe: "7d",
          },
        },
      });

      const result = await generateBriefAction(trackerId);

      // Should still succeed even if flag update failed
      expect(result.success).toBe(true);
    });
  });

  describe("Subsequent briefs (first_brief_used = true)", () => {
    it("deducts credits when first_brief_used is true", async () => {
      const trackerId = "550e8400-e29b-41d4-a716-446655440003";

      // Mock profile: first brief already used
      mockSupabaseClient.single.mockResolvedValue({
        data: {
          first_brief_used: true,
          subscription_tier: "pro",
        },
        error: null,
      });

      // Mock tracker (user-owned)
      findById.mockResolvedValue({
        id: trackerId,
        owner_user_id: "user-123",
        title: "Test Tracker",
        description: "Test description",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
        is_active: true,
      });

      // Mock credit deduction success
      deductCredits.mockResolvedValue({
        success: true,
        transaction_id: "txn-1",
        new_balance: 95,
      });

      // Mock digest generation
      getOrGenerateDigest.mockResolvedValue({
        brief: {
          id: "digest-1",
          content: {
            trackerTitle: "Test Tracker",
            signals: [
              {
                id: "dev-1",
                title: "Development 1",
                bullets: ["Bullet 1", "Bullet 2"],
                fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
                whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
                sources: [
                  {
                    url: "https://example.com",
                    title: "Source",
                    publisher: "Publisher",
                  },
                ],
                sourceCount: 1,
              },
            ],
            generatedAt: "2026-02-14T10:00:00Z",
          },
          created_at: "2026-02-14T10:00:00Z",
        },
        cacheHit: false,
        briefConfig: {
          id: trackerId,
          title: "Test Tracker",
          owner_user_id: "user-123",
          settings: {
            watchFor: "Track AI developments",
            geographicFocus: "US",
            timeframe: "7d",
          },
        },
      });

      const result = await generateBriefAction(trackerId);

      // Should deduct credits
      expect(deductCredits).toHaveBeenCalledWith(
        mockSupabaseClient,
        "user-123",
        "manual_refresh",
        trackerId,
        expect.objectContaining({
          tracker_title: "Test Tracker",
        }),
      );

      expect(result.success).toBe(true);
      expect(result.credits_deducted).toBe(8);
      expect(result.credits_remaining).toBe(95);
    });

    it("returns error when insufficient credits", async () => {
      const trackerId = "550e8400-e29b-41d4-a716-446655440004";

      // Mock profile: first brief already used
      mockSupabaseClient.single.mockResolvedValue({
        data: {
          first_brief_used: true,
          subscription_tier: "pro",
        },
        error: null,
      });

      // Mock tracker (user-owned)
      findById.mockResolvedValue({
        id: trackerId,
        owner_user_id: "user-123",
        title: "Test Tracker",
        description: "Test description",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
        is_active: true,
      });

      // Mock credit deduction failure (insufficient credits)
      deductCredits.mockResolvedValue({
        success: false,
        error: "Insufficient credits. Required: 8",
        new_balance: 0,
      });

      const result = await generateBriefAction(trackerId);

      // Should return insufficient credits error
      expect(result.success).toBe(false);
      expect(result.code).toBe("INSUFFICIENT_CREDITS");
      expect(result.credits_required).toBe(8);
      expect(result.credits_available).toBe(0);

      // Should NOT generate digest
      expect(getOrGenerateDigest).not.toHaveBeenCalled();
    });

    it("refunds credits if generation fails", async () => {
      const trackerId = "550e8400-e29b-41d4-a716-446655440005";

      // Mock profile: first brief already used
      mockSupabaseClient.single.mockResolvedValue({
        data: {
          first_brief_used: true,
          subscription_tier: "pro",
        },
        error: null,
      });

      // Mock tracker (user-owned)
      findById.mockResolvedValue({
        id: trackerId,
        owner_user_id: "user-123",
        title: "Test Tracker",
        description: "Test description",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
        is_active: true,
      });

      // Mock credit deduction success
      deductCredits.mockResolvedValue({
        success: true,
        transaction_id: "txn-1",
        new_balance: 92,
      });

      // Mock digest generation failure
      getOrGenerateDigest.mockRejectedValue(new Error("OpenAI API error"));

      // Mock refund
      refundCredits.mockResolvedValue({
        success: true,
        new_balance: 100,
        refund_transaction_id: "refund-tx-1",
      });

      const result = await generateBriefAction(trackerId);

      // Should refund credits
      expect(refundCredits).toHaveBeenCalledWith(
        mockSupabaseClient,
        "user-123",
        8,
        "manual_refresh",
        trackerId,
        "OpenAI API error",
        "txn-1",
      );

      expect(result.success).toBe(false);
    });
  });

  describe("Curated trackers (no owner)", () => {
    it("does not charge credits for curated tracker", async () => {
      const trackerId = "550e8400-e29b-41d4-a716-446655440006";

      // Mock profile (doesn't matter for curated trackers)
      mockSupabaseClient.single.mockResolvedValue({
        data: {
          first_brief_used: true,
          subscription_tier: "free",
        },
        error: null,
      });

      // Mock curated tracker (no owner_user_id)
      findById.mockResolvedValue({
        id: trackerId,
        owner_user_id: null, // Curated tracker
        title: "Curated Tracker",
        description: "Curated content",
        settings: {
          watchFor: "Track AI developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
        is_active: true,
        is_curated: true,
      });

      // Mock digest generation
      getOrGenerateDigest.mockResolvedValue({
        brief: {
          id: "digest-1",
          content: {
            trackerTitle: "Curated Tracker",
            signals: [
              {
                id: "dev-1",
                title: "Development 1",
                bullets: ["Bullet 1", "Bullet 2"],
                fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
                whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
                sources: [
                  {
                    url: "https://example.com",
                    title: "Source",
                    publisher: "Publisher",
                  },
                ],
                sourceCount: 1,
              },
            ],
            generatedAt: "2026-02-14T10:00:00Z",
          },
          created_at: "2026-02-14T10:00:00Z",
        },
        cacheHit: false,
        briefConfig: {
          id: trackerId,
          title: "Curated Tracker",
          owner_user_id: null,
          settings: {
            watchFor: "Track AI developments",
            geographicFocus: "US",
            timeframe: "7d",
          },
        },
      });

      const result = await generateBriefAction(trackerId);

      // Should NOT deduct credits (curated tracker is free)
      expect(deductCredits).not.toHaveBeenCalled();

      // Should still generate digest
      expect(getOrGenerateDigest).toHaveBeenCalled();

      // Should succeed with no credits deducted
      expect(result.success).toBe(true);
      expect(result.credits_deducted).toBe(0);
    });
  });
});
