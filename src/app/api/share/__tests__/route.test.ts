/**
 * Share API Route Tests
 * Tests share link creation endpoint
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest } from "next/server";
import type { Actor } from "@/lib/auth/get-user";

// Mock dependencies before importing the route
jest.mock("nanoid", () => ({
  nanoid: jest.fn(() => "V1StGXR8_Z5jdHi6B-myT"),
}));
jest.mock("@/lib/auth/get-user");
jest.mock("@/lib/db/repositories/share-repository");
jest.mock("@/lib/db/repositories/digest-repository");
jest.mock("@/lib/rate-limit");
jest.mock("@/lib/logging/logger");

// Import after mocking
import { POST } from "../route";
import { getActor } from "@/lib/auth/get-user";
import * as shareRepo from "@/lib/db/repositories/share-repository";
import * as digestRepo from "@/lib/db/repositories/digest-repository";
import * as rateLimit from "@/lib/rate-limit";
import { createLogger } from "@/lib/logging/logger";

const mockGetActor = getActor as jest.MockedFunction<typeof getActor>;
const mockShareCreate = shareRepo.create as jest.MockedFunction<
  typeof shareRepo.create
>;
const mockDigestFindById = digestRepo.findById as jest.MockedFunction<
  typeof digestRepo.findById
>;
const mockCheckRateLimit = rateLimit.checkRateLimit as jest.MockedFunction<
  typeof rateLimit.checkRateLimit
>;
const mockRecordAttempt = rateLimit.recordAttempt as jest.MockedFunction<
  typeof rateLimit.recordAttempt
>;
const mockCreateLogger = createLogger as jest.MockedFunction<typeof createLogger>;

describe("POST /api/share", () => {
  const mockDigest = {
    id: "digest-123",
    tracker_id: "tracker-123",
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
    id: "share-123",
    share_token: "V1StGXR8_Z5jdHi6B-myT",
    digest_id: "digest-123",
    story_id: null,
    created_by: null,
    expires_at: "2026-02-06T00:00:00Z",
    revoked_at: null,
    created_at: "2026-01-30T00:00:00Z",
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Default logger mock
    mockCreateLogger.mockReturnValue({
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    });

    process.env.NEXT_PUBLIC_APP_URL = "https://example.com";
  });

  describe("successful share creation", () => {
    it("should create share for anonymous user", async () => {
      const anonActor: Actor = { actorType: "anon", anonId: "anon-123" };

      mockGetActor.mockResolvedValueOnce(anonActor);
      mockCheckRateLimit
        .mockResolvedValueOnce({
          exceeded: false,
          used: 0,
          limit: 5,
          remaining: 5,
        })
        .mockResolvedValueOnce({
          exceeded: false,
          used: 1,
          limit: 5,
          remaining: 4,
        });
      mockDigestFindById.mockResolvedValueOnce(mockDigest);
      mockShareCreate.mockResolvedValueOnce(mockShare);
      mockRecordAttempt.mockResolvedValueOnce(undefined);

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({ digestId: "digest-123" }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.url).toBe("https://example.com/share/V1StGXR8_Z5jdHi6B-myT");
      expect(data.data.token).toBe("V1StGXR8_Z5jdHi6B-myT");
      expect(data.data.rateLimit.used).toBe(1);
      expect(data.data.rateLimit.remaining).toBe(4);

      expect(mockShareCreate).toHaveBeenCalledWith({
        digestId: "digest-123",
        createdBy: null,
        storyId: null,
      });
    });
  });

  describe("rate limiting", () => {
    it("should reject when rate limit exceeded", async () => {
      const anonActor: Actor = { actorType: "anon", anonId: "anon-123" };

      mockGetActor.mockResolvedValueOnce(anonActor);
      mockCheckRateLimit.mockResolvedValueOnce({
        exceeded: true,
        used: 5,
        limit: 5,
        remaining: 0,
      });

      const request = new NextRequest("http://localhost:3000/api/share", {
        method: "POST",
        body: JSON.stringify({ digestId: "digest-123" }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(429);
      expect(data.success).toBe(false);
      expect(data.code).toBe("RATE_LIMITED");
      expect(data.message).toContain("Rate limit exceeded");

      // Should not create share
      expect(mockShareCreate).not.toHaveBeenCalled();
    });
  });

  describe("validation errors", () => {
    it("should reject invalid digest ID", async () => {
      const anonActor: Actor = { actorType: "anon", anonId: "anon-123" };

      mockGetActor.mockResolvedValueOnce(anonActor);
      mockCheckRateLimit.mockResolvedValueOnce({
        exceeded: false,
        used: 0,
        limit: 5,
        remaining: 5,
      });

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
    });

    it("should reject when digest not found", async () => {
      const anonActor: Actor = { actorType: "anon", anonId: "anon-123" };

      mockGetActor.mockResolvedValueOnce(anonActor);
      mockCheckRateLimit.mockResolvedValueOnce({
        exceeded: false,
        used: 0,
        limit: 5,
        remaining: 5,
      });
      mockDigestFindById.mockResolvedValueOnce(null);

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
  });
});
