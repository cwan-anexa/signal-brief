/**
 * POST /api/explore/[id]/clone Tests
 */

import { POST as cloneTracker } from "../[id]/clone/route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as curatedRepo from "@/lib/db/repositories/curated-tracker-repository";

jest.mock("@clerk/nextjs/server");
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
          choices: [{ message: { content: "This is a test answer" } }],
        }),
      },
    },
  },
}));

const mockCreateServerClient = createServerClient as jest.MockedFunction<typeof createServerClient>;

describe("POST /api/explore/[id]/clone", () => {
  it("should clone tracker successfully under limit", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {} as any;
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
    jest.mocked(auth).mockResolvedValue({ userId: null } as any);

    const mockSupabase = {} as any;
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
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {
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

    const { DatabaseError } = await import("@/lib/db/repositories/tracker-repository");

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
