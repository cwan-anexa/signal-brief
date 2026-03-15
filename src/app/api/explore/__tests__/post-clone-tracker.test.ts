/**
 * POST /api/explore/[id]/clone Tests
 */

import { POST as cloneTracker } from "../[id]/clone/route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as curatedRepo from "@/lib/db/repositories/curated-tracker-repository";
import { createMockSupabaseClient, createMockRequest } from "@/test-utils";

jest.mock("@clerk/nextjs/server");
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/curated-tracker-repository");
jest.mock("@/lib/db/repositories/credit-repository");
jest.mock("@/lib/auth/get-user", () => ({
  getActor: jest
    .fn()
    .mockResolvedValue({ actorType: "user", userId: "user-123" }),
}));
jest.mock("@/lib/rate-limit", () => ({
  checkRateLimit: jest.fn().mockResolvedValue({
    exceeded: false,
    used: 0,
    limit: 50,
    remaining: 50,
    tier: { daily: 50 },
  }),
  DIGEST_GENERATION_RATE_LIMITS: {},
}));
jest.mock("@/lib/db/repositories/user-tracker-subscription-repository", () => {
  const actual = jest.requireActual(
    "@/lib/db/repositories/user-tracker-subscription-repository",
  );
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
          choices: [{ message: { content: "This is a test answer" } }],
        }),
      },
    },
  },
}));

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

describe("POST /api/explore/[id]/clone", () => {
  it("should clone tracker successfully under limit", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    const mockClonedTracker = {
      id: "new-tracker-1",
      owner_user_id: "user-123",
      title: "Cloned Tracker",
    };

    (curatedRepo.cloneCuratedTracker as jest.Mock).mockResolvedValue({
      tracker: mockClonedTracker,
    });

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/curated-1/clone",
      {
        json: jest.fn().mockResolvedValue({
          title: "Cloned Tracker",
        }),
      },
    );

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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: null } as any);

    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/curated-1/clone",
      {
        json: jest.fn().mockResolvedValue({}),
      },
    );

    const mockContext = {
      params: Promise.resolve({ id: "curated-1" }),
    };

    const response = await cloneTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
  });

  it("should return 403 when tracker limit exceeded", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client, resolveWith } = createMockSupabaseClient();
    resolveWith({ data: { subscription_tier: "free" }, error: null });
    mockCreateServerClient.mockResolvedValue(client);

    const { DatabaseError } =
      await import("@/lib/db/repositories/tracker-repository");

    (curatedRepo.cloneCuratedTracker as jest.Mock).mockRejectedValue(
      new DatabaseError("Tracker limit reached"),
    );

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/curated-1/clone",
      {
        json: jest.fn().mockResolvedValue({}),
      },
    );

    const mockContext = {
      params: Promise.resolve({ id: "curated-1" }),
    };

    const response = await cloneTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data.success).toBe(false);
    expect(data.code).toBe("TRACKER_LIMIT_EXCEEDED");
  });

  it("should return 429 when rate limit exceeded", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    // Override rate limit mock to return exceeded
    const { checkRateLimit } = await import("@/lib/rate-limit");
    (checkRateLimit as jest.Mock).mockResolvedValueOnce({
      exceeded: true,
      used: 50,
      limit: 50,
      remaining: 0,
      tier: { daily: 50 },
    });

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/curated-1/clone",
      {
        json: jest.fn().mockResolvedValue({}),
      },
    );

    const mockContext = {
      params: Promise.resolve({ id: "curated-1" }),
    };

    const response = await cloneTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(429);
    expect(data.success).toBe(false);
    expect(data.error).toContain("Rate limit");
  });
});
