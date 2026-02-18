/**
 * POST /api/explore/[id]/follow Tests
 */

import { POST as followTracker } from "../[id]/follow/route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as subscriptionRepo from "@/lib/db/repositories/user-tracker-subscription-repository";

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

describe("POST /api/explore/[id]/follow", () => {
  it("should successfully follow a curated tracker", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {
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
    jest.mocked(auth).mockResolvedValue({ userId: null } as any);

    const mockSupabase = {} as any;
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
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {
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
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {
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
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {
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
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {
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
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {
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
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {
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
