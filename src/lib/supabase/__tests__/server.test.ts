/**
 * Supabase Server Client Tests
 * Tests the createServerClient helper for server-side operations with Clerk auth
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";

// Mock dependencies before importing the module under test
jest.mock("@clerk/nextjs/server");
jest.mock("@supabase/supabase-js");
jest.mock("@/lib/env", () => ({
  clientEnv: {
    NEXT_PUBLIC_SUPABASE_URL: "https://test.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-anon-key",
  },
}));

const mockAuth = auth as jest.MockedFunction<typeof auth>;
const mockCreateClient = createClient as jest.MockedFunction<typeof createClient>;

// Import after mocks are set up
import { createServerClient, createServiceRoleClient } from "../server";

describe("createServerClient", () => {
  const mockSupabaseClient = {
    from: jest.fn(),
    auth: jest.fn(),
  };

  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();

    // Setup default mock return value for createClient
    mockCreateClient.mockReturnValue(mockSupabaseClient as any);
  });

  it("should create a Supabase client with Clerk token in Authorization header", async () => {
    const mockToken = "clerk-session-token-123";
    const mockGetToken = jest.fn().mockResolvedValue(mockToken);

    mockAuth.mockResolvedValue({
      userId: "user-123",
      getToken: mockGetToken,
    } as any);

    await createServerClient();

    // Verify auth() was called
    expect(mockAuth).toHaveBeenCalledTimes(1);

    // Verify getToken was called with supabase template
    expect(mockGetToken).toHaveBeenCalledWith({ template: "supabase" });

    // Verify createClient was called with correct config
    expect(mockCreateClient).toHaveBeenCalledWith(
      "https://test.supabase.co",
      "test-anon-key",
      {
        global: {
          headers: {
            Authorization: `Bearer ${mockToken}`,
          },
        },
      }
    );
  });

  it("should create unauthenticated client when no Clerk token", async () => {
    const mockGetToken = jest.fn().mockResolvedValue(null);

    mockAuth.mockResolvedValue({
      userId: null,
      getToken: mockGetToken,
    } as any);

    await createServerClient();

    // Verify auth() was called
    expect(mockAuth).toHaveBeenCalledTimes(1);

    // Verify getToken was called
    expect(mockGetToken).toHaveBeenCalledWith({ template: "supabase" });

    // Verify createClient was called without Authorization header
    expect(mockCreateClient).toHaveBeenCalledWith(
      "https://test.supabase.co",
      "test-anon-key",
      {
        global: {
          headers: {},
        },
      }
    );
  });

  it("should return the created Supabase client", async () => {
    const mockGetToken = jest.fn().mockResolvedValue("token");

    mockAuth.mockResolvedValue({
      userId: "user-123",
      getToken: mockGetToken,
    } as any);

    const result = await createServerClient();

    expect(result).toBe(mockSupabaseClient);
  });

  it("should handle missing NEXT_PUBLIC_SUPABASE_URL", async () => {
    // Mock env module to return undefined for URL
    jest.resetModules();
    jest.doMock("@/lib/env", () => ({
      clientEnv: {
        NEXT_PUBLIC_SUPABASE_URL: undefined,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-anon-key",
      },
    }));

    const mockGetToken = jest.fn().mockResolvedValue("token");
    mockAuth.mockResolvedValue({
      userId: "user-123",
      getToken: mockGetToken,
    } as any);

    // Re-import module with new mock
    const { createServerClient: createServerClientReimported } = await import("../server");

    await expect(createServerClientReimported()).rejects.toThrow(
      "NEXT_PUBLIC_SUPABASE_URL is not set"
    );
  });

  it("should handle missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", async () => {
    // Mock env module to return undefined for key
    jest.resetModules();
    jest.doMock("@/lib/env", () => ({
      clientEnv: {
        NEXT_PUBLIC_SUPABASE_URL: "https://test.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: undefined,
      },
    }));

    const mockGetToken = jest.fn().mockResolvedValue("token");
    mockAuth.mockResolvedValue({
      userId: "user-123",
      getToken: mockGetToken,
    } as any);

    // Re-import module with new mock
    const { createServerClient: createServerClientReimported } = await import("../server");

    await expect(createServerClientReimported()).rejects.toThrow(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set"
    );
  });
});

describe("createServiceRoleClient", () => {
  const mockSupabaseClient = {
    from: jest.fn(),
    auth: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockCreateClient.mockReturnValue(mockSupabaseClient as any);

    // Set service role key in process.env
    process.env.SUPABASE_SECRET_KEY = "test-service-role-key";
  });

  it("should create a Supabase client with service role key", () => {
    createServiceRoleClient();

    // Verify createClient was called with service role key (no global headers)
    expect(mockCreateClient).toHaveBeenCalledWith(
      "https://test.supabase.co",
      "test-service-role-key"
    );
  });

  it("should not call auth() - service role bypasses auth", () => {
    createServiceRoleClient();

    // Verify auth() was NOT called
    expect(mockAuth).not.toHaveBeenCalled();
  });

  it("should return the created Supabase client", () => {
    const result = createServiceRoleClient();

    expect(result).toBe(mockSupabaseClient);
  });

  it("should throw when SUPABASE_SECRET_KEY is not set", () => {
    delete process.env.SUPABASE_SECRET_KEY;

    expect(() => createServiceRoleClient()).toThrow(
      "SUPABASE_SECRET_KEY is not set"
    );
  });

  it("should throw when NEXT_PUBLIC_SUPABASE_URL is not set", () => {
    // Mock env module to return undefined for URL
    jest.resetModules();
    jest.doMock("@/lib/env", () => ({
      clientEnv: {
        NEXT_PUBLIC_SUPABASE_URL: undefined,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-anon-key",
      },
    }));

    // Re-import module with new mock
    const { createServiceRoleClient: createServiceRoleClientReimported } = require("../server");

    expect(() => createServiceRoleClientReimported()).toThrow(
      "NEXT_PUBLIC_SUPABASE_URL is not set"
    );
  });
});
