import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest } from "next/server";
import { POST } from "../route";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/tracker-repository");
jest.mock("@/lib/ai/generate-title");

import { createServerClient } from "@/lib/supabase/server";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import * as generateTitle from "@/lib/ai/generate-title";

describe("POST /api/trackers/[id]/regenerate-title", () => {
  const mockUser = {
    id: "user-123",
    email: "test@example.com",
  };

  const mockTracker = {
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

    // Setup default Supabase mock
    mockSupabase = {
      auth: {
        getUser: jest.fn(),
      },
    };

    (createServerClient as jest.Mock).mockResolvedValue(mockSupabase);
  });

  it("returns 401 for unauthenticated user", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
      error: new Error("Not authenticated"),
    });

    const request = new NextRequest(
      "http://localhost/api/trackers/tracker-123/regenerate-title",
      { method: "POST" }
    );
    const context = { params: Promise.resolve({ id: "tracker-123" }) };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Unauthorized");
  });

  it("returns 404 for non-existent tracker", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: mockUser },
      error: null,
    });

    (trackerRepo.findById as jest.Mock).mockResolvedValue(null);

    const request = new NextRequest(
      "http://localhost/api/trackers/tracker-123/regenerate-title",
      { method: "POST" }
    );
    const context = { params: Promise.resolve({ id: "tracker-123" }) };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Tracker not found");
  });

  it("returns 403 for non-owner", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: mockUser },
      error: null,
    });

    const otherUserTracker = {
      ...mockTracker,
      owner_user_id: "other-user-456",
    };

    (trackerRepo.findById as jest.Mock).mockResolvedValue(otherUserTracker);

    const request = new NextRequest(
      "http://localhost/api/trackers/tracker-123/regenerate-title",
      { method: "POST" }
    );
    const context = { params: Promise.resolve({ id: "tracker-123" }) };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Forbidden");
  });

  it("returns generated title without saving to database", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: mockUser },
      error: null,
    });

    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);

    (generateTitle.generateWatchTitle as jest.Mock).mockResolvedValue(
      "US Bank AI Advisory Disruption"
    );

    const request = new NextRequest(
      "http://localhost/api/trackers/tracker-123/regenerate-title",
      { method: "POST" }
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

  it("extracts watchFor, industry, geographicFocus from tracker settings", async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: mockUser },
      error: null,
    });

    const trackerWithSettings = {
      id: "tracker-123",
      owner_user_id: "user-123",
      title: "Test Tracker",
      settings: {
        watchFor: "Climate regulation changes",
        industry: "energy",
        geographicFocus: "eu",
        whyItMatters: "Some reason",
      },
    };

    (trackerRepo.findById as jest.Mock).mockResolvedValue(trackerWithSettings);

    (generateTitle.generateWatchTitle as jest.Mock).mockResolvedValue(
      "EU Energy Climate Regulation"
    );

    const request = new NextRequest(
      "http://localhost/api/trackers/tracker-123/regenerate-title",
      { method: "POST" }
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
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: mockUser },
      error: null,
    });

    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);

    (generateTitle.generateWatchTitle as jest.Mock).mockRejectedValue(
      new Error("OpenAI API error")
    );

    const request = new NextRequest(
      "http://localhost/api/trackers/tracker-123/regenerate-title",
      { method: "POST" }
    );
    const context = { params: Promise.resolve({ id: "tracker-123" }) };

    const response = await POST(request, context);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Internal server error");
  });
});
