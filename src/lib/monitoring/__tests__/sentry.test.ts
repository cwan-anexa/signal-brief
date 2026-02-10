/**
 * Tests for Sentry monitoring utilities
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import * as Sentry from "@sentry/nextjs";
import {
  setSentryRequestContext,
  captureException,
  clearSentryContext,
} from "../sentry";

// Mock Sentry module
jest.mock("@sentry/nextjs", () => ({
  setTag: jest.fn(),
  setContext: jest.fn(),
  setUser: jest.fn(),
  captureException: jest.fn(),
}));

describe("Sentry monitoring utilities", () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  describe("setSentryRequestContext", () => {
    it("should set request tag and context", () => {
      const requestId = "test-request-123";
      const path = "/api/test";
      const method = "POST";

      setSentryRequestContext({ requestId, path, method });

      expect(Sentry.setTag).toHaveBeenCalledWith("request_id", requestId);
      expect(Sentry.setContext).toHaveBeenCalledWith("request", {
        requestId,
        path,
        method,
      });
    });

    it("should set user context when userId is provided", () => {
      const requestId = "test-request-123";
      const path = "/api/test";
      const method = "POST";
      const userId = "user-456";

      setSentryRequestContext({ requestId, path, method, userId });

      expect(Sentry.setUser).toHaveBeenCalledWith({ id: userId });
    });

    it("should not set user context when userId is not provided", () => {
      const requestId = "test-request-123";
      const path = "/api/test";
      const method = "GET";

      setSentryRequestContext({ requestId, path, method });

      expect(Sentry.setUser).not.toHaveBeenCalled();
    });
  });

  describe("captureException", () => {
    it("should capture exception without additional context", () => {
      const error = new Error("Test error");

      captureException(error);

      expect(Sentry.captureException).toHaveBeenCalledWith(error);
      expect(Sentry.setContext).not.toHaveBeenCalled();
    });

    it("should capture exception with additional context", () => {
      const error = new Error("Test error");
      const context = {
        feature: "test_feature",
        userId: "123",
      };

      captureException(error, context);

      expect(Sentry.setContext).toHaveBeenCalledWith("additional", context);
      expect(Sentry.captureException).toHaveBeenCalledWith(error);
    });

    it("should handle non-Error objects", () => {
      const error = "String error";

      captureException(error);

      expect(Sentry.captureException).toHaveBeenCalledWith(error);
    });
  });

  describe("clearSentryContext", () => {
    it("should clear all Sentry context", () => {
      clearSentryContext();

      expect(Sentry.setUser).toHaveBeenCalledWith(null);
      expect(Sentry.setContext).toHaveBeenCalledWith("request", null);
      expect(Sentry.setContext).toHaveBeenCalledWith("additional", null);
    });
  });
});
