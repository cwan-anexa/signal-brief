/**
 * Trackers API Route Tests
 *
 * Tests for GET /api/trackers and POST /api/trackers endpoints.
 */

import { GET, POST } from "../route";
import { createServerClient } from "@/lib/supabase/server";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/tracker-repository");

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

describe("GET /api/trackers", () => {
  it("should return trackers with slots for authenticated user", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    // Mock getTrackersWithSlots
    const mockTrackers = [
      {
        id: "tracker-1",
        owner_user_id: "user-123",
        title: "Tech News",
        description: "Latest tech updates",
        settings: {
          watchFor: "Track tech developments",
          whyItMatters: "Tech is transforming our industry",
          industry: "Technology",
          actionsFor: "CTO",
          geographicFocus: "US",
        },
        template_type: "daily_digest",
        is_active: true,
        is_curated: false,
        generation_cadence: null,
        created_at: "2026-02-10T00:00:00Z",
        updated_at: "2026-02-10T00:00:00Z",
        slot: {
          id: "slot-1",
          user_id: "user-123",
          tracker_id: "tracker-1",
          slot_type: "daily",
          is_active: true,
          created_at: "2026-02-10T00:00:00Z",
          updated_at: "2026-02-10T00:00:00Z",
        },
      },
    ];

    (trackerRepo.getTrackersWithSlots as jest.Mock).mockResolvedValue(
      mockTrackers
    );
    (trackerRepo.canCreateTrackerCheck as jest.Mock).mockResolvedValue({
      allowed: true,
      currentCount: 1,
      maxAllowed: 5,
      tier: "starter",
    });

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.trackers).toHaveLength(1);
    expect(data.data.limits).toEqual({
      used: 1,
      max: 5,
      tier: "starter",
    });
  });

  it("should return 401 for unauthenticated request", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: null },
          error: { message: "Not authenticated" },
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
  });
});

describe("POST /api/trackers", () => {
  it("should create tracker when under limit", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (trackerRepo.canCreateTrackerCheck as jest.Mock).mockResolvedValue({
      allowed: true,
      currentCount: 1,
      maxAllowed: 5,
      tier: "starter",
    });

    const mockCreatedTracker = {
      id: "tracker-new",
      owner_user_id: "user-123",
      title: "New Tracker",
      description: "Test tracker",
      settings: {
        watchFor: "Track test developments",
        whyItMatters: "Test is important",
        industry: "Technology",
        actionsFor: "Team",
        geographicFocus: "US",
      },
      template_type: "daily_digest",
      is_active: true,
      is_curated: false,
      generation_cadence: null,
      created_at: "2026-02-10T00:00:00Z",
      updated_at: "2026-02-10T00:00:00Z",
    };

    (trackerRepo.create as jest.Mock).mockResolvedValue(mockCreatedTracker);

    const mockRequest = {
      json: jest.fn().mockResolvedValue({
        title: "New Tracker",
        description: "Test tracker",
        settings: {
          watchFor: "Track test developments",
          whyItMatters: "Test is important",
          industry: "Technology",
          actionsFor: "Team",
          geographicFocus: "US",
        },
        template_type: "daily_digest",
      }),
    } as any;

    const response = await POST(mockRequest);
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.data.id).toBe("tracker-new");
  });

  it("should return 403 when tracker limit exceeded", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (trackerRepo.canCreateTrackerCheck as jest.Mock).mockResolvedValue({
      allowed: false,
      reason: "Tracker limit reached (1/1)",
      currentCount: 1,
      maxAllowed: 1,
      tier: "free",
    });

    const mockRequest = {
      json: jest.fn().mockResolvedValue({
        title: "New Tracker",
        settings: {
          watchFor: "Track test developments",
          whyItMatters: "Test is important",
          industry: "Technology",
          actionsFor: "Team",
          geographicFocus: "US",
        },
        template_type: "daily_digest",
      }),
    } as any;

    const response = await POST(mockRequest);
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data.success).toBe(false);
    expect(data.code).toBe("TRACKER_LIMIT_EXCEEDED");
    expect(data.meta.recommendedTier).toBe("starter");
  });

  it("should return 400 for missing required fields", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockRequest = {
      json: jest.fn().mockResolvedValue({
        title: "New Tracker",
        settings: {
          watchFor: "Track test developments",
          whyItMatters: "Test is important",
          industry: "Technology",
          actionsFor: "Team",
          geographicFocus: "US",
        },
        // Missing template_type
      }),
    } as any;

    const response = await POST(mockRequest);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
  });

  it("should return 401 for unauthenticated request", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: null },
          error: { message: "Not authenticated" },
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockRequest = {
      json: jest.fn().mockResolvedValue({
        title: "New Tracker",
        settings: {
          watchFor: "Track test developments",
          whyItMatters: "Test is important",
          industry: "Technology",
          actionsFor: "Team",
          geographicFocus: "US",
        },
        template_type: "daily_digest",
      }),
    } as any;

    const response = await POST(mockRequest);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
  });
});
