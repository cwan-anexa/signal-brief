/**
 * Tests for getActor() - Actor Identification
 *
 * Key Test Scenarios:
 * 1. Authenticated user returns UserActor
 * 2. Anonymous user with session cookie returns AnonActor
 * 3. No auth and no session returns fallback AnonActor
 * 4. Type guards work correctly
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { getActor, isUserActor, isAnonActor } from "@/lib/auth/get-user";

// Mock dependencies
jest.mock("@/lib/supabase/server", () => ({
  createServerClient: jest.fn(),
}));

jest.mock("@/lib/auth/anonymous", () => ({
  getAnonSessionId: jest.fn(),
  ANON_COOKIE_NAME: "anon_session",
}));

jest.mock("next/headers", () => ({
  cookies: jest.fn(),
}));

import { createServerClient } from "@/lib/supabase/server";
import { getAnonSessionId } from "@/lib/auth/anonymous";
import { cookies } from "next/headers";

describe("getActor()", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Authenticated User", () => {
    it("returns UserActor when user is authenticated", async () => {
      // Mock Supabase auth.getUser() success
      const mockUserId = "user-123";
      jest.mocked(createServerClient).mockResolvedValue({
        auth: {
          getUser: jest.fn<() => Promise<any>>().mockResolvedValue({
            data: { user: { id: mockUserId } },
            error: null,
          }),
        },
      } as any);

      const actor = await getActor();

      expect(actor).toEqual({
        actorType: "user",
        userId: mockUserId,
      });
      expect(isUserActor(actor)).toBe(true);
      expect(isAnonActor(actor)).toBe(false);

      // Should not check anonymous session if user is authenticated
      expect(getAnonSessionId).not.toHaveBeenCalled();
    });

    it("returns UserActor with correct userId", async () => {
      const mockUserId = "abc-def-ghi";
      jest.mocked(createServerClient).mockResolvedValue({
        auth: {
          getUser: jest.fn<() => Promise<any>>().mockResolvedValue({
            data: { user: { id: mockUserId, email: "test@example.com" } },
            error: null,
          }),
        },
      } as any);

      const actor = await getActor();

      if (isUserActor(actor)) {
        expect(actor.userId).toBe(mockUserId);
      } else {
        throw new Error("Expected UserActor");
      }
    });
  });

  describe("Anonymous User", () => {
    it("returns AnonActor when user is not authenticated but has session", async () => {
      const mockAnonId = "anon-session-123";

      // Mock Supabase auth.getUser() failure (not authenticated)
      jest.mocked(createServerClient).mockResolvedValue({
        auth: {
          getUser: jest.fn<() => Promise<any>>().mockResolvedValue({
            data: { user: null },
            error: { message: "Not authenticated" },
          }),
        },
      } as any);

      // Mock anonymous session exists
      jest.mocked(getAnonSessionId).mockResolvedValue(mockAnonId);

      const actor = await getActor();

      expect(actor).toEqual({
        actorType: "anon",
        anonId: mockAnonId,
      });
      expect(isAnonActor(actor)).toBe(true);
      expect(isUserActor(actor)).toBe(false);
    });

    it("creates fallback session when no session exists", async () => {
      // Mock Supabase auth.getUser() failure
      jest.mocked(createServerClient).mockResolvedValue({
        auth: {
          getUser: jest.fn<() => Promise<any>>().mockResolvedValue({
            data: { user: null },
            error: { message: "Not authenticated" },
          }),
        },
      } as any);

      // Mock no anonymous session
      jest.mocked(getAnonSessionId).mockResolvedValue(undefined);

      // Mock cookies() to allow setting new session
      const mockSet = jest.fn();
      jest.mocked(cookies).mockResolvedValue({
        set: mockSet,
        get: jest.fn(),
        getAll: jest.fn(),
        has: jest.fn(),
        delete: jest.fn(),
      } as any);

      const actor = await getActor();

      expect(actor.actorType).toBe("anon");
      expect(isAnonActor(actor)).toBe(true);
      if (isAnonActor(actor)) {
        expect(actor.anonId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i); // UUID v4 format
      }

      // Verify cookie was set
      expect(mockSet).toHaveBeenCalledWith(
        "anon_session",
        expect.any(String),
        expect.objectContaining({
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        })
      );
    });

    it("returns AnonActor with correct anonId from cookie", async () => {
      const mockAnonId = "550e8400-e29b-41d4-a716-446655440000";

      jest.mocked(createServerClient).mockResolvedValue({
        auth: {
          getUser: jest.fn<() => Promise<any>>().mockResolvedValue({
            data: { user: null },
            error: { message: "Not authenticated" },
          }),
        },
      } as any);

      jest.mocked(getAnonSessionId).mockResolvedValue(mockAnonId);

      const actor = await getActor();

      if (isAnonActor(actor)) {
        expect(actor.anonId).toBe(mockAnonId);
      } else {
        throw new Error("Expected AnonActor");
      }
    });
  });

  describe("Type Guards", () => {
    it("isUserActor() returns true for UserActor", async () => {
      jest.mocked(createServerClient).mockResolvedValue({
        auth: {
          getUser: jest.fn<() => Promise<any>>().mockResolvedValue({
            data: { user: { id: "user-123" } },
            error: null,
          }),
        },
      } as any);

      const actor = await getActor();

      expect(isUserActor(actor)).toBe(true);
      expect(isAnonActor(actor)).toBe(false);

      // TypeScript should narrow the type
      if (isUserActor(actor)) {
        expect(actor.userId).toBeDefined();
        // @ts-expect-error anonId doesn't exist on UserActor
        expect(actor.anonId).toBeUndefined();
      }
    });

    it("isAnonActor() returns true for AnonActor", async () => {
      jest.mocked(createServerClient).mockResolvedValue({
        auth: {
          getUser: jest.fn<() => Promise<any>>().mockResolvedValue({
            data: { user: null },
            error: { message: "Not authenticated" },
          }),
        },
      } as any);

      jest.mocked(getAnonSessionId).mockResolvedValue("anon-123");

      const actor = await getActor();

      expect(isAnonActor(actor)).toBe(true);
      expect(isUserActor(actor)).toBe(false);

      // TypeScript should narrow the type
      if (isAnonActor(actor)) {
        expect(actor.anonId).toBeDefined();
        // @ts-expect-error userId doesn't exist on AnonActor
        expect(actor.userId).toBeUndefined();
      }
    });
  });

  describe("Error Handling", () => {
    it("handles Supabase auth errors gracefully", async () => {
      // Mock auth error (network issue, etc.)
      jest.mocked(createServerClient).mockResolvedValue({
        auth: {
          getUser: jest.fn<() => Promise<any>>().mockResolvedValue({
            data: { user: null },
            error: { message: "Network error" },
          }),
        },
      } as any);

      jest.mocked(getAnonSessionId).mockResolvedValue("anon-123");

      // Should fallback to anonymous actor
      const actor = await getActor();

      expect(actor.actorType).toBe("anon");
      expect(isAnonActor(actor)).toBe(true);
    });

    it("handles missing user data gracefully", async () => {
      // Mock user is null but no error (edge case)
      jest.mocked(createServerClient).mockResolvedValue({
        auth: {
          getUser: jest.fn<() => Promise<any>>().mockResolvedValue({
            data: { user: null },
            error: null,
          }),
        },
      } as any);

      jest.mocked(getAnonSessionId).mockResolvedValue("anon-123");

      const actor = await getActor();

      expect(actor.actorType).toBe("anon");
    });

    it("handles cookie setting failure gracefully", async () => {
      // Mock auth failure
      jest.mocked(createServerClient).mockResolvedValue({
        auth: {
          getUser: jest.fn<() => Promise<any>>().mockResolvedValue({
            data: { user: null },
            error: { message: "Not authenticated" },
          }),
        },
      } as any);

      // Mock no existing session
      jest.mocked(getAnonSessionId).mockResolvedValue(undefined);

      // Mock cookies().set() to throw error (cookies disabled)
      const mockSet = jest.fn().mockImplementation(() => {
        throw new Error("Cookies disabled");
      });
      jest.mocked(cookies).mockResolvedValue({
        set: mockSet,
        get: jest.fn(),
        getAll: jest.fn(),
        has: jest.fn(),
        delete: jest.fn(),
      } as any);

      // Should still return a session ID (just won't persist)
      const actor = await getActor();

      expect(actor.actorType).toBe("anon");
      if (isAnonActor(actor)) {
        expect(actor.anonId).toMatch(/^[0-9a-f-]+$/); // Valid UUID
      }
      expect(mockSet).toHaveBeenCalled(); // Attempted to set cookie
    });
  });
});
