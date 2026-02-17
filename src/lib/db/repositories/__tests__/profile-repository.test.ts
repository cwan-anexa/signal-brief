/**
 * Profile Repository Tests
 *
 * Tests for Pro user email eligibility queries and email delivery
 * preference updates. These functions call getSupabaseServerClient()
 * internally, so we mock the module rather than injecting the client.
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import {
  findProUsersEligibleForEmail,
  updateLastEmailSentDate,
  updateEmailDeliveryEnabled,
  DatabaseError,
} from "../profile-repository";

// Mock the Supabase client module
jest.mock("@/lib/db/client", () => ({
  getSupabaseServerClient: jest.fn(),
}));

const mockGetSupabaseServerClient = getSupabaseServerClient as jest.MockedFunction<
  typeof getSupabaseServerClient
>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildProfile(overrides: Record<string, unknown> = {}) {
  return {
    id: "profile-1",
    user_id: "user-1",
    subscription_tier: "pro",
    email_delivery_enabled: true,
    last_daily_email_sent_date: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// findProUsersEligibleForEmail
// ---------------------------------------------------------------------------

describe("findProUsersEligibleForEmail", () => {
  it("returns eligible profiles when query succeeds", async () => {
    const profiles = [
      buildProfile({ user_id: "user-a" }),
      buildProfile({ user_id: "user-b" }),
    ];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["select", "eq", "or"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.or.mockResolvedValue({ data: profiles, error: null });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const result = await findProUsersEligibleForEmail("2026-02-17");

    expect(result).toEqual(profiles);
    expect(result).toHaveLength(2);
    expect(chain.eq).toHaveBeenCalledWith("subscription_tier", "pro");
    expect(chain.eq).toHaveBeenCalledWith("email_delivery_enabled", true);
  });

  it("returns empty array when no eligible users exist", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["select", "eq", "or"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.or.mockResolvedValue({ data: [], error: null });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const result = await findProUsersEligibleForEmail("2026-02-17");

    expect(result).toEqual([]);
  });

  it("returns empty array when data is null (no rows guard)", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["select", "eq", "or"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.or.mockResolvedValue({ data: null, error: null });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const result = await findProUsersEligibleForEmail("2026-02-17");

    expect(result).toEqual([]);
  });

  it("throws DatabaseError when query fails", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["select", "eq", "or"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.or.mockResolvedValue({
      data: null,
      error: { message: "Connection timeout", code: "57014", details: null, hint: null },
    });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    await expect(findProUsersEligibleForEmail("2026-02-17")).rejects.toThrow(DatabaseError);
    await expect(findProUsersEligibleForEmail("2026-02-17")).rejects.toThrow(
      "Failed to find eligible users for email"
    );
  });
});

// ---------------------------------------------------------------------------
// updateLastEmailSentDate
// ---------------------------------------------------------------------------

describe("updateLastEmailSentDate", () => {
  it("updates last_daily_email_sent_date successfully and returns profile", async () => {
    const updatedProfile = buildProfile({ last_daily_email_sent_date: "2026-02-17" });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["update", "eq", "select"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({ data: updatedProfile, error: null });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const result = await updateLastEmailSentDate("user-1", "2026-02-17");

    expect(result).toEqual(updatedProfile);
    expect(result.last_daily_email_sent_date).toBe("2026-02-17");
    expect(chain.update).toHaveBeenCalledWith({ last_daily_email_sent_date: "2026-02-17" });
    expect(chain.eq).toHaveBeenCalledWith("user_id", "user-1");
  });

  it("throws DatabaseError when update fails", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["update", "eq", "select"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({
      data: null,
      error: { message: "Row not found", code: "PGRST116", details: null, hint: null },
    });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    await expect(updateLastEmailSentDate("user-missing", "2026-02-17")).rejects.toThrow(
      DatabaseError
    );
    await expect(updateLastEmailSentDate("user-missing", "2026-02-17")).rejects.toThrow(
      "Failed to update last email sent date"
    );
  });
});

// ---------------------------------------------------------------------------
// updateEmailDeliveryEnabled
// ---------------------------------------------------------------------------

describe("updateEmailDeliveryEnabled", () => {
  it("enables email delivery and returns updated profile", async () => {
    const updatedProfile = buildProfile({ email_delivery_enabled: true });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["update", "eq", "select"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({ data: updatedProfile, error: null });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const result = await updateEmailDeliveryEnabled("user-1", true);

    expect(result.email_delivery_enabled).toBe(true);
    expect(chain.update).toHaveBeenCalledWith({ email_delivery_enabled: true });
    expect(chain.eq).toHaveBeenCalledWith("user_id", "user-1");
  });

  it("disables email delivery and returns updated profile", async () => {
    const updatedProfile = buildProfile({ email_delivery_enabled: false });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["update", "eq", "select"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({ data: updatedProfile, error: null });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const result = await updateEmailDeliveryEnabled("user-1", false);

    expect(result.email_delivery_enabled).toBe(false);
    expect(chain.update).toHaveBeenCalledWith({ email_delivery_enabled: false });
  });

  it("throws DatabaseError when update fails", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["update", "eq", "select"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({
      data: null,
      error: { message: "Constraint violation", code: "23000", details: null, hint: null },
    });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    await expect(updateEmailDeliveryEnabled("user-1", true)).rejects.toThrow(DatabaseError);
    await expect(updateEmailDeliveryEnabled("user-1", true)).rejects.toThrow(
      "Failed to update email delivery preference"
    );
  });
});
