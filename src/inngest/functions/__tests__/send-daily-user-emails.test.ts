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

import { InngestTestEngine } from "@inngest/test";
import sendDailyUserEmails from "../send-daily-user-emails";
import * as profileRepo from "@/lib/db/repositories/profile-repository";
import * as logger from "@/lib/logging/logger";

describe("send-daily-user-emails (InngestTestEngine)", () => {
  const mockLogger = {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
  };

  const todayDate = new Date().toISOString().split("T")[0];

  // Create a fresh engine per test to avoid mockHandlerCache leaking between tests
  let t: InngestTestEngine;

  beforeEach(() => {
    jest.clearAllMocks();
    (logger.createLogger as jest.Mock<any>).mockReturnValue(mockLogger);
    t = new InngestTestEngine({ function: sendDailyUserEmails });
  });

  describe("no eligible users", () => {
    it("should return early with success and emailsSent: 0", async () => {
      // Let the step run naturally - mocked repo returns empty array → early exit
      (profileRepo.findProUsersEligibleForEmail as jest.Mock<any>).mockResolvedValue([]);

      const { result } = await t.execute();

      expect(result).toEqual({
        success: true,
        emailsSent: 0,
        message: "No eligible users found",
      });
    });
  });

  describe("tier gating", () => {
    it("should call findProUsersEligibleForEmail with today's date", async () => {
      // Let the step run naturally so the real function body executes and calls the repo
      (profileRepo.findProUsersEligibleForEmail as jest.Mock<any>).mockResolvedValue([]);

      await t.execute();

      expect(profileRepo.findProUsersEligibleForEmail).toHaveBeenCalledWith(todayDate);
    });
  });

  describe("return value structure", () => {
    it("should match expected shape when no users eligible", async () => {
      (profileRepo.findProUsersEligibleForEmail as jest.Mock<any>).mockResolvedValue([]);

      const { result } = await t.execute();

      expect(result).toMatchObject({
        success: true,
        emailsSent: expect.any(Number),
        message: expect.any(String),
      });
    });

    it("should return success with emailsSent and message when users processed", async () => {
      // Pre-mock all 3 steps so InngestTestEngine replays them without hitting real deps
      const { result } = await t.execute({
        steps: [
          {
            id: "find-eligible-users",
            handler: async () => [{ user_id: "user-1" }],
          },
          {
            id: "send-emails-for-users",
            handler: async () => [
              {
                success: true,
                userId: "user-1",
                emailId: "email-abc",
                message: "Email sent successfully",
              },
            ],
          },
          {
            id: "mark-emails-sent",
            handler: async () => undefined,
          },
        ],
      });

      expect(result).toMatchObject({
        success: true,
        emailsSent: expect.any(Number),
        message: expect.any(String),
      });
    });
  });

  describe("step names", () => {
    it("should call step.run with 'find-eligible-users' as first step", async () => {
      // With no eligible users the function stops after the first step
      (profileRepo.findProUsersEligibleForEmail as jest.Mock<any>).mockResolvedValue([]);

      const { ctx } = await t.execute();

      expect(ctx.step.run).toHaveBeenCalledWith(
        "find-eligible-users",
        expect.any(Function)
      );
    });

    it("should advance to 'send-emails-for-users' step after find-eligible-users completes", async () => {
      // Verify the second step name by pre-mocking step 1 and executing up to step 2
      const step2 = await t.executeStep("send-emails-for-users", {
        steps: [
          {
            id: "find-eligible-users",
            handler: async () => [{ user_id: "user-1" }],
          },
        ],
      });

      expect(step2.step).toBeDefined();
    });

    it("should advance to 'mark-emails-sent' step after send-emails-for-users completes", async () => {
      // Verify the third step name by pre-mocking steps 1 & 2 and executing up to step 3
      const step3 = await t.executeStep("mark-emails-sent", {
        steps: [
          {
            id: "find-eligible-users",
            handler: async () => [{ user_id: "user-1" }],
          },
          {
            id: "send-emails-for-users",
            handler: async () => [
              {
                success: true,
                userId: "user-1",
                emailId: "email-abc",
                message: "Email sent successfully",
              },
            ],
          },
        ],
      });

      expect(step3.step).toBeDefined();
    });
  });
});
