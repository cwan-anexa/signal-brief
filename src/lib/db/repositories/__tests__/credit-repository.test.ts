/**
 * Credit Repository Tests
 *
 * Tests for Flex Credits system database operations.
 */

import {
  getCreditBalance,
  deductCredits,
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
  it("should deduct credits and log transaction successfully", async () => {
    const mockSupabase = createMockSupabase();

    // Mock balance check
    (mockSupabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === "profiles") {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: {
                  flex_credits_remaining: 100,
                  flex_credits_monthly_allowance: 300,
                  credits_reset_date: null,
                },
                error: null,
              }),
            }),
          }),
          update: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({ error: null }),
          }),
        };
      }

      // credit_transactions table
      return {
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: "tx-123" },
              error: null,
            }),
          }),
        }),
      };
    });

    const result = await deductCredits(
      mockSupabase,
      "user-123",
      "manual_refresh",
      "tracker-456"
    );

    expect(result.success).toBe(true);
    expect(result.new_balance).toBe(92); // 100 - 8
    expect(result.transaction_id).toBe("tx-123");
  });

  it("should fail when insufficient credits", async () => {
    const mockSupabase = createMockSupabase();

    // Mock balance check with low balance
    (mockSupabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: {
              flex_credits_remaining: 5,
              flex_credits_monthly_allowance: 300,
              credits_reset_date: null,
            },
            error: null,
          }),
        }),
      }),
    });

    const result = await deductCredits(
      mockSupabase,
      "user-123",
      "manual_refresh" // costs 8 credits
    );

    expect(result.success).toBe(false);
    expect(result.new_balance).toBe(5);
    expect(result.error).toContain("Insufficient credits");
  });

  it("should handle different credit costs correctly", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === "profiles") {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: {
                  flex_credits_remaining: 100,
                  flex_credits_monthly_allowance: 300,
                  credits_reset_date: null,
                },
                error: null,
              }),
            }),
          }),
          update: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({ error: null }),
          }),
        };
      }

      return {
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: "tx-123" },
              error: null,
            }),
          }),
        }),
      };
    });

    // Test ask action (1 credit)
    const askResult = await deductCredits(mockSupabase, "user-123", "ask");
    expect(askResult.new_balance).toBe(99); // 100 - 1

    // Test ask_live_web action (10 credits)
    const liveWebResult = await deductCredits(
      mockSupabase,
      "user-123",
      "ask_live_web"
    );
    expect(liveWebResult.new_balance).toBe(90); // 100 - 10
  });
});

describe("addCredits", () => {
  it("should add credits successfully", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === "profiles") {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: {
                  flex_credits_remaining: 50,
                  flex_credits_monthly_allowance: 300,
                  credits_reset_date: null,
                },
                error: null,
              }),
            }),
          }),
          update: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({ error: null }),
          }),
        };
      }

      return {
        insert: jest.fn().mockResolvedValue({ error: null }),
      };
    });

    const result = await addCredits(
      mockSupabase,
      "user-123",
      300,
      "monthly_reset"
    );

    expect(result).toBe(true);
  });
});

describe("resetMonthlyCredits", () => {
  it("should reset credits for paid tier users", async () => {
    const mockSupabase = createMockSupabase();

    (mockSupabase.from as jest.Mock).mockImplementation((table: string) => {
      if (table === "profiles") {
        return {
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
          update: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({ error: null }),
          }),
        };
      }

      return {
        insert: jest.fn().mockResolvedValue({ error: null }),
      };
    });

    const result = await resetMonthlyCredits(mockSupabase, "user-123");

    expect(result).toBe(true);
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
    // Should not call update for free tier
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

    // Create a chainable mock that supports query reassignment
    const createChainableMock = () => {
      const chain = {
        eq: jest.fn(),
        order: jest.fn(),
        range: jest.fn(),
      };

      // All methods return the chain itself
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

    // Verify the query was built correctly
    expect(mockChain.eq).toHaveBeenCalledWith("user_id", "user-123");
    expect(mockChain.eq).toHaveBeenCalledWith("action_type", "manual_refresh");
    expect(result.transactions).toEqual([]);
    expect(result.total).toBe(0);
  });
});
