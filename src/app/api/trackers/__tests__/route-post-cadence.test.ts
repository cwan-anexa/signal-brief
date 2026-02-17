/**
 * Trackers API POST Tests - Cadence Integration
 *
 * Tests for POST /api/trackers with cadence-based slot assignment.
 * Verifies atomic tracker creation + slot assignment for automated cadences.
 */

import { POST } from "../route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import * as slotRepo from "@/lib/db/repositories/automation-slot-repository";
import * as tierLimits from "@/lib/tier/limits";
import * as generateTitle from "@/lib/ai/generate-title";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/tracker-repository");
jest.mock("@/lib/db/repositories/automation-slot-repository");
jest.mock("@/lib/tier/limits");
jest.mock("@/lib/ai/generate-title");
jest.mock("@/lib/db/repositories/profile-repository", () => ({
  getOrCreate: jest.fn().mockResolvedValue({ user_id: "user-123" }),
}));

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

describe("POST /api/trackers - Cadence Integration", () => {
  const mockSupabase = {} as any;

  const validWatchSettings = {
    watchFor: "Track major AI regulatory announcements from the EU",
    whyItMatters: "Our compliance team needs to prepare for upcoming changes",
    industry: "Technology",
    actionsFor: "Executive Team",
    geographicFocus: "EU",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    // Default: tracker creation allowed
    (trackerRepo.canCreateTrackerCheck as jest.Mock).mockResolvedValue({
      allowed: true,
      currentCount: 1,
      maxAllowed: 5,
      tier: "pro",
    });

    // Default: AI title generation succeeds
    (generateTitle.generateWatchTitle as jest.Mock).mockResolvedValue(
      "EU AI Regulatory Announcements"
    );
  });

  describe("Daily cadence", () => {
    it("creates tracker and assigns daily slot atomically", async () => {
      const mockTracker = {
        id: "tracker-new",
        owner_user_id: "user-123",
        title: "EU AI Regulatory Announcements",
        description: "Track major AI regulatory announcements from the EU",
        settings: validWatchSettings,
        template_type: "custom",
        is_active: true,
        is_curated: false,
        generation_cadence: "daily",
        title_source: "ai_generated",
        created_at: "2026-02-10T00:00:00Z",
        updated_at: "2026-02-10T00:00:00Z",
      };

      const mockSlot = {
        id: "slot-1",
        user_id: "user-123",
        tracker_id: "tracker-new",
        slot_type: "daily",
        is_active: true,
        created_at: "2026-02-10T00:00:00Z",
        updated_at: "2026-02-10T00:00:00Z",
      };

      // Mock slot availability check
      (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(0);
      (tierLimits.canAssignSlot as jest.Mock).mockReturnValue(true);

      // Mock tracker creation
      (trackerRepo.create as jest.Mock).mockResolvedValue(mockTracker);

      // Mock slot assignment
      (slotRepo.assignSlot as jest.Mock).mockResolvedValue(mockSlot);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          settings: validWatchSettings,
          cadence: "daily",
          template_type: "custom",
        }),
      } as any;

      const response = await POST(mockRequest);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data.id).toBe("tracker-new");
      expect(data.data.generation_cadence).toBe("daily");

      // Verify slot was assigned
      expect(slotRepo.assignSlot).toHaveBeenCalledWith(
        mockSupabase,
        "user-123",
        "tracker-new",
        "daily"
      );
    });
  });

  describe("Weekly cadence", () => {
    it("creates tracker and assigns weekly slot", async () => {
      const mockTracker = {
        id: "tracker-weekly",
        owner_user_id: "user-123",
        title: "EU AI Regulatory Announcements",
        description: "Track major AI regulatory announcements from the EU",
        settings: validWatchSettings,
        template_type: "custom",
        is_active: true,
        is_curated: false,
        generation_cadence: "weekly",
        title_source: "ai_generated",
        created_at: "2026-02-10T00:00:00Z",
        updated_at: "2026-02-10T00:00:00Z",
      };

      const mockSlot = {
        id: "slot-2",
        user_id: "user-123",
        tracker_id: "tracker-weekly",
        slot_type: "weekly",
        is_active: true,
        created_at: "2026-02-10T00:00:00Z",
        updated_at: "2026-02-10T00:00:00Z",
      };

      // Mock slot availability check
      (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(2);
      (tierLimits.canAssignSlot as jest.Mock).mockReturnValue(true);

      // Mock tracker creation
      (trackerRepo.create as jest.Mock).mockResolvedValue(mockTracker);

      // Mock slot assignment
      (slotRepo.assignSlot as jest.Mock).mockResolvedValue(mockSlot);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          settings: validWatchSettings,
          cadence: "weekly",
          template_type: "custom",
        }),
      } as any;

      const response = await POST(mockRequest);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data.generation_cadence).toBe("weekly");

      // Verify weekly slot was assigned
      expect(slotRepo.assignSlot).toHaveBeenCalledWith(
        mockSupabase,
        "user-123",
        "tracker-weekly",
        "weekly"
      );
    });
  });

  describe("Manual cadence", () => {
    it("creates tracker without slot assignment", async () => {
      const mockTracker = {
        id: "tracker-manual",
        owner_user_id: "user-123",
        title: "EU AI Regulatory Announcements",
        description: "Track major AI regulatory announcements from the EU",
        settings: validWatchSettings,
        template_type: "custom",
        is_active: true,
        is_curated: false,
        generation_cadence: null,
        title_source: "ai_generated",
        created_at: "2026-02-10T00:00:00Z",
        updated_at: "2026-02-10T00:00:00Z",
      };

      // Mock tracker creation
      (trackerRepo.create as jest.Mock).mockResolvedValue(mockTracker);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          settings: validWatchSettings,
          cadence: "manual",
          template_type: "custom",
        }),
      } as any;

      const response = await POST(mockRequest);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data.generation_cadence).toBeNull();

      // Verify NO slot assignment attempted
      expect(slotRepo.assignSlot).not.toHaveBeenCalled();
    });
  });

  describe("Slot assignment failure - graceful fallback", () => {
    it("returns tracker with warning when slot assignment fails", async () => {
      const mockTracker = {
        id: "tracker-new",
        owner_user_id: "user-123",
        title: "EU AI Regulatory Announcements",
        description: "Track major AI regulatory announcements from the EU",
        settings: validWatchSettings,
        template_type: "custom",
        is_active: true,
        is_curated: false,
        generation_cadence: "daily",
        title_source: "ai_generated",
        created_at: "2026-02-10T00:00:00Z",
        updated_at: "2026-02-10T00:00:00Z",
      };

      // Mock slot availability check passes
      (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(0);
      (tierLimits.canAssignSlot as jest.Mock).mockReturnValue(true);

      // Mock tracker creation succeeds
      (trackerRepo.create as jest.Mock).mockResolvedValue(mockTracker);

      // Mock slot assignment FAILS
      (slotRepo.assignSlot as jest.Mock).mockRejectedValue(
        new Error("Database constraint violation")
      );

      // Mock update to set cadence to null (our fix)
      (trackerRepo.update as jest.Mock).mockResolvedValue({
        ...mockTracker,
        generation_cadence: null,
      });

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          settings: validWatchSettings,
          cadence: "daily",
          template_type: "custom",
        }),
      } as any;

      const response = await POST(mockRequest);
      const data = await response.json();

      // Tracker created successfully
      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data.id).toBe("tracker-new");

      // Warning returned
      expect(data.warning).toBeDefined();
      expect(data.warning).toContain("daily slot assignment failed");
      expect(data.warning).toContain("Defaulting to manual generation");

      // CRITICAL: Verify cadence was reset to null (manual) to keep state consistent
      expect(trackerRepo.update).toHaveBeenCalledWith(
        expect.anything(),
        "tracker-new",
        { generation_cadence: null }
      );
    });
  });

  describe("Slot limit exceeded", () => {
    it("returns 403 when daily slot limit exceeded", async () => {
      // Mock slot count at limit
      (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(1);
      (tierLimits.canAssignSlot as jest.Mock).mockReturnValue(false);
      (tierLimits.getRecommendedUpgradeTier as jest.Mock).mockReturnValue("pro");

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          settings: validWatchSettings,
          cadence: "daily",
          template_type: "custom",
        }),
      } as any;

      const response = await POST(mockRequest);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.success).toBe(false);
      expect(data.code).toBe("SLOT_LIMIT_EXCEEDED");
      expect(data.error).toContain("daily slot limit exceeded");
      expect(data.meta).toEqual({
        slotType: "daily",
        currentCount: 1,
        maxAllowed: 1,
        currentTier: "pro",
        recommendedTier: "pro",
      });

      // Tracker should NOT be created
      expect(trackerRepo.create).not.toHaveBeenCalled();
    });

    it("returns 403 when weekly slot limit exceeded", async () => {
      // Mock slot count at limit
      (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(4);
      (tierLimits.canAssignSlot as jest.Mock).mockReturnValue(false);
      (tierLimits.getRecommendedUpgradeTier as jest.Mock).mockReturnValue("pro");

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          settings: validWatchSettings,
          cadence: "weekly",
          template_type: "custom",
        }),
      } as any;

      const response = await POST(mockRequest);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.success).toBe(false);
      expect(data.code).toBe("SLOT_LIMIT_EXCEEDED");
      expect(data.error).toContain("weekly slot limit exceeded");

      // Tracker should NOT be created
      expect(trackerRepo.create).not.toHaveBeenCalled();
    });
  });

  describe("Validation", () => {
    it("validates CreateWatchRequestSchema", async () => {
      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          settings: {
            watchFor: "Too short", // Less than 10 chars
            whyItMatters: "Also too short", // Less than 10 chars
            industry: null,
            actionsFor: null,
            geographicFocus: null,
          },
          cadence: "daily",
          template_type: "custom",
        }),
      } as any;

      const response = await POST(mockRequest);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("VALIDATION_ERROR");
      expect(data.details).toBeDefined();
    });

    it("defaults cadence to manual when not provided", async () => {
      const mockTracker = {
        id: "tracker-default",
        owner_user_id: "user-123",
        title: "EU AI Regulatory Announcements",
        description: "Track major AI regulatory announcements from the EU",
        settings: validWatchSettings,
        template_type: "custom",
        is_active: true,
        is_curated: false,
        generation_cadence: null,
        title_source: "ai_generated",
        created_at: "2026-02-10T00:00:00Z",
        updated_at: "2026-02-10T00:00:00Z",
      };

      (trackerRepo.create as jest.Mock).mockResolvedValue(mockTracker);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          settings: validWatchSettings,
          // cadence not provided - should default to 'manual'
          template_type: "custom",
        }),
      } as any;

      const response = await POST(mockRequest);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);

      // Verify tracker created with null generation_cadence (manual)
      expect(trackerRepo.create).toHaveBeenCalledWith(
        mockSupabase,
        expect.objectContaining({
          generation_cadence: null,
        })
      );
    });
  });

  describe("AI title generation", () => {
    it("generates AI title from watchFor field", async () => {
      const mockTracker = {
        id: "tracker-ai-title",
        owner_user_id: "user-123",
        title: "EU AI Regulatory Announcements",
        description: "Track major AI regulatory announcements from the EU",
        settings: validWatchSettings,
        template_type: "custom",
        is_active: true,
        is_curated: false,
        generation_cadence: null,
        title_source: "ai_generated",
        created_at: "2026-02-10T00:00:00Z",
        updated_at: "2026-02-10T00:00:00Z",
      };

      (trackerRepo.create as jest.Mock).mockResolvedValue(mockTracker);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          settings: validWatchSettings,
          cadence: "manual",
          template_type: "custom",
        }),
      } as any;

      await POST(mockRequest);

      // Verify AI title generation was called
      expect(generateTitle.generateWatchTitle).toHaveBeenCalledWith({
        watchFor: validWatchSettings.watchFor,
        industry: validWatchSettings.industry,
        geographicFocus: validWatchSettings.geographicFocus,
      });

      // Verify tracker created with AI-generated title
      expect(trackerRepo.create).toHaveBeenCalledWith(
        mockSupabase,
        expect.objectContaining({
          title: "EU AI Regulatory Announcements",
          title_source: "ai_generated",
        })
      );
    });

    it("falls back to truncated watchFor if AI title generation fails", async () => {
      // Mock AI title generation failure
      (generateTitle.generateWatchTitle as jest.Mock).mockRejectedValue(
        new Error("OpenAI API error")
      );

      const mockTracker = {
        id: "tracker-fallback",
        owner_user_id: "user-123",
        title: "Track major AI regulatory announcements from the EU",
        description: "Track major AI regulatory announcements from the EU",
        settings: validWatchSettings,
        template_type: "custom",
        is_active: true,
        is_curated: false,
        generation_cadence: null,
        title_source: "user_edited",
        created_at: "2026-02-10T00:00:00Z",
        updated_at: "2026-02-10T00:00:00Z",
      };

      (trackerRepo.create as jest.Mock).mockResolvedValue(mockTracker);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          settings: validWatchSettings,
          cadence: "manual",
          template_type: "custom",
        }),
      } as any;

      const response = await POST(mockRequest);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);

      // Verify fallback to watchFor (first 100 chars)
      expect(trackerRepo.create).toHaveBeenCalledWith(
        mockSupabase,
        expect.objectContaining({
          title: validWatchSettings.watchFor,
          title_source: "user_edited",
        })
      );
    });
  });
});
