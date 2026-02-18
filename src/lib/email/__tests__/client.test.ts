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
    it("should call send with correct parameters and return email id", async () => {
      const params = {
        from: "test@example.com",
        to: "user@example.com",
        subject: "Test",
        html: "<p>Test</p>",
      };

      const result = await resend.emails.send(params);

      expect(result.data?.id).toBe("email_123");
      expect(result.error).toBeNull();
    });

    it("should return response data when send succeeds", async () => {
      const result = await resend.emails.send({
        from: "sender@example.com",
        to: "recipient@example.com",
        subject: "Hello",
        html: "<p>Hello</p>",
      });

      expect(result.data).toBeDefined();
      expect(result.data?.id).toBe("email_123");
    });

    it("should expose a callable send method on emails", async () => {
      const sendFn = resend.emails.send;
      const result = await sendFn({
        from: "test@example.com",
        to: "user@example.com",
        subject: "Direct call",
        html: "<p>Direct</p>",
      });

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
