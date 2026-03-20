/**
 * ExploreContent Component Tests
 *
 * Tests for the ExploreContent component including:
 * - Curated tracker grid (public)
 * - Following shelf (authenticated users only, when they have followed trackers)
 * - Loading and error states
 * @jest-environment jsdom
 */

import { render, screen, waitFor } from "@testing-library/react";
import { ExploreContent } from "../ExploreContent";
import { createBrowserClient } from "@/lib/supabase/browser";

// Mock Clerk's useAuth hook
jest.mock("@clerk/nextjs", () => ({
  useAuth: jest.fn(),
}));

// Mock analytics to avoid side-effect noise in tests
jest.mock("@/lib/analytics", () => ({
  trackExplorePageViewed: jest.fn(),
}));

// Mock sub-components that are not under test here
jest.mock("@/components/explore/ExploreBriefConfigCard", () => ({
  ExploreBriefConfigCard: ({ tracker }: { tracker: { title: string } }) => (
    <div data-testid="explore-tracker-card">{tracker.title}</div>
  ),
}));
jest.mock("@/components/explore/ExploreHeader", () => ({
  ExploreHeader: () => <div data-testid="explore-header">Explore</div>,
}));
jest.mock("@/components/explore/CategoryPills", () => ({
  CategoryPills: () => <div data-testid="category-pills" />,
}));
jest.mock("@/components/explore/FollowingShelf", () => ({
  FollowingShelf: ({ trackers }: { trackers: { title: string }[] }) => (
    <section data-testid="following-shelf">
      <h2>Following ({trackers.length})</h2>
      {trackers.map((t) => (
        <div key={t.title}>{t.title}</div>
      ))}
    </section>
  ),
}));
jest.mock("@/components/explore/BottomCTA", () => ({
  BottomCTA: () => <div data-testid="bottom-cta" />,
}));

// Mock Supabase browser client (used only for analytics subscription count)
jest.mock("@/lib/supabase/browser");

import { useAuth } from "@clerk/nextjs";

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockCreateBrowserClient = createBrowserClient as jest.MockedFunction<
  typeof createBrowserClient
>;

// Minimal curated tracker shape the component needs
const makeCuratedTracker = (id: string, title: string) => ({
  id,
  title,
  description: `Description for ${title}`,
  template_type: "industry",
  template_category: "Technology",
  template_outcome: "Track tech news",
  settings: {
    watchFor: "Track AI developments",
    whyItMatters: "AI is transforming industries",
    industry: "Technology",
    actionsFor: "CTO",
    geographicFocus: "US",
  },
  created_at: "2026-01-01T00:00:00Z",
  latestDigest: null,
});

const emptyCuratedResponse = {
  success: true,
  data: { trackers: [], categories: [] },
};

const populatedCuratedResponse = {
  success: true,
  data: {
    categories: ["Technology"],
    trackers: [makeCuratedTracker("curated-1", "Curated Tracker 1")],
  },
};

describe("ExploreContent", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();

    // Default: Supabase client for analytics (count = 0)
    mockCreateBrowserClient.mockReturnValue({
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({ count: 0, error: null }),
        }),
      }),
    } as any);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("Authenticated User", () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        userId: "user-123",
        isLoaded: true,
      } as any);
    });

    it("should render the curated tracker grid after loading", async () => {
      (global.fetch as jest.Mock).mockImplementation((url: string) => {
        if (url.includes("/api/explore/curated")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(populatedCuratedResponse),
          });
        }
        if (url.includes("/api/explore/followed")) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                success: true,
                data: { trackers: [] },
              }),
          });
        }
        return Promise.reject(new Error(`Unknown URL: ${url}`));
      });

      render(<ExploreContent />);

      await waitFor(() => {
        expect(screen.getByTestId("explore-loaded")).toBeInTheDocument();
      });

      expect(screen.getByText("Curated Tracker 1")).toBeInTheDocument();
    });

    it("should display the following shelf when user has followed trackers", async () => {
      const followedTracker = makeCuratedTracker(
        "followed-1",
        "Followed Tracker 1",
      );

      (global.fetch as jest.Mock).mockImplementation((url: string) => {
        if (url.includes("/api/explore/curated")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(populatedCuratedResponse),
          });
        }
        if (url.includes("/api/explore/followed")) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                success: true,
                data: { trackers: [followedTracker] },
              }),
          });
        }
        return Promise.reject(new Error(`Unknown URL: ${url}`));
      });

      render(<ExploreContent />);

      await waitFor(() => {
        expect(screen.getByTestId("following-shelf")).toBeInTheDocument();
      });

      expect(screen.getByText("Followed Tracker 1")).toBeInTheDocument();
      expect(screen.getByText(/Following \(1\)/i)).toBeInTheDocument();
    });

    it("should not display the following shelf when user has no followed trackers", async () => {
      (global.fetch as jest.Mock).mockImplementation((url: string) => {
        if (url.includes("/api/explore/curated")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(emptyCuratedResponse),
          });
        }
        if (url.includes("/api/explore/followed")) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                success: true,
                data: { trackers: [] },
              }),
          });
        }
        return Promise.reject(new Error(`Unknown URL: ${url}`));
      });

      render(<ExploreContent />);

      await waitFor(() => {
        expect(screen.getByTestId("explore-loaded")).toBeInTheDocument();
      });

      expect(screen.queryByTestId("following-shelf")).not.toBeInTheDocument();
    });

    it("should handle followed trackers API error gracefully and still render grid", async () => {
      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

      (global.fetch as jest.Mock).mockImplementation((url: string) => {
        if (url.includes("/api/explore/curated")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(emptyCuratedResponse),
          });
        }
        if (url.includes("/api/explore/followed")) {
          return Promise.resolve({ ok: false, status: 500 });
        }
        return Promise.reject(new Error(`Unknown URL: ${url}`));
      });

      render(<ExploreContent />);

      await waitFor(() => {
        expect(screen.getByTestId("explore-loaded")).toBeInTheDocument();
      });

      // Grid renders even when followed endpoint fails
      expect(screen.getByTestId("explore-brief-grid")).toBeInTheDocument();

      consoleErrorSpy.mockRestore();
    });
  });

  describe("Unauthenticated User", () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        userId: null,
        isLoaded: true,
      } as any);
    });

    it("should not display the following shelf", async () => {
      (global.fetch as jest.Mock).mockImplementation((url: string) => {
        if (url.includes("/api/explore/curated")) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve(populatedCuratedResponse),
          });
        }
        return Promise.reject(new Error(`Unknown URL: ${url}`));
      });

      render(<ExploreContent />);

      await waitFor(() => {
        expect(screen.getByTestId("explore-loaded")).toBeInTheDocument();
      });

      expect(screen.queryByTestId("following-shelf")).not.toBeInTheDocument();
      // Grid still renders
      expect(screen.getByText("Curated Tracker 1")).toBeInTheDocument();
    });
  });

  describe("Loading and Error States", () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        userId: null,
        isLoaded: true,
      } as any);
    });

    it("should display loading state while fetching", () => {
      (global.fetch as jest.Mock).mockImplementation(
        () =>
          new Promise(() => {
            // Never resolves — keeps component in loading state
          }),
      );

      render(<ExploreContent />);

      expect(screen.getByText(/Loading explore page/i)).toBeInTheDocument();
      expect(screen.getByTestId("explore-loading")).toBeInTheDocument();
    });

    it("should display error state when curated API returns non-ok", async () => {
      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

      (global.fetch as jest.Mock).mockImplementation((url: string) => {
        if (url.includes("/api/explore/curated")) {
          return Promise.resolve({
            ok: false,
            status: 500,
          });
        }
        return Promise.reject(new Error(`Unknown URL: ${url}`));
      });

      render(<ExploreContent />);

      await waitFor(() => {
        expect(screen.getByTestId("explore-error")).toBeInTheDocument();
      });

      expect(
        screen.getByText(/Failed to fetch curated trackers/i),
      ).toBeInTheDocument();

      consoleErrorSpy.mockRestore();
    });
  });
});
