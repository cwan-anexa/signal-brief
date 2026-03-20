/**
 * Share API Route Tests
 * Tests share link creation endpoint
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest } from "next/server";
import type { Actor } from "@/lib/auth/get-user";

// Mock nanoid first
jest.mock("nanoid", () => ({
  nanoid: jest.fn(() => "V1StGXR8_Z5jdHi6B-myT"),
}));

// Mock dependencies before importing the route
jest.mock("@/lib/auth/get-user");
jest.mock("@/lib/db/repositories/share-repository");
jest.mock("@/lib/db/repositories/brief-repository");
jest.mock("@/lib/db/repositories/brief-config-repository");
jest.mock("@/lib/rate-limit");
jest.mock("@/lib/logging/logger");
jest.mock("@/lib/supabase/server", () => ({
  createServerClient: jest.fn(() => ({})),
}));

// Import after mocking
import { POST } from "../route";
import { getActor } from "@/lib/auth/get-user";
import * as shareRepo from "@/lib/db/repositories/share-repository";
import * as briefRepo from "@/lib/db/repositories/brief-repository";
import * as briefConfigRepo from "@/lib/db/repositories/brief-config-repository";
import * as rateLimit from "@/lib/rate-limit";
import { createLogger } from "@/lib/logging/logger";
import { wireLoggerMock, createMockRateLimitResult } from "@/test-utils";

const mockGetActor = getActor as jest.MockedFunction<typeof getActor>;
const mockShareCreate = shareRepo.create as jest.MockedFunction<
  typeof shareRepo.create
>;
const mockDigestFindById = briefRepo.findById as jest.MockedFunction<
  typeof briefRepo.findById
>;
const mockTrackerFindById = briefConfigRepo.findById as jest.MockedFunction<
  typeof briefConfigRepo.findById
>;
const mockCheckRateLimit = rateLimit.checkRateLimit as jest.MockedFunction<
  typeof rateLimit.checkRateLimit
>;
const mockCreateLogger = createLogger as jest.MockedFunction<
  typeof createLogger
>;

describe("POST /api/share", () => {
  // Use proper UUID v4 format (version nibble = 4, variant nibble = 8/9/a/b)
  const VALID_DIGEST_ID = "d1111111-1111-4111-8111-111111111111";
  const VALID_TRACKER_ID = "a2222222-2222-4222-9222-222222222222";
  const VALID_SHARE_ID = "b3333333-3333-4333-a333-333333333333";

  const mockDigest = {
    id: VALID_DIGEST_ID,
    tracker_id: VALID_TRACKER_ID,
    run_date: "2026-01-30",
    content: { stories: [] },
    sources: [],
    status: "completed",
    token_usage: null,
    created_at: "2026-01-30T00:00:00Z",
    updated_at: "2026-01-30T00:00:00Z",
    email_sent_at: null,
  };

  const mockShare = {
    id: VALID_SHARE_ID,
    share_token: "V1StGXR8_Z5jdHi6B-myT",
    digest_id: VALID_DIGEST_ID,
    signal_id: null,
    created_by: null,
    expires_at: "2026-02-06T00:00:00Z",
    revoked_at: null,
    created_at: "2026-01-30T00:00:00Z",
  };

  const mockAnonymousTracker = {
    id: VALID_TRACKER_ID,
    owner_user_id: null,
    is_curated: true,
    title: "Anonymous Tracker",
    description: null,
    template_type: "daily_digest",
    settings: {},
    is_active: true,
    created_at: "2026-01-30T00:00:00Z",
    updated_at: "2026-01-30T00:00:00Z",
  };

  beforeEach(() => {
    // Reset all mocks completely
    jest.resetAllMocks();

    // Default logger mock
    wireLoggerMock(mockCreateLogger as jest.Mock);

    // Default rate limit mock (not exceeded) - use mockImplementation for reliable behavior
    mockCheckRateLimit.mockImplementation(async () =>
      createMockRateLimitResult({ limit: 5, remaining: 5, tier: { daily: 5 } }),
    );

    // Default record attempt mock

    // Default actor mock
    const defaultActor: Actor = { actorType: "anon", anonId: "anon-123" };
    mockGetActor.mockResolvedValue(defaultActor);

    process.env.NEXT_PUBLIC_APP_URL = "https://example.com";
  });

  describe("successful share creation", () => {
    it("should create share for anonymous user", async () => {
      const anonActor: Actor = { actorType: "anon", anonId: "anon-123" };

      mockGetActor.mockResolvedValueOnce(anonActor);

      // First call: check before creation
      // Second call: check after recording attempt
      let callCount = 0;
      mockCheckRateLimit.mockImplementation(async () => {
        callCount++;
        if (callCount === 1) {
          return createMockRateLimitResult({
            limit: 5,
            remaining: 5,
            tier: { daily: 5 },
          });
        }
        return createMockRateLimitResult({
          used: 1,
          limit: 5,
          remaining: 4,
          tier: { daily: 5 },
        });
      });

      mockDigestFindById.mockResolvedValueOnce(mockDigest);
      mockTrackerFindById.mockResolvedValueOnce(mockAnonymousTracker);
      mockShareCreate.mockResolvedValueOnce(mockShare);
      // recordAttempt removed — checkRateLimit is now atomic

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({ digestId: VALID_DIGEST_ID }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.url).toBe(
        "https://example.com/share/V1StGXR8_Z5jdHi6B-myT",
      );
      expect(data.data.token).toBe("V1StGXR8_Z5jdHi6B-myT");
      expect(data.data.rateLimit.used).toBe(1);
      expect(data.data.rateLimit.remaining).toBe(4);

      expect(mockShareCreate).toHaveBeenCalledWith({
        briefDeliveryId: VALID_DIGEST_ID,
        createdBy: null,
        signalId: null,
      });
    });

    it("should create share for authenticated user", async () => {
      const userActor: Actor = { actorType: "user", userId: "user-123" };

      mockGetActor.mockResolvedValueOnce(userActor);

      let callCount = 0;
      mockCheckRateLimit.mockImplementation(async () => {
        callCount++;
        if (callCount === 1) {
          return createMockRateLimitResult({
            limit: 20,
            remaining: 20,
            tier: { daily: 20 },
          });
        }
        return createMockRateLimitResult({
          used: 1,
          limit: 20,
          remaining: 19,
          tier: { daily: 20 },
        });
      });

      mockDigestFindById.mockResolvedValueOnce(mockDigest);
      mockTrackerFindById.mockResolvedValueOnce({
        ...mockAnonymousTracker,
        owner_user_id: "user-123",
      });
      mockShareCreate.mockResolvedValueOnce({
        ...mockShare,
        created_by: "user-123",
      });
      // recordAttempt removed — checkRateLimit is now atomic

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({ digestId: VALID_DIGEST_ID }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);

      expect(mockShareCreate).toHaveBeenCalledWith({
        briefDeliveryId: VALID_DIGEST_ID,
        createdBy: "user-123",
        signalId: null,
      });
    });

    it("should create story-specific share", async () => {
      const anonActor: Actor = { actorType: "anon", anonId: "anon-123" };

      mockGetActor.mockResolvedValueOnce(anonActor);

      let callCount = 0;
      mockCheckRateLimit.mockImplementation(async () => {
        callCount++;
        if (callCount === 1) {
          return createMockRateLimitResult({
            limit: 5,
            remaining: 5,
            tier: { daily: 5 },
          });
        }
        return createMockRateLimitResult({
          used: 1,
          limit: 5,
          remaining: 4,
          tier: { daily: 5 },
        });
      });

      mockDigestFindById.mockResolvedValueOnce(mockDigest);
      mockTrackerFindById.mockResolvedValueOnce(mockAnonymousTracker);
      mockShareCreate.mockResolvedValueOnce({
        ...mockShare,
        signal_id: "story-456",
      });
      // recordAttempt removed — checkRateLimit is now atomic

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({
          digestId: VALID_DIGEST_ID,
          storyId: "story-456",
        }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);

      expect(mockShareCreate).toHaveBeenCalledWith({
        briefDeliveryId: VALID_DIGEST_ID,
        createdBy: null,
        signalId: "story-456",
      });
    });
  });

  describe("rate limiting", () => {
    it("should reject when rate limit exceeded", async () => {
      const anonActor: Actor = { actorType: "anon", anonId: "anon-123" };

      mockGetActor.mockResolvedValueOnce(anonActor);

      // Override default mock for this test - rate limit IS exceeded
      mockCheckRateLimit.mockResolvedValueOnce(
        createMockRateLimitResult({
          exceeded: true,
          used: 5,
          limit: 5,
          remaining: 0,
          tier: { daily: 5 },
        }),
      );

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({ digestId: VALID_DIGEST_ID }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(429);
      expect(data.success).toBe(false);
      expect(data.code).toBe("RATE_LIMITED");
      expect(data.message).toContain("Rate limit exceeded");

      // Should not create share or check digest
      expect(mockShareCreate).not.toHaveBeenCalled();
      expect(mockDigestFindById).not.toHaveBeenCalled();
    });

    it("should include upgrade prompt for anonymous users", async () => {
      const anonActor: Actor = { actorType: "anon", anonId: "anon-123" };

      mockGetActor.mockResolvedValueOnce(anonActor);
      mockCheckRateLimit.mockResolvedValueOnce(
        createMockRateLimitResult({
          exceeded: true,
          used: 5,
          limit: 5,
          remaining: 0,
          tier: { daily: 5 },
        }),
      );

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({ digestId: VALID_DIGEST_ID }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(data.message).toContain("Sign up for more shares");
    });

    it("should include upgrade prompt for authenticated free users", async () => {
      const userActor: Actor = { actorType: "user", userId: "user-123" };

      mockGetActor.mockResolvedValueOnce(userActor);
      mockCheckRateLimit.mockResolvedValueOnce(
        createMockRateLimitResult({
          exceeded: true,
          used: 20,
          limit: 20,
          remaining: 0,
          tier: { daily: 20 },
        }),
      );

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({ digestId: VALID_DIGEST_ID }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(data.message).toContain("Upgrade to Pro");
    });
  });

  describe("validation errors", () => {
    it("should reject invalid digest ID", async () => {
      const anonActor: Actor = { actorType: "anon", anonId: "anon-123" };

      mockGetActor.mockResolvedValueOnce(anonActor);
      // Rate limit check will use default mock (not exceeded)

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({ digestId: "not-a-uuid" }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("BAD_REQUEST");
      expect(data.message).toBe("Invalid request body");
    });

    it("should reject when digest not found", async () => {
      const anonActor: Actor = { actorType: "anon", anonId: "anon-123" };

      mockGetActor.mockResolvedValueOnce(anonActor);
      // Rate limit check will use default mock (not exceeded)
      mockDigestFindById.mockResolvedValueOnce(null); // Not found

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({
          digestId: "00000000-0000-0000-0000-000000000000",
        }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("BAD_REQUEST");
      expect(data.message).toBe("Digest not found");
    });

    it("should reject missing digestId", async () => {
      const anonActor: Actor = { actorType: "anon", anonId: "anon-123" };

      mockGetActor.mockResolvedValueOnce(anonActor);
      // Rate limit check will use default mock (not exceeded)

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({}),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("BAD_REQUEST");
    });
  });

  describe("error handling", () => {
    it("should handle database errors", async () => {
      const anonActor: Actor = { actorType: "anon", anonId: "anon-123" };

      mockGetActor.mockResolvedValueOnce(anonActor);
      // Rate limit check will use default mock (not exceeded)
      mockDigestFindById.mockRejectedValueOnce(
        new Error("Database connection failed"),
      );

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({ digestId: VALID_DIGEST_ID }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.success).toBe(false);
      expect(data.code).toBe("INTERNAL_ERROR");
    });
  });

  describe("authorization", () => {
    it("should allow owner to share their digest", async () => {
      const userActor: Actor = { actorType: "user", userId: "owner-user-id" };

      mockGetActor.mockResolvedValueOnce(userActor);

      let callCount = 0;
      mockCheckRateLimit.mockImplementation(async () => {
        callCount++;
        if (callCount === 1) {
          return createMockRateLimitResult({
            limit: 20,
            remaining: 20,
            tier: { daily: 20 },
          });
        }
        return createMockRateLimitResult({
          used: 1,
          limit: 20,
          remaining: 19,
          tier: { daily: 20 },
        });
      });

      mockDigestFindById.mockResolvedValueOnce(mockDigest);

      // Mock tracker owned by same user
      mockTrackerFindById.mockResolvedValueOnce({
        id: VALID_TRACKER_ID,
        owner_user_id: "owner-user-id",
        is_curated: false,
        title: "My Tracker",
        description: null,
        template_type: "daily_digest",
        settings: {},
        is_active: true,
        created_at: "2026-01-30T00:00:00Z",
        updated_at: "2026-01-30T00:00:00Z",
      });

      mockShareCreate.mockResolvedValueOnce(mockShare);
      // recordAttempt removed — checkRateLimit is now atomic

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({ digestId: VALID_DIGEST_ID }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });

    it("should reject non-owner trying to share digest", async () => {
      const userActor: Actor = { actorType: "user", userId: "other-user-id" };

      mockGetActor.mockResolvedValueOnce(userActor);

      mockDigestFindById.mockResolvedValueOnce(mockDigest);

      // Mock tracker owned by different user
      mockTrackerFindById.mockResolvedValueOnce({
        id: VALID_TRACKER_ID,
        owner_user_id: "owner-user-id", // Different from actor
        is_curated: false,
        title: "Someone Else's Tracker",
        description: null,
        template_type: "daily_digest",
        settings: {},
        is_active: true,
        created_at: "2026-01-30T00:00:00Z",
        updated_at: "2026-01-30T00:00:00Z",
      });

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({ digestId: VALID_DIGEST_ID }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.success).toBe(false);
      expect(data.code).toBe("FORBIDDEN");
      expect(data.message).toContain("your own trackers");

      // Should not create share
      expect(mockShareCreate).not.toHaveBeenCalled();
    });

    it("should allow anonymous user to share anonymous digest", async () => {
      const anonActor: Actor = { actorType: "anon", anonId: "anon-123" };

      mockGetActor.mockResolvedValueOnce(anonActor);

      let callCount = 0;
      mockCheckRateLimit.mockImplementation(async () => {
        callCount++;
        if (callCount === 1) {
          return createMockRateLimitResult({
            limit: 5,
            remaining: 5,
            tier: { daily: 5 },
          });
        }
        return createMockRateLimitResult({
          used: 1,
          limit: 5,
          remaining: 4,
          tier: { daily: 5 },
        });
      });

      mockDigestFindById.mockResolvedValueOnce(mockDigest);

      // Mock curated tracker (owner_user_id is null AND is_curated is true)
      mockTrackerFindById.mockResolvedValueOnce({
        id: VALID_TRACKER_ID,
        owner_user_id: null,
        is_curated: true,
        title: "Anonymous Tracker",
        description: null,
        template_type: "daily_digest",
        settings: {},
        is_active: true,
        created_at: "2026-01-30T00:00:00Z",
        updated_at: "2026-01-30T00:00:00Z",
      });

      mockShareCreate.mockResolvedValueOnce(mockShare);
      // recordAttempt removed — checkRateLimit is now atomic

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({ digestId: VALID_DIGEST_ID }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });

    it("should reject anonymous user trying to share authenticated digest", async () => {
      const anonActor: Actor = { actorType: "anon", anonId: "anon-123" };

      mockGetActor.mockResolvedValueOnce(anonActor);

      mockDigestFindById.mockResolvedValueOnce(mockDigest);

      // Mock authenticated tracker (not curated)
      mockTrackerFindById.mockResolvedValueOnce({
        id: VALID_TRACKER_ID,
        owner_user_id: "some-user-id", // Authenticated
        is_curated: false,
        title: "User's Tracker",
        description: null,
        template_type: "daily_digest",
        settings: {},
        is_active: true,
        created_at: "2026-01-30T00:00:00Z",
        updated_at: "2026-01-30T00:00:00Z",
      });

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({ digestId: VALID_DIGEST_ID }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.success).toBe(false);
      expect(data.code).toBe("FORBIDDEN");
      expect(data.message).toContain("curated trackers");

      // Should not create share
      expect(mockShareCreate).not.toHaveBeenCalled();
    });
  });
});
