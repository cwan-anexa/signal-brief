/**
 * OAuth Callback Route Tests
 * Tests the /auth/callback route handler for OAuth flows
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest } from "next/server";

// Mock dependencies
const mockExchangeCodeForSession = jest.fn() as jest.MockedFunction<
  (code: string) => Promise<{ data: { session: any } | null; error: any | null }>
>;
const mockCreateServerClient = jest.fn() as jest.MockedFunction<any>;

jest.mock("@/lib/supabase/server", () => ({
  createServerClient: mockCreateServerClient,
}));

// Helper to create mock Next.js request
function createMockRequest(url: string): NextRequest {
  return new NextRequest(new URL(url));
}

describe("GET /auth/callback", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Default mock: successful Supabase client
    mockCreateServerClient.mockResolvedValue({
      auth: {
        exchangeCodeForSession: mockExchangeCodeForSession,
      },
    });
  });

  it("should redirect to /trackers on successful code exchange", async () => {
    // Mock successful code exchange
    mockExchangeCodeForSession.mockResolvedValue({
      data: { session: { access_token: "token123" } },
      error: null,
    });

    const { GET } = await import("../route");
    const request = createMockRequest(
      "http://localhost:3000/auth/callback?code=valid-code"
    );

    const response = await GET(request);

    expect(mockCreateServerClient).toHaveBeenCalledTimes(1);
    expect(mockExchangeCodeForSession).toHaveBeenCalledWith("valid-code");
    expect(response.status).toBe(307); // Temporary redirect
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/trackers"
    );
  });

  it("should redirect to /login with error when error_description param exists", async () => {
    const { GET } = await import("../route");
    const request = createMockRequest(
      "http://localhost:3000/auth/callback?error_description=Access%20denied"
    );

    const response = await GET(request);

    // Should not attempt code exchange when error_description exists
    expect(mockExchangeCodeForSession).not.toHaveBeenCalled();
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?error=Access%20denied"
    );
  });

  it("should redirect to /login with error when code exchange fails", async () => {
    // Mock failed code exchange
    mockExchangeCodeForSession.mockResolvedValue({
      data: { session: null },
      error: {
        message: "Invalid code",
        status: 400,
      },
    });

    const { GET } = await import("../route");
    const request = createMockRequest(
      "http://localhost:3000/auth/callback?code=invalid-code"
    );

    const response = await GET(request);

    expect(mockExchangeCodeForSession).toHaveBeenCalledWith("invalid-code");
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?error=Invalid%20code"
    );
  });

  it("should redirect to /login when no code is provided", async () => {
    const { GET } = await import("../route");
    const request = createMockRequest("http://localhost:3000/auth/callback");

    const response = await GET(request);

    expect(mockExchangeCodeForSession).not.toHaveBeenCalled();
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login"
    );
  });

  it("should handle special characters in error_description", async () => {
    const { GET } = await import("../route");
    const errorMessage = "Access denied: user@example.com";
    const request = createMockRequest(
      `http://localhost:3000/auth/callback?error_description=${encodeURIComponent(errorMessage)}`
    );

    const response = await GET(request);

    expect(response.headers.get("location")).toBe(
      `http://localhost:3000/login?error=${encodeURIComponent(errorMessage)}`
    );
  });

  it("should prioritize error_description over code param", async () => {
    // If both error_description and code exist, error_description takes precedence
    const { GET } = await import("../route");
    const request = createMockRequest(
      "http://localhost:3000/auth/callback?code=some-code&error_description=Provider%20error"
    );

    const response = await GET(request);

    // Should not attempt code exchange
    expect(mockExchangeCodeForSession).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?error=Provider%20error"
    );
  });

  it("should preserve origin from request URL in redirects", async () => {
    mockExchangeCodeForSession.mockResolvedValue({
      data: { session: { access_token: "token123" } },
      error: null,
    });

    const { GET } = await import("../route");
    const request = createMockRequest(
      "https://example.com/auth/callback?code=valid-code"
    );

    const response = await GET(request);

    expect(response.headers.get("location")).toBe("https://example.com/trackers");
  });

  it("should handle code exchange errors with complex error objects", async () => {
    mockExchangeCodeForSession.mockResolvedValue({
      data: { session: null },
      error: {
        message: "Network error: timeout exceeded",
        status: 500,
        name: "FetchError",
      },
    });

    const { GET } = await import("../route");
    const request = createMockRequest(
      "http://localhost:3000/auth/callback?code=test-code"
    );

    const response = await GET(request);

    expect(response.headers.get("location")).toContain("/login?error=");
    expect(decodeURIComponent(response.headers.get("location")!)).toContain(
      "Network error"
    );
  });

  describe("Anonymous Session Cookie Handling", () => {
    it("should delete anonymous session cookie on successful login", async () => {
      // Mock successful code exchange
      mockExchangeCodeForSession.mockResolvedValue({
        data: { session: { access_token: "token123" } },
        error: null,
      });

      const { GET } = await import("../route");
      const request = createMockRequest(
        "http://localhost:3000/auth/callback?code=valid-code"
      );

      // Simulate existing anonymous cookie
      request.cookies.set("anon_session", "existing-anon-id");

      const response = await GET(request);

      // Verify successful redirect
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe(
        "http://localhost:3000/trackers"
      );

      // Verify anonymous session cookie is deleted
      // Cookie deletion is done by setting an empty value or maxAge=0
      const setCookieHeader = response.headers.get("set-cookie");
      expect(setCookieHeader).toContain("anon_session=");
      // When deleted, cookie should have empty value or negative maxAge
      expect(
        setCookieHeader?.includes("anon_session=;") ||
          setCookieHeader?.includes("Max-Age=0") ||
          setCookieHeader?.includes("max-age=0")
      ).toBe(true);
    });

    it("should NOT delete anonymous session cookie when login fails", async () => {
      // Mock failed code exchange
      mockExchangeCodeForSession.mockResolvedValue({
        data: { session: null },
        error: {
          message: "Invalid code",
          status: 400,
        },
      });

      const { GET } = await import("../route");
      const request = createMockRequest(
        "http://localhost:3000/auth/callback?code=invalid-code"
      );

      // Simulate existing anonymous cookie
      request.cookies.set("anon_session", "existing-anon-id");

      const response = await GET(request);

      // Verify error redirect
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/login?error=");

      // Verify anonymous session cookie is NOT deleted
      const setCookieHeader = response.headers.get("set-cookie");
      // Should either have no set-cookie header or not touch anon_session
      if (setCookieHeader) {
        expect(setCookieHeader).not.toContain("anon_session=;");
      }
    });

    it("should NOT delete anonymous session cookie when error_description exists", async () => {
      const { GET } = await import("../route");
      const request = createMockRequest(
        "http://localhost:3000/auth/callback?error_description=Access%20denied"
      );

      // Simulate existing anonymous cookie
      request.cookies.set("anon_session", "existing-anon-id");

      const response = await GET(request);

      // Verify error redirect
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/login?error=");

      // Verify anonymous session cookie is NOT deleted
      const setCookieHeader = response.headers.get("set-cookie");
      if (setCookieHeader) {
        expect(setCookieHeader).not.toContain("anon_session=;");
      }
    });
  });
});
