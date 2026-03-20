/**
 * Briefs API Route Tests
 *
 * Tests for GET /api/briefs and POST /api/briefs endpoints.
 */

import { GET } from "../route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as trackerRepo from "@/lib/db/repositories/brief-config-repository";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/brief-config-repository");
jest.mock("@/lib/ai/gateway", () => ({
  createAIGateway: jest.fn().mockReturnValue({
    generateTitle: jest.fn().mockResolvedValue("Generated Title"),
    generateBrief: jest.fn(),
    generateAnalysis: jest.fn(),
    generateDevelopmentDetail: jest.fn(),
  }),
}));
jest.mock("@/lib/services/content-validation-service", () => ({
  validateContent: jest.fn().mockReturnValue({ valid: true, violations: [] }),
}));
jest.mock("@/lib/db/repositories/profile-repository", () => ({
  getOrCreate: jest.fn().mockResolvedValue({ user_id: "user-123" }),
}));

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

describe("GET /api/briefs", () => {
  it("should return briefs with slots for authenticated user", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    // Mock Supabase client (only DB methods, no auth)
    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    // Mock getBriefConfigsWithSlots
    const mockBriefs = [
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

    (trackerRepo.getBriefConfigsWithSlots as jest.Mock).mockResolvedValue(
      mockBriefs,
    );
    (trackerRepo.canCreateBriefConfigCheck as jest.Mock).mockResolvedValue({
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
    // Mock Clerk auth returning null userId
    jest.mocked(auth).mockResolvedValue({ userId: null } as any);

    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
  });
});
