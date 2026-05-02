/**
 * Individual Brief API Tests
 *
 * Tests for PATCH /api/briefs/[id] - slot assignment error handling
 */

import { PATCH } from "../route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as trackerRepo from "@/lib/db/repositories/brief-config-repository";
import * as slotRepo from "@/lib/db/repositories/automation-slot-repository";
import * as tierLimits from "@/lib/tier/limits";
import {
  createMockSupabaseClient,
  makeBriefConfig,
  createMockRequest,
} from "@/test-utils";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/brief-config-repository");
jest.mock("@/lib/db/repositories/automation-slot-repository");
jest.mock("@/lib/tier/limits");

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

describe("PATCH /api/briefs/[id] - Error Handling", () => {
  const supabaseMock = createMockSupabaseClient({
    data: { subscription_tier: "pro" },
    error: null,
  });
  const mockSupabase = supabaseMock.client;

  const mockBrief = makeBriefConfig({
    id: "tracker-123",
    owner_user_id: "user-123",
    title: "Test Brief",
    description: "Test description",
    settings: { watchFor: "test" },
    template_type: "custom",
    generation_cadence: "weekly", // Set to weekly so we can test changing it
    created_at: "2026-02-10T00:00:00Z",
    updated_at: "2026-02-10T00:00:00Z",
  });

  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    mockCreateServerClient.mockResolvedValue(mockSupabase);
    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockBrief);
  });

  describe("Slot assignment error handling", () => {
    it("returns warning when slot removal fails but brief update succeeds", async () => {
      const existingSlot = {
        id: "slot-123",
        user_id: "user-123",
        tracker_id: "tracker-123",
        slot_type: "weekly",
        is_active: true,
      };

      // Mock existing weekly slot
      (slotRepo.getTrackerSlot as jest.Mock).mockResolvedValue(existingSlot);

      // Mock slot removal failure
      (slotRepo.removeSlot as jest.Mock).mockRejectedValue(
        new Error("Database error during slot removal"),
      );

      // Mock brief update success
      const updatedBrief = {
        ...mockBrief,
        generation_cadence: null,
      };
      (trackerRepo.update as jest.Mock).mockResolvedValue(updatedBrief);

      const mockRequest = createMockRequest(
        "http://localhost/api/briefs/tracker-123",
        {
          json: jest.fn().mockResolvedValue({
            cadence: "manual", // Changing from weekly to manual
          }),
        },
      );

      const mockContext = {
        params: Promise.resolve({ id: "tracker-123" }),
      };

      const response = await PATCH(mockRequest, mockContext);
      const data = await response.json();

      // Should succeed with warning
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.warning).toContain(
        "Brief updated but failed to remove existing automation slot",
      );
      expect(data.data).toEqual(updatedBrief);

      // Verify slot removal was attempted
      expect(slotRepo.removeSlot).toHaveBeenCalledWith(
        mockSupabase,
        "slot-123",
      );
    });

    it("returns warning when slot assignment fails but brief update succeeds", async () => {
      // Update brief to have null cadence for this test
      (trackerRepo.findById as jest.Mock).mockResolvedValue({
        ...mockBrief,
        generation_cadence: null,
      });

      // Mock no existing slot
      (slotRepo.getTrackerSlot as jest.Mock).mockResolvedValue(null);

      // Mock slot availability check (passes)
      (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(0);
      (tierLimits.canAssignWeeklySlot as jest.Mock).mockReturnValue(true);

      // Mock slot assignment failure
      (slotRepo.assignSlot as jest.Mock).mockRejectedValue(
        new Error("Database error during slot assignment"),
      );

      // Mock brief update success
      const updatedBrief = {
        ...mockBrief,
        generation_cadence: "weekly",
      };
      (trackerRepo.update as jest.Mock).mockResolvedValue(updatedBrief);

      const mockRequest = createMockRequest(
        "http://localhost/api/briefs/tracker-123",
        {
          json: jest.fn().mockResolvedValue({
            cadence: "weekly", // Changing to weekly
          }),
        },
      );

      const mockContext = {
        params: Promise.resolve({ id: "tracker-123" }),
      };

      const response = await PATCH(mockRequest, mockContext);
      const data = await response.json();

      // Should succeed with warning (matches POST route pattern)
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.warning).toContain(
        "Brief updated but weekly slot assignment failed",
      );
      expect(data.warning).toContain("Defaulting to manual generation");
      expect(data.data).toEqual(updatedBrief);

      // Verify slot assignment was attempted
      expect(slotRepo.assignSlot).toHaveBeenCalledWith(
        mockSupabase,
        "user-123",
        "tracker-123",
        "weekly",
      );
    });

    it("handles both slot removal and assignment failures gracefully", async () => {
      // Brief currently has no cadence (manual) but has an orphaned slot
      (trackerRepo.findById as jest.Mock).mockResolvedValue({
        ...mockBrief,
        generation_cadence: null, // manual but has orphaned slot
      });

      const existingSlot = {
        id: "slot-old",
        user_id: "user-123",
        tracker_id: "tracker-123",
        slot_type: "weekly",
        is_active: true,
      };

      // Mock orphaned weekly slot exists
      (slotRepo.getTrackerSlot as jest.Mock).mockResolvedValue(existingSlot);

      // Mock slot removal failure
      (slotRepo.removeSlot as jest.Mock).mockRejectedValue(
        new Error("Failed to remove"),
      );

      // Mock slot availability check (passes)
      (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(0);
      (tierLimits.canAssignWeeklySlot as jest.Mock).mockReturnValue(true);

      // Mock slot assignment failure
      (slotRepo.assignSlot as jest.Mock).mockRejectedValue(
        new Error("Failed to assign"),
      );

      // Mock brief update success
      const updatedBrief = {
        ...mockBrief,
        generation_cadence: "weekly",
      };
      (trackerRepo.update as jest.Mock).mockResolvedValue(updatedBrief);

      const mockRequest = createMockRequest(
        "http://localhost/api/briefs/tracker-123",
        {
          json: jest.fn().mockResolvedValue({
            cadence: "weekly", // Changing from manual (with orphaned slot) to weekly
          }),
        },
      );

      const mockContext = {
        params: Promise.resolve({ id: "tracker-123" }),
      };

      const response = await PATCH(mockRequest, mockContext);
      const data = await response.json();

      // Should succeed with warning about the last failure (assignment)
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.warning).toBeDefined();
      expect(data.data).toEqual(updatedBrief);
    });

    it("logs errors when slot operations fail", async () => {
      const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();

      const existingSlot = {
        id: "slot-123",
        user_id: "user-123",
        tracker_id: "tracker-123",
        slot_type: "weekly",
        is_active: true,
      };

      (slotRepo.getTrackerSlot as jest.Mock).mockResolvedValue(existingSlot);
      const slotError = new Error("Database error");
      (slotRepo.removeSlot as jest.Mock).mockRejectedValue(slotError);

      const updatedBrief = {
        ...mockBrief,
        generation_cadence: null,
      };
      (trackerRepo.update as jest.Mock).mockResolvedValue(updatedBrief);

      const mockRequest = createMockRequest(
        "http://localhost/api/briefs/tracker-123",
        {
          json: jest.fn().mockResolvedValue({
            cadence: "manual",
          }),
        },
      );

      const mockContext = {
        params: Promise.resolve({ id: "tracker-123" }),
      };

      await PATCH(mockRequest, mockContext);

      // Verify error was logged (logger.error outputs JSON via console.error)
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining("slot_removal_failed"),
      );

      consoleErrorSpy.mockRestore();
    });
  });

  describe("Successful slot operations", () => {
    it("successfully changes cadence from manual to weekly", async () => {
      // Update brief to have null cadence for this test
      (trackerRepo.findById as jest.Mock).mockResolvedValue({
        ...mockBrief,
        generation_cadence: null,
      });

      // Mock no existing slot
      (slotRepo.getTrackerSlot as jest.Mock).mockResolvedValue(null);

      // Mock slot availability check (passes)
      (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(0);
      (tierLimits.canAssignWeeklySlot as jest.Mock).mockReturnValue(true);

      // Mock successful slot assignment
      const newSlot = {
        id: "slot-new",
        user_id: "user-123",
        tracker_id: "tracker-123",
        slot_type: "weekly",
        is_active: true,
      };
      (slotRepo.assignSlot as jest.Mock).mockResolvedValue(newSlot);

      // Mock brief update success
      const updatedBrief = {
        ...mockBrief,
        generation_cadence: "weekly",
      };
      (trackerRepo.update as jest.Mock).mockResolvedValue(updatedBrief);

      const mockRequest = createMockRequest(
        "http://localhost/api/briefs/tracker-123",
        {
          json: jest.fn().mockResolvedValue({
            cadence: "weekly",
          }),
        },
      );

      const mockContext = {
        params: Promise.resolve({ id: "tracker-123" }),
      };

      const response = await PATCH(mockRequest, mockContext);
      const data = await response.json();

      // Should succeed without warning
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.warning).toBeUndefined();
      expect(data.data).toEqual(updatedBrief);

      // Verify slot assignment was called
      expect(slotRepo.assignSlot).toHaveBeenCalledWith(
        mockSupabase,
        "user-123",
        "tracker-123",
        "weekly",
      );
    });
  });
});
