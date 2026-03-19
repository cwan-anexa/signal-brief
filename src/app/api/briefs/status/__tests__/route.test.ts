/**
 * Briefs Status API Route Tests
 *
 * Tests for GET /api/briefs/status endpoint.
 */

import { GET } from "../route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as schedulingUtils from "@/lib/scheduling/compute-next-scheduled-time";
import * as profileRepo from "@/lib/db/repositories/profile-repository";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/scheduling/compute-next-scheduled-time");
jest.mock("@/lib/db/repositories/profile-repository");

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

const mockComputeNextScheduledTime =
  schedulingUtils.computeNextScheduledTime as jest.MockedFunction<
    typeof schedulingUtils.computeNextScheduledTime
  >;

// Helper function to create mock Supabase client
function createMockSupabase(options: {
  profile?: any;
  userBriefs?: any[];
  subscriptions?: any[];
  followedBriefs?: any[];
  slots?: any[];
}) {
  const {
    profile,
    userBriefs = [],
    subscriptions = [],
    followedBriefs = [],
    slots = [],
  } = options;

  let briefsCallCount = 0;

  return {
    from: jest.fn().mockImplementation((table: string) => {
      if (table === "profiles") {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: profile,
                error: profile ? null : { message: "Profile not found" },
              }),
            }),
          }),
        };
      }

      if (table === "briefs") {
        briefsCallCount++;

        if (briefsCallCount === 1) {
          // First call: user briefs query
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  order: jest.fn().mockResolvedValue({
                    data: userBriefs,
                    error: null,
                  }),
                }),
              }),
            }),
          };
        } else {
          // Second call: followed briefs query (has .in() call)
          return {
            select: jest.fn().mockReturnValue({
              in: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  eq: jest.fn().mockReturnValue({
                    order: jest.fn().mockResolvedValue({
                      data: followedBriefs,
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          };
        }
      }

      if (table === "user_brief_subscriptions") {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({
              data: subscriptions,
              error: null,
            }),
            in: jest.fn().mockResolvedValue({
              data: subscriptions,
              error: null,
            }),
          }),
        };
      }

      if (table === "automation_slots") {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({
                data: slots,
                error: null,
              }),
            }),
          }),
        };
      }

      return {};
    }),
  } as any;
}

describe("GET /api/briefs/status", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock scheduling utility to return predictable values
    mockComputeNextScheduledTime.mockImplementation((cadence) => {
      if (cadence === "manual" || cadence === "curated") return null;
      if (cadence === "daily") return "2026-02-13T14:00:00.000Z";
      if (cadence === "weekly") return "2026-02-16T14:00:00.000Z";
      return null;
    });
  });

  it("should return 401 for unauthenticated request", async () => {
    // Mock Clerk auth returning null userId
    jest.mocked(auth).mockResolvedValue({ userId: null } as any);

    const mockSupabase = createMockSupabase({});
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Unauthorized");
  });

  it("should JIT create profile when not found", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    // Profile query returns null (not found)
    const mockSupabase = createMockSupabase({
      profile: null,
    });
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    // JIT creation returns a new free-tier profile
    jest.mocked(profileRepo.getOrCreate).mockResolvedValue({
      id: "profile-1",
      user_id: "user-123",
      subscription_tier: "free",
      flex_credits_remaining: 40,
      flex_credits_monthly_allowance: 0,
    } as any);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.subscription_tier).toBe("free");
    expect(profileRepo.getOrCreate).toHaveBeenCalledWith("user-123");
  });

  it("should handle 0 briefs correctly", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = createMockSupabase({
      profile: {
        subscription_tier: "free",
        flex_credits_remaining: 40,
        flex_credits_monthly_allowance: 0,
      },
      userBriefs: [],
      subscriptions: [],
      slots: [],
    });
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toMatchObject({
      user_briefs: [],
      followed_briefs: [],
      daily_slots_used: 0,
      weekly_slots_used: 0,
      tier_limits: {
        max_briefs: 1,
        daily_automation_slots: 0,
        weekly_automation_slots: 0,
        flex_credits: 40,
        flex_credits_allowance: 0,
      },
    });
  });

  it("should return complete brief status data with user briefs", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = createMockSupabase({
      profile: {
        subscription_tier: "pro",
        flex_credits_remaining: 1200,
        flex_credits_monthly_allowance: 1500,
      },
      userBriefs: [
        {
          id: "tracker-1",
          owner_user_id: "user-123",
          title: "Tech News",
          description: "Latest tech updates",
          settings: {
            watchFor: "Track AI developments",
            whyItMatters: "AI is transforming our industry",
            industry: "Technology",
            actionsFor: "CTO",
            geographicFocus: "US",
          },
          template_type: "daily_digest",
          is_active: true,
          is_curated: false,
          last_brief_delivery_id: "delivery-1",
          last_brief_delivery_generated_at: "2026-02-12T14:00:00Z",
          unread_signal_count: 5,
          last_digest_source_count: 12,
          created_at: "2026-02-01T00:00:00Z",
          updated_at: "2026-02-12T14:00:00Z",
        },
      ],
      subscriptions: [],
      slots: [{ brief_id: "tracker-1", slot_type: "daily" }],
    });
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.user_briefs).toHaveLength(1);
    expect(data.data.user_briefs[0]).toMatchObject({
      id: "tracker-1",
      title: "Tech News",
      cadence: "daily",
      next_scheduled_at: "2026-02-13T14:00:00.000Z",
      unread_signal_count: 5,
      last_digest_source_count: 12,
    });
    expect(data.data.followed_briefs).toEqual([]);
    expect(data.data.daily_slots_used).toBe(1);
    expect(data.data.weekly_slots_used).toBe(0);
    expect(data.data.tier_limits).toMatchObject({
      max_briefs: 25,
      daily_automation_slots: 5,
      weekly_automation_slots: 20,
      flex_credits: 1200,
      flex_credits_allowance: 1500,
    });
  });

  it("should include followed curated briefs when present", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = createMockSupabase({
      profile: {
        subscription_tier: "pro",
        flex_credits_remaining: 1200,
        flex_credits_monthly_allowance: 1500,
      },
      userBriefs: [],
      subscriptions: [{ brief_id: "curated-1" }],
      followedBriefs: [
        {
          id: "curated-1",
          owner_user_id: null,
          title: "AI Industry News",
          description: "Curated AI news",
          settings: {},
          template_type: "daily_digest",
          is_active: true,
          is_curated: true,
          last_brief_delivery_id: "delivery-c1",
          last_brief_delivery_generated_at: "2026-02-12T14:00:00Z",
          unread_signal_count: 3,
          last_digest_source_count: 8,
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-02-12T14:00:00Z",
        },
      ],
      slots: [],
    });
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.data.followed_briefs).toHaveLength(1);
    expect(data.data.followed_briefs[0]).toMatchObject({
      id: "curated-1",
      title: "AI Industry News",
      cadence: "curated",
      next_scheduled_at: null,
      is_followed: true,
    });
  });
});
