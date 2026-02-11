/**
 * Schedule API Route Tests
 *
 * Tests for POST /api/trackers/[id]/schedule endpoint.
 */

import { POST } from "../route";
import { createServerClient } from "@/lib/supabase/server";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import * as slotRepo from "@/lib/db/repositories/automation-slot-repository";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/tracker-repository");
jest.mock("@/lib/db/repositories/automation-slot-repository");

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

describe("POST /api/trackers/[id]/schedule", () => {
  const mockTracker = {
    id: "tracker-123",
    owner_user_id: "user-123",
    title: "Test Tracker",
    description: null,
    settings: {},
    template_type: "daily_digest",
    is_active: true,
    is_curated: false,
    generation_cadence: null,
    created_at: "2026-02-10T00:00:00Z",
    updated_at: "2026-02-10T00:00:00Z",
  };

  it("should assign daily slot successfully", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: { subscription_tier: "starter" },
        error: null,
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);
    (slotRepo.getTrackerSlot as jest.Mock).mockResolvedValue(null);
    (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(0);
    (slotRepo.assignSlot as jest.Mock).mockResolvedValue({
      id: "slot-123",
      user_id: "user-123",
      tracker_id: "tracker-123",
      slot_type: "daily",
      is_active: true,
      created_at: "2026-02-10T00:00:00Z",
      updated_at: "2026-02-10T00:00:00Z",
    });

    const mockRequest = {
      json: jest.fn().mockResolvedValue({ slotType: "daily" }),
    } as any;

    const mockContext = {
      params: Promise.resolve({ id: "tracker-123" }),
    };

    const response = await POST(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.slot.slot_type).toBe("daily");
  });

  it("should remove slot when setting to manual", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);
    (slotRepo.getTrackerSlot as jest.Mock).mockResolvedValue({
      id: "slot-123",
      slot_type: "daily",
    });
    (slotRepo.removeSlot as jest.Mock).mockResolvedValue(true);

    const mockRequest = {
      json: jest.fn().mockResolvedValue({ slotType: "manual" }),
    } as any;

    const mockContext = {
      params: Promise.resolve({ id: "tracker-123" }),
    };

    const response = await POST(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.slot).toBeNull();
    expect(data.data.message).toContain("manual");
  });

  it("should return 403 when daily slot limit exceeded", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: { subscription_tier: "free" },
        error: null,
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);
    (slotRepo.getTrackerSlot as jest.Mock).mockResolvedValue(null);
    (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(0); // Free tier has 0 daily slots

    const mockRequest = {
      json: jest.fn().mockResolvedValue({ slotType: "daily" }),
    } as any;

    const mockContext = {
      params: Promise.resolve({ id: "tracker-123" }),
    };

    const response = await POST(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data.success).toBe(false);
    expect(data.code).toBe("SLOT_LIMIT_EXCEEDED");
    expect(data.meta.recommendedTier).toBe("starter");
  });

  it("should return 404 for non-existent tracker", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (trackerRepo.findById as jest.Mock).mockResolvedValue(null);

    const mockRequest = {
      json: jest.fn().mockResolvedValue({ slotType: "daily" }),
    } as any;

    const mockContext = {
      params: Promise.resolve({ id: "nonexistent-tracker" }),
    };

    const response = await POST(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
  });

  it("should return 403 for non-owner", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "different-user" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);

    const mockRequest = {
      json: jest.fn().mockResolvedValue({ slotType: "daily" }),
    } as any;

    const mockContext = {
      params: Promise.resolve({ id: "tracker-123" }),
    };

    const response = await POST(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data.success).toBe(false);
  });

  it("should return 400 for invalid slot type", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);

    const mockRequest = {
      json: jest.fn().mockResolvedValue({ slotType: "invalid" }),
    } as any;

    const mockContext = {
      params: Promise.resolve({ id: "tracker-123" }),
    };

    const response = await POST(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
  });
});
