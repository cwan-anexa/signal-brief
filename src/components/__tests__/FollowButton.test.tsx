/**
 * FollowButton Component Tests
 * Tests for the follow/unfollow button component
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { FollowButton } from "../FollowButton";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";

// Mock dependencies
jest.mock("@/lib/supabase/browser");
jest.mock("next/navigation");

const mockPush = jest.fn();
const mockFetch = jest.fn();

// Build a mock supabase instance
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
});

describe("FollowButton", () => {
  const briefConfigId = "tracker_123";

  describe("Unauthenticated state", () => {
    beforeEach(() => {
      // Mock auth: loaded but no user
      (useAuth as jest.MockedFunction<typeof useAuth>).mockReturnValue({
        userId: null,
        isLoaded: true,
        isSignedIn: false,
        getToken: jest.fn().mockResolvedValue(null),
      } as ReturnType<typeof useAuth>);

      const { useSupabaseClient } = jest.requireMock(
        "@/lib/supabase/browser",
      ) as { useSupabaseClient: jest.Mock };
      useSupabaseClient.mockReturnValue(makeMockSupabase(null));
    });

    it("shows Follow button for unauthenticated users", async () => {
      render(<FollowButton briefConfigId={briefConfigId} />);

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /follow/i }),
        ).toBeInTheDocument();
      });
    });

    it("redirects to sign-in when clicked while unauthenticated", async () => {
      render(<FollowButton briefConfigId={briefConfigId} />);

      await waitFor(() => {
        const button = screen.getByRole("button", { name: /follow/i });
        fireEvent.click(button);
      });

      expect(mockPush).toHaveBeenCalledWith(
        expect.stringContaining("/sign-in"),
      );
    });
  });

  describe("Authenticated - Not following", () => {
    beforeEach(() => {
      (useAuth as jest.MockedFunction<typeof useAuth>).mockReturnValue({
        userId: "user_123",
        isLoaded: true,
        isSignedIn: true,
        getToken: jest.fn().mockResolvedValue("mock-token"),
      } as ReturnType<typeof useAuth>);

      const { useSupabaseClient } = jest.requireMock(
        "@/lib/supabase/browser",
      ) as { useSupabaseClient: jest.Mock };
      useSupabaseClient.mockReturnValue(makeMockSupabase(null));
    });

    it("shows Follow button when not following", async () => {
      render(<FollowButton briefConfigId={briefConfigId} />);

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /follow/i }),
        ).toBeInTheDocument();
      });
    });
  });

  describe("Authenticated - Following", () => {
    beforeEach(() => {
      (useAuth as jest.MockedFunction<typeof useAuth>).mockReturnValue({
        userId: "user_123",
        isLoaded: true,
        isSignedIn: true,
        getToken: jest.fn().mockResolvedValue("mock-token"),
      } as ReturnType<typeof useAuth>);

      const { useSupabaseClient } = jest.requireMock(
        "@/lib/supabase/browser",
      ) as { useSupabaseClient: jest.Mock };
      useSupabaseClient.mockReturnValue(
        makeMockSupabase({ id: "subscription_123" }),
      );
    });

    it("shows Following button when following", async () => {
      render(<FollowButton briefConfigId={briefConfigId} />);

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /following/i }),
        ).toBeInTheDocument();
      });
    });

    it("shows Unfollow on hover", async () => {
      render(<FollowButton briefConfigId={briefConfigId} />);

      await waitFor(async () => {
        const button = screen.getByRole("button", { name: /following/i });
        fireEvent.mouseEnter(button);
      });

      await waitFor(() => {
        expect(
          screen.getByRole("button", { name: /unfollow/i }),
        ).toBeInTheDocument();
      });
    });
  });

  describe("Variant and size props", () => {
    beforeEach(() => {
      (useAuth as jest.MockedFunction<typeof useAuth>).mockReturnValue({
        userId: null,
        isLoaded: true,
        isSignedIn: false,
        getToken: jest.fn().mockResolvedValue(null),
      } as ReturnType<typeof useAuth>);

      const { useSupabaseClient } = jest.requireMock(
        "@/lib/supabase/browser",
      ) as { useSupabaseClient: jest.Mock };
      useSupabaseClient.mockReturnValue(makeMockSupabase(null));
    });

    it("applies custom variant to the button element", async () => {
      render(<FollowButton briefConfigId={briefConfigId} variant="default" />);

      await waitFor(() => {
        const button = screen.getByRole("button", { name: /follow/i });
        expect(button).toHaveAttribute("data-variant", "default");
      });
    });

    it("applies custom size to the button element", async () => {
      render(<FollowButton briefConfigId={briefConfigId} size="sm" />);

      await waitFor(() => {
        const button = screen.getByRole("button", { name: /follow/i });
        expect(button).toHaveAttribute("data-size", "sm");
      });
    });

    it("uses outline variant by default when not following", async () => {
      render(<FollowButton briefConfigId={briefConfigId} />);

      await waitFor(() => {
        const button = screen.getByRole("button", { name: /follow/i });
        expect(button).toHaveAttribute("data-variant", "outline");
      });
    });

    it("uses default size by default", async () => {
      render(<FollowButton briefConfigId={briefConfigId} />);

      await waitFor(() => {
        const button = screen.getByRole("button", { name: /follow/i });
        expect(button).toHaveAttribute("data-size", "default");
      });
    });
  });
});
