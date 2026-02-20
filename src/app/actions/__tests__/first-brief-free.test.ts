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

jest.mock("@/lib/services/digest-service");
jest.mock("@/lib/services/digest-generation-service");
jest.mock("@/lib/db/repositories/tracker-repository");
jest.mock("@/lib/db/repositories/credit-repository");
jest.mock("@/lib/db/repositories/digest-repository");
jest.mock("@/lib/auth/get-user");
jest.mock("@/lib/rate-limit");
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/monitoring/sentry", () => ({
  setSentryRequestContext: jest.fn(),
  captureException: jest.fn(),
}));

describe("First Brief Free Logic", () => {
  let generateDigestAction: any;
  let mockSupabaseClient: any;
  let getOrGenerateDigest: any;
  let getCachedDigest: any;
  let findById: any;
  let reserveCredits: any;
  let confirmReservation: any;
  let releaseReservation: any;
  let getCreditBalance: any;
  let getActor: any;
  let checkRateLimit: any;
  let recordAttempt: any;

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
    const digestService = await import("@/lib/services/digest-service");
    getCachedDigest = digestService.getCachedDigest as jest.Mock;

    const digestGenService = await import("@/lib/services/digest-generation-service");
    getOrGenerateDigest = digestGenService.generateDigestWithContext as jest.Mock;

    const trackerRepoModule = await import("@/lib/db/repositories/tracker-repository");
    findById = trackerRepoModule.findById as jest.Mock;

    const creditRepoModule = await import("@/lib/db/repositories/credit-repository");
    reserveCredits = creditRepoModule.reserveCredits as jest.Mock;
    confirmReservation = creditRepoModule.confirmReservation as jest.Mock;
    releaseReservation = creditRepoModule.releaseReservation as jest.Mock;
    getCreditBalance = creditRepoModule.getCreditBalance as jest.Mock;

    const authModule = await import("@/lib/auth/get-user");
    getActor = authModule.getActor as jest.Mock;

    const rateLimitModule = await import("@/lib/rate-limit");
    checkRateLimit = rateLimitModule.checkRateLimit as jest.Mock;
    recordAttempt = rateLimitModule.recordAttempt as jest.Mock;

    // Import action after mocks
    const actionsModule = await import("../digest-actions");
    generateDigestAction = actionsModule.generateDigestAction;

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
    getCachedDigest.mockResolvedValue(null);

    // Default: no in-flight digest (so GENERATION_IN_PROGRESS guard doesn't trigger)
    const digestRepoModule = await import("@/lib/db/repositories/digest-repository");
    (digestRepoModule.findByTrackerAndDate as jest.Mock).mockResolvedValue(null);

    // Default credit balance
    getCreditBalance.mockResolvedValue({
      remaining: 100,
    });
  });

  describe("First brief is free (first_brief_used = false)", () => {
    it("skips credit reservation when first_brief_used is false", async () => {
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
        digest: {
          id: "digest-1",
          content: {
            trackerTitle: "Test Tracker",
            developments: [
              {
                id: "dev-1",
                title: "Development 1",
                bullets: ["Bullet 1", "Bullet 2"],
                fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
                whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
                sources: [{ url: "https://example.com", title: "Source", publisher: "Publisher" }],
                sourceCount: 1,
              },
            ],
            generatedAt: "2026-02-14T10:00:00Z",
          },
          created_at: "2026-02-14T10:00:00Z",
        },
        cacheHit: false,
        tracker: {
          id: trackerId,
          title: "Test Tracker",
          owner_user_id: "user-123",
          settings: { watchFor: "Track AI developments", geographicFocus: "US", timeframe: "7d" },
        },
      });

      const result = await generateDigestAction(trackerId);

      // Should NOT reserve credits
      expect(reserveCredits).not.toHaveBeenCalled();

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
        digest: {
          id: "digest-1",
          content: {
            trackerTitle: "Test Tracker",
            developments: [
              {
                id: "dev-1",
                title: "Development 1",
                bullets: ["Bullet 1", "Bullet 2"],
                fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
                whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
                sources: [{ url: "https://example.com", title: "Source", publisher: "Publisher" }],
                sourceCount: 1,
              },
            ],
            generatedAt: "2026-02-14T10:00:00Z",
          },
          created_at: "2026-02-14T10:00:00Z",
        },
        cacheHit: false,
        tracker: {
          id: trackerId,
          title: "Test Tracker",
          owner_user_id: "user-123",
          settings: { watchFor: "Track AI developments", geographicFocus: "US", timeframe: "7d" },
        },
      });

      const result = await generateDigestAction(trackerId);

      // Should set first_brief_used flag
      expect(mockSupabaseClient.from).toHaveBeenCalledWith("profiles");
      expect(mockSupabaseClient.update).toHaveBeenCalledWith({ first_brief_used: true });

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
        digest: {
          id: "digest-1",
          content: {
            trackerTitle: "Test Tracker",
            developments: [
              {
                id: "dev-1",
                title: "Development 1",
                bullets: ["Bullet 1", "Bullet 2"],
                fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
                whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
                sources: [{ url: "https://example.com", title: "Source", publisher: "Publisher" }],
                sourceCount: 1,
              },
            ],
            generatedAt: "2026-02-14T10:00:00Z",
          },
          created_at: "2026-02-14T10:00:00Z",
        },
        cacheHit: false,
        tracker: {
          id: trackerId,
          title: "Test Tracker",
          owner_user_id: "user-123",
          settings: { watchFor: "Track AI developments", geographicFocus: "US", timeframe: "7d" },
        },
      });

      const result = await generateDigestAction(trackerId);

      // Should still succeed even if flag update failed
      expect(result.success).toBe(true);
    });
  });

  describe("Subsequent briefs (first_brief_used = true)", () => {
    it("reserves credits when first_brief_used is true", async () => {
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

      // Mock credit reservation success
      reserveCredits.mockResolvedValue({
        success: true,
        reservation_id: "reservation-1",
        credits_available: 100,
      });

      // Mock digest generation
      getOrGenerateDigest.mockResolvedValue({
        digest: {
          id: "digest-1",
          content: {
            trackerTitle: "Test Tracker",
            developments: [
              {
                id: "dev-1",
                title: "Development 1",
                bullets: ["Bullet 1", "Bullet 2"],
                fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
                whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
                sources: [{ url: "https://example.com", title: "Source", publisher: "Publisher" }],
                sourceCount: 1,
              },
            ],
            generatedAt: "2026-02-14T10:00:00Z",
          },
          created_at: "2026-02-14T10:00:00Z",
        },
        cacheHit: false,
        tracker: {
          id: trackerId,
          title: "Test Tracker",
          owner_user_id: "user-123",
          settings: { watchFor: "Track AI developments", geographicFocus: "US", timeframe: "7d" },
        },
      });

      // Mock credit confirmation
      confirmReservation.mockResolvedValue({
        success: true,
        new_balance: 95,
        credits_deducted: 5,
        transaction_id: "txn-1",
      });

      const result = await generateDigestAction(trackerId);

      // Should reserve credits
      expect(reserveCredits).toHaveBeenCalledWith(
        mockSupabaseClient,
        "user-123",
        "manual_refresh",
        trackerId,
        expect.objectContaining({
          tracker_title: "Test Tracker",
        })
      );

      // Should confirm reservation
      expect(confirmReservation).toHaveBeenCalledWith(
        mockSupabaseClient,
        "reservation-1",
        expect.objectContaining({
          digest_id: "digest-1",
        })
      );

      expect(result.success).toBe(true);
      expect(result.credits_deducted).toBe(5);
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

      // Mock credit reservation failure (insufficient credits)
      reserveCredits.mockResolvedValue({
        success: false,
        error: "Insufficient credits. Required: 8",
        credits_available: 0,
      });

      const result = await generateDigestAction(trackerId);

      // Should return insufficient credits error
      expect(result.success).toBe(false);
      expect(result.code).toBe("INSUFFICIENT_CREDITS");
      expect(result.credits_required).toBe(8);
      expect(result.credits_available).toBe(0);

      // Should NOT generate digest
      expect(getOrGenerateDigest).not.toHaveBeenCalled();
    });

    it("releases reservation if generation fails", async () => {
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

      // Mock credit reservation success
      reserveCredits.mockResolvedValue({
        success: true,
        reservation_id: "reservation-1",
        credits_available: 100,
      });

      // Mock digest generation failure
      getOrGenerateDigest.mockRejectedValue(new Error("OpenAI API error"));

      // Mock release reservation
      releaseReservation.mockResolvedValue({
        credits_released: 5,
      });

      const result = await generateDigestAction(trackerId);

      // Should release reservation
      expect(releaseReservation).toHaveBeenCalledWith(
        mockSupabaseClient,
        "reservation-1",
        "OpenAI API error"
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
        digest: {
          id: "digest-1",
          content: {
            trackerTitle: "Curated Tracker",
            developments: [
              {
                id: "dev-1",
                title: "Development 1",
                bullets: ["Bullet 1", "Bullet 2"],
                fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
                whyItMatters: ["Reason 1", "Reason 2", "Reason 3"],
                sources: [{ url: "https://example.com", title: "Source", publisher: "Publisher" }],
                sourceCount: 1,
              },
            ],
            generatedAt: "2026-02-14T10:00:00Z",
          },
          created_at: "2026-02-14T10:00:00Z",
        },
        cacheHit: false,
        tracker: {
          id: trackerId,
          title: "Curated Tracker",
          owner_user_id: null,
          settings: { watchFor: "Track AI developments", geographicFocus: "US", timeframe: "7d" },
        },
      });

      const result = await generateDigestAction(trackerId);

      // Should NOT reserve credits (curated tracker is free)
      expect(reserveCredits).not.toHaveBeenCalled();

      // Should still generate digest
      expect(getOrGenerateDigest).toHaveBeenCalled();

      // Should succeed with no credits deducted
      expect(result.success).toBe(true);
      expect(result.credits_deducted).toBe(0);
    });
  });
});
