/**
 * GET /api/brief/[id] API Tests
 * Tests for brief delivery retrieval endpoint with brief metadata
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest } from "next/server";
import { BriefDeliveryResponseSchema } from "@/contracts/digest";
import { makeBrief, makeBriefConfig } from "@/test-utils";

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
jest.mock("@/lib/db/repositories/brief-repository");
jest.mock("@/lib/db/repositories/brief-config-repository");
jest.mock("@/lib/auth/get-user");
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/logging/logger", () => ({
  createLogger: jest.fn(() => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  })),
}));

describe("GET /api/brief/[id]", () => {
  let GET: any;
  let digestRepo: any;
  let trackerRepo: any;
  const mockDeliveryId = "digest_abc123";
  const mockBriefId = "tracker_xyz456";

  beforeEach(async () => {
    jest.clearAllMocks();

    // Import repositories
    digestRepo = await import("@/lib/db/repositories/brief-repository");
    trackerRepo = await import("@/lib/db/repositories/brief-config-repository");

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
    it("should return brief delivery with brief metadata (title and description)", async () => {
      // Mock delivery from database
      const mockDelivery = makeBrief({
        id: mockDeliveryId,
        tracker_id: mockBriefId,
        run_date: "2026-02-13",
        content: {
          signals: [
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
        token_usage: 100,
        created_at: "2026-02-13T10:00:00Z",
        updated_at: "2026-02-13T10:00:00Z",
      });

      // Mock brief from database
      const mockBrief = makeBriefConfig({
        id: mockBriefId,
        title: "AI Technology Brief",
        description: "Tracking AI developments and breakthroughs",
        owner_user_id: "user_123",
        settings: {
          watchFor: "Track AI and Technology developments",
          geographicFocus: "US",
          timeframe: "7d",
        },
      });

      (digestRepo.findById as jest.Mock).mockResolvedValue(mockDelivery);
      (trackerRepo.findById as jest.Mock).mockResolvedValue(mockBrief);

      const request = new NextRequest(
        "http://localhost:3000/api/brief/digest_abc123",
      );
      const context = { params: Promise.resolve({ id: mockDeliveryId }) };

      const response = await GET(request, context);
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data).toBeDefined();

      // Validate response against schema
      const validation = BriefDeliveryResponseSchema.safeParse(json.data);
      expect(validation.success).toBe(true);

      // Verify brief metadata is included
      expect(json.data.trackerTitle).toBe("AI Technology Brief");
      expect(json.data.trackerDescription).toBe(
        "Track AI and Technology developments",
      );
    });
  });

  describe("error cases", () => {
    it("should return 404 when brief delivery not found", async () => {
      (digestRepo.findById as jest.Mock).mockResolvedValue(null);

      const request = new NextRequest(
        "http://localhost:3000/api/brief/nonexistent",
      );
      const context = { params: Promise.resolve({ id: "nonexistent" }) };

      const response = await GET(request, context);
      const json = await response.json();

      expect(response.status).toBe(404);
      expect(json.success).toBe(false);
      expect(json.code).toBe("NOT_FOUND");
    });

    it("should return 500 when brief not found", async () => {
      const mockDelivery = makeBrief({
        id: mockDeliveryId,
        tracker_id: mockBriefId,
        run_date: "2026-02-13",
        content: {
          signals: [
            {
              id: "dev_001",
              title: "Test",
              bullets: ["Point 1", "Point 2"],
              fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
              whyItMatters: ["Why 1", "Why 2", "Why 3"],
              sources: [
                {
                  url: "https://example.com",
                  title: "Test",
                  publisher: "Test",
                },
              ],
              sourceCount: 1,
            },
          ],
          generatedAt: "2026-02-13T10:00:00Z",
        },
        token_usage: 100,
        created_at: "2026-02-13T10:00:00Z",
        updated_at: "2026-02-13T10:00:00Z",
      });

      (digestRepo.findById as jest.Mock).mockResolvedValue(mockDelivery);
      (trackerRepo.findById as jest.Mock).mockResolvedValue(null);

      const request = new NextRequest(
        "http://localhost:3000/api/brief/digest_abc123",
      );
      const context = { params: Promise.resolve({ id: mockDeliveryId }) };

      const response = await GET(request, context);
      const json = await response.json();

      expect(response.status).toBe(500);
      expect(json.success).toBe(false);
      expect(json.code).toBe("INTERNAL_ERROR");
      expect(json.message).toContain("brief not found");
    });
  });
});
