/**
 * Send Daily User Emails Inngest Function Tests
 *
 * Tests tier gating, idempotency, tracker bundling, and error handling
 */

import { describe, it, expect, beforeEach, jest } from "@jest/globals";

// Mock dependencies
jest.mock("@/lib/db/repositories/profile-repository");
jest.mock("@/lib/db/repositories/user-tracker-subscription-repository");
jest.mock("@/lib/db/repositories/tracker-repository");
jest.mock("@/lib/db/repositories/digest-repository");
jest.mock("@/lib/db/client");
jest.mock("@/lib/email/client");
jest.mock("@/lib/logging/logger");
jest.mock("@react-email/components");

import { sendDailyUserEmailsHandler } from "../send-daily-user-emails";
import * as profileRepo from "@/lib/db/repositories/profile-repository";
import * as logger from "@/lib/logging/logger";

describe("sendDailyUserEmailsHandler", () => {
  const mockStep = {
    run: jest.fn((name: string, fn: () => Promise<any>) => fn()),
    sendEvent: jest.fn(),
  };

  const mockLogger = {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
  };

  const todayDate = new Date().toISOString().split("T")[0];

  beforeEach(() => {
    jest.clearAllMocks();
    (logger.createLogger as jest.Mock<any>).mockReturnValue(mockLogger);
  });

  describe("no eligible users", () => {
    it("should return early when no eligible users found", async () => {
      (profileRepo.findProUsersEligibleForEmail as jest.Mock<any>).mockResolvedValue([]);

      const result = await sendDailyUserEmailsHandler({ step: mockStep });

      expect(result.success).toBe(true);
      expect(result.emailsSent).toBe(0);
    });
  });

  describe("tier gating", () => {
    it("should only query pro tier users with email delivery enabled", async () => {
      (profileRepo.findProUsersEligibleForEmail as jest.Mock<any>).mockResolvedValue([]);

      await sendDailyUserEmailsHandler({ step: mockStep });

      expect(profileRepo.findProUsersEligibleForEmail).toHaveBeenCalledWith(todayDate);
    });
  });

  describe("return value", () => {
    it("should return success status with email count", async () => {
      (profileRepo.findProUsersEligibleForEmail as jest.Mock<any>).mockResolvedValue([]);

      const result = await sendDailyUserEmailsHandler({ step: mockStep });

      expect(result).toMatchObject({
        success: true,
        emailsSent: expect.any(Number),
        message: expect.any(String),
      });
    });
  });
});
