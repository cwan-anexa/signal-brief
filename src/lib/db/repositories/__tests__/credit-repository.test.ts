/**
 * Credit Repository Tests
 *
 * Tests for Flex Credits system database operations.
 */

import {
  getCreditBalance,
  deductCredits,
  refundCredits,
  addCredits,
  getTransactionHistory,
  resetMonthlyCredits,
} from "../credit-repository";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";

// Mock Supabase client
const createMockSupabase = () => {
  const mockSupabase = {
    from: jest.fn(),
    rpc: jest.fn(),
  } as unknown as SupabaseClient<Database>;

  return mockSupabase;
};

describe("getCreditBalance", () => {
  it("should fetch user credit balance successfully", async () => {
    const mockSupabase = createMockSupabase();
    const mockData = {
      flex_credits_remaining: 100,
      flex_credits_monthly_allowance: 300,
      credits_reset_date: "2026-03-01T00:00:00Z",
    };

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: mockData,
            error: null,
          }),
        }),
      }),
    });

    const result = await getCreditBalance(mockSupabase, "user-123");

    expect(result).toEqual({
      remaining: 100,
      monthly_allowance: 300,
      reset_date: "2026-03-01T00:00:00Z",
    });
  });

  it("should return null on error", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: null,
            error: { message: "User not found" },
          }),
        }),
      }),
    });

    const result = await getCreditBalance(mockSupabase, "user-123");

    expect(result).toBeNull();
  });

  it("should handle null credit fields", async () => {
    const mockSupabase = createMockSupabase();
    const mockData = {
      flex_credits_remaining: null,
      flex_credits_monthly_allowance: null,
      credits_reset_date: null,
    };

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: mockData,
            error: null,
          }),
        }),
      }),
    });

    const result = await getCreditBalance(mockSupabase, "user-123");

    expect(result).toEqual({
      remaining: 0,
      monthly_allowance: 0,
      reset_date: null,
    });
  });
});

describe("deductCredits", () => {
  it("should deduct credits via RPC successfully", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.rpc as jest.Mock).mockResolvedValue({
      data: {
        success: true,
        transaction_id: "tx-123",
        new_balance: 92,
        credits_deducted: 8,
      },
      error: null,
    });

    const result = await deductCredits(
      mockSupabase,
      "user-123",
      "manual_refresh",
      "tracker-456"
    );

    expect(result.success).toBe(true);
    expect(result.new_balance).toBe(92);
    expect(result.transaction_id).toBe("tx-123");
  });

  it("should fail when insufficient credits", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.rpc as jest.Mock).mockResolvedValue({
      data: {
        success: false,
        credits_available: 5,
        error: "Insufficient credits",
      },
      error: null,
    });

    const result = await deductCredits(
      mockSupabase,
      "user-123",
      "manual_refresh"
    );

    expect(result.success).toBe(false);
    expect(result.new_balance).toBe(5);
  });

  it("should handle different credit costs correctly", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.rpc as jest.Mock).mockResolvedValue({
      data: {
        success: true,
        transaction_id: "tx-ask",
        new_balance: 99,
        credits_deducted: 1,
      },
      error: null,
    });

    const askResult = await deductCredits(mockSupabase, "user-123", "ask");
    expect(askResult.success).toBe(true);
    expect(askResult.new_balance).toBe(99);

    // Verify RPC was called with correct cost
    expect(mockSupabase.rpc).toHaveBeenCalledWith(
      "atomic_deduct_credits_for_digest",
      expect.objectContaining({
        p_credits_required: 1,
        p_action_type: "ask",
      })
    );
  });
});

describe("refundCredits", () => {
  it("should refund credits successfully", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.rpc as jest.Mock).mockResolvedValue({
      data: {
        success: true,
        new_balance: 108,
        refund_transaction_id: "refund-tx-123",
      },
      error: null,
    });

    const result = await refundCredits(
      mockSupabase,
      "user-123",
      8,
      "manual_refresh",
      "tracker-456",
      "generation_failed",
      "original-tx-123"
    );

    expect(result.success).toBe(true);
    expect(result.new_balance).toBe(108);
    expect(result.refund_transaction_id).toBe("refund-tx-123");
    expect(mockSupabase.rpc).toHaveBeenCalledWith("refund_credits", {
      p_user_id: "user-123",
      p_amount: 8,
      p_action_type: "manual_refresh",
      p_related_id: "tracker-456",
      p_reason: "generation_failed",
      p_original_transaction_id: "original-tx-123",
      p_metadata: null,
    });
  });

  it("should handle database errors", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.rpc as jest.Mock).mockResolvedValue({
      data: null,
      error: { message: "Connection refused" },
    });

    const result = await refundCredits(
      mockSupabase,
      "user-123",
      8,
      "manual_refresh"
    );

    expect(result.success).toBe(false);
    expect(result.error).toContain("Database error");
  });

  it("should handle refund without original transaction id", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.rpc as jest.Mock).mockResolvedValue({
      data: {
        success: true,
        new_balance: 108,
        refund_transaction_id: "refund-tx-456",
      },
      error: null,
    });

    const result = await refundCredits(
      mockSupabase,
      "user-123",
      8,
      "manual_refresh"
    );

    expect(result.success).toBe(true);
    expect(mockSupabase.rpc).toHaveBeenCalledWith("refund_credits", expect.objectContaining({
      p_original_transaction_id: undefined,
      p_reason: "operation_failed",
    }));
  });
});

describe("addCredits", () => {
  it("should add credits successfully", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.rpc as jest.Mock).mockResolvedValue({
      data: { success: true },
      error: null,
    });

    const result = await addCredits(
      mockSupabase,
      "user-123",
      300,
      "monthly_reset"
    );

    expect(result).toBe(true);
    expect(mockSupabase.rpc).toHaveBeenCalledWith("add_credits_atomic", {
      p_user_id: "user-123",
      p_amount: 300,
      p_action_type: "monthly_reset",
      p_metadata: undefined,
    });
  });
});

describe("resetMonthlyCredits", () => {
  it("should reset credits for paid tier users", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: {
              subscription_tier: "pro",
              flex_credits_monthly_allowance: 1500,
            },
            error: null,
          }),
        }),
      }),
    });

    (mockSupabase.rpc as jest.Mock).mockResolvedValue({
      data: { success: true },
      error: null,
    });

    const result = await resetMonthlyCredits(mockSupabase, "user-123");

    expect(result).toBe(true);
    expect(mockSupabase.rpc).toHaveBeenCalledWith("reset_monthly_credits_atomic", {
      p_user_id: "user-123",
      p_new_allowance: 1500,
    });
  });

  it("should skip free tier users", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: {
              subscription_tier: "free",
              flex_credits_monthly_allowance: 0,
            },
            error: null,
          }),
        }),
      }),
    });

    const result = await resetMonthlyCredits(mockSupabase, "user-123");

    expect(result).toBe(true);
    expect(mockSupabase.rpc).not.toHaveBeenCalled();
  });
});

describe("getTransactionHistory", () => {
  it("should fetch transaction history with pagination", async () => {
    const mockSupabase = createMockSupabase();
    const mockTransactions = [
      {
        id: "tx-1",
        user_id: "user-123",
        amount: -8,
        action_type: "manual_refresh",
        created_at: "2026-02-10T12:00:00Z",
      },
      {
        id: "tx-2",
        user_id: "user-123",
        amount: -1,
        action_type: "ask",
        created_at: "2026-02-10T11:00:00Z",
      },
    ];

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          order: jest.fn().mockReturnValue({
            range: jest.fn().mockResolvedValue({
              data: mockTransactions,
              error: null,
              count: 2,
            }),
          }),
        }),
      }),
    });

    const result = await getTransactionHistory(mockSupabase, "user-123", {
      limit: 20,
      offset: 0,
    });

    expect(result.transactions).toHaveLength(2);
    expect(result.total).toBe(2);
  });

  it("should filter by action type", async () => {
    const mockSupabase = createMockSupabase();

    const createChainableMock = () => {
      const chain = {
        eq: jest.fn(),
        order: jest.fn(),
        range: jest.fn(),
      };

      chain.eq.mockReturnValue(chain);
      chain.order.mockReturnValue(chain);
      chain.range.mockImplementation(async () => ({
        data: [],
        error: null,
        count: 0,
      }));

      return chain;
    };

    const mockChain = createChainableMock();

    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue(mockChain),
    });

    const result = await getTransactionHistory(mockSupabase, "user-123", {
      action_type: "manual_refresh",
    });

    expect(mockChain.eq).toHaveBeenCalledWith("user_id", "user-123");
    expect(mockChain.eq).toHaveBeenCalledWith("action_type", "manual_refresh");
    expect(result.transactions).toEqual([]);
    expect(result.total).toBe(0);
  });
});
