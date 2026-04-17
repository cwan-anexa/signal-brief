/**
 * GET /api/explore/featured Tests
 */

import { GET as getFeatured } from "../featured/route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as curatedRepo from "@/lib/db/repositories/curated-brief-config-repository";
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

describe("GET /api/explore/featured", () => {
  it("should return featured trackers with digests", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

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
            signals: [{ id: "dev-1" }],
          },
        },
      },
    ];

    (curatedRepo.getFeaturedBriefConfigs as jest.Mock).mockResolvedValue(
      mockFeatured,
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
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    (curatedRepo.getFeaturedBriefConfigs as jest.Mock).mockResolvedValue([]);

    const response = await getFeatured();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.featured).toHaveLength(0);
  });
});
