/**
 * POST /api/explore/[id]/ask Tests
 */

import { POST as askQuestion } from "../[id]/ask/route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as curatedRepo from "@/lib/db/repositories/curated-tracker-repository";
import * as creditRepo from "@/lib/db/repositories/credit-repository";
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

describe("POST /api/explore/[id]/ask", () => {
  it("should answer question with sufficient credits", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    const mockTracker = {
      id: "tracker-1",
      title: "Test Tracker",
      latestDigest: {
        id: "digest-1",
        content: {
          summary: "Test summary",
          signals: [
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
      mockTracker,
    );

    (creditRepo.deductCredits as jest.Mock).mockResolvedValue({
      success: true,
      new_balance: 99,
      transaction_id: "tx-123",
    });

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1/ask",
      {
        json: jest.fn().mockResolvedValue({
          question: "What happened?",
        }),
      },
    );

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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    const mockTracker = {
      id: "tracker-1",
      title: "Test Tracker",
      latestDigest: {
        id: "digest-1",
        content: {},
      },
    };

    (curatedRepo.getCuratedTrackerWithDigest as jest.Mock).mockResolvedValue(
      mockTracker,
    );

    (creditRepo.deductCredits as jest.Mock).mockResolvedValue({
      success: false,
      new_balance: 0,
      transaction_id: null,
      error: "Insufficient credits",
    });

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1/ask",
      {
        json: jest.fn().mockResolvedValue({
          question: "What happened?",
        }),
      },
    );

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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    const mockTracker = {
      id: "tracker-1",
      title: "Test Tracker",
      latestDigest: null,
    };

    (curatedRepo.getCuratedTrackerWithDigest as jest.Mock).mockResolvedValue(
      mockTracker,
    );

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1/ask",
      {
        json: jest.fn().mockResolvedValue({
          question: "What happened?",
        }),
      },
    );

    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await askQuestion(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
  });

  it("should return 401 for unauthenticated user", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: null } as any);

    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1/ask",
      {
        json: jest.fn().mockResolvedValue({
          question: "What happened?",
        }),
      },
    );

    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await askQuestion(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
  });

  it("should return 400 for invalid question", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1/ask",
      {
        json: jest.fn().mockResolvedValue({
          question: "",
        }),
      },
    );

    const mockContext = {
      params: Promise.resolve({ id: "tracker-1" }),
    };

    const response = await askQuestion(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
  });
});
