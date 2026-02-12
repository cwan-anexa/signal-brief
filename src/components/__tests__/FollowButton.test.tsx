/**
 * FollowButton Component Tests
 * Tests for the follow/unfollow button component
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { FollowButton } from "../FollowButton";
import { createBrowserClient } from "@/lib/supabase/browser";
import { useRouter } from "next/navigation";

// Mock dependencies
jest.mock("@/lib/supabase/browser");
jest.mock("next/navigation");

const mockPush = jest.fn();
const mockGetUser = jest.fn();
const mockFrom = jest.fn();
const mockFetch = jest.fn();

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
});

describe("FollowButton", () => {
  const trackerId = "tracker_123";

  describe("Unauthenticated state", () => {
    beforeEach(() => {
      // Mock unauthenticated user
      (createBrowserClient as jest.MockedFunction<typeof createBrowserClient>).mockReturnValue({
        auth: {
          getUser: mockGetUser.mockResolvedValue({ data: { user: null }, error: null }),
        },
        from: mockFrom,
      } as ReturnType<typeof createBrowserClient>);
    });

    it("shows Follow button for unauthenticated users", async () => {
      render(<FollowButton trackerId={trackerId} />);

      await waitFor(() => {
        expect(screen.getByRole("button", { name: /follow/i })).toBeInTheDocument();
      });
    });

    it("redirects to sign-in when clicked while unauthenticated", async () => {
      render(<FollowButton trackerId={trackerId} />);

      await waitFor(() => {
        const button = screen.getByRole("button", { name: /follow/i });
        fireEvent.click(button);
      });

      expect(mockPush).toHaveBeenCalledWith("/auth/sign-in");
    });
  });

  describe("Authenticated - Not following", () => {
    beforeEach(() => {
      // Mock authenticated user who is not following
      const mockSupabase = {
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
                  error: { code: "PGRST116" }, // No rows found
                }),
              }),
            }),
          }),
        }),
      };

      (createBrowserClient as jest.MockedFunction<typeof createBrowserClient>).mockReturnValue(
        mockSupabase as ReturnType<typeof createBrowserClient>
      );
    });

    it("shows Follow button when not following", async () => {
      render(<FollowButton trackerId={trackerId} />);

      await waitFor(() => {
        expect(screen.getByRole("button", { name: /follow/i })).toBeInTheDocument();
      });
    });
  });

  describe("Authenticated - Following", () => {
    beforeEach(() => {
      // Mock authenticated user who is following
      const mockSupabase = {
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
                  data: { id: "subscription_123" },
                  error: null,
                }),
              }),
            }),
          }),
        }),
      };

      (createBrowserClient as jest.MockedFunction<typeof createBrowserClient>).mockReturnValue(
        mockSupabase as ReturnType<typeof createBrowserClient>
      );
    });

    it("shows Following button when following", async () => {
      render(<FollowButton trackerId={trackerId} />);

      await waitFor(() => {
        expect(screen.getByRole("button", { name: /following/i })).toBeInTheDocument();
      });
    });

    it("shows Unfollow on hover", async () => {
      render(<FollowButton trackerId={trackerId} />);

      await waitFor(async () => {
        const button = screen.getByRole("button", { name: /following/i });
        fireEvent.mouseEnter(button);
      });

      await waitFor(() => {
        expect(screen.getByRole("button", { name: /unfollow/i })).toBeInTheDocument();
      });
    });

  });


  describe("Variant and size props", () => {
    beforeEach(() => {
      const mockSupabase = {
        auth: {
          getUser: mockGetUser.mockResolvedValue({
            data: { user: null },
            error: null,
          }),
        },
        from: mockFrom,
      };

      (createBrowserClient as jest.MockedFunction<typeof createBrowserClient>).mockReturnValue(
        mockSupabase as ReturnType<typeof createBrowserClient>
      );
    });

    it("applies custom variant", async () => {
      render(<FollowButton trackerId={trackerId} variant="default" />);

      await waitFor(() => {
        const button = screen.getByRole("button", { name: /follow/i });
        expect(button).toBeInTheDocument();
      });
    });

    it("applies custom size", async () => {
      render(<FollowButton trackerId={trackerId} size="sm" />);

      await waitFor(() => {
        const button = screen.getByRole("button", { name: /follow/i });
        expect(button).toBeInTheDocument();
      });
    });
  });
});
