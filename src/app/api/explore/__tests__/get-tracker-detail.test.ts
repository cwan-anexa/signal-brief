/**
 * GET /api/explore/[id] Tests
 */

import { GET as getTrackerDetail } from "../[id]/route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as curatedRepo from "@/lib/db/repositories/curated-tracker-repository";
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

describe("GET /api/explore/[id]", () => {
  it("should return tracker details with digest", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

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
      mockResult,
    );

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1",
    );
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    (curatedRepo.getCuratedTrackerWithDigest as jest.Mock).mockResolvedValue(
      null,
    );

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1",
    );
    const mockContext = {
      params: Promise.resolve({ id: "not-found" }),
    };

    const response = await getTrackerDetail(mockRequest, mockContext);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
  });

  it("should handle enriched tracker settings in digest response", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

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
          signals: [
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
      mockResult,
    );

    const mockRequest = createMockRequest(
      "http://localhost/api/explore/tracker-1",
    );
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
      "Quantum computing breakthroughs",
    );
    expect(data.data.digestResponse.topics).toEqual([
      "Quantum computing breakthroughs",
    ]);
    expect(data.data.digestResponse.locale.country).toBe("US");
  });
});
