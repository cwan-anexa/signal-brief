/**
 * ExploreContent Component Tests
 *
 * Tests for the ExploreContent component including:
 * - Followed trackers section (authenticated users)
 * - Featured trackers section
 * - Template library
 * @jest-environment jsdom
 */

import { render, screen, waitFor } from "@testing-library/react";
import { ExploreContent } from "../ExploreContent";
import { createBrowserClient } from "@/lib/supabase/browser";

// Mock dependencies
jest.mock("@/lib/supabase/browser");
jest.mock("@/components/explore/CuratedTrackerCard", () => ({
  CuratedTrackerCard: ({ tracker }: { tracker: { title: string } }) => (
    <div data-testid="curated-tracker-card">{tracker.title}</div>
  ),
}));
jest.mock("@/components/explore/FollowedTrackerCard", () => ({
  FollowedTrackerCard: ({ tracker }: { tracker: { title: string } }) => (
    <div data-testid="followed-tracker-card">{tracker.title}</div>
  ),
}));

const mockCreateBrowserClient = createBrowserClient as jest.MockedFunction<
  typeof createBrowserClient
>;

describe("ExploreContent", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("Authenticated User", () => {
    it("should display followed trackers section", async () => {
      // Mock authenticated user
      const mockSupabase = {
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: { id: "user-123" } },
          }),
        },
      } as any;

      mockCreateBrowserClient.mockReturnValue(mockSupabase);

      // Mock API responses
      (global.fetch as jest.Mock).mockImplementation((url: string) => {
        if (url.includes("/api/explore/followed")) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                success: true,
                data: {
                  trackers: [
                    {
                      id: "tracker-1",
                      title: "Followed Tracker 1",
                      description: "Description 1",
                      template_type: "industry",
                      template_category: "Technology",
                      template_outcome: "Track tech news",
                      settings: {
                        watchFor: "Track AI developments",
                        whyItMatters: "AI is transforming our industry",
                        industry: "Technology",
                        actionsFor: "CTO",
                        geographicFocus: "US",
                      },
                      created_at: "2026-01-01T00:00:00Z",
                      latestDigest: {
                        id: "digest-1",
                        generatedAt: "2026-02-11T00:00:00Z",
                        summary: "Test summary",
                        developmentCount: 5,
                      },
                    },
                  ],
                },
              }),
          });
        }
        if (url.includes("/api/explore/featured")) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                success: true,
                data: {
                  featured: [
                    {
                      tracker: {
                        id: "featured-1",
                        title: "Featured Tracker",
                        is_featured: true,
                      },
                      latestDigest: null,
                    },
                  ],
                },
              }),
          });
        }
        if (url.includes("/api/explore/templates")) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                success: true,
                data: {
                  categories: ["Technology"],
                  trackers: [
                    {
                      id: "template-1",
                      title: "Template 1",
                      template_category: "Technology",
                    },
                  ],
                },
              }),
          });
        }
        return Promise.reject(new Error("Unknown URL"));
      });

      render(<ExploreContent />);

      await waitFor(() => {
        expect(
          screen.getByText("Your Followed Trackers")
        ).toBeInTheDocument();
      });

      expect(screen.getByText("Followed Tracker 1")).toBeInTheDocument();
      expect(screen.getByText("Featured Briefs")).toBeInTheDocument();
      expect(screen.getByText("Template Library")).toBeInTheDocument();
    });

    it("should display empty state when user has no followed trackers", async () => {
      const mockSupabase = {
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: { id: "user-123" } },
          }),
        },
      } as any;

      mockCreateBrowserClient.mockReturnValue(mockSupabase);

      (global.fetch as jest.Mock).mockImplementation((url: string) => {
        if (url.includes("/api/explore/followed")) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                success: true,
                data: {
                  trackers: [],
                },
              }),
          });
        }
        if (url.includes("/api/explore/featured")) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                success: true,
                data: {
                  featured: [],
                },
              }),
          });
        }
        if (url.includes("/api/explore/templates")) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                success: true,
                data: {
                  categories: [],
                  trackers: [],
                },
              }),
          });
        }
        return Promise.reject(new Error("Unknown URL"));
      });

      render(<ExploreContent />);

      await waitFor(() => {
        expect(
          screen.getByText("Your Followed Trackers")
        ).toBeInTheDocument();
      });

      expect(
        screen.getByText(/You haven't followed any trackers yet/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Explore featured trackers below to get started/i)
      ).toBeInTheDocument();
    });

    it("should handle followed trackers API error gracefully", async () => {
      const mockSupabase = {
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: { id: "user-123" } },
          }),
        },
      } as any;

      mockCreateBrowserClient.mockReturnValue(mockSupabase);

      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

      (global.fetch as jest.Mock).mockImplementation((url: string) => {
        if (url.includes("/api/explore/followed")) {
          return Promise.reject(new Error("Network error"));
        }
        if (url.includes("/api/explore/featured")) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                success: true,
                data: {
                  featured: [],
                },
              }),
          });
        }
        if (url.includes("/api/explore/templates")) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                success: true,
                data: {
                  categories: [],
                  trackers: [],
                },
              }),
          });
        }
        return Promise.reject(new Error("Unknown URL"));
      });

      render(<ExploreContent />);

      await waitFor(() => {
        expect(screen.getByText("Template Library")).toBeInTheDocument();
      });

      // Page should still render even if followed trackers fails
      expect(screen.getByText("Template Library")).toBeInTheDocument();

      consoleErrorSpy.mockRestore();
    });
  });

  describe("Unauthenticated User", () => {
    it("should not display followed trackers section", async () => {
      const mockSupabase = {
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: null },
          }),
        },
      } as any;

      mockCreateBrowserClient.mockReturnValue(mockSupabase);

      (global.fetch as jest.Mock).mockImplementation((url: string) => {
        if (url.includes("/api/explore/featured")) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                success: true,
                data: {
                  featured: [],
                },
              }),
          });
        }
        if (url.includes("/api/explore/templates")) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                success: true,
                data: {
                  categories: [],
                  trackers: [],
                },
              }),
          });
        }
        return Promise.reject(new Error("Unknown URL"));
      });

      render(<ExploreContent />);

      await waitFor(() => {
        expect(screen.getByText("Template Library")).toBeInTheDocument();
      });

      // Should not see followed trackers section
      expect(
        screen.queryByText("Your Followed Trackers")
      ).not.toBeInTheDocument();

      // Should see other sections
      expect(screen.getByText("Template Library")).toBeInTheDocument();
    });
  });

  describe("Loading and Error States", () => {
    it("should display loading state", () => {
      const mockSupabase = {
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: null },
          }),
        },
      } as any;

      mockCreateBrowserClient.mockReturnValue(mockSupabase);

      (global.fetch as jest.Mock).mockImplementation(
        () =>
          new Promise(() => {
            // Never resolves
          })
      );

      render(<ExploreContent />);

      expect(screen.getByText(/Loading explore page/i)).toBeInTheDocument();
    });

    it("should display error state on fetch failure", async () => {
      const mockSupabase = {
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: null },
          }),
        },
      } as any;

      mockCreateBrowserClient.mockReturnValue(mockSupabase);

      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

      (global.fetch as jest.Mock).mockImplementation((url: string) => {
        if (url.includes("/api/explore/featured")) {
          return Promise.resolve({
            ok: false,
            status: 500,
          });
        }
        return Promise.reject(new Error("Unknown URL"));
      });

      render(<ExploreContent />);

      await waitFor(() => {
        expect(
          screen.getByText(/Failed to fetch featured trackers/i)
        ).toBeInTheDocument();
      });

      consoleErrorSpy.mockRestore();
    });
  });
});
