/**
 * POST /api/explore/[id]/follow Tests
 */

import { POST as followTracker } from "../[id]/follow/route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as subscriptionRepo from "@/lib/db/repositories/user-tracker-subscription-repository";
import { createMockSupabaseClient, createMockRequest } from "@/test-utils";

jest.mock("@clerk/nextjs/server");
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/curated-tracker-repository");
jest.mock("@/lib/db/repositories/credit-repository");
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

describe("POST /api/explore/[id]/follow", () => {
  it("should successfully follow a curated tracker", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client, resolveWith } = createMockSupabaseClient();
    resolveWith({ data: { id: "tracker-1", is_curated: true }, error: null });
    mockCreateServerClient.mockResolvedValue(client);

    const mockSubscription = {
      id: "sub-1",
      user_id: "user-123",
      tracker_id: "tracker-1",
      created_at: "2026-02-11T00:00:00Z",
    };

    (subscriptionRepo.subscribe as jest.Mock).mockResolvedValue(
      mockSubscription,
    );

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1/follow",
    );
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await followTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.message).toBe("Successfully followed tracker");
    expect(subscriptionRepo.subscribe).toHaveBeenCalledWith(
      "user-123",
      "tracker-1",
    );
  });

  it("should return 401 when not authenticated", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: null } as any);

    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1/follow",
    );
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client, resolveWith } = createMockSupabaseClient();
    resolveWith({ data: null, error: { code: "PGRST116" } });
    mockCreateServerClient.mockResolvedValue(client);

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1/follow",
    );
    const mockContext = {
      params: Promise.resolve({ id: "not-found" }),
    };

    const response = await followTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Curated brief not found");
  });

  it("should return 404 when tracker is not curated", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client, resolveWith } = createMockSupabaseClient();
    resolveWith({ data: { id: "tracker-1", is_curated: false }, error: null });
    mockCreateServerClient.mockResolvedValue(client);

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1/follow",
    );
    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await followTracker(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Brief is not a curated brief");
  });

  it("should return 500 when tracker query fails with unexpected error", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client, resolveWith } = createMockSupabaseClient();
    resolveWith({
      data: { id: "tracker-1", is_curated: true },
      error: { code: "OTHER_ERROR", message: "Database error" },
    });
    mockCreateServerClient.mockResolvedValue(client);

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1/follow",
    );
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client, resolveWith } = createMockSupabaseClient();
    resolveWith({ data: { id: "tracker-1", is_curated: true }, error: null });
    mockCreateServerClient.mockResolvedValue(client);

    const mockSubscription = {
      id: "sub-1",
      user_id: "user-123",
      tracker_id: "tracker-1",
      created_at: "2026-02-11T00:00:00Z",
    };

    // Subscribe function is idempotent - returns existing subscription on second call
    (subscriptionRepo.subscribe as jest.Mock).mockResolvedValue(
      mockSubscription,
    );

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1/follow",
    );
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client, resolveWith } = createMockSupabaseClient();
    resolveWith({ data: { id: "tracker-1", is_curated: true }, error: null });
    mockCreateServerClient.mockResolvedValue(client);

    (subscriptionRepo.subscribe as jest.Mock).mockRejectedValue(
      new subscriptionRepo.DatabaseError("Database connection failed"),
    );

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1/follow",
    );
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client, resolveWith } = createMockSupabaseClient();
    resolveWith({ data: { id: "tracker-1", is_curated: true }, error: null });
    mockCreateServerClient.mockResolvedValue(client);

    (subscriptionRepo.subscribe as jest.Mock).mockRejectedValue(
      new Error("Unexpected error"),
    );

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1/follow",
    );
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
