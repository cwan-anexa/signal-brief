/**
 * Send Test Email Route Tests
 * Tests the test email endpoint functionality
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest } from "next/server";

// Mock @react-email/components - render() requires browser APIs unavailable in Node
jest.mock("@react-email/components", () => ({
  render: jest.fn().mockResolvedValue("<html><body>Test Email</body></html>"),
  Body: jest.fn(),
  Button: jest.fn(),
  Container: jest.fn(),
  Head: jest.fn(),
  Hr: jest.fn(),
  Html: jest.fn(),
  Img: jest.fn(),
  Link: jest.fn(),
  Preview: jest.fn(),
  Row: jest.fn(),
  Section: jest.fn(),
  Text: jest.fn(),
}));

// Mock BriefEmail to avoid JSX rendering in Node test environment
jest.mock("@/lib/email/templates/brief-email", () => ({
  BriefEmail: jest.fn(() => null),
}));

// Mock dependencies before importing the route
jest.mock("@/lib/email/client", () => ({
  resend: {
    emails: {
      send: jest.fn(),
    },
  },
  getFromEmail: jest.fn(() => "test@example.com"),
}));

jest.mock("@/lib/env", () => ({
  serverEnv: {
    NODE_ENV: "development",
    RESEND_API_KEY: "re_test_key_123",
    RESEND_FROM: "test@example.com",
  },
}));

jest.mock("@/lib/logging/logger", () => ({
  createLogger: jest.fn(() => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  })),
}));

// Import after mocking
import { POST } from "../route";
import { resend, getFromEmail } from "@/lib/email/client";
import { serverEnv } from "@/lib/env";

const mockResendSend = resend.emails.send as jest.MockedFunction<any>;
const mockGetFromEmail = getFromEmail as jest.MockedFunction<
  typeof getFromEmail
>;

describe("POST /api/dev/send-test-email", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetFromEmail.mockReturnValue("test@example.com");
  });

  describe("successful email send", () => {
    it("should send test email and return success response", async () => {
      mockResendSend.mockResolvedValueOnce({
        data: { id: "email_123" },
        error: null,
        headers: {},
      });

      const request = new NextRequest(
        "http://localhost:3000/api/dev/send-test-email",
        {
          method: "POST",
          body: JSON.stringify({ to: "user@example.com" }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.message).toBe("Test email sent successfully");
      expect(data.data.emailId).toBe("email_123");
      expect(data.data.from).toBe("test@example.com");
      expect(data.data.to).toBe("user@example.com");
      expect(data.requestId).toBeDefined();

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          from: "test@example.com",
          to: "user@example.com",
          subject: expect.stringContaining("AI Intelligence Briefing"),
          html: expect.any(String),
        }),
      );
    });

    it("should use sender email from getFromEmail()", async () => {
      mockResendSend.mockResolvedValueOnce({
        data: { id: "email_123" },
        error: null,
        headers: {},
      });
      mockGetFromEmail.mockReturnValue("noreply@domain.com");

      const request = new NextRequest(
        "http://localhost:3000/api/dev/send-test-email",
        {
          method: "POST",
          body: JSON.stringify({ to: "user@example.com" }),
        },
      );

      await POST(request);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          from: "noreply@domain.com",
        }),
      );
    });
  });

  describe("validation errors", () => {
    it("should return 400 for invalid email", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/dev/send-test-email",
        {
          method: "POST",
          body: JSON.stringify({ to: "not-an-email" }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("BAD_REQUEST");
      expect(data.message).toBe("Invalid request body");
      expect(data.details).toBeDefined();
    });

    it("should return 400 for missing 'to' field", async () => {
      const request = new NextRequest(
        "http://localhost:3000/api/dev/send-test-email",
        {
          method: "POST",
          body: JSON.stringify({}),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("BAD_REQUEST");
    });
  });

  describe("Resend API errors", () => {
    it("should return 500 for Resend API errors", async () => {
      mockResendSend.mockResolvedValueOnce({
        data: null,
        error: {
          message: "Rate limit exceeded",
          name: "rate_limit_exceeded",
          statusCode: 429,
        },
        headers: {},
      });

      const request = new NextRequest(
        "http://localhost:3000/api/dev/send-test-email",
        {
          method: "POST",
          body: JSON.stringify({ to: "user@example.com" }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.success).toBe(false);
      expect(data.code).toBe("UPSTREAM_ERROR");
    });

    it("should handle thrown exceptions", async () => {
      const error = new Error("Network error");
      mockResendSend.mockRejectedValueOnce(error);

      const request = new NextRequest(
        "http://localhost:3000/api/dev/send-test-email",
        {
          method: "POST",
          body: JSON.stringify({ to: "user@example.com" }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.success).toBe(false);
      expect(data.code).toBe("INTERNAL_ERROR");
    });
  });

  describe("production safety", () => {
    it("should return 403 in production environment", async () => {
      // Update mock to return production env
      jest.mocked(serverEnv).NODE_ENV = "production";

      const request = new NextRequest(
        "http://localhost:3000/api/dev/send-test-email",
        {
          method: "POST",
          body: JSON.stringify({ to: "user@example.com" }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.success).toBe(false);
      expect(data.message).toContain("not available in production");

      // Restore
      jest.mocked(serverEnv).NODE_ENV = "development";
    });

    it("should not call resend.emails.send in production", async () => {
      jest.mocked(serverEnv).NODE_ENV = "production";

      const request = new NextRequest(
        "http://localhost:3000/api/dev/send-test-email",
        {
          method: "POST",
          body: JSON.stringify({ to: "user@example.com" }),
        },
      );

      await POST(request);

      expect(mockResendSend).not.toHaveBeenCalled();

      jest.mocked(serverEnv).NODE_ENV = "development";
    });
  });

  describe("request tracking", () => {
    it("should include requestId in response", async () => {
      mockResendSend.mockResolvedValueOnce({
        data: { id: "email_123" },
        error: null,
        headers: {},
      });

      const request = new NextRequest(
        "http://localhost:3000/api/dev/send-test-email",
        {
          method: "POST",
          body: JSON.stringify({ to: "user@example.com" }),
        },
      );

      const response = await POST(request);
      const data = await response.json();

      expect(data.requestId).toBeDefined();
      expect(typeof data.requestId).toBe("string");
      expect(data.requestId.length).toBeGreaterThan(0);
    });
  });
});
