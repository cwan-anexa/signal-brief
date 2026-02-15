/**
 * Individual Tracker API Tests
 *
 * Tests for PATCH /api/trackers/[id] - slot assignment error handling
 */

import { PATCH } from "../route";
import { createServerClient } from "@/lib/supabase/server";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import * as slotRepo from "@/lib/db/repositories/automation-slot-repository";
import * as tierLimits from "@/lib/tier/limits";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/tracker-repository");
jest.mock("@/lib/db/repositories/automation-slot-repository");
jest.mock("@/lib/tier/limits");

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

describe("PATCH /api/trackers/[id] - Error Handling", () => {
  const mockUser = { id: "user-123" };
  const mockSupabase = {
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: { user: mockUser },
        error: null,
      }),
    },
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn().mockResolvedValue({
            data: { subscription_tier: "pro" },
            error: null,
          }),
        })),
      })),
    })),
  } as any;

  const mockTracker = {
    id: "tracker-123",
    owner_user_id: "user-123",
    title: "Test Tracker",
    description: "Test description",
    settings: { watchFor: "test" },
    template_type: "custom",
    is_active: true,
    generation_cadence: "daily", // Set to daily so we can test changing it
    created_at: "2026-02-10T00:00:00Z",
    updated_at: "2026-02-10T00:00:00Z",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockCreateServerClient.mockResolvedValue(mockSupabase);
    (trackerRepo.findById as jest.Mock).mockResolvedValue(mockTracker);
  });

  describe("Slot assignment error handling", () => {
    it("returns warning when slot removal fails but tracker update succeeds", async () => {
      const existingSlot = {
        id: "slot-123",
        user_id: "user-123",
        tracker_id: "tracker-123",
        slot_type: "daily",
        is_active: true,
      };

      // Mock existing daily slot
      (slotRepo.getTrackerSlot as jest.Mock).mockResolvedValue(existingSlot);

      // Mock slot removal failure
      (slotRepo.removeSlot as jest.Mock).mockRejectedValue(
        new Error("Database error during slot removal")
      );

      // Mock tracker update success
      const updatedTracker = {
        ...mockTracker,
        generation_cadence: null,
      };
      (trackerRepo.update as jest.Mock).mockResolvedValue(updatedTracker);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          cadence: "manual", // Changing from daily to manual
        }),
      } as any;

      const mockContext = {
        params: Promise.resolve({ id: "tracker-123" }),
      };

      const response = await PATCH(mockRequest, mockContext);
      const data = await response.json();

      // Should succeed with warning
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.warning).toContain(
        "Tracker updated but failed to remove existing automation slot"
      );
      expect(data.data).toEqual(updatedTracker);

      // Verify slot removal was attempted
      expect(slotRepo.removeSlot).toHaveBeenCalledWith(
        mockSupabase,
        "slot-123"
      );
    });

    it("returns warning when slot assignment fails but tracker update succeeds", async () => {
      // Update tracker to have null cadence for this test
      (trackerRepo.findById as jest.Mock).mockResolvedValue({
        ...mockTracker,
        generation_cadence: null,
      });

      // Mock no existing slot
      (slotRepo.getTrackerSlot as jest.Mock).mockResolvedValue(null);

      // Mock slot availability check (passes)
      (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(0);
      (tierLimits.canAssignSlot as jest.Mock).mockReturnValue(true);

      // Mock slot assignment failure
      (slotRepo.assignSlot as jest.Mock).mockRejectedValue(
        new Error("Database error during slot assignment")
      );

      // Mock tracker update success
      const updatedTracker = {
        ...mockTracker,
        generation_cadence: "daily",
      };
      (trackerRepo.update as jest.Mock).mockResolvedValue(updatedTracker);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          cadence: "daily", // Changing to daily
        }),
      } as any;

      const mockContext = {
        params: Promise.resolve({ id: "tracker-123" }),
      };

      const response = await PATCH(mockRequest, mockContext);
      const data = await response.json();

      // Should succeed with warning (matches POST route pattern)
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.warning).toContain(
        "Tracker updated but daily slot assignment failed"
      );
      expect(data.warning).toContain("Defaulting to manual generation");
      expect(data.data).toEqual(updatedTracker);

      // Verify slot assignment was attempted
      expect(slotRepo.assignSlot).toHaveBeenCalledWith(
        mockSupabase,
        "user-123",
        "tracker-123",
        "daily"
      );
    });

    it("handles both slot removal and assignment failures gracefully", async () => {
      const existingSlot = {
        id: "slot-old",
        user_id: "user-123",
        tracker_id: "tracker-123",
        slot_type: "daily",
        is_active: true,
      };

      // Mock existing daily slot
      (slotRepo.getTrackerSlot as jest.Mock).mockResolvedValue(existingSlot);

      // Mock slot removal failure
      (slotRepo.removeSlot as jest.Mock).mockRejectedValue(
        new Error("Failed to remove")
      );

      // Mock slot availability check (passes)
      (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(0);
      (tierLimits.canAssignSlot as jest.Mock).mockReturnValue(true);

      // Mock slot assignment failure
      (slotRepo.assignSlot as jest.Mock).mockRejectedValue(
        new Error("Failed to assign")
      );

      // Mock tracker update success
      const updatedTracker = {
        ...mockTracker,
        generation_cadence: "weekly",
      };
      (trackerRepo.update as jest.Mock).mockResolvedValue(updatedTracker);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          cadence: "weekly", // Changing from daily to weekly
        }),
      } as any;

      const mockContext = {
        params: Promise.resolve({ id: "tracker-123" }),
      };

      const response = await PATCH(mockRequest, mockContext);
      const data = await response.json();

      // Should succeed with warning about the last failure (assignment)
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.warning).toBeDefined();
      expect(data.data).toEqual(updatedTracker);
    });

    it("logs errors when slot operations fail", async () => {
      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation();

      const existingSlot = {
        id: "slot-123",
        user_id: "user-123",
        tracker_id: "tracker-123",
        slot_type: "daily",
        is_active: true,
      };

      (slotRepo.getTrackerSlot as jest.Mock).mockResolvedValue(existingSlot);
      const slotError = new Error("Database error");
      (slotRepo.removeSlot as jest.Mock).mockRejectedValue(slotError);

      const updatedTracker = {
        ...mockTracker,
        generation_cadence: null,
      };
      (trackerRepo.update as jest.Mock).mockResolvedValue(updatedTracker);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          cadence: "manual",
        }),
      } as any;

      const mockContext = {
        params: Promise.resolve({ id: "tracker-123" }),
      };

      await PATCH(mockRequest, mockContext);

      // Verify error was logged
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining("Failed to remove existing slot"),
        slotError
      );

      consoleErrorSpy.mockRestore();
    });
  });

  describe("Successful slot operations", () => {
    it("successfully changes cadence from manual to daily", async () => {
      // Update tracker to have null cadence for this test
      (trackerRepo.findById as jest.Mock).mockResolvedValue({
        ...mockTracker,
        generation_cadence: null,
      });

      // Mock no existing slot
      (slotRepo.getTrackerSlot as jest.Mock).mockResolvedValue(null);

      // Mock slot availability check (passes)
      (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(0);
      (tierLimits.canAssignSlot as jest.Mock).mockReturnValue(true);

      // Mock successful slot assignment
      const newSlot = {
        id: "slot-new",
        user_id: "user-123",
        tracker_id: "tracker-123",
        slot_type: "daily",
        is_active: true,
      };
      (slotRepo.assignSlot as jest.Mock).mockResolvedValue(newSlot);

      // Mock tracker update success
      const updatedTracker = {
        ...mockTracker,
        generation_cadence: "daily",
      };
      (trackerRepo.update as jest.Mock).mockResolvedValue(updatedTracker);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          cadence: "daily",
        }),
      } as any;

      const mockContext = {
        params: Promise.resolve({ id: "tracker-123" }),
      };

      const response = await PATCH(mockRequest, mockContext);
      const data = await response.json();

      // Should succeed without warning
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.warning).toBeUndefined();
      expect(data.data).toEqual(updatedTracker);

      // Verify slot assignment was called
      expect(slotRepo.assignSlot).toHaveBeenCalledWith(
        mockSupabase,
        "user-123",
        "tracker-123",
        "daily"
      );
    });
  });
});
