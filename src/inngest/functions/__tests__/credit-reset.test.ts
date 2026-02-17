/**
 * Monthly Credit Reset Inngest Function Tests
 *
 * Tests no-users early exit, successful reset, partial failure handling,
 * and step name contracts.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// Mock dependencies before importing the function
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/credit-repository");
jest.mock("@/lib/logging/logger");

import { creditResetHandler } from "../credit-reset";
import { createServerClient } from "@/lib/supabase/server";
import { resetMonthlyCredits } from "@/lib/db/repositories/credit-repository";
import { createLogger } from "@/lib/logging/logger";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createSupabaseMock(resolveValue: { data: any; error: any }) {
  return {
    from: jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        in: jest.fn().mockResolvedValue(resolveValue),
      }),
    }),
  };
}

const createMockStep = () => ({
  run: jest.fn(async (_name: string, callback: () => any) => callback()),
});

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe("Monthly Credit Reset Inngest Function", () => {
  const mockLogger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (createLogger as jest.Mock<any>).mockReturnValue(mockLogger);
  });

  // -------------------------------------------------------------------------
  describe("No paid users", () => {
    it("should return early with reset_count 0 when no paid users exist", async () => {
      // Arrange
      const supabaseMock = createSupabaseMock({ data: [], error: null });
      (createServerClient as jest.Mock<any>).mockResolvedValue(supabaseMock);

      const mockStep = createMockStep();

      // Act
      const result = await creditResetHandler({ step: mockStep } as any);

      // Assert
      expect(result).toEqual({
        success: true,
        reset_count: 0,
        message: "No paid users found",
      });

      // resetMonthlyCredits should never be called
      expect(resetMonthlyCredits).not.toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  describe("Successful credit reset", () => {
    it("should reset credits for all paid users and return correct counts", async () => {
      // Arrange
      const paidUsers = [
        { id: "user-1", subscription_tier: "pro", flex_credits_monthly_allowance: 50 },
        { id: "user-2", subscription_tier: "starter", flex_credits_monthly_allowance: 20 },
      ];

      const supabaseMock = createSupabaseMock({ data: paidUsers, error: null });
      (createServerClient as jest.Mock<any>).mockResolvedValue(supabaseMock);
      (resetMonthlyCredits as jest.Mock<any>).mockResolvedValue(true);

      const mockStep = createMockStep();

      // Act
      const result = await creditResetHandler({ step: mockStep } as any);

      // Assert
      expect(result).toEqual({
        success: true,
        reset_count: 2,
        failed_count: 0,
        total_users: 2,
      });

      expect(resetMonthlyCredits).toHaveBeenCalledTimes(2);
      expect(resetMonthlyCredits).toHaveBeenCalledWith(
        expect.anything(),
        "user-1"
      );
      expect(resetMonthlyCredits).toHaveBeenCalledWith(
        expect.anything(),
        "user-2"
      );
    });
  });

  // -------------------------------------------------------------------------
  describe("Partial failure", () => {
    it("should count failures separately and still return success", async () => {
      // Arrange
      const paidUsers = [
        { id: "user-ok", subscription_tier: "business", flex_credits_monthly_allowance: 100 },
        { id: "user-fail", subscription_tier: "pro", flex_credits_monthly_allowance: 50 },
      ];

      const supabaseMock = createSupabaseMock({ data: paidUsers, error: null });
      (createServerClient as jest.Mock<any>).mockResolvedValue(supabaseMock);

      // First call succeeds, second call fails
      (resetMonthlyCredits as jest.Mock<any>)
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false);

      const mockStep = createMockStep();

      // Act
      const result = await creditResetHandler({ step: mockStep } as any);

      // Assert
      expect(result).toEqual({
        success: true,
        reset_count: 1,
        failed_count: 1,
        total_users: 2,
      });
    });

    it("should count thrown errors as failures", async () => {
      // Arrange
      const paidUsers = [
        { id: "user-ok", subscription_tier: "pro", flex_credits_monthly_allowance: 50 },
        { id: "user-throws", subscription_tier: "starter", flex_credits_monthly_allowance: 20 },
      ];

      const supabaseMock = createSupabaseMock({ data: paidUsers, error: null });
      (createServerClient as jest.Mock<any>).mockResolvedValue(supabaseMock);

      (resetMonthlyCredits as jest.Mock<any>)
        .mockResolvedValueOnce(true)
        .mockRejectedValueOnce(new Error("DB connection lost"));

      const mockStep = createMockStep();

      // Act
      const result = await creditResetHandler({ step: mockStep } as any);

      // Assert
      expect(result).toEqual({
        success: true,
        reset_count: 1,
        failed_count: 1,
        total_users: 2,
      });
    });
  });

  // -------------------------------------------------------------------------
  describe("Step names", () => {
    it('should call step.run with "get-paid-users" as first step', async () => {
      // Arrange
      const supabaseMock = createSupabaseMock({ data: [], error: null });
      (createServerClient as jest.Mock<any>).mockResolvedValue(supabaseMock);

      const mockStep = createMockStep();

      // Act
      await creditResetHandler({ step: mockStep } as any);

      // Assert — first call is the user-fetch step
      expect(mockStep.run).toHaveBeenCalledWith(
        "get-paid-users",
        expect.any(Function)
      );
    });

    it('should call step.run with "reset-credits" when paid users exist', async () => {
      // Arrange
      const paidUsers = [
        { id: "user-1", subscription_tier: "pro", flex_credits_monthly_allowance: 50 },
      ];

      const supabaseMock = createSupabaseMock({ data: paidUsers, error: null });
      (createServerClient as jest.Mock<any>).mockResolvedValue(supabaseMock);
      (resetMonthlyCredits as jest.Mock<any>).mockResolvedValue(true);

      const mockStep = createMockStep();

      // Act
      await creditResetHandler({ step: mockStep } as any);

      // Assert — both step names present
      const stepNames = mockStep.run.mock.calls.map((c) => c[0]);
      expect(stepNames).toContain("get-paid-users");
      expect(stepNames).toContain("reset-credits");
    });

    it('should NOT call "reset-credits" step when no paid users exist', async () => {
      // Arrange
      const supabaseMock = createSupabaseMock({ data: [], error: null });
      (createServerClient as jest.Mock<any>).mockResolvedValue(supabaseMock);

      const mockStep = createMockStep();

      // Act
      await creditResetHandler({ step: mockStep } as any);

      // Assert
      const stepNames = mockStep.run.mock.calls.map((c) => c[0]);
      expect(stepNames).not.toContain("reset-credits");
    });
  });
});
