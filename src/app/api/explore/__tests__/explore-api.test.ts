/**
 * Explore API Tests
 *
 * Tests for curated tracker browse and clone endpoints.
 */

import { GET as getFeatured } from "../featured/route";
import { GET as getTemplates } from "../templates/route";
import { GET as getTrackerDetail } from "../[id]/route";
import { POST as cloneTracker } from "../[id]/clone/route";
import { POST as askQuestion } from "../[id]/ask/route";
import { POST as followTracker, DELETE as unfollowTracker } from "../[id]/follow/route";
import { GET as getFollowed } from "../followed/route";
import { createServerClient } from "@/lib/supabase/server";
import * as curatedRepo from "@/lib/db/repositories/curated-tracker-repository";
import * as creditRepo from "@/lib/db/repositories/credit-repository";
import * as subscriptionRepo from "@/lib/db/repositories/user-tracker-subscription-repository";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/curated-tracker-repository");
jest.mock("@/lib/db/repositories/credit-repository");
jest.mock("@/lib/db/repositories/user-tracker-subscription-repository", () => {
  const actual = jest.requireActual("@/lib/db/repositories/user-tracker-subscription-repository");
  return {
    ...actual,
    subscribe: jest.fn(),
    unsubscribe: jest.fn(),
    findSubscribedTrackerIds: jest.fn(),
    isSubscribed: jest.fn(),
  };
});
jest.mock("@/lib/ai/client", () => ({
  openai: {
    chat: {
      completions: {
        create: jest.fn().mockResolvedValue({
          choices: [
            {
              message: {
                content: "This is a test answer",
              },
            },
          ],
        }),
      },
    },
  },
}));

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

describe("GET /api/explore/featured", () => {
  it("should return featured trackers with digests", async () => {
    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockFeatured = [
      {
        id: "tracker-1",
        title: "Featured Tracker",
        is_featured: true,
        latestDigest: {
          id: "digest-1",
          created_at: "2026-02-11T00:00:00Z",
          content: {
            summary: "Test summary",
            developments: [{ id: "dev-1" }],
          },
        },
      },
    ];

    (curatedRepo.getFeaturedTrackers as jest.Mock).mockResolvedValue(
      mockFeatured
    );

    const response = await getFeatured();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.featured).toHaveLength(1);
    expect(data.data.featured[0].tracker.title).toBe("Featured Tracker");
    expect(data.data.featured[0].latestDigest).toBeTruthy();
  });

  it("should handle no featured trackers", async () => {
    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (curatedRepo.getFeaturedTrackers as jest.Mock).mockResolvedValue([]);

    const response = await getFeatured();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.featured).toHaveLength(0);
  });
});

describe("GET /api/explore/templates", () => {
  it("should return all templates with categories", async () => {
    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockCategories = ["Technology", "Business"];
    const mockTrackers = [
      {
        id: "tracker-1",
        title: "Tech Tracker",
        template_category: "Technology",
      },
    ];

    (curatedRepo.getTemplateCategories as jest.Mock).mockResolvedValue(
      mockCategories
    );
    (curatedRepo.getCuratedTrackers as jest.Mock).mockResolvedValue(
      mockTrackers
    );

    const mockRequest = {
      nextUrl: {
        searchParams: new URLSearchParams(),
      },
    } as any;

    const response = await getTemplates(mockRequest);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.categories).toEqual(mockCategories);
    expect(data.data.trackers).toEqual(mockTrackers);
  });

  it("should filter by category", async () => {
    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (curatedRepo.getTemplateCategories as jest.Mock).mockResolvedValue([
      "Technology",
    ]);
    (curatedRepo.getCuratedTrackers as jest.Mock).mockResolvedValue([]);

    const mockRequest = {
      nextUrl: {
        searchParams: new URLSearchParams({ category: "Technology" }),
      },
    } as any;

    await getTemplates(mockRequest);

    expect(curatedRepo.getCuratedTrackers).toHaveBeenCalledWith(
      mockSupabase,
      expect.objectContaining({
        category: "Technology",
      })
    );
  });

  it("should filter by featured status", async () => {
    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (curatedRepo.getTemplateCategories as jest.Mock).mockResolvedValue([]);
    (curatedRepo.getCuratedTrackers as jest.Mock).mockResolvedValue([]);

    const mockRequest = {
      nextUrl: {
        searchParams: new URLSearchParams({ featured: "true" }),
      },
    } as any;

    await getTemplates(mockRequest);

    expect(curatedRepo.getCuratedTrackers).toHaveBeenCalledWith(
      mockSupabase,
      expect.objectContaining({
        featured: true,
      })
    );
  });
});

describe("GET /api/explore/[id]", () => {
  it("should return tracker details with digest", async () => {
    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockResult = {
      id: "tracker-1",
      title: "Test Tracker",
      settings: {
        watchFor: "Test topic",
        whyItMatters: "Test reason",
      },
      latestDigest: {
        id: "digest-1",
        content: {},
      },
    };

    (curatedRepo.getCuratedTrackerWithDigest as jest.Mock).mockResolvedValue(
      mockResult
    );

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await getTrackerDetail(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.tracker.title).toBe("Test Tracker");
    expect(data.data.latestDigest).toBeTruthy();
  });

  it("should return 404 for non-existent tracker", async () => {
    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (curatedRepo.getCuratedTrackerWithDigest as jest.Mock).mockResolvedValue(
      null
    );

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "not-found" }),
    };

    const response = await getTrackerDetail(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
  });

  it("should handle enriched tracker settings in digest response", async () => {
    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockResult = {
      id: "tracker-1",
      title: "Enriched Tracker",
      description: "Old description",
      is_curated: true,
      settings: {
        watchFor: "Quantum computing breakthroughs",
        whyItMatters: "Critical for competitive advantage",
        industry: "Technology",
        geographicFocus: "United States",
      },
      latestDigest: {
        id: "digest-1",
        tracker_id: "tracker-1",
        run_date: "2026-02-13",
        status: "completed",
        content: {
          developments: [
            {
              id: "dev-1",
              title: "Quantum Computing Advance",
              bullets: ["Point 1", "Point 2"],
              fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
              whyItMatters: ["Why 1", "Why 2", "Why 3"],
              sources: [
                {
                  url: "https://example.com/article1",
                  title: "Article 1",
                  publisher: "Publisher 1",
                },
              ],
              sourceCount: 1,
            },
          ],
          generatedAt: "2026-02-13T10:00:00Z",
        },
        sources: null,
        email_sent_at: null,
        token_usage: 100,
        created_at: "2026-02-13T10:00:00Z",
        updated_at: "2026-02-13T10:00:00Z",
      },
    };

    (curatedRepo.getCuratedTrackerWithDigest as jest.Mock).mockResolvedValue(
      mockResult
    );

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await getTrackerDetail(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.tracker.title).toBe("Enriched Tracker");
    expect(data.data.digestResponse).toBeTruthy();

    // Verify enriched settings are properly extracted
    expect(data.data.digestResponse.trackerDescription).toBe(
      "Quantum computing breakthroughs"
    );
    expect(data.data.digestResponse.topics).toEqual([
      "Quantum computing breakthroughs",
    ]);
    expect(data.data.digestResponse.locale.country).toBe("US");
  });
});

describe("POST /api/explore/[id]/clone", () => {
  it("should clone tracker successfully under limit", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockClonedTracker = {
      id: "new-tracker-1",
      owner_user_id: "user-123",
      title: "Cloned Tracker",
    };

    (curatedRepo.cloneCuratedTracker as jest.Mock).mockResolvedValue({
      tracker: mockClonedTracker,
    });

    const mockRequest = {
      json: jest.fn().mockResolvedValue({
        title: "Cloned Tracker",
      }),
    } as any;

    const mockContext = {
      params: Promise.resolve({ id: "curated-1" }),
    };

    const response = await cloneTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.tracker.id).toBe("new-tracker-1");
  });

  it("should return 401 for unauthenticated user", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: null },
          error: { message: "Not authenticated" },
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockRequest = {
      json: jest.fn().mockResolvedValue({}),
    } as any;

    const mockContext = {
      params: Promise.resolve({ id: "curated-1" }),
    };

    const response = await cloneTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
  });

  it("should return 403 when tracker limit exceeded", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { subscription_tier: "free" },
              error: null,
            }),
          }),
        }),
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const { DatabaseError } = await import(
      "@/lib/db/repositories/tracker-repository"
    );

    (curatedRepo.cloneCuratedTracker as jest.Mock).mockRejectedValue(
      new DatabaseError("Tracker limit reached")
    );

    const mockRequest = {
      json: jest.fn().mockResolvedValue({}),
    } as any;

    const mockContext = {
      params: Promise.resolve({ id: "curated-1" }),
    };

    const response = await cloneTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data.success).toBe(false);
    expect(data.code).toBe("TRACKER_LIMIT_EXCEEDED");
  });
});

describe("POST /api/explore/[id]/ask", () => {
  it("should answer question with sufficient credits", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockTracker = {
      id: "tracker-1",
      title: "Test Tracker",
      latestDigest: {
        id: "digest-1",
        content: {
          summary: "Test summary",
          developments: [
            {
              title: "Test Development",
              summary: ["Test"],
            },
          ],
        },
        sources: [
          {
            url: "https://example.com",
            title: "Source",
            content: "Test content",
          },
        ],
      },
    };

    (curatedRepo.getCuratedTrackerWithDigest as jest.Mock).mockResolvedValue(
      mockTracker
    );

    (creditRepo.deductCredits as jest.Mock).mockResolvedValue({
      success: true,
      new_balance: 99,
      transaction_id: "tx-123",
    });

    const mockRequest = {
      json: jest.fn().mockResolvedValue({
        question: "What happened?",
      }),
    } as any;

    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await askQuestion(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.answer).toBeTruthy();
    expect(data.data.creditsRemaining).toBe(99);
  });

  it("should return 403 with insufficient credits", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockTracker = {
      id: "tracker-1",
      title: "Test Tracker",
      latestDigest: {
        id: "digest-1",
        content: {},
      },
    };

    (curatedRepo.getCuratedTrackerWithDigest as jest.Mock).mockResolvedValue(
      mockTracker
    );

    (creditRepo.deductCredits as jest.Mock).mockResolvedValue({
      success: false,
      new_balance: 0,
      transaction_id: null,
      error: "Insufficient credits",
    });

    const mockRequest = {
      json: jest.fn().mockResolvedValue({
        question: "What happened?",
      }),
    } as any;

    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await askQuestion(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data.success).toBe(false);
    expect(data.code).toBe("INSUFFICIENT_CREDITS");
  });

  it("should return 404 for tracker without digest", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockTracker = {
      id: "tracker-1",
      title: "Test Tracker",
      latestDigest: null,
    };

    (curatedRepo.getCuratedTrackerWithDigest as jest.Mock).mockResolvedValue(
      mockTracker
    );

    const mockRequest = {
      json: jest.fn().mockResolvedValue({
        question: "What happened?",
      }),
    } as any;

    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await askQuestion(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
  });

  it("should return 401 for unauthenticated user", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: null },
          error: { message: "Not authenticated" },
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockRequest = {
      json: jest.fn().mockResolvedValue({
        question: "What happened?",
      }),
    } as any;

    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await askQuestion(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
  });

  it("should return 400 for invalid question", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockRequest = {
      json: jest.fn().mockResolvedValue({
        question: "",
      }),
    } as any;

    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await askQuestion(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
  });
});

describe("POST /api/explore/[id]/follow", () => {
  it("should successfully follow a curated tracker", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: "tracker-1", is_curated: true },
              error: null,
            }),
          }),
        }),
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockSubscription = {
      id: "sub-1",
      user_id: "user-123",
      tracker_id: "tracker-1",
      created_at: "2026-02-11T00:00:00Z",
    };

    (subscriptionRepo.subscribe as jest.Mock).mockResolvedValue(mockSubscription);

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await followTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.message).toBe("Successfully followed tracker");
    expect(subscriptionRepo.subscribe).toHaveBeenCalledWith("user-123", "tracker-1");
  });

  it("should return 401 when not authenticated", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: null },
          error: { message: "Not authenticated" },
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await followTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Unauthorized");
  });

  it("should return 404 when tracker doesn't exist", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: "PGRST116" },
            }),
          }),
        }),
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "not-found" }),
    };

    const response = await followTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Curated tracker not found");
  });

  it("should return 404 when tracker is not curated", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: "tracker-1", is_curated: false },
              error: null,
            }),
          }),
        }),
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await followTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Tracker is not a curated tracker");
  });

  it("should return 500 when tracker query fails with unexpected error", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: "tracker-1", is_curated: true },
              error: { code: "OTHER_ERROR", message: "Database error" },
            }),
          }),
        }),
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await followTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Internal server error");
  });

  it("should be idempotent (following twice doesn't error)", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: "tracker-1", is_curated: true },
              error: null,
            }),
          }),
        }),
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockSubscription = {
      id: "sub-1",
      user_id: "user-123",
      tracker_id: "tracker-1",
      created_at: "2026-02-11T00:00:00Z",
    };

    // Subscribe function is idempotent - returns existing subscription on second call
    (subscriptionRepo.subscribe as jest.Mock).mockResolvedValue(mockSubscription);

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    // First call
    const response1 = await followTracker(mockRequest, mockContext);
    const data1 = await response1.json();

    expect(response1.status).toBe(200);
    expect(data1.success).toBe(true);

    // Second call - should also succeed
    const response2 = await followTracker(mockRequest, mockContext);
    const data2 = await response2.json();

    expect(response2.status).toBe(200);
    expect(data2.success).toBe(true);
  });

  it("should return 500 on database error", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: "tracker-1", is_curated: true },
              error: null,
            }),
          }),
        }),
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (subscriptionRepo.subscribe as jest.Mock).mockRejectedValue(
      new subscriptionRepo.DatabaseError("Database connection failed")
    );

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await followTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Database connection failed");
  });

  it("should return 500 on unexpected error", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: "tracker-1", is_curated: true },
              error: null,
            }),
          }),
        }),
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (subscriptionRepo.subscribe as jest.Mock).mockRejectedValue(
      new Error("Unexpected error")
    );

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await followTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Internal server error");
  });
});

describe("DELETE /api/explore/[id]/follow", () => {
  it("should successfully unfollow a curated tracker", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (subscriptionRepo.unsubscribe as jest.Mock).mockResolvedValue(true);

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await unfollowTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.message).toBe("Successfully unfollowed tracker");
    expect(subscriptionRepo.unsubscribe).toHaveBeenCalledWith("user-123", "tracker-1");
  });

  it("should return 401 when not authenticated", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: null },
          error: { message: "Not authenticated" },
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await unfollowTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Unauthorized");
  });

  it("should be idempotent (unfollowing when not following succeeds)", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    // First call returns true (subscription was deleted)
    // Second call returns false (no subscription to delete)
    (subscriptionRepo.unsubscribe as jest.Mock)
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    // First call - actually unfollows
    const response1 = await unfollowTracker(mockRequest, mockContext);
    const data1 = await response1.json();

    expect(response1.status).toBe(200);
    expect(data1.success).toBe(true);

    // Second call - no subscription to unfollow, but still succeeds
    const response2 = await unfollowTracker(mockRequest, mockContext);
    const data2 = await response2.json();

    expect(response2.status).toBe(200);
    expect(data2.success).toBe(true);
  });

  it("should return 500 on database error", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (subscriptionRepo.unsubscribe as jest.Mock).mockRejectedValue(
      new subscriptionRepo.DatabaseError("Database connection failed")
    );

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await unfollowTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Database connection failed");
  });

  it("should return 500 on unexpected error", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (subscriptionRepo.unsubscribe as jest.Mock).mockRejectedValue(
      new Error("Unexpected error")
    );

    const mockRequest = {} as any;
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await unfollowTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Internal server error");
  });
});
describe("GET /api/explore/followed", () => {
  it("should return followed trackers with digests for authenticated user", async () => {
    const mockUser = { id: "user-123" };

    // Mock getFollowerCounts
    (curatedRepo.getFollowerCounts as jest.Mock).mockResolvedValue(
      new Map([["tracker-1", 42]])
    );

    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: mockUser },
          error: null,
        }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          in: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              order: jest.fn().mockResolvedValue({
                data: [
                  {
                    id: "tracker-1",
                    title: "Followed Tracker 1",
                    description: "Description 1",
                    template_type: "industry",
                    template_category: "Technology",
                    template_outcome: "Track tech news",
                    settings: {
          watchFor: "Track AI and ML developments",
          whyItMatters: "AI is transforming our industry",
          industry: "Technology",
          actionsFor: "CTO",
          geographicFocus: "US",
        },
                    created_at: "2026-01-01T00:00:00Z",
                    is_curated: true,
                  },
                  {
                    id: "tracker-2",
                    title: "Followed Tracker 2",
                    description: "Description 2",
                    template_type: "topic",
                    template_category: "Business",
                    template_outcome: "Track business news",
                    settings: {
          watchFor: "Track Finance developments",
          whyItMatters: "Finance is transforming our industry",
          industry: "Finance",
          actionsFor: "CFO",
          geographicFocus: "US",
        },
                    created_at: "2026-01-02T00:00:00Z",
                    is_curated: true,
                  },
                ],
                error: null,
              }),
            }),
          }),
        }),
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (subscriptionRepo.findSubscribedTrackerIds as jest.Mock).mockResolvedValue([
      "tracker-1",
      "tracker-2",
    ]);

    // Mock digest query
    mockSupabase.from = jest.fn().mockImplementation((table: string) => {
      if (table === "digests") {
        return {
          select: jest.fn().mockReturnValue({
            in: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                order: jest.fn().mockResolvedValue({
                  data: [
                    {
                      id: "digest-1",
                      tracker_id: "tracker-1",
                      run_date: "2026-02-11",
                      status: "completed",
                      created_at: "2026-02-11T00:00:00Z",
                      updated_at: "2026-02-11T00:00:00Z",
                      email_sent_at: null,
                      sources: null,
                      token_usage: 100,
                      content: {
                        summary: "Test summary 1",
                        developments: [
                          {
                            id: "dev-1",
                            title: "Development 1",
                            bullets: ["Point 1", "Point 2"],
                            fullSummary: ["Summary 1", "Summary 2", "Summary 3"],
                            whyItMatters: ["Why 1", "Why 2", "Why 3"],
                            sources: [
                              {
                                url: "https://example.com/1",
                                title: "Source 1",
                                publisher: "Publisher 1",
                              },
                            ],
                            sourceCount: 1,
                          },
                          {
                            id: "dev-2",
                            title: "Development 2",
                            bullets: ["Point A", "Point B"],
                            fullSummary: ["Summary A", "Summary B", "Summary C"],
                            whyItMatters: ["Why A", "Why B", "Why C"],
                            sources: [
                              {
                                url: "https://example.com/2",
                                title: "Source 2",
                                publisher: "Publisher 2",
                              },
                            ],
                            sourceCount: 1,
                          },
                        ],
                        generatedAt: "2026-02-11T00:00:00Z",
                      },
                    },
                  ],
                  error: null,
                }),
              }),
            }),
          }),
        };
      }
      // Return trackers query
      return {
        select: jest.fn().mockReturnValue({
          in: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              order: jest.fn().mockResolvedValue({
                data: [
                  {
                    id: "tracker-1",
                    title: "Followed Tracker 1",
                    description: "Description 1",
                    template_type: "industry",
                    template_category: "Technology",
                    template_outcome: "Track tech news",
                    is_featured: false,
                    last_digest_generated_at: "2026-02-11T00:00:00Z",
                    last_digest_id: "digest-1",
                    unread_development_count: 2,
                    settings: {
          watchFor: "Track AI and ML developments",
          whyItMatters: "AI is transforming our industry",
          industry: "Technology",
          actionsFor: "CTO",
          geographicFocus: "US",
        },
                    created_at: "2026-01-01T00:00:00Z",
                    is_curated: true,
                  },
                ],
                error: null,
              }),
            }),
          }),
        }),
      };
    });

    const response = await getFollowed();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.trackers).toHaveLength(1);
    expect(data.data.trackers[0].title).toBe("Followed Tracker 1");
    expect(data.data.trackers[0].last_digest_id).toBe("digest-1");
    expect(data.data.trackers[0].last_digest_generated_at).toBe("2026-02-11T00:00:00Z");
    expect(data.data.trackers[0].unread_development_count).toBe(2);
  });

  it("should return empty array when user has no followed trackers", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: { id: "user-123" } },
          error: null,
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (subscriptionRepo.findSubscribedTrackerIds as jest.Mock).mockResolvedValue(
      []
    );

    const response = await getFollowed();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.trackers).toHaveLength(0);
  });

  it("should return 401 for unauthenticated user", async () => {
    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: null },
          error: { message: "Not authenticated" },
        }),
      },
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await getFollowed();
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Unauthorized");
  });

  it("should handle trackers without digests", async () => {
    const mockUser = { id: "user-123" };

    // Mock getFollowerCounts
    (curatedRepo.getFollowerCounts as jest.Mock).mockResolvedValue(
      new Map([["tracker-1", 10]])
    );

    const mockSupabase = {
      auth: {
        getUser: jest.fn().mockResolvedValue({
          data: { user: mockUser },
          error: null,
        }),
      },
      from: jest.fn().mockImplementation((table: string) => {
        if (table === "digests") {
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
        }
        // Return trackers query
        return {
          select: jest.fn().mockReturnValue({
            in: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                order: jest.fn().mockResolvedValue({
                  data: [
                    {
                      id: "tracker-1",
                      title: "Followed Tracker",
                      description: "Description",
                      template_type: "industry",
                      template_category: "Technology",
                      template_outcome: "Track tech news",
                      is_featured: false,
                      last_digest_generated_at: null,
                      last_digest_id: null,
                      unread_development_count: 0,
                      settings: {
          watchFor: "Track AI developments",
          whyItMatters: "AI is transforming our industry",
          industry: "Technology",
          actionsFor: "CTO",
          geographicFocus: "US",
        },
                      created_at: "2026-01-01T00:00:00Z",
                      is_curated: true,
                    },
                  ],
                  error: null,
                }),
              }),
            }),
          }),
        };
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (subscriptionRepo.findSubscribedTrackerIds as jest.Mock).mockResolvedValue([
      "tracker-1",
    ]);

    const response = await getFollowed();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.trackers).toHaveLength(1);
    expect(data.data.trackers[0].last_digest_id).toBeNull();
  });
});
