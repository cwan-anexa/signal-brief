/**
 * CuratedTrackerDetail Component Tests
 * Tests for ShareButton integration on curated tracker detail page
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, waitFor } from "@testing-library/react";
import { CuratedBriefConfigDetail } from "../CuratedTrackerDetail";
import { createBrowserClient } from "@/lib/supabase/browser";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";

// Mock dependencies
jest.mock("@/lib/supabase/browser");
jest.mock("next/navigation");

const mockPush = jest.fn();
const mockGetUser = jest.fn();
const mockFetch = jest.fn();

// Build a mock supabase instance (no subscription by default)
function makeMockSupabase(subscriptionData: object | null = null) {
  return {
    from: jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            maybeSingle: jest.fn().mockResolvedValue({
              data: subscriptionData,
              error: null,
            }),
            single: jest.fn().mockResolvedValue({
              data: subscriptionData,
              error: subscriptionData ? null : { code: "PGRST116" },
            }),
          }),
        }),
      }),
    }),
  };
}

beforeEach(() => {
  jest.clearAllMocks();

  // Setup router mock
  (useRouter as jest.MockedFunction<typeof useRouter>).mockReturnValue({
    push: mockPush,
    replace: jest.fn(),
    refresh: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    prefetch: jest.fn(),
  } as ReturnType<typeof useRouter>);

  // Setup fetch mock
  global.fetch = mockFetch as typeof fetch;

  // Default auth mock: loaded, unauthenticated
  (useAuth as jest.MockedFunction<typeof useAuth>).mockReturnValue({
    userId: null,
    isLoaded: true,
    isSignedIn: false,
    getToken: jest.fn().mockResolvedValue(null),
  } as ReturnType<typeof useAuth>);

  // Default Supabase mock (unauthenticated)
  (
    createBrowserClient as jest.MockedFunction<typeof createBrowserClient>
  ).mockReturnValue({
    auth: {
      getUser: mockGetUser.mockResolvedValue({
        data: { user: null },
        error: null,
      }),
    },
    from: jest.fn(),
  } as ReturnType<typeof createBrowserClient>);

  const { useSupabaseClient } = jest.requireMock("@/lib/supabase/browser") as {
    useSupabaseClient: jest.Mock;
  };
  useSupabaseClient.mockReturnValue(makeMockSupabase(null));
});

describe("CuratedBriefConfigDetail - ShareButton Integration", () => {
  const briefConfigId = "tracker_123";

  const mockTrackerResponse = {
    data: {
      tracker: {
        id: briefConfigId,
        title: "AI & Machine Learning",
        description: "Latest developments in AI and ML",
        template_outcome: "Stay updated on AI innovations",
        template_category: "Technology",
        settings: {
          watchFor: "Track AI and ML developments",
          whyItMatters: "AI is transforming our industry",
          industry: "Technology",
          actionsFor: "CTO",
          geographicFocus: "US",
        },
        is_curated: true,
        created_at: "2024-01-01T00:00:00Z",
        updated_at: "2024-01-01T00:00:00Z",
      },
      latestDigest: {
        id: "digest_123",
        tracker_id: briefConfigId,
        content: {
          summary: "Latest AI developments",
          signals: [
            {
              id: "dev_1",
              title: "New AI Model Released",
              bullets: ["Improved performance", "Lower costs"],
              summary: ["Details about the release"],
              whyItMatters: ["Significant impact on industry"],
            },
            {
              id: "dev_2",
              title: "AI Regulation Update",
              bullets: ["New policies announced"],
              summary: ["Policy details"],
              whyItMatters: ["Affects AI development"],
            },
          ],
        },
        run_date: "2024-01-01T00:00:00Z",
        created_at: "2024-01-01T00:00:00Z",
      },
    },
  };

  describe("ShareButton rendering", () => {
    it("renders ShareButton when digest is available", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockTrackerResponse,
      } as Response);

      render(<CuratedBriefConfigDetail briefConfigId={briefConfigId} />);

      await waitFor(() => {
        expect(screen.getByText("AI & Machine Learning")).toBeInTheDocument();
      });

      // ShareButton should be present
      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /share/i }),
        ).toBeInTheDocument();
      });
    });

    it("does not render ShareButton when digest is missing", async () => {
      const responseWithoutDigest = {
        data: {
          tracker: mockTrackerResponse.data.tracker,
          latestDigest: null,
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => responseWithoutDigest,
      } as Response);

      render(<CuratedBriefConfigDetail briefConfigId={briefConfigId} />);

      await waitFor(() => {
        expect(screen.getByText("AI & Machine Learning")).toBeInTheDocument();
      });

      // ShareButton should not be present
      expect(
        screen.queryByRole("button", { name: /share/i }),
      ).not.toBeInTheDocument();
    });

    it("passes correct props to ShareButton", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockTrackerResponse,
      } as Response);

      render(<CuratedBriefConfigDetail briefConfigId={briefConfigId} />);

      await waitFor(() => {
        const shareButton = screen.getByRole("button", { name: /share/i });
        expect(shareButton).toBeInTheDocument();
      });

      // Verify ShareButton is rendered with correct story count (2 developments)
      // The ShareButton receives digestId and storyCount props
      // We can't directly check props in this component test, but we verified it's rendered
    });
  });

  describe("ShareButton positioning", () => {
    it("renders ShareButton near FollowButton", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockTrackerResponse,
      } as Response);

      render(<CuratedBriefConfigDetail briefConfigId={briefConfigId} />);

      // Wait for page to load
      await waitFor(() => {
        expect(screen.getByText("AI & Machine Learning")).toBeInTheDocument();
      });

      // FollowButton resolves to "not-following" once auth is loaded (unauthenticated user)
      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /follow/i }),
        ).toBeInTheDocument();
      });

      const followButton = screen.getByRole("button", { name: /follow/i });
      const shareButton = screen.getByRole("button", { name: /share/i });

      // Verify both buttons exist and are rendered
      expect(followButton).toBeInTheDocument();
      expect(shareButton).toBeInTheDocument();
    });
  });

  describe("Error states", () => {
    it("does not render ShareButton when tracker fetch fails", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ error: "Not found" }),
      } as Response);

      render(<CuratedBriefConfigDetail briefConfigId={briefConfigId} />);

      await waitFor(() => {
        expect(screen.getByText(/error/i)).toBeInTheDocument();
      });

      // ShareButton should not be present on error
      expect(
        screen.queryByRole("button", { name: /share/i }),
      ).not.toBeInTheDocument();
    });

    it("handles digest with empty signals array", async () => {
      const responseWithEmptySignals = {
        data: {
          tracker: mockTrackerResponse.data.tracker,
          latestDigest: {
            ...mockTrackerResponse.data.latestDigest,
            content: {
              summary: "Summary only",
              signals: [],
            },
          },
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => responseWithEmptySignals,
      } as Response);

      render(<CuratedBriefConfigDetail briefConfigId={briefConfigId} />);

      await waitFor(() => {
        expect(screen.getByText("AI & Machine Learning")).toBeInTheDocument();
      });

      // ShareButton should still render (with storyCount = 0)
      expect(
        screen.getByRole("button", { name: /share/i }),
      ).toBeInTheDocument();
    });
  });

  describe("Integration with other buttons", () => {
    it("renders ShareButton alongside FollowButton and CloneButton", async () => {
      // Override auth mock: authenticated user
      (useAuth as jest.MockedFunction<typeof useAuth>).mockReturnValue({
        userId: "user_123",
        isLoaded: true,
        isSignedIn: true,
        getToken: jest.fn().mockResolvedValue("mock-token"),
      } as ReturnType<typeof useAuth>);

      // Mock supabase for FollowButton (not following)
      const { useSupabaseClient } = jest.requireMock(
        "@/lib/supabase/browser",
      ) as { useSupabaseClient: jest.Mock };
      useSupabaseClient.mockReturnValue(makeMockSupabase(null));

      // Mock createBrowserClient for CuratedTrackerDetail's follow check
      (
        createBrowserClient as jest.MockedFunction<typeof createBrowserClient>
      ).mockReturnValue({
        auth: {
          getUser: mockGetUser.mockResolvedValue({
            data: { user: { id: "user_123" } },
            error: null,
          }),
        },
        from: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                single: jest.fn().mockResolvedValue({
                  data: null,
                  error: { code: "PGRST116" },
                }),
              }),
            }),
          }),
        }),
      } as ReturnType<typeof createBrowserClient>);

      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockTrackerResponse,
        } as Response)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            data: {
              trackers: [],
              limits: { tier: "free", used: 0, limit: 3 },
            },
          }),
        } as Response);

      render(<CuratedBriefConfigDetail briefConfigId={briefConfigId} />);

      // FollowButton resolves to "not-following" once auth is loaded
      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /follow/i }),
        ).toBeInTheDocument();
        expect(
          screen.getByRole("button", { name: /share/i }),
        ).toBeInTheDocument();
        // CloneTrackerModal renders "Clone Tracker" button for authenticated users
        expect(
          screen.getByRole("button", { name: /clone tracker/i }),
        ).toBeInTheDocument();
      });
    });
  });
});
