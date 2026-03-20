/**
 * GET /api/explore/templates Tests
 */

import { GET as getTemplates } from "../templates/route";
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

describe("GET /api/explore/templates", () => {
  it("should return all templates with categories", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    const mockCategories = ["Technology", "Business"];
    const mockTrackers = [
      {
        id: "tracker-1",
        title: "Tech Tracker",
        template_category: "Technology",
      },
    ];

    (curatedRepo.getTemplateCategories as jest.Mock).mockResolvedValue(
      mockCategories,
    );
    (curatedRepo.getCuratedBriefConfigs as jest.Mock).mockResolvedValue(
      mockTrackers,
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
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    (curatedRepo.getTemplateCategories as jest.Mock).mockResolvedValue([
      "Technology",
    ]);
    (curatedRepo.getCuratedBriefConfigs as jest.Mock).mockResolvedValue([]);

    const mockRequest = {
      nextUrl: {
        searchParams: new URLSearchParams({ category: "Technology" }),
      },
    } as any;

    await getTemplates(mockRequest);

    expect(curatedRepo.getCuratedBriefConfigs).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        category: "Technology",
      }),
    );
  });

  it("should filter by featured status", async () => {
    jest.mocked(auth).mockResolvedValue({ userId: "user-123" } as any);
    const { client } = createMockSupabaseClient();
    mockCreateServerClient.mockResolvedValue(client);

    (curatedRepo.getTemplateCategories as jest.Mock).mockResolvedValue([]);
    (curatedRepo.getCuratedBriefConfigs as jest.Mock).mockResolvedValue([]);

    const mockRequest = {
      nextUrl: {
        searchParams: new URLSearchParams({ featured: "true" }),
      },
    } as any;

    await getTemplates(mockRequest);

    expect(curatedRepo.getCuratedBriefConfigs).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        featured: true,
      }),
    );
  });
});
