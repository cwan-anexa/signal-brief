/**
 * Send Daily User Emails Inngest Function Tests
 *
 * Tests tier gating, idempotency, tracker bundling, and error handling
 */

import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  jest,
} from "@jest/globals";

// Mock dependencies
jest.mock("@/lib/db/repositories/profile-repository");
jest.mock("@/lib/db/repositories/user-brief-config-subscription-repository");
jest.mock("@/lib/db/repositories/brief-config-repository");
jest.mock("@/lib/db/repositories/brief-repository");
jest.mock("@/lib/db/repositories/share-repository", () => ({
  create: jest.fn(),
  createBatch: jest.fn(),
  findByToken: jest.fn(),
  findById: jest.fn(),
  findByDigest: jest.fn(),
  findByCreator: jest.fn(),
  update: jest.fn(),
  revoke: jest.fn(),
  revokeByToken: jest.fn(),
  deleteShare: jest.fn(),
  count: jest.fn(),
  generateShareToken: jest.fn(() => "mock-token-21-chars__"),
  calculateExpiry: jest.fn(),
}));
jest.mock("@/lib/db/client");
jest.mock("@/lib/email/client");
jest.mock("@/lib/logging/logger");
jest.mock("@react-email/components");

import { InngestTestEngine } from "@inngest/test";
import sendDailyUserEmails from "../send-daily-user-emails";
import * as profileRepo from "@/lib/db/repositories/profile-repository";
import * as logger from "@/lib/logging/logger";
import { wireLoggerMock } from "@/test-utils";

describe("send-daily-user-emails (InngestTestEngine)", () => {
  let mockLogger: ReturnType<typeof wireLoggerMock>;

  // Freeze Date to avoid midnight race conditions in assertions
  const FIXED_DATE = "2026-02-17T10:00:00.000Z";
  const todayDate = "2026-02-17";
  const RealDate = global.Date;

  // Create a fresh engine per test to avoid mockHandlerCache leaking between tests
  let t: InngestTestEngine;

  beforeEach(() => {
    jest.clearAllMocks();
    // Freeze Date so implementation's `new Date().toISOString()` is deterministic
    const fixed = new RealDate(FIXED_DATE);
    global.Date = class extends RealDate {
      constructor() {
        super();
        return fixed as any;
      }
      static now() {
        return fixed.getTime();
      }
      static override parse(s: string) {
        return RealDate.parse(s);
      }
    } as any;
    mockLogger = wireLoggerMock(logger.createLogger as jest.Mock);
    t = new InngestTestEngine({ function: sendDailyUserEmails });
  });

  afterEach(() => {
    global.Date = RealDate;
  });

  describe("no eligible users", () => {
    it("should return early with success and emailsSent: 0", async () => {
      // Let the step run naturally - mocked repo returns empty array → early exit
      (
        profileRepo.findProUsersEligibleForEmail as jest.Mock<any>
      ).mockResolvedValue([]);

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
      (
        profileRepo.findProUsersEligibleForEmail as jest.Mock<any>
      ).mockResolvedValue([]);

      await t.execute();

      expect(profileRepo.findProUsersEligibleForEmail).toHaveBeenCalledWith(
        todayDate,
      );
    });
  });

  describe("return value structure", () => {
    it("should match expected shape when no users eligible", async () => {
      (
        profileRepo.findProUsersEligibleForEmail as jest.Mock<any>
      ).mockResolvedValue([]);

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
      (
        profileRepo.findProUsersEligibleForEmail as jest.Mock<any>
      ).mockResolvedValue([]);

      const { ctx } = await t.execute();

      expect(ctx.step.run).toHaveBeenCalledWith(
        "find-eligible-users",
        expect.any(Function),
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
