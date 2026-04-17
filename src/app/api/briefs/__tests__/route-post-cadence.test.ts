/**
 * Briefs API POST Tests - Cadence Integration
 *
 * Tests for POST /api/briefs with cadence-based slot assignment.
 * Verifies atomic brief creation + slot assignment for automated cadences.
 */

import { POST } from "../route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as trackerRepo from "@/lib/db/repositories/brief-config-repository";
import * as slotRepo from "@/lib/db/repositories/automation-slot-repository";
import * as tierLimits from "@/lib/tier/limits";
import { createAIGateway } from "@/lib/ai/gateway";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/brief-config-repository");
jest.mock("@/lib/db/repositories/automation-slot-repository");
jest.mock("@/lib/tier/limits");
jest.mock("@/lib/ai/gateway");
jest.mock("@/lib/services/content-validation-service", () => ({
  validateContent: jest.fn().mockReturnValue({ valid: true, violations: [] }),
}));
jest.mock("@/lib/db/repositories/profile-repository", () => ({
  getOrCreate: jest.fn().mockResolvedValue({ user_id: "user-123" }),
}));

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

describe("POST /api/briefs - Cadence Integration", () => {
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

    // Default: brief creation allowed
    (trackerRepo.canCreateBriefConfigCheck as jest.Mock).mockResolvedValue({
      allowed: true,
      currentCount: 1,
      maxAllowed: 5,
      tier: "pro",
    });

    // Default: AI gateway mock
    const mockGenerateTitle = jest
      .fn()
      .mockResolvedValue("EU AI Regulatory Announcements");
    (createAIGateway as jest.Mock).mockReturnValue({
      generateTitle: mockGenerateTitle,
      generateBrief: jest.fn(),
      generateAnalysis: jest.fn(),
      generateDevelopmentDetail: jest.fn(),
    });
  });

  describe("Daily cadence", () => {
    it("creates brief and assigns daily slot atomically", async () => {
      const mockBrief = {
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

      // Mock brief creation
      (trackerRepo.create as jest.Mock).mockResolvedValue(mockBrief);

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
        "daily",
      );
    });
  });

  describe("Weekly cadence", () => {
    it("creates brief and assigns weekly slot", async () => {
      const mockBrief = {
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

      // Mock brief creation
      (trackerRepo.create as jest.Mock).mockResolvedValue(mockBrief);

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
        "weekly",
      );
    });
  });

  describe("Manual cadence", () => {
    it("creates brief without slot assignment", async () => {
      const mockBrief = {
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

      // Mock brief creation
      (trackerRepo.create as jest.Mock).mockResolvedValue(mockBrief);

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
    it("returns brief with warning when slot assignment fails", async () => {
      const mockBrief = {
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

      // Mock brief creation succeeds
      (trackerRepo.create as jest.Mock).mockResolvedValue(mockBrief);

      // Mock slot assignment FAILS
      (slotRepo.assignSlot as jest.Mock).mockRejectedValue(
        new Error("Database constraint violation"),
      );

      // Mock update to set cadence to null (our fix)
      (trackerRepo.update as jest.Mock).mockResolvedValue({
        ...mockBrief,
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

      // Brief created successfully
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
        { generation_cadence: null },
      );
    });
  });

  describe("Slot limit exceeded", () => {
    it("returns 403 when daily slot limit exceeded", async () => {
      // Mock slot count at limit
      (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(1);
      (tierLimits.canAssignSlot as jest.Mock).mockReturnValue(false);
      (tierLimits.getRecommendedUpgradeTier as jest.Mock).mockReturnValue(
        "pro",
      );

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

      // Brief should NOT be created
      expect(trackerRepo.create).not.toHaveBeenCalled();
    });

    it("returns 403 when weekly slot limit exceeded", async () => {
      // Mock slot count at limit
      (slotRepo.countSlotsByType as jest.Mock).mockResolvedValue(4);
      (tierLimits.canAssignSlot as jest.Mock).mockReturnValue(false);
      (tierLimits.getRecommendedUpgradeTier as jest.Mock).mockReturnValue(
        "pro",
      );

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

      // Brief should NOT be created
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
      const mockBrief = {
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

      (trackerRepo.create as jest.Mock).mockResolvedValue(mockBrief);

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

      // Verify brief created with null generation_cadence (manual)
      expect(trackerRepo.create).toHaveBeenCalledWith(
        mockSupabase,
        expect.objectContaining({
          generation_cadence: null,
        }),
      );
    });
  });

  describe("AI title generation", () => {
    it("generates AI title from watchFor field via gateway", async () => {
      const mockBrief = {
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

      (trackerRepo.create as jest.Mock).mockResolvedValue(mockBrief);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          settings: validWatchSettings,
          cadence: "manual",
          template_type: "custom",
        }),
      } as any;

      await POST(mockRequest);

      // Verify gateway was created and generateTitle was called
      expect(createAIGateway).toHaveBeenCalled();
      const mockGateway = (createAIGateway as jest.Mock).mock.results[0].value;
      expect(mockGateway.generateTitle).toHaveBeenCalledWith({
        watchFor: validWatchSettings.watchFor,
        industry: validWatchSettings.industry,
        geographicFocus: validWatchSettings.geographicFocus,
      });

      // Verify brief created with AI-generated title
      expect(trackerRepo.create).toHaveBeenCalledWith(
        mockSupabase,
        expect.objectContaining({
          title: "EU AI Regulatory Announcements",
          title_source: "ai_generated",
        }),
      );
    });

    it("falls back to truncated watchFor if AI title generation fails", async () => {
      // Mock AI gateway with failing generateTitle
      const mockGenerateTitleFail = jest
        .fn()
        .mockRejectedValue(new Error("OpenAI API error"));
      (createAIGateway as jest.Mock).mockReturnValue({
        generateTitle: mockGenerateTitleFail,
        generateBrief: jest.fn(),
        generateAnalysis: jest.fn(),
        generateDevelopmentDetail: jest.fn(),
      });

      const mockBrief = {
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

      (trackerRepo.create as jest.Mock).mockResolvedValue(mockBrief);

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
          title: validWatchSettings.watchFor.substring(0, 100),
          title_source: "user_edited",
        }),
      );
    });
  });
});
