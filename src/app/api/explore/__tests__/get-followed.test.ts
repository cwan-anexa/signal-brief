/**
 * GET /api/explore/followed Tests
 */

import { GET as getFollowed } from "../followed/route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as curatedRepo from "@/lib/db/repositories/curated-tracker-repository";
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

describe("GET /api/explore/followed", () => {
  it("should return followed trackers with digests for authenticated user", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    // Mock getFollowerCounts
    (curatedRepo.getFollowerCounts as jest.Mock).mockResolvedValue(
      new Map([["tracker-1", 42]])
    );

    const mockSupabase = {
      from: jest.fn().mockImplementation((table: string) => {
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
      }),
    } as any;

    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (subscriptionRepo.findSubscribedTrackerIds as jest.Mock).mockResolvedValue([
      "tracker-1",
      "tracker-2",
    ]);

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
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    (subscriptionRepo.findSubscribedTrackerIds as jest.Mock).mockResolvedValue([]);

    const response = await getFollowed();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.trackers).toHaveLength(0);
  });

  it("should return 401 for unauthenticated user", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: null } as any);

    const mockSupabase = {} as any;
    mockCreateServerClient.mockResolvedValue(mockSupabase);

    const response = await getFollowed();
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Unauthorized");
  });

  it("should handle trackers without digests", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    // Mock getFollowerCounts
    (curatedRepo.getFollowerCounts as jest.Mock).mockResolvedValue(
      new Map([["tracker-1", 10]])
    );

    const mockSupabase = {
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

    (subscriptionRepo.findSubscribedTrackerIds as jest.Mock).mockResolvedValue(["tracker-1"]);

    const response = await getFollowed();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.trackers).toHaveLength(1);
    expect(data.data.trackers[0].last_digest_id).toBeNull();
  });
});
