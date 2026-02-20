/**
 * Trackers Status API Route Tests
 *
 * Tests for GET /api/trackers/status endpoint.
 */

import { GET } from "../route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as schedulingUtils from "@/lib/scheduling/compute-next-scheduled-time";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/scheduling/compute-next-scheduled-time");

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

const mockComputeNextScheduledTime = schedulingUtils.computeNextScheduledTime as jest.MockedFunction<
  typeof schedulingUtils.computeNextScheduledTime
>;

// Helper function to create mock Supabase client
function createMockSupabase(options: {
  profile?: any;
  userTrackers?: any[];
  subscriptions?: any[];
  followedTrackers?: any[];
  slots?: any[];
  todayDigests?: any[];
}) {
  const {
    profile,
    userTrackers = [],
    subscriptions = [],
    followedTrackers = [],
    slots = [],
    todayDigests = [],
  } = options;

  let trackersCallCount = 0;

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

      if (table === "trackers") {
        trackersCallCount++;

        if (trackersCallCount === 1) {
          // First call: user trackers query
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  order: jest.fn().mockResolvedValue({
                    data: userTrackers,
                    error: null,
                  }),
                }),
              }),
            }),
          };
        } else {
          // Second call: followed trackers query (has .in() call)
          return {
            select: jest.fn().mockReturnValue({
              in: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  eq: jest.fn().mockReturnValue({
                    order: jest.fn().mockResolvedValue({
                      data: followedTrackers,
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          };
        }
      }

      if (table === "user_tracker_subscriptions") {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({
              data: subscriptions,
              error: null,
            }),
          }),
        };
      }

      if (table === "digests") {
        // Batch digest status query: .select().in().eq()
        return {
          select: jest.fn().mockReturnValue({
            in: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({
                data: todayDigests,
                error: null,
              }),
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

describe("GET /api/trackers/status", () => {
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

  it("should return 404 when profile not found", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = createMockSupabase({
      profile: null,
    });
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Profile not found");
  });

  it("should handle 0 trackers correctly", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = createMockSupabase({
      profile: {
        subscription_tier: "free",
        flex_credits_remaining: 40,
        flex_credits_monthly_allowance: 0,
      },
      userTrackers: [],
      subscriptions: [],
      slots: [],
    });
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toMatchObject({
      user_trackers: [],
      followed_trackers: [],
      daily_slots_used: 0,
      weekly_slots_used: 0,
      tier_limits: {
        max_trackers: 1,
        daily_automation_slots: 0,
        weekly_automation_slots: 0,
        flex_credits: 40,
        flex_credits_allowance: 0,
      },
    });
  });

  it("should return complete tracker status data with user trackers", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = createMockSupabase({
      profile: {
        subscription_tier: "pro",
        flex_credits_remaining: 1200,
        flex_credits_monthly_allowance: 1500,
      },
      userTrackers: [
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
          last_digest_id: "digest-1",
          last_digest_generated_at: "2026-02-12T14:00:00Z",
          unread_development_count: 5,
          last_digest_source_count: 12,
          created_at: "2026-02-01T00:00:00Z",
          updated_at: "2026-02-12T14:00:00Z",
        },
      ],
      subscriptions: [],
      slots: [{ tracker_id: "tracker-1", slot_type: "daily" }],
    });
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.user_trackers).toHaveLength(1);
    expect(data.data.user_trackers[0]).toMatchObject({
      id: "tracker-1",
      title: "Tech News",
      cadence: "daily",
      next_scheduled_at: "2026-02-13T14:00:00.000Z",
      unread_development_count: 5,
      last_digest_source_count: 12,
    });
    expect(data.data.followed_trackers).toEqual([]);
    expect(data.data.daily_slots_used).toBe(1);
    expect(data.data.weekly_slots_used).toBe(0);
    expect(data.data.tier_limits).toMatchObject({
      max_trackers: 25,
      daily_automation_slots: 5,
      weekly_automation_slots: 20,
      flex_credits: 1200,
      flex_credits_allowance: 1500,
    });
  });

  it("should compute next_scheduled_at correctly for different cadences", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = createMockSupabase({
      profile: {
        subscription_tier: "pro",
        flex_credits_remaining: 1200,
        flex_credits_monthly_allowance: 1500,
      },
      userTrackers: [
        {
          id: "tracker-1",
          owner_user_id: "user-123",
          title: "Daily Tracker",
          description: null,
          settings: {},
          template_type: "daily_digest",
          is_active: true,
          is_curated: false,
          last_digest_id: null,
          last_digest_generated_at: null,
          unread_development_count: 0,
          last_digest_source_count: 0,
          created_at: "2026-02-01T00:00:00Z",
          updated_at: "2026-02-01T00:00:00Z",
        },
        {
          id: "tracker-2",
          owner_user_id: "user-123",
          title: "Weekly Tracker",
          description: null,
          settings: {},
          template_type: "daily_digest",
          is_active: true,
          is_curated: false,
          last_digest_id: null,
          last_digest_generated_at: null,
          unread_development_count: 0,
          last_digest_source_count: 0,
          created_at: "2026-02-01T00:00:00Z",
          updated_at: "2026-02-01T00:00:00Z",
        },
        {
          id: "tracker-3",
          owner_user_id: "user-123",
          title: "Manual Tracker",
          description: null,
          settings: {},
          template_type: "daily_digest",
          is_active: true,
          is_curated: false,
          last_digest_id: null,
          last_digest_generated_at: null,
          unread_development_count: 0,
          last_digest_source_count: 0,
          created_at: "2026-02-01T00:00:00Z",
          updated_at: "2026-02-01T00:00:00Z",
        },
      ],
      subscriptions: [],
      slots: [
        { tracker_id: "tracker-1", slot_type: "daily" },
        { tracker_id: "tracker-2", slot_type: "weekly" },
        // tracker-3 has no slot (manual)
      ],
    });
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.data.user_trackers).toHaveLength(3);

    // Daily tracker
    expect(data.data.user_trackers[0]).toMatchObject({
      id: "tracker-1",
      cadence: "daily",
      next_scheduled_at: "2026-02-13T14:00:00.000Z",
    });

    // Weekly tracker
    expect(data.data.user_trackers[1]).toMatchObject({
      id: "tracker-2",
      cadence: "weekly",
      next_scheduled_at: "2026-02-16T14:00:00.000Z",
    });

    // Manual tracker
    expect(data.data.user_trackers[2]).toMatchObject({
      id: "tracker-3",
      cadence: "manual",
      next_scheduled_at: null,
    });
  });

  // --- T1: digestStatus batch query ---

  it("should return digestStatus processing for tracker with in-flight digest", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    // Build a mock supabase that handles the new digests table query
    const mockSupabase = {
      from: jest.fn().mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                single: jest.fn().mockResolvedValue({
                  data: { subscription_tier: "pro", flex_credits_remaining: 100, flex_credits_monthly_allowance: 1500 },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === "trackers") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  order: jest.fn().mockResolvedValue({
                    data: [
                      {
                        id: "tracker-inf",
                        owner_user_id: "user-123",
                        title: "Inflight Tracker",
                        description: null,
                        settings: {},
                        template_type: "daily_digest",
                        is_active: true,
                        is_curated: false,
                        last_digest_id: null,
                        last_digest_generated_at: null,
                        unread_development_count: 0,
                        last_digest_source_count: 0,
                        created_at: "2026-02-01T00:00:00Z",
                        updated_at: "2026-02-01T00:00:00Z",
                      },
                    ],
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        if (table === "user_tracker_subscriptions") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({ data: [], error: null }),
            }),
          };
        }
        if (table === "digests") {
          return {
            select: jest.fn().mockReturnValue({
              in: jest.fn().mockReturnValue({
                eq: jest.fn().mockResolvedValue({
                  data: [{ tracker_id: "tracker-inf", status: "processing" }],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === "automation_slots") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockResolvedValue({ data: [], error: null }),
              }),
            }),
          };
        }
        return {};
      }),
    } as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.data.user_trackers[0]).toMatchObject({
      id: "tracker-inf",
      digestStatus: "processing",
    });
  });

  it("should return digestStatus completed for tracker with completed digest", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {
      from: jest.fn().mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                single: jest.fn().mockResolvedValue({
                  data: { subscription_tier: "pro", flex_credits_remaining: 100, flex_credits_monthly_allowance: 1500 },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === "trackers") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  order: jest.fn().mockResolvedValue({
                    data: [
                      {
                        id: "tracker-done",
                        owner_user_id: "user-123",
                        title: "Done Tracker",
                        description: null,
                        settings: {},
                        template_type: "daily_digest",
                        is_active: true,
                        is_curated: false,
                        last_digest_id: "digest-done",
                        last_digest_generated_at: "2026-02-19T07:00:00Z",
                        unread_development_count: 3,
                        last_digest_source_count: 8,
                        created_at: "2026-02-01T00:00:00Z",
                        updated_at: "2026-02-19T07:00:00Z",
                      },
                    ],
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        if (table === "user_tracker_subscriptions") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({ data: [], error: null }),
            }),
          };
        }
        if (table === "digests") {
          return {
            select: jest.fn().mockReturnValue({
              in: jest.fn().mockReturnValue({
                eq: jest.fn().mockResolvedValue({
                  data: [{ tracker_id: "tracker-done", status: "completed" }],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === "automation_slots") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockResolvedValue({ data: [], error: null }),
              }),
            }),
          };
        }
        return {};
      }),
    } as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.data.user_trackers[0]).toMatchObject({
      id: "tracker-done",
      digestStatus: "completed",
    });
  });

  it("should return digestStatus null for tracker with no digest row today", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {
      from: jest.fn().mockImplementation((table: string) => {
        if (table === "profiles") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                single: jest.fn().mockResolvedValue({
                  data: { subscription_tier: "free", flex_credits_remaining: 40, flex_credits_monthly_allowance: 0 },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === "trackers") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  order: jest.fn().mockResolvedValue({
                    data: [
                      {
                        id: "tracker-fresh",
                        owner_user_id: "user-123",
                        title: "Fresh Tracker",
                        description: null,
                        settings: {},
                        template_type: "daily_digest",
                        is_active: true,
                        is_curated: false,
                        last_digest_id: null,
                        last_digest_generated_at: null,
                        unread_development_count: 0,
                        last_digest_source_count: 0,
                        created_at: "2026-02-01T00:00:00Z",
                        updated_at: "2026-02-01T00:00:00Z",
                      },
                    ],
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        if (table === "user_tracker_subscriptions") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({ data: [], error: null }),
            }),
          };
        }
        if (table === "digests") {
          // No digest row for this tracker today
          return {
            select: jest.fn().mockReturnValue({
              in: jest.fn().mockReturnValue({
                eq: jest.fn().mockResolvedValue({
                  data: [],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === "automation_slots") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockResolvedValue({ data: [], error: null }),
              }),
            }),
          };
        }
        return {};
      }),
    } as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.data.user_trackers[0]).toMatchObject({
      id: "tracker-fresh",
      digestStatus: null,
    });
  });

  it("should include followed curated trackers when present", async () => {
    // Mock Clerk auth
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = createMockSupabase({
      profile: {
        subscription_tier: "pro",
        flex_credits_remaining: 1200,
        flex_credits_monthly_allowance: 1500,
      },
      userTrackers: [],
      subscriptions: [{ tracker_id: "curated-1" }],
      followedTrackers: [
        {
          id: "curated-1",
          owner_user_id: null,
          title: "AI Industry News",
          description: "Curated AI news",
          settings: {},
          template_type: "daily_digest",
          is_active: true,
          is_curated: true,
          last_digest_id: "digest-c1",
          last_digest_generated_at: "2026-02-12T14:00:00Z",
          unread_development_count: 3,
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
    expect(data.data.followed_trackers).toHaveLength(1);
    expect(data.data.followed_trackers[0]).toMatchObject({
      id: "curated-1",
      title: "AI Industry News",
      cadence: "curated",
      next_scheduled_at: null,
      is_followed: true,
    });
  });
});
