/**
 * Brief Schedule API Route Tests
 *
 * Tests for POST /api/briefs/[id]/schedule endpoint.
 */

import { POST } from "../route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as trackerRepo from "@/lib/db/repositories/brief-config-repository";
import * as slotRepo from "@/lib/db/repositories/automation-slot-repository";
import { createMockRequest } from "@/test-utils";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/brief-config-repository");
jest.mock("@/lib/db/repositories/automation-slot-repository");

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

describe("POST /api/briefs/[id]/schedule", () => {
  const mockBrief = {
    id: "tracker-123",
    owner_user_id: "user-123",
    title: "Test Brief",
    description: null,
    settings: {},
    template_type: "daily_digest",
    is_active: true,
    is_curated: false,
    generation_cadence: null,
    created_at: "2026-02-10T00:00:00Z",
    updated_at: "2026-02-10T00:00:00Z",
  };

  it("should remove slot when setting to manual", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockBrief);
    (slotRepo.getTrackerSlot as jest.Mock).mockResolvedValue({
      id: "slot-123",
      slot_type: "daily",
    });
    (slotRepo.removeSlot as jest.Mock).mockResolvedValue(true);

    const mockRequest = createMockRequest(
      "http://localhost/api/briefs/tracker-123/schedule",
      {
        json: jest.fn().mockResolvedValue({ slotType: "manual" }),
      },
    );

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

  it("should return 404 for non-existent brief", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (trackerRepo.findById as jest.Mock).mockResolvedValue(null);

    const mockRequest = createMockRequest(
      "http://localhost/api/briefs/tracker-123/schedule",
      {
        json: jest.fn().mockResolvedValue({ slotType: "weekly" }),
      },
    );

    const mockContext = {
      params: Promise.resolve({ id: "nonexistent-brief" }),
    };

    const response = await POST(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
  });

  it("should return 403 for non-owner", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "different-user" } as any);

    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockBrief);

    const mockRequest = createMockRequest(
      "http://localhost/api/briefs/tracker-123/schedule",
      {
        json: jest.fn().mockResolvedValue({ slotType: "weekly" }),
      },
    );

    const mockContext = {
      params: Promise.resolve({ id: "tracker-123" }),
    };

    const response = await POST(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data.success).toBe(false);
  });

  it("should return 400 for invalid slot type", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockBrief);

    const mockRequest = createMockRequest(
      "http://localhost/api/briefs/tracker-123/schedule",
      {
        json: jest.fn().mockResolvedValue({ slotType: "invalid" }),
      },
    );

    const mockContext = {
      params: Promise.resolve({ id: "tracker-123" }),
    };

    const response = await POST(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
  });
});
