import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest } from "next/server";
import { POST } from "../route";
import { auth } from "@clerk/nextjs/server";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/brief-config-repository");
jest.mock("@/lib/ai/generate-title");
jest.mock("@/lib/auth/get-user", () => ({
  getActor: jest
    .fn()
    .mockResolvedValue({ actorType: "user", userId: "user-123" }),
}));
jest.mock("@/lib/rate-limit", () => ({
  checkRateLimit: jest.fn().mockResolvedValue({
    exceeded: false,
    used: 0,
    limit: 50,
    remaining: 50,
    tier: { daily: 50 },
  }),
  DIGEST_GENERATION_RATE_LIMITS: {},
}));

import { createServerClient } from "@/lib/supabase/server";
import * as trackerRepo from "@/lib/db/repositories/brief-config-repository";
import * as generateTitle from "@/lib/ai/generate-title";

describe("POST /api/briefs/[id]/regenerate-title", () => {
  const mockBrief = {
    id: "tracker-123",
    owner_user_id: "user-123",
    title: "Original Title",
    settings: {
      watchFor: "AI disruption in banking advisory",
      industry: "financial_services",
      geographicFocus: "us",
    },
  };

  let mockSupabase: any;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Setup default Supabase mock (only DB methods, no auth)
    mockSupabase = {};
    (createServerClient as jest.Mock).mockResolvedValue(mockSupabase);
  });

  it("returns 401 for unauthenticated user", async () => {
    // Mock Clerk auth returning null userId
    jest.mocked(auth).mockResolvedValue({ userId: null } as any);

    const request = new NextRequest(
      "http://localhost/api/briefs/tracker-123/regenerate-title",
      { method: "POST" },
    );
    const context = { params: Promise.resolve({ id: "tracker-123" }) };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Unauthorized");
  });

  it("returns 404 for non-existent brief", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    (trackerRepo.findById as jest.Mock).mockResolvedValue(null);

    const request = new NextRequest(
      "http://localhost/api/briefs/tracker-123/regenerate-title",
      { method: "POST" },
    );
    const context = { params: Promise.resolve({ id: "tracker-123" }) };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Brief not found");
  });

  it("returns 403 for non-owner", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const otherUserBrief = {
      ...mockBrief,
      owner_user_id: "other-user-456",
    };

    (trackerRepo.findById as jest.Mock).mockResolvedValue(otherUserBrief);

    const request = new NextRequest(
      "http://localhost/api/briefs/tracker-123/regenerate-title",
      { method: "POST" },
    );
    const context = { params: Promise.resolve({ id: "tracker-123" }) };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Forbidden");
  });

  it("returns generated title without saving to database", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockBrief);

    (generateTitle.generateWatchTitle as jest.Mock).mockResolvedValue(
      "US Bank AI Advisory Disruption",
    );

    const request = new NextRequest(
      "http://localhost/api/briefs/tracker-123/regenerate-title",
      { method: "POST" },
    );
    const context = { params: Promise.resolve({ id: "tracker-123" }) };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.title).toBe("US Bank AI Advisory Disruption");

    // Verify title was generated with correct parameters
    expect(generateTitle.generateWatchTitle).toHaveBeenCalledWith({
      watchFor: "AI disruption in banking advisory",
      industry: "financial_services",
      geographicFocus: "us",
    });
  });

  it("extracts watchFor, industry, geographicFocus from brief settings", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const briefWithSettings = {
      id: "tracker-123",
      owner_user_id: "user-123",
      title: "Test Brief",
      settings: {
        watchFor: "Climate regulation changes",
        industry: "energy",
        geographicFocus: "eu",
        whyItMatters: "Some reason",
      },
    };

    (trackerRepo.findById as jest.Mock).mockResolvedValue(briefWithSettings);

    (generateTitle.generateWatchTitle as jest.Mock).mockResolvedValue(
      "EU Energy Climate Regulation",
    );

    const request = new NextRequest(
      "http://localhost/api/briefs/tracker-123/regenerate-title",
      { method: "POST" },
    );
    const context = { params: Promise.resolve({ id: "tracker-123" }) };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);

    // Verify correct extraction
    expect(generateTitle.generateWatchTitle).toHaveBeenCalledWith({
      watchFor: "Climate regulation changes",
      industry: "energy",
      geographicFocus: "eu",
    });
  });

  it("returns 500 on internal error", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockBrief);

    (generateTitle.generateWatchTitle as jest.Mock).mockRejectedValue(
      new Error("OpenAI API error"),
    );

    const request = new NextRequest(
      "http://localhost/api/briefs/tracker-123/regenerate-title",
      { method: "POST" },
    );
    const context = { params: Promise.resolve({ id: "tracker-123" }) };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Internal server error");
  });

  it("returns 429 when rate limit exceeded", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockBrief);

    // Override rate limit mock to return exceeded
    const { checkRateLimit } = await import("@/lib/rate-limit");
    (checkRateLimit as jest.Mock).mockResolvedValueOnce({
      exceeded: true,
      used: 50,
      limit: 50,
      remaining: 0,
      tier: { daily: 50 },
    });

    const request = new NextRequest(
      "http://localhost/api/briefs/tracker-123/regenerate-title",
      { method: "POST" },
    );
    const context = { params: Promise.resolve({ id: "tracker-123" }) };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(429);
    expect(data.success).toBe(false);
    expect(data.error).toContain("Rate limit");
  });
});
