/**
 * Resend Email Client Tests
 * Tests the lazy-loaded client and helper functions
 */

import { describe, it, expect, beforeEach } from "@jest/globals";

// Mock the env module
jest.mock("@/lib/env", () => ({
  serverEnv: {
    RESEND_API_KEY: "re_test_key_123",
    RESEND_FROM: "test@example.com",
  },
}));

// Mock the Resend module with proper structure
jest.mock("resend", () => ({
  Resend: jest.fn(function (apiKey: string) {
    return {
      emails: {
        send: jest.fn(async () => ({
          data: { id: "email_123" },
          error: null,
        })),
      },
    };
  }),
}));

// Import after mocking
import { resend, getFromEmail } from "../client";

describe("Resend Email Client", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("resend client proxy", () => {
    it("should be an object", () => {
      expect(typeof resend).toBe("object");
    });

    it("should have emails property when accessed", () => {
      // Accessing through proxy should trigger lazy-loading
      expect(resend.emails).toBeDefined();
      expect(typeof resend.emails).toBe("object");
    });

    it("should expose send method on emails", () => {
      // The proxy should expose the send method
      expect(typeof resend.emails.send).toBe("function");
    });

    it("should allow calling send method", async () => {
      const result = await resend.emails.send({
        from: "test@example.com",
        to: "user@example.com",
        subject: "Test",
        html: "<p>Test</p>",
      });

      expect(result).toBeDefined();
      expect(result.data?.id).toBe("email_123");
    });
  });

  describe("getFromEmail()", () => {
    it("should return configured RESEND_FROM", () => {
      const from = getFromEmail();
      expect(from).toBe("test@example.com");
    });

    it("should return a valid email format", () => {
      const from = getFromEmail();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      expect(from).toMatch(emailRegex);
    });
  });
});
