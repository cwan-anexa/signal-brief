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
import { createServerClient } from "@/lib/supabase/server";
import * as curatedRepo from "@/lib/db/repositories/curated-tracker-repository";
import * as creditRepo from "@/lib/db/repositories/credit-repository";

// Mock dependencies
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/curated-tracker-repository");
jest.mock("@/lib/db/repositories/credit-repository");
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
