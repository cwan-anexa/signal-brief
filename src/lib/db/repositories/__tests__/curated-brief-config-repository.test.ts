/**
 * Curated Brief Config Repository Tests
 *
 * Tests for curated brief config database operations.
 */

import {
  getFeaturedBriefConfigs,
  getCuratedBriefConfigs,
  getCuratedBriefConfigWithDelivery,
  getTemplateCategories,
  cloneCuratedBriefConfig,
  getFollowerCounts,
} from "../curated-brief-config-repository";
import * as briefConfigRepo from "../brief-config-repository";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";

// Mock brief-config-repository with default mock implementation
jest.mock("../brief-config-repository", () => ({
  ...jest.requireActual("../brief-config-repository"),
  canCreateBriefConfigCheck: jest.fn(),
}));

// Mock Supabase client
const createMockSupabase = () => {
  const mockSupabase = {
    from: jest.fn(),
  } as unknown as SupabaseClient<Database>;

  return mockSupabase;
};

describe("getFeaturedBriefConfigs", () => {
  it("should return featured brief configs with latest briefs", async () => {
    const mockSupabase = createMockSupabase();

    const mockBriefConfigs = [
      {
        id: "tracker-1",
        title: "Featured Brief Config",
        is_curated: true,
        is_featured: true,
        template_category: "Technology",
        settings: {
          watchFor: "Track AI developments and breakthroughs",
          whyItMatters: "AI is transforming our industry",
          industry: "Technology",
          actionsFor: "CTO",
          geographicFocus: "US",
        },
        created_at: "2026-02-10T00:00:00Z",
      },
    ];

    const mockBriefs = [
      {
        id: "digest-1",
        brief_id: "tracker-1",
        status: "completed",
        content: {
          summary: "Test summary",
          signals: [{ id: "dev-1" }],
        },
        created_at: "2026-02-11T00:00:00Z",
      },
    ];

    (mockSupabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === "briefs") {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnThis(),
            order: jest.fn().mockResolvedValue({
              data: mockBriefConfigs,
              error: null,
            }),
          }),
        };
      }

      // brief_deliveries table
      return {
        select: jest.fn().mockReturnValue({
          in: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              order: jest.fn().mockResolvedValue({
                data: mockBriefs,
                error: null,
              }),
            }),
          }),
        }),
      };
    });

    const result = await getFeaturedBriefConfigs(mockSupabase);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("tracker-1");
    expect(result[0].latestDigest).toBeTruthy();
    expect(result[0].latestDigest?.id).toBe("digest-1");
  });

  it("should handle brief configs without briefs", async () => {
    const mockSupabase = createMockSupabase();

    const mockBriefConfigs = [
      {
        id: "tracker-1",
        title: "Featured Brief Config",
        is_curated: true,
        is_featured: true,
      },
    ];

    (mockSupabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === "briefs") {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnThis(),
            order: jest.fn().mockResolvedValue({
              data: mockBriefConfigs,
              error: null,
            }),
          }),
        };
      }

      return {
        select: jest.fn().mockReturnValue({
          in: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              order: jest.fn().mockResolvedValue({
                data: [],
                error: null,
              }),
            }),
          }),
        }),
      };
    });

    const result = await getFeaturedBriefConfigs(mockSupabase);

    expect(result).toHaveLength(1);
    expect(result[0].latestDigest).toBeNull();
  });
});

describe("getCuratedBriefConfigs", () => {
  it("should return all curated brief configs", async () => {
    const mockSupabase = createMockSupabase();

    const mockBriefConfigs = [
      {
        id: "tracker-1",
        title: "Curated Brief Config",
        is_curated: true,
        template_category: "Technology",
      },
    ];

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({
            data: mockBriefConfigs,
            error: null,
          }),
        }),
      }),
    });

    const result = await getCuratedBriefConfigs(mockSupabase);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("tracker-1");
  });

  it("should filter by category", async () => {
    const mockSupabase = createMockSupabase();

    const mockBriefConfigs = [
      {
        id: "tracker-1",
        title: "Tech Brief Config",
        is_curated: true,
        template_category: "Technology",
      },
    ];

    // Need to create a mockPromise that acts as both chainable and awaitable
    const mockPromise = Promise.resolve({
      data: mockBriefConfigs,
      error: null,
    });

    const mockQuery = Object.assign(mockPromise, {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
    });

    (mockSupabase.from as jest.Mock).mockReturnValue(mockQuery);

    const result = await getCuratedBriefConfigs(mockSupabase, {
      category: "Technology",
    });

    expect(result).toHaveLength(1);
    expect(result[0].template_category).toBe("Technology");
  });

  it("should filter by featured status", async () => {
    const mockSupabase = createMockSupabase();

    const mockBriefConfigs = [
      {
        id: "tracker-1",
        title: "Featured Brief Config",
        is_curated: true,
        is_featured: true,
      },
    ];

    const mockPromise = Promise.resolve({
      data: mockBriefConfigs,
      error: null,
    });

    const mockQuery = Object.assign(mockPromise, {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
    });

    (mockSupabase.from as jest.Mock).mockReturnValue(mockQuery);

    const result = await getCuratedBriefConfigs(mockSupabase, {
      featured: true,
    });

    expect(result).toHaveLength(1);
    expect(result[0].is_featured).toBe(true);
  });
});

describe("getCuratedBriefConfigWithDelivery", () => {
  it("should return brief config with latest brief", async () => {
    const mockSupabase = createMockSupabase();

    const mockBriefConfig = {
      id: "tracker-1",
      title: "Curated Brief Config",
      is_curated: true,
    };

    const mockBrief = {
      id: "digest-1",
      tracker_id: "tracker-1",
      status: "completed",
      content: {},
      created_at: "2026-02-11T00:00:00Z",
    };

    (mockSupabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === "briefs") {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({
              data: mockBriefConfig,
              error: null,
            }),
          }),
        };
      }

      return {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnThis(),
          order: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              maybeSingle: jest.fn().mockResolvedValue({
                data: mockBrief,
                error: null,
              }),
            }),
          }),
        }),
      };
    });

    const result = await getCuratedBriefConfigWithDelivery(
      mockSupabase,
      "tracker-1",
    );

    expect(result).toBeTruthy();
    expect(result?.id).toBe("tracker-1");
    expect(result?.latestDigest).toBeTruthy();
    expect(result?.latestDigest?.id).toBe("digest-1");
  });

  it("should return null if brief config not found", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: null,
          error: { code: "PGRST116" },
        }),
      }),
    });

    const result = await getCuratedBriefConfigWithDelivery(
      mockSupabase,
      "not-found",
    );

    expect(result).toBeNull();
  });
});

describe("getTemplateCategories", () => {
  it("should return unique categories", async () => {
    const mockSupabase = createMockSupabase();

    const mockData = [
      { template_category: "Technology" },
      { template_category: "Business" },
      { template_category: "Technology" }, // Duplicate
      { template_category: "Science" },
    ];

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          not: jest.fn().mockResolvedValue({
            data: mockData,
            error: null,
          }),
        }),
      }),
    });

    const result = await getTemplateCategories(mockSupabase);

    expect(result).toHaveLength(3);
    expect(result).toContain("Technology");
    expect(result).toContain("Business");
    expect(result).toContain("Science");
    expect(result).toEqual(["Business", "Science", "Technology"]); // Sorted
  });
});

describe("getFollowerCounts", () => {
  // Helper to create mock Supabase client for follower counts
  const createFollowerCountMockSupabase = (
    data: { brief_id: string }[] | null,
    error: unknown = null,
  ) => {
    return {
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          in: jest.fn().mockResolvedValue({ data, error }),
        }),
      }),
    } as unknown as SupabaseClient<Database>;
  };

  it("should return empty map for empty brief config IDs", async () => {
    const supabase = createFollowerCountMockSupabase([]);
    const result = await getFollowerCounts(supabase, []);
    expect(result.size).toBe(0);
    // Should not call the database
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("should return correct counts for multiple brief configs", async () => {
    const supabase = createFollowerCountMockSupabase([
      { brief_id: "tracker-1" },
      { brief_id: "tracker-1" },
      { brief_id: "tracker-1" },
      { brief_id: "tracker-2" },
      { brief_id: "tracker-2" },
    ]);

    const result = await getFollowerCounts(supabase, [
      "tracker-1",
      "tracker-2",
      "tracker-3",
    ]);

    expect(result.get("tracker-1")).toBe(3);
    expect(result.get("tracker-2")).toBe(2);
    expect(result.has("tracker-3")).toBe(false);
  });

  it("should return empty map when no subscriptions exist", async () => {
    const supabase = createFollowerCountMockSupabase([]);
    const result = await getFollowerCounts(supabase, ["tracker-1"]);
    expect(result.size).toBe(0);
  });

  it("should throw DatabaseError on query failure", async () => {
    const supabase = createFollowerCountMockSupabase(null, {
      message: "Connection failed",
      code: "CONN_ERR",
      details: "Database unavailable",
      hint: "Check connection",
    });

    await expect(getFollowerCounts(supabase, ["tracker-1"])).rejects.toThrow(
      "Failed to fetch follower counts: Connection failed",
    );
  });
});

describe("cloneCuratedBriefConfig", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should clone brief config successfully when under limit", async () => {
    const mockSupabase = createMockSupabase();

    const mockCuratedBriefConfig = {
      id: "curated-1",
      title: "Curated Brief Config",
      description: "Test brief config",
      template_type: "daily_digest",
      template_category: "Technology",
      template_outcome: "Track tech news",
      settings: {
        watchFor: "Track AI developments and breakthroughs",
        whyItMatters: "AI is transforming our industry",
        industry: "Technology",
        actionsFor: "CTO",
        geographicFocus: "US",
      },
      is_curated: true,
      generation_cadence: "daily",
    };

    const mockNewBriefConfig = {
      id: "new-tracker-1",
      owner_user_id: "user-123",
      title: "Curated Brief Config",
      is_curated: false,
    };

    (briefConfigRepo.canCreateBriefConfigCheck as jest.Mock).mockResolvedValue({
      allowed: true,
      currentCount: 1,
      maxAllowed: 5,
      tier: "starter",
    });

    (mockSupabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === "briefs") {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({
              data: mockCuratedBriefConfig,
              error: null,
            }),
          }),
          insert: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: mockNewBriefConfig,
                error: null,
              }),
            }),
          }),
        };
      }

      // user_brief_clones
      return {
        insert: jest.fn().mockResolvedValue({ error: null }),
      };
    });

    const result = await cloneCuratedBriefConfig(
      mockSupabase,
      "user-123",
      "curated-1",
    );

    expect(result.tracker).toBeTruthy();
    expect(result.tracker.id).toBe("new-tracker-1");
    expect(result.replacedTrackerId).toBeUndefined();
  });

  it("should clone with customization", async () => {
    const mockSupabase = createMockSupabase();

    const mockCuratedBriefConfig = {
      id: "curated-1",
      title: "Original Title",
      settings: {
        watchFor: "Track AI developments and breakthroughs",
        whyItMatters: "AI is transforming our industry",
        industry: "Technology",
        actionsFor: "CTO",
        geographicFocus: "US",
      },
      is_curated: true,
      template_type: "daily_digest",
    };

    const mockNewBriefConfig = {
      id: "new-tracker-1",
      title: "Custom Title",
      settings: {
        watchFor: "Track AI developments and breakthroughs",
        whyItMatters: "AI is transforming our industry",
        industry: "Technology",
        actionsFor: "CTO",
        geographicFocus: "US",
      },
    };

    (briefConfigRepo.canCreateBriefConfigCheck as jest.Mock).mockResolvedValue({
      allowed: true,
      currentCount: 1,
      maxAllowed: 5,
      tier: "starter",
    });

    (mockSupabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === "briefs") {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({
              data: mockCuratedBriefConfig,
              error: null,
            }),
          }),
          insert: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: mockNewBriefConfig,
                error: null,
              }),
            }),
          }),
        };
      }

      return {
        insert: jest.fn().mockResolvedValue({ error: null }),
      };
    });

    const result = await cloneCuratedBriefConfig(
      mockSupabase,
      "user-123",
      "curated-1",
      {
        title: "Custom Title",
      },
    );

    expect(result.tracker.title).toBe("Custom Title");
  });

  it("should enforce tier limits", async () => {
    const mockSupabase = createMockSupabase();

    const mockCuratedBriefConfig = {
      id: "curated-1",
      is_curated: true,
      title: "Curated",
      template_type: "daily_digest",
      settings: {},
    };

    // Mock canCreateBriefConfigCheck to return limit reached regardless of parameters
    (briefConfigRepo.canCreateBriefConfigCheck as jest.Mock).mockImplementation(
      async () => ({
        allowed: false,
        reason: "Tracker limit reached",
        currentCount: 1,
        maxAllowed: 1,
        tier: "free",
      }),
    );

    // Mock the Supabase query to fetch the curated brief config
    (mockSupabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === "briefs") {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({
              data: mockCuratedBriefConfig,
              error: null,
            }),
          }),
        };
      }

      // Should not reach insert since we're at limit
      return {
        insert: jest.fn(),
      };
    });

    // Expect DatabaseError to be thrown when at limit without replacement
    await expect(
      cloneCuratedBriefConfig(mockSupabase, "user-123", "curated-1"),
    ).rejects.toThrow("Tracker limit reached");
  });

  it("should replace brief config when at limit", async () => {
    const mockSupabase = createMockSupabase();

    const mockCuratedBriefConfig = {
      id: "curated-1",
      title: "Curated Brief Config",
      settings: {
        watchFor: "Track AI developments and breakthroughs",
        whyItMatters: "AI is transforming our industry",
        industry: "Technology",
        actionsFor: "CTO",
        geographicFocus: "US",
      },
      is_curated: true,
      template_type: "daily_digest",
    };

    const mockNewBriefConfig = {
      id: "new-tracker-1",
      owner_user_id: "user-123",
    };

    (briefConfigRepo.canCreateBriefConfigCheck as jest.Mock).mockResolvedValue({
      allowed: false,
      reason: "Tracker limit reached",
      currentCount: 1,
      maxAllowed: 1,
      tier: "free",
    });

    let callCount = 0;
    (mockSupabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === "briefs") {
        callCount++;
        // First call is select (get curated brief config)
        if (callCount === 1) {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnThis(),
              single: jest.fn().mockResolvedValue({
                data: mockCuratedBriefConfig,
                error: null,
              }),
            }),
          };
        }
        // Second call is delete
        if (callCount === 2) {
          const deletePromise = Promise.resolve({ error: null });
          const deleteChain = Object.assign(deletePromise, {
            eq: jest.fn().mockReturnThis(),
          });
          return {
            delete: jest.fn().mockReturnValue(deleteChain),
          };
        }
        // Third call is insert
        return {
          insert: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: mockNewBriefConfig,
                error: null,
              }),
            }),
          }),
        };
      }

      return {
        insert: jest.fn().mockResolvedValue({ error: null }),
      };
    });

    const result = await cloneCuratedBriefConfig(
      mockSupabase,
      "user-123",
      "curated-1",
      {
        replaceTrackerId: "old-tracker-1",
      },
    );

    expect(result.tracker).toBeTruthy();
    expect(result.replacedTrackerId).toBe("old-tracker-1");
  });

  it("should record clone in audit table", async () => {
    const mockSupabase = createMockSupabase();

    const mockCuratedBriefConfig = {
      id: "curated-1",
      title: "Curated Brief Config",
      settings: {
        watchFor: "Track AI developments and breakthroughs",
        whyItMatters: "AI is transforming our industry",
        industry: "Technology",
        actionsFor: "CTO",
        geographicFocus: "US",
      },
      is_curated: true,
      template_type: "daily_digest",
    };

    const mockNewBriefConfig = {
      id: "new-tracker-1",
      owner_user_id: "user-123",
    };

    (briefConfigRepo.canCreateBriefConfigCheck as jest.Mock).mockResolvedValue({
      allowed: true,
      currentCount: 0,
      maxAllowed: 5,
      tier: "starter",
    });

    const insertMock = jest.fn().mockResolvedValue({ error: null });

    (mockSupabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === "briefs") {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({
              data: mockCuratedBriefConfig,
              error: null,
            }),
          }),
          insert: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: mockNewBriefConfig,
                error: null,
              }),
            }),
          }),
        };
      }

      // user_brief_clones
      return {
        insert: insertMock,
      };
    });

    await cloneCuratedBriefConfig(mockSupabase, "user-123", "curated-1");

    expect(insertMock).toHaveBeenCalledWith({
      user_id: "user-123",
      user_brief_id: "new-tracker-1",
      cloned_from_curated_brief_id: "curated-1",
    });
  });
});
