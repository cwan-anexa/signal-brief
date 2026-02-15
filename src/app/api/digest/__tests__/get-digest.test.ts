/**
 * GET /api/digest/[id] API Tests
 * Tests for digest retrieval endpoint with tracker metadata
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest } from "next/server";
import { DigestResponseSchema } from "@/contracts/digest";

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
jest.mock("@/lib/db/repositories/digest-repository");
jest.mock("@/lib/db/repositories/tracker-repository");
jest.mock("@/lib/auth/get-user");
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/logging/logger", () => ({
  createLogger: jest.fn(() => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  })),
}));

describe("GET /api/digest/[id]", () => {
  let GET: any;
  let digestRepo: any;
  let trackerRepo: any;
  const mockDigestId = "digest_abc123";
  const mockTrackerId = "tracker_xyz456";

  beforeEach(async () => {
    jest.clearAllMocks();

    // Import repositories
    digestRepo = await import("@/lib/db/repositories/digest-repository");
    trackerRepo = await import("@/lib/db/repositories/tracker-repository");

    // Import route handler
    const routeModule = await import("../[id]/route");
    GET = routeModule.GET;

    // Mock getActor to return authenticated user
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "user",
      userId: "user_123",
    });

    // Mock createServerClient
    const { createServerClient } = await import("@/lib/supabase/server");
    (createServerClient as jest.Mock).mockResolvedValue({});
  });

  describe("successful retrieval", () => {
    it("should return digest with tracker metadata (title and description)", async () => {
      // Mock digest from database
      const mockDigest = {
        id: mockDigestId,
        tracker_id: mockTrackerId,
        run_date: "2026-02-13",
        status: "completed",
        content: {
          developments: [
            {
              id: "dev_001",
              title: "AI Breakthrough",
              bullets: ["Point 1", "Point 2"],
              fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
              whyItMatters: ["Why 1", "Why 2", "Why 3"],
              sources: [
                {
                  url: "https://example.com/article1",
                  title: "Article 1",
                  publisher: "Publisher 1",
                },
              ],
              sourceCount: 1,
            },
          ],
          summary: "Test summary",
          generatedAt: "2026-02-13T10:00:00Z",
        },
        sources: null,
        email_sent_at: null,
        token_usage: 100,
        created_at: "2026-02-13T10:00:00Z",
        updated_at: "2026-02-13T10:00:00Z",
      };

      // Mock tracker from database
      const mockTracker = {
        id: mockTrackerId,
        title: "AI Technology Tracker",
        description: "Tracking AI developments and breakthroughs",
        is_curated: false,
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI and Technology developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
        is_active: true,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      };

      (digestRepo.findById as jest.Mock).mockResolvedValue(mockDigest);
      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);

      const request = new NextRequest("http://localhost:3000/api/digest/digest_abc123");
      const context = { params: Promise.resolve({ id: mockDigestId }) };

      const response = await GET(request, context);
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data).toBeDefined();

      // Validate response against schema
      const validation = DigestResponseSchema.safeParse(json.data);
      expect(validation.success).toBe(true);

      // Verify tracker metadata is included
      expect(json.data.trackerTitle).toBe("AI Technology Tracker");
      expect(json.data.trackerDescription).toBe("Tracking AI developments and breakthroughs");
    });

    it("should handle tracker with null description", async () => {
      const mockDigest = {
        id: mockDigestId,
        tracker_id: mockTrackerId,
        run_date: "2026-02-13",
        status: "completed",
        content: {
          developments: [
            {
              id: "dev_001",
              title: "Test Development",
              bullets: ["Point 1", "Point 2"],
              fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
              whyItMatters: ["Why 1", "Why 2", "Why 3"],
              sources: [
                {
                  url: "https://example.com/article1",
                  title: "Article 1",
                  publisher: "Publisher 1",
                },
              ],
              sourceCount: 1,
            },
          ],
          generatedAt: "2026-02-13T10:00:00Z",
        },
        sources: null,
        email_sent_at: null,
        token_usage: 100,
        created_at: "2026-02-13T10:00:00Z",
        updated_at: "2026-02-13T10:00:00Z",
      };

      const mockTracker = {
        id: mockTrackerId,
        title: "Test Tracker",
        description: null, // Null description
        is_curated: false,
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track Test developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
        is_active: true,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      };

      (digestRepo.findById as jest.Mock).mockResolvedValue(mockDigest);
      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);

      const request = new NextRequest("http://localhost:3000/api/digest/digest_abc123");
      const context = { params: Promise.resolve({ id: mockDigestId }) };

      const response = await GET(request, context);
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.success).toBe(true);

      // Validate schema
      const validation = DigestResponseSchema.safeParse(json.data);
      expect(validation.success).toBe(true);

      // trackerDescription should be undefined when null
      expect(json.data.trackerTitle).toBe("Test Tracker");
      expect(json.data.trackerDescription).toBeUndefined();
    });

    it("should handle enriched tracker settings format", async () => {
      const mockDigest = {
        id: mockDigestId,
        tracker_id: mockTrackerId,
        run_date: "2026-02-13",
        status: "completed",
        content: {
          developments: [
            {
              id: "dev_001",
              title: "AI Development",
              bullets: ["Point 1", "Point 2"],
              fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
              whyItMatters: ["Why 1", "Why 2", "Why 3"],
              sources: [
                {
                  url: "https://example.com/article1",
                  title: "Article 1",
                  publisher: "Publisher 1",
                },
              ],
              sourceCount: 1,
            },
          ],
          generatedAt: "2026-02-13T10:00:00Z",
        },
        sources: null,
        email_sent_at: null,
        token_usage: 100,
        created_at: "2026-02-13T10:00:00Z",
        updated_at: "2026-02-13T10:00:00Z",
      };

      const mockTracker = {
        id: mockTrackerId,
        title: "Enriched Tracker",
        description: "Old description (unused)",
        is_curated: false,
        owner_user_id: "user_123",
        settings: {
          watchFor: "AI regulation developments in healthcare",
          whyItMatters: "Impacts product roadmap",
          industry: "Healthcare",
          actionsFor: "Product Team",
          geographicFocus: "United States",
        },
        is_active: true,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      };

      (digestRepo.findById as jest.Mock).mockResolvedValue(mockDigest);
      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);

      const request = new NextRequest("http://localhost:3000/api/digest/digest_abc123");
      const context = { params: Promise.resolve({ id: mockDigestId }) };

      const response = await GET(request, context);
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.success).toBe(true);

      // Validate schema
      const validation = DigestResponseSchema.safeParse(json.data);
      expect(validation.success).toBe(true);

      // trackerDescription should use watchFor from enriched settings
      expect(json.data.trackerTitle).toBe("Enriched Tracker");
      expect(json.data.trackerDescription).toBe("AI regulation developments in healthcare");

      // topics should contain the watchFor value
      expect(json.data.topics).toEqual(["AI regulation developments in healthcare"]);

      // locale should be derived from geographicFocus
      expect(json.data.locale.country).toBe("US");
    });

    it("should gracefully fall back to legacy format when enriched settings are invalid", async () => {
      const mockDigest = {
        id: mockDigestId,
        tracker_id: mockTrackerId,
        run_date: "2026-02-13",
        status: "completed",
        content: {
          developments: [
            {
              id: "dev_001",
              title: "Test Development",
              bullets: ["Point 1", "Point 2"],
              fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
              whyItMatters: ["Why 1", "Why 2", "Why 3"],
              sources: [
                {
                  url: "https://example.com/article1",
                  title: "Article 1",
                  publisher: "Publisher 1",
                },
              ],
              sourceCount: 1,
            },
          ],
          generatedAt: "2026-02-13T10:00:00Z",
        },
        sources: null,
        email_sent_at: null,
        token_usage: 100,
        created_at: "2026-02-13T10:00:00Z",
        updated_at: "2026-02-13T10:00:00Z",
      };

      const mockTracker = {
        id: mockTrackerId,
        title: "Legacy Tracker",
        description: "Tracking legacy topics",
        is_curated: false,
        owner_user_id: "user_123",
        settings: {
          topics: ["Legacy", "Topics"],
          locale: { country: "CA" },
          timeframe: "24h",
        },
        is_active: true,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      };

      (digestRepo.findById as jest.Mock).mockResolvedValue(mockDigest);
      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);

      const request = new NextRequest("http://localhost:3000/api/digest/digest_abc123");
      const context = { params: Promise.resolve({ id: mockDigestId }) };

      const response = await GET(request, context);
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.success).toBe(true);

      // Validate schema
      const validation = DigestResponseSchema.safeParse(json.data);
      expect(validation.success).toBe(true);

      // Should use legacy topics
      expect(json.data.topics).toEqual(["Legacy", "Topics"]);
      expect(json.data.locale.country).toBe("CA");
      expect(json.data.timeframe).toBe("24h");
    });
  });

  describe("error cases", () => {
    it("should return 404 when digest not found", async () => {
      (digestRepo.findById as jest.Mock).mockResolvedValue(null);

      const request = new NextRequest("http://localhost:3000/api/digest/nonexistent");
      const context = { params: Promise.resolve({ id: "nonexistent" }) };

      const response = await GET(request, context);
      const json = await response.json();

      expect(response.status).toBe(404);
      expect(json.success).toBe(false);
      expect(json.code).toBe("NOT_FOUND");
    });

    it("should return 500 when tracker not found", async () => {
      const mockDigest = {
        id: mockDigestId,
        tracker_id: mockTrackerId,
        run_date: "2026-02-13",
        status: "completed",
        content: {
          developments: [
            {
              id: "dev_001",
              title: "Test",
              bullets: ["Point 1", "Point 2"],
              fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
              whyItMatters: ["Why 1", "Why 2", "Why 3"],
              sources: [{ url: "https://example.com", title: "Test", publisher: "Test" }],
              sourceCount: 1,
            },
          ],
          generatedAt: "2026-02-13T10:00:00Z",
        },
        sources: null,
        email_sent_at: null,
        token_usage: 100,
        created_at: "2026-02-13T10:00:00Z",
        updated_at: "2026-02-13T10:00:00Z",
      };

      (digestRepo.findById as jest.Mock).mockResolvedValue(mockDigest);
      (trackerRepo.findById as jest.Mock).mockResolvedValue(null);

      const request = new NextRequest("http://localhost:3000/api/digest/digest_abc123");
      const context = { params: Promise.resolve({ id: mockDigestId }) };

      const response = await GET(request, context);
      const json = await response.json();

      expect(response.status).toBe(500);
      expect(json.success).toBe(false);
      expect(json.code).toBe("INTERNAL_ERROR");
      expect(json.message).toContain("tracker not found");
    });
  });
});
