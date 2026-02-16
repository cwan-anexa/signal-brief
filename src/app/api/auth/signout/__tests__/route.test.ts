/**
 * Sign Out API Route Tests
 *
 * Tests for POST /api/auth/signout endpoint.
 * Validates auth session clearing and cookie management.
 */

// Mock environment variables before importing modules
jest.mock("@/lib/env", () => ({
  clientEnv: {
    NEXT_PUBLIC_SUPABASE_URL: "https://test.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-anon-key",
  },
}));

// Mock Supabase server client
jest.mock("@/lib/supabase/server");

import { POST } from "../route";
import { createServerClient } from "@/lib/supabase/server";

const mockCreateServerClient = createServerClient as jest.MockedFunction<
  typeof createServerClient
>;

describe("POST /api/auth/signout", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("successful sign out", () => {
    it("should sign out user and return success", async () => {
      const mockSupabase = {
        auth: {
          signOut: jest.fn().mockResolvedValue({
            error: null,
          }),
        },
      } as any;

      mockCreateServerClient.mockResolvedValue(mockSupabase);

      const response = await POST();
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(mockSupabase.auth.signOut).toHaveBeenCalledTimes(1);
    });

    it("should clear auth cookies via Supabase client", async () => {
      const mockSignOut = jest.fn().mockResolvedValue({ error: null });
      const mockSupabase = {
        auth: {
          signOut: mockSignOut,
        },
      } as any;

      mockCreateServerClient.mockResolvedValue(mockSupabase);

      await POST();

      // Verify signOut was called (which handles cookie clearing internally)
      expect(mockSignOut).toHaveBeenCalled();
    });

    it("should clear onboarding cookie on successful sign out", async () => {
      const mockSupabase = {
        auth: {
          signOut: jest.fn().mockResolvedValue({
            error: null,
          }),
        },
      } as any;

      mockCreateServerClient.mockResolvedValue(mockSupabase);

      const response = await POST();
      const data = await response.json();

      // Verify success response clears onboarding cookie
      // Prevents cross-account pollution (User A signs out → User B signs up)
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      const setCookie = response.headers.get("set-cookie");
      expect(setCookie).toContain("onboarding-complete");
    });
  });

  describe("error handling", () => {
    it("should return 500 when signOut fails", async () => {
      const mockSupabase = {
        auth: {
          signOut: jest.fn().mockResolvedValue({
            error: {
              message: "Failed to sign out",
              status: 500,
            },
          }),
        },
      } as any;

      mockCreateServerClient.mockResolvedValue(mockSupabase);

      const response = await POST();
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("Failed to sign out");
    });

    it("should handle Supabase client creation errors", async () => {
      mockCreateServerClient.mockRejectedValue(
        new Error("Supabase connection failed")
      );

      const response = await POST();
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("Internal server error");
    });

    it("should handle unexpected errors during sign out", async () => {
      const mockSupabase = {
        auth: {
          signOut: jest.fn().mockRejectedValue(new Error("Network error")),
        },
      } as any;

      mockCreateServerClient.mockResolvedValue(mockSupabase);

      const response = await POST();
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe("Internal server error");
    });
  });

  describe("edge cases", () => {
    it("should handle sign out when no user is logged in", async () => {
      // Supabase signOut succeeds even if no user is logged in
      const mockSupabase = {
        auth: {
          signOut: jest.fn().mockResolvedValue({
            error: null,
          }),
        },
      } as any;

      mockCreateServerClient.mockResolvedValue(mockSupabase);

      const response = await POST();
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });

    it("should handle null error from Supabase", async () => {
      const mockSupabase = {
        auth: {
          signOut: jest.fn().mockResolvedValue({
            error: null,
          }),
        },
      } as any;

      mockCreateServerClient.mockResolvedValue(mockSupabase);

      const response = await POST();
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  describe("logging", () => {
    it("should log error when sign out fails", async () => {
      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

      const mockError = { message: "Sign out failed" };
      const mockSupabase = {
        auth: {
          signOut: jest.fn().mockResolvedValue({
            error: mockError,
          }),
        },
      } as any;

      mockCreateServerClient.mockResolvedValue(mockSupabase);

      await POST();

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Sign out error:",
        mockError
      );

      consoleErrorSpy.mockRestore();
    });

    it("should log error when unexpected exception occurs", async () => {
      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});

      const mockError = new Error("Database connection lost");
      mockCreateServerClient.mockRejectedValue(mockError);

      await POST();

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Signout endpoint error:",
        mockError
      );

      consoleErrorSpy.mockRestore();
    });
  });
});
