/**
 * Supabase Server Client Tests
 * Tests the createServerClient helper for server-side operations
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// Mock dependencies before importing the module under test
jest.mock("@supabase/ssr");
jest.mock("next/headers");
jest.mock("@/lib/env", () => ({
  clientEnv: {
    NEXT_PUBLIC_SUPABASE_URL: "https://test.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-anon-key",
  },
}));

import { createServerClient } from "../server";
import { createServerClient as mockCreateSSRClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const mockCreateClient = mockCreateSSRClient as jest.MockedFunction<typeof mockCreateSSRClient>;
const mockCookies = cookies as jest.MockedFunction<typeof cookies>;

describe("createServerClient", () => {
  const mockGetAll = jest.fn();
  const mockSet = jest.fn();
  const mockCookieStore = {
    getAll: mockGetAll,
    set: mockSet,
  };

  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();

    // Setup default mock implementations
    mockCookies.mockResolvedValue(mockCookieStore as any);
    mockGetAll.mockReturnValue([]);

    // Mock return value for createServerClient
    mockCreateClient.mockReturnValue({
      from: jest.fn(),
      auth: jest.fn(),
    } as any);
  });

  it("should create a Supabase client with correct configuration", async () => {
    await createServerClient();

    expect(mockCookies).toHaveBeenCalledTimes(1);
    expect(mockCreateClient).toHaveBeenCalledWith(
      expect.any(String), // URL from env
      expect.any(String), // Key from env
      expect.objectContaining({
        cookies: expect.objectContaining({
          getAll: expect.any(Function),
          setAll: expect.any(Function),
        }),
      })
    );
  });

  it("should call cookies.getAll() when cookie getAll handler is invoked", async () => {
    const mockCookieData = [
      { name: "session", value: "token123" },
      { name: "auth", value: "auth456" },
    ];
    mockGetAll.mockReturnValue(mockCookieData);

    await createServerClient();

    // Get the cookies configuration passed to createServerClient
    const cookiesConfig = mockCreateClient.mock.calls[0][2].cookies;

    // Call the getAll handler
    const result = cookiesConfig.getAll();

    expect(mockGetAll).toHaveBeenCalled();
    expect(result).toEqual(mockCookieData);
  });

  it("should call cookies.set() for each cookie when setAll handler is invoked", async () => {
    await createServerClient();

    // Get the cookies configuration passed to createServerClient
    const cookiesConfig = mockCreateClient.mock.calls[0][2].cookies;

    const cookiesToSet = [
      {
        name: "session",
        value: "new-token",
        options: { httpOnly: true, secure: true },
      },
      {
        name: "auth",
        value: "new-auth",
        options: { httpOnly: true },
      },
    ];

    // Call the setAll handler
    cookiesConfig.setAll?.(cookiesToSet);

    expect(mockSet).toHaveBeenCalledTimes(2);
    expect(mockSet).toHaveBeenNthCalledWith(
      1,
      "session",
      "new-token",
      { httpOnly: true, secure: true }
    );
    expect(mockSet).toHaveBeenNthCalledWith(
      2,
      "auth",
      "new-auth",
      { httpOnly: true }
    );
  });

  it("should handle errors in setAll gracefully (Server Component context)", async () => {
    // Simulate Server Component context where cookie.set() throws
    mockSet.mockImplementation(() => {
      throw new Error("Cannot set cookies in Server Component");
    });

    await createServerClient();

    const cookiesConfig = mockCreateClient.mock.calls[0][2].cookies;

    const cookiesToSet = [
      { name: "session", value: "token", options: {} },
    ];

    // Should not throw - errors are caught
    expect(() => {
      cookiesConfig.setAll?.(cookiesToSet);
    }).not.toThrow();
  });

  it("should return the created Supabase client", async () => {
    const mockClient = {
      from: jest.fn(),
      auth: { signIn: jest.fn() },
    };
    mockCreateClient.mockReturnValue(mockClient);

    const result = await createServerClient();

    expect(result).toBe(mockClient);
  });
});
