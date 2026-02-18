/**
 * Contact API Route Tests
 * Tests contact form submission endpoint
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest } from "next/server";

// Mock dependencies before importing the route
jest.mock("@/lib/email/client", () => ({
  resend: {
    emails: {
      send: jest.fn(),
    },
  },
  getFromEmail: jest.fn(() => "noreply@test.com"),
}));

jest.mock("@/lib/logging/logger", () => ({
  createLogger: jest.fn(() => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  })),
}));

// Mock the rate limiter so real in-memory state never accumulates between tests.
// checkRateLimit defaults to "not exceeded" and recordAttempt is a no-op.
jest.mock("@/lib/rate-limit", () => ({
  checkRateLimit: jest.fn(),
  recordAttempt: jest.fn(),
  CONTACT_RATE_LIMITS: { anonymous: { daily: 3 }, free: { daily: 5 }, pro: { daily: 10 } },
}));

// Import after mocking
import { POST } from "../route";
import { resend, getFromEmail } from "@/lib/email/client";
import { checkRateLimit, recordAttempt } from "@/lib/rate-limit";
import { createMockRateLimitResult } from "@/test-utils";

const mockResendSend = resend.emails.send as jest.MockedFunction<
  typeof resend.emails.send
>;
const mockGetFromEmail = getFromEmail as jest.MockedFunction<typeof getFromEmail>;
const mockCheckRateLimit = checkRateLimit as jest.MockedFunction<typeof checkRateLimit>;
const mockRecordAttempt = recordAttempt as jest.MockedFunction<typeof recordAttempt>;

describe("POST /api/contact", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetFromEmail.mockReturnValue("noreply@test.com");
    // Default: rate limit not exceeded, 3 remaining
    mockCheckRateLimit.mockResolvedValue(
      createMockRateLimitResult({ limit: 3, remaining: 3, tier: { daily: 3 } })
    );
    mockRecordAttempt.mockReturnValue(undefined);
  });

  const validPayload = {
    name: "John Doe",
    email: "john@example.com",
    company: "Acme Corp",
    inquiry_type: "general_question",
    message: "This is a test message that is long enough to pass validation.",
  };

  describe("successful form submission", () => {
    it("should send email and return success response", async () => {
      mockResendSend.mockResolvedValueOnce({
        data: { id: "test-email-id" },
        error: null,
      });

      const request = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify(validPayload),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.sent).toBe(true);
      expect(data.requestId).toBeDefined();

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          from: "noreply@test.com",
          to: "support@anexalabs.ai",
          subject: expect.stringContaining("General Question"),
        })
      );
    });

    it("should work with minimal payload (no company)", async () => {
      mockResendSend.mockResolvedValueOnce({
        data: { id: "test-email-id" },
        error: null,
      });

      const minimalPayload = {
        name: "Jane Doe",
        email: "jane@example.com",
        inquiry_type: "feature_request",
        message: "I would like to request a new feature for the platform.",
      };

      const request = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify(minimalPayload),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });

    it("should use correct subject for business_plan inquiry", async () => {
      mockResendSend.mockResolvedValueOnce({
        data: { id: "test-email-id" },
        error: null,
      });

      const request = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify({
          ...validPayload,
          inquiry_type: "business_plan",
        }),
        headers: { "content-type": "application/json" },
      });

      await POST(request);

      expect(mockResendSend).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: expect.stringContaining("Business Plan Inquiry"),
        })
      );
    });
  });

  describe("rate limiting", () => {
    it("should return 429 when rate limit is exceeded", async () => {
      mockCheckRateLimit.mockResolvedValueOnce(
        createMockRateLimitResult({ exceeded: true, used: 3, limit: 3, remaining: 0, tier: { daily: 3 } })
      );

      const request = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify(validPayload),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(429);
      expect(data.success).toBe(false);
      expect(data.code).toBe("RATE_LIMITED");
      expect(mockResendSend).not.toHaveBeenCalled();
    });
  });

  describe("validation errors", () => {
    it("should return 400 for missing name", async () => {
      const invalidPayload = {
        ...validPayload,
        name: "",
      };

      const request = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify(invalidPayload),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("BAD_REQUEST");
      expect(data.message).toBe("Invalid request body");
      expect(mockResendSend).not.toHaveBeenCalled();
    });

    it("should return 400 for invalid email", async () => {
      const invalidPayload = {
        ...validPayload,
        email: "not-an-email",
      };

      const request = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify(invalidPayload),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("BAD_REQUEST");
      expect(mockResendSend).not.toHaveBeenCalled();
    });

    it("should return 400 for message too short", async () => {
      const invalidPayload = {
        ...validPayload,
        message: "short",
      };

      const request = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify(invalidPayload),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("BAD_REQUEST");
      expect(mockResendSend).not.toHaveBeenCalled();
    });

    it("should return 400 for missing required fields", async () => {
      const invalidPayload = {
        name: "John",
      };

      const request = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify(invalidPayload),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("BAD_REQUEST");
    });

    it("should return 400 for invalid inquiry_type", async () => {
      const invalidPayload = {
        ...validPayload,
        inquiry_type: "invalid_type",
      };

      const request = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify(invalidPayload),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("BAD_REQUEST");
    });
  });

  describe("Resend API errors", () => {
    it("should return 500 when Resend fails", async () => {
      const error = new Error("Resend API error");
      mockResendSend.mockRejectedValueOnce(error);

      const request = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify(validPayload),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.success).toBe(false);
      expect(data.code).toBe("INTERNAL_ERROR");
      expect(data.message).toBe("Failed to send contact form");
    });

    it("should handle network errors gracefully", async () => {
      mockResendSend.mockRejectedValueOnce(new Error("Network timeout"));

      const request = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify(validPayload),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.success).toBe(false);
      expect(data.code).toBe("INTERNAL_ERROR");
    });
  });

  describe("request tracking", () => {
    it("should include requestId in success response", async () => {
      mockResendSend.mockResolvedValueOnce({
        data: { id: "test-email-id" },
        error: null,
      });

      const request = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify(validPayload),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(data.requestId).toBeDefined();
      expect(typeof data.requestId).toBe("string");
      expect(data.requestId.length).toBeGreaterThan(0);
    });

    it("should include requestId in error response", async () => {
      const request = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify({ invalid: "data" }),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(data.requestId).toBeDefined();
      expect(typeof data.requestId).toBe("string");
    });

    it("should include requestId in server error response", async () => {
      mockResendSend.mockRejectedValueOnce(new Error("Server error"));

      const request = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify(validPayload),
        headers: { "content-type": "application/json" },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(data.requestId).toBeDefined();
    });
  });
});
