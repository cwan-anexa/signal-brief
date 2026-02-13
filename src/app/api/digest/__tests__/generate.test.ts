/**
 * Digest Generation API Tests
 * Tests for /api/digest/generate endpoint with development architecture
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
jest.mock("@/lib/services/digest-service");
jest.mock("@/lib/db/repositories/tracker-repository");
jest.mock("@/lib/auth/get-user");

describe("POST /api/digest/generate", () => {
  let POST: any;

  beforeEach(async () => {
    jest.clearAllMocks();

    // Import route handler
    const routeModule = await import("../generate/route");
    POST = routeModule.POST;
  });

  const mockValidRequest = {
    topics: ["AI", "Technology"],
    locale: {
      country: "EN",
      region: "US",
    },
    timeframe: "today" as const,
    maxStories: 5,
  };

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
    locale: {
      country: "EN",
      region: "US",
    },
    timeframe: "today" as const,
    summary: "Today's AI developments",
  };

  it("returns developments array (not stories)", async () => {
    // Mock digest service to return development structure
    const { getOrGenerateDigest } = await import(
      "@/lib/services/digest-service"
    );
    (getOrGenerateDigest as jest.Mock).mockResolvedValue({
      digest: {
        id: "digest_test123",
        content: {
          developments: mockDevelopmentResponse.developments,
          generatedAt: "2026-02-09T10:00:00.000Z",
          summary: mockDevelopmentResponse.summary,
        },
        created_at: new Date("2026-02-09T10:00:00Z").toISOString(),
      },
      cacheHit: false,
    });

    // Mock tracker repository
    const trackerRepo = await import("@/lib/db/repositories/tracker-repository");
    (trackerRepo.findByUserId as jest.Mock).mockResolvedValue([]);
    (trackerRepo.create as jest.Mock).mockResolvedValue({
      id: "tracker_123",
      title: "AI and Technology",
      created_at: new Date(),
    });

    // Mock auth
    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "anonymous",
      anonId: "anon_123",
    });

    const request = new NextRequest("http://localhost/api/digest/generate", {
      method: "POST",
      body: JSON.stringify(mockValidRequest),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data).toHaveProperty("developments");
    expect(body.data).not.toHaveProperty("stories");
  });

  it("validates response against DigestResponseSchema", async () => {
    const { getOrGenerateDigest } = await import(
      "@/lib/services/digest-service"
    );
    (getOrGenerateDigest as jest.Mock).mockResolvedValue({
      digest: {
        id: "digest_test123",
        content: {
          developments: mockDevelopmentResponse.developments,
          generatedAt: "2026-02-09T10:00:00.000Z",
          summary: mockDevelopmentResponse.summary,
        },
        created_at: new Date("2026-02-09T10:00:00Z").toISOString(),
      },
      cacheHit: false,
    });

    const trackerRepo = await import("@/lib/db/repositories/tracker-repository");
    (trackerRepo.findByUserId as jest.Mock).mockResolvedValue([]);
    (trackerRepo.create as jest.Mock).mockResolvedValue({
      id: "tracker_123",
      title: "AI and Technology",
      created_at: new Date(),
    });

    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "anonymous",
      anonId: "anon_123",
    });

    const request = new NextRequest("http://localhost/api/digest/generate", {
      method: "POST",
      body: JSON.stringify(mockValidRequest),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(body.success).toBe(true);

    // Validate against Zod schema
    const validationResult = DigestResponseSchema.safeParse(body.data);
    expect(validationResult.success).toBe(true);
  });

  it("returns KeyDevelopment structure with all required fields", async () => {
    const { getOrGenerateDigest } = await import(
      "@/lib/services/digest-service"
    );
    (getOrGenerateDigest as jest.Mock).mockResolvedValue({
      digest: {
        id: "digest_test123",
        content: {
          developments: mockDevelopmentResponse.developments,
          generatedAt: mockDevelopmentResponse.generatedAt,
        },
        created_at: "2026-02-09T10:00:00Z",
      },
      cacheHit: false,
    });

    const trackerRepo = await import("@/lib/db/repositories/tracker-repository");
    (trackerRepo.findByUserId as jest.Mock).mockResolvedValue([]);
    (trackerRepo.create as jest.Mock).mockResolvedValue({
      id: "tracker_123",
      title: "AI and Technology",
      created_at: new Date(),
    });

    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "anonymous",
      anonId: "anon_123",
    });

    const request = new NextRequest("http://localhost/api/digest/generate", {
      method: "POST",
      body: JSON.stringify(mockValidRequest),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(body.success).toBe(true);

    const development = body.data.developments[0];

    // Verify all required KeyDevelopment fields
    expect(development).toHaveProperty("id");
    expect(development).toHaveProperty("title");
    expect(development).toHaveProperty("bullets");
    expect(development).toHaveProperty("fullSummary");
    expect(development).toHaveProperty("whyItMatters");
    expect(development).toHaveProperty("sources");
    expect(development).toHaveProperty("sourceCount");

    // Verify array constraints
    expect(development.bullets.length).toBeGreaterThanOrEqual(2);
    expect(development.bullets.length).toBeLessThanOrEqual(4);
    expect(development.fullSummary.length).toBeGreaterThanOrEqual(3);
    expect(development.whyItMatters.length).toBeGreaterThanOrEqual(3);
    expect(development.sources.length).toBeGreaterThanOrEqual(1);
  });

  it("handles multi-source developments (clustering)", async () => {
    const multiSourceDevelopment = {
      ...mockDevelopmentResponse.developments[0],
      sources: [
        {
          url: "https://techcrunch.com/article",
          title: "TechCrunch Article",
          publisher: "TechCrunch",
        },
        {
          url: "https://reuters.com/article",
          title: "Reuters Article",
          publisher: "Reuters",
        },
        {
          url: "https://bloomberg.com/article",
          title: "Bloomberg Article",
          publisher: "Bloomberg",
        },
      ],
      sourceCount: 3,
    };

    const { getOrGenerateDigest } = await import(
      "@/lib/services/digest-service"
    );
    (getOrGenerateDigest as jest.Mock).mockResolvedValue({
      digest: {
        id: "digest_test123",
        content: {
          developments: [multiSourceDevelopment],
          generatedAt: mockDevelopmentResponse.generatedAt,
        },
        created_at: "2026-02-09T10:00:00Z",
      },
      cacheHit: false,
    });

    const trackerRepo = await import("@/lib/db/repositories/tracker-repository");
    (trackerRepo.findByUserId as jest.Mock).mockResolvedValue([]);
    (trackerRepo.create as jest.Mock).mockResolvedValue({
      id: "tracker_123",
      title: "AI and Technology",
      created_at: new Date(),
    });

    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "anonymous",
      anonId: "anon_123",
    });

    const request = new NextRequest("http://localhost/api/digest/generate", {
      method: "POST",
      body: JSON.stringify(mockValidRequest),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(body.success).toBe(true);

    const development = body.data.developments[0];
    expect(development.sourceCount).toBe(3);
    expect(development.sources.length).toBe(3);
  });

  it("rejects responses with invalid schema", async () => {
    // Mock invalid response (missing required fields)
    const { getOrGenerateDigest } = await import(
      "@/lib/services/digest-service"
    );
    (getOrGenerateDigest as jest.Mock).mockResolvedValue({
      digest: {
        id: "digest_test123",
        content: {
          developments: [
            {
              id: "dev_invalid",
              title: "Invalid Development",
              // Missing bullets, fullSummary, whyItMatters, sources
            },
          ],
          generatedAt: mockDevelopmentResponse.generatedAt,
        },
        created_at: "2026-02-09T10:00:00Z",
      },
      cacheHit: false,
    });

    const trackerRepo = await import("@/lib/db/repositories/tracker-repository");
    (trackerRepo.findByUserId as jest.Mock).mockResolvedValue([]);
    (trackerRepo.create as jest.Mock).mockResolvedValue({
      id: "tracker_123",
      title: "AI and Technology",
      created_at: new Date(),
    });

    const { getActor } = await import("@/lib/auth/get-user");
    (getActor as jest.Mock).mockResolvedValue({
      actorType: "anonymous",
      anonId: "anon_123",
    });

    const request = new NextRequest("http://localhost/api/digest/generate", {
      method: "POST",
      body: JSON.stringify(mockValidRequest),
    });

    const response = await POST(request);
    const body = await response.json();

    // Should return error for schema mismatch
    expect(response.status).toBe(500);
    expect(body.success).toBe(false);
    expect(body.code).toBe("SCHEMA_MISMATCH");
  });
});
