/**
 * GET /api/explore/followed Tests
 */

import { GET as getFollowed } from "../followed/route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as curatedRepo from "@/lib/db/repositories/curated-brief-config-repository";
import * as subscriptionRepo from "@/lib/db/repositories/user-brief-config-subscription-repository";
import { createMockSupabaseClient } from "@/test-utils";

jest.mock("@clerk/nextjs/server");
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/curated-brief-config-repository");
jest.mock("@/lib/db/repositories/credit-repository");
jest.mock(
  "@/lib/db/repositories/user-brief-config-subscription-repository",
  () => {
    const actual = jest.requireActual(
      "@/lib/db/repositories/user-brief-config-subscription-repository",
    );
    return {
      ...actual,
      subscribe: jest.fn(),
      unsubscribe: jest.fn(),
      findSubscribedBriefConfigIds: jest.fn(),
      isSubscribed: jest.fn(),
    };
  },
);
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

describe("GET /api/explore/followed", () => {
  it("should return followed trackers with digests for authenticated user", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    (curatedRepo.getFollowerCounts as jest.Mock).mockResolvedValue(
      new Map([["tracker-1", 42]]),
    );

    const { client, mockFrom } = createMockSupabaseClient();

    const briefsChain = {
      select: jest.fn().mockReturnThis(),
      in: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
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
            last_brief_delivery_generated_at: "2026-02-11T00:00:00Z",
            last_brief_delivery_id: "digest-1",
            unread_signal_count: 2,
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
    };

    mockFrom.mockImplementation((_table: string) => {
      return briefsChain;
    });

    mockCreateServerClient.mockResolvedValue(client);

    (
      subscriptionRepo.findSubscribedBriefConfigIds as jest.Mock
    ).mockResolvedValue(["tracker-1", "tracker-2"]);

    const response = await getFollowed();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.trackers).toHaveLength(1);
    expect(data.data.trackers[0].title).toBe("Followed Tracker 1");
    expect(data.data.trackers[0].last_brief_delivery_id).toBe("digest-1");
    expect(data.data.trackers[0].last_brief_delivery_generated_at).toBe(
      "2026-02-11T00:00:00Z",
    );
    expect(data.data.trackers[0].unread_signal_count).toBe(2);
  });

  it("should return empty array when user has no followed trackers", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    (
      subscriptionRepo.findSubscribedBriefConfigIds as jest.Mock
    ).mockResolvedValue([]);

    const response = await getFollowed();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.trackers).toHaveLength(0);
  });

  it("should return 401 for unauthenticated user", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: null } as any);

    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    const response = await getFollowed();
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.success).toBe(false);
    expect(data.error).toBe("Unauthorized");
  });

  it("should handle trackers without digests", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);

    (curatedRepo.getFollowerCounts as jest.Mock).mockResolvedValue(
      new Map([["tracker-1", 10]]),
    );

    const { client, mockFrom } = createMockSupabaseClient();

    const briefsChain = {
      select: jest.fn().mockReturnThis(),
      in: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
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
            last_brief_delivery_generated_at: null,
            last_brief_delivery_id: null,
            unread_signal_count: 0,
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
    };

    mockFrom.mockImplementation((_table: string) => {
      return briefsChain;
    });

    mockCreateServerClient.mockResolvedValue(client);

    (
      subscriptionRepo.findSubscribedBriefConfigIds as jest.Mock
    ).mockResolvedValue(["tracker-1"]);

    const response = await getFollowed();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.trackers).toHaveLength(1);
    expect(data.data.trackers[0].last_brief_delivery_id).toBeNull();
  });
});
