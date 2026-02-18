/**
 * Profile Repository Tests
 *
 * Tests for all profile repository functions. These functions call
 * getSupabaseServerClient() internally, so we mock the module rather
 * than injecting the client.
 */

import { getSupabaseServerClient } from "@/lib/db/client";
import {
  findByUserId,
  findProUsersEligibleForEmail,
  updateLastEmailSentDate,
  updateEmailDeliveryEnabled,
  create,
  getOrCreate,
  getSubscriptionTier,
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

// ---------------------------------------------------------------------------
// findByUserId
// ---------------------------------------------------------------------------

describe("findByUserId", () => {
  it("returns profile when user exists", async () => {
    const profile = buildProfile();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["select", "eq"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({ data: profile, error: null });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const result = await findByUserId("user-1");

    expect(result).toEqual(profile);
    expect(chain.eq).toHaveBeenCalledWith("user_id", "user-1");
  });

  it("returns null when user does not exist (PGRST116)", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["select", "eq"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({
      data: null,
      error: { message: "No rows found", code: "PGRST116", details: null, hint: null },
    });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const result = await findByUserId("user-missing");

    expect(result).toBeNull();
  });

  it("throws DatabaseError for non-PGRST116 errors", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["select", "eq"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({
      data: null,
      error: { message: "Connection refused", code: "08001", details: null, hint: null },
    });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    await expect(findByUserId("user-1")).rejects.toThrow(DatabaseError);
    await expect(findByUserId("user-1")).rejects.toThrow("Failed to find profile by user ID");
  });
});

// ---------------------------------------------------------------------------
// create
// ---------------------------------------------------------------------------

describe("create", () => {
  it("creates profile with default free tier", async () => {
    const profile = buildProfile({ subscription_tier: "free" });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["insert", "select"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({ data: profile, error: null });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const result = await create("user-1");

    expect(result).toEqual(profile);
    expect(chain.insert).toHaveBeenCalledWith([
      { user_id: "user-1", subscription_tier: "free", email_delivery_enabled: true },
    ]);
  });

  it("creates profile with explicit pro tier", async () => {
    const profile = buildProfile({ subscription_tier: "pro" });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["insert", "select"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({ data: profile, error: null });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const result = await create("user-1", "pro");

    expect(result).toEqual(profile);
    expect(chain.insert).toHaveBeenCalledWith([
      { user_id: "user-1", subscription_tier: "pro", email_delivery_enabled: true },
    ]);
  });

  it("throws DatabaseError when creation fails", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["insert", "select"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({
      data: null,
      error: { message: "Duplicate key", code: "23505", details: null, hint: null },
    });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    await expect(create("user-1")).rejects.toThrow(DatabaseError);
    await expect(create("user-1")).rejects.toThrow("Failed to create profile");
  });
});

// ---------------------------------------------------------------------------
// getOrCreate
// ---------------------------------------------------------------------------

describe("getOrCreate", () => {
  it("returns existing profile when found", async () => {
    const profile = buildProfile();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["select", "eq"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({ data: profile, error: null });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const result = await getOrCreate("user-1");

    expect(result).toEqual(profile);
  });

  it("creates new free-tier profile when not found", async () => {
    const newProfile = buildProfile({ subscription_tier: "free" });

    // First call: findByUserId returns PGRST116 (not found)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const findChain: any = {};
    for (const method of ["select", "eq"]) {
      findChain[method] = jest.fn().mockReturnValue(findChain);
    }
    findChain.single = jest.fn().mockResolvedValue({
      data: null,
      error: { message: "No rows found", code: "PGRST116", details: null, hint: null },
    });

    // Second call: create returns new profile
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const createChain: any = {};
    for (const method of ["insert", "select"]) {
      createChain[method] = jest.fn().mockReturnValue(createChain);
    }
    createChain.single = jest.fn().mockResolvedValue({ data: newProfile, error: null });

    const mockFrom = jest.fn()
      .mockReturnValueOnce(findChain)
      .mockReturnValueOnce(createChain);

    mockGetSupabaseServerClient.mockReturnValue({ from: mockFrom } as never);

    const result = await getOrCreate("user-1");

    expect(result).toEqual(newProfile);
    expect(result.subscription_tier).toBe("free");
  });
});

// ---------------------------------------------------------------------------
// getSubscriptionTier
// ---------------------------------------------------------------------------

describe("getSubscriptionTier", () => {
  it("returns 'pro' when profile has pro tier", async () => {
    const profile = buildProfile({ subscription_tier: "pro" });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["select", "eq"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({ data: profile, error: null });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const tier = await getSubscriptionTier("user-1");

    expect(tier).toBe("pro");
  });

  it("returns 'free' when profile has free tier", async () => {
    const profile = buildProfile({ subscription_tier: "free" });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["select", "eq"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({ data: profile, error: null });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const tier = await getSubscriptionTier("user-1");

    expect(tier).toBe("free");
  });

  it("defaults to 'free' when profile does not exist", async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["select", "eq"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({
      data: null,
      error: { message: "No rows found", code: "PGRST116", details: null, hint: null },
    });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const tier = await getSubscriptionTier("user-missing");

    expect(tier).toBe("free");
  });

  it("defaults to 'free' for unknown tier values", async () => {
    const profile = buildProfile({ subscription_tier: "enterprise" });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {};
    for (const method of ["select", "eq"]) {
      chain[method] = jest.fn().mockReturnValue(chain);
    }
    chain.single = jest.fn().mockResolvedValue({ data: profile, error: null });

    mockGetSupabaseServerClient.mockReturnValue({ from: jest.fn().mockReturnValue(chain) } as never);

    const tier = await getSubscriptionTier("user-1");

    expect(tier).toBe("free");
  });
});
