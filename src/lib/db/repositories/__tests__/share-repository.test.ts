/**
 * Share Repository Tests
 *
 * Tests for createBatch() and generateShareToken().
 * getSupabaseServerClient() is called internally, so we mock the module.
 * nanoid is mocked because it ships as pure ESM (not compatible with ts-jest CJS transform).
 */

jest.mock("nanoid", () => ({
  nanoid: jest.fn(() => "V1StGXR8_Z5jdHi6B-myT"),
}));

jest.mock("@/lib/db/client", () => ({
  getSupabaseServerClient: jest.fn(),
}));

import { getSupabaseServerClient } from "@/lib/db/client";
import { createBatch, generateShareToken } from "../share-repository";
import { DatabaseError } from "../brief-config-repository";

const mockGetSupabaseServerClient =
  getSupabaseServerClient as jest.MockedFunction<
    typeof getSupabaseServerClient
  >;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildShare(overrides: Record<string, unknown> = {}) {
  return {
    id: "share-1",
    share_token: "V1StGXR8_Z5jdHi6B-myT",
    brief_delivery_id: "digest-1",
    created_by: "user-1",
    signal_id: null,
    expires_at: "2026-03-18T00:00:00Z",
    revoked_at: null,
    created_at: "2026-02-18T00:00:00Z",
    ...overrides,
  };
}

function buildChain(result: { data: unknown; error: unknown }) {
  const chain: any = {
    insert: jest.fn(),
    select: jest.fn(),
  };
  chain.insert.mockReturnValue(chain);
  chain.select.mockResolvedValue(result);
  return chain;
}

function mockClient(chain: ReturnType<typeof buildChain>) {
  mockGetSupabaseServerClient.mockReturnValue({
    from: jest.fn().mockReturnValue(chain),
  } as never);
}

// ---------------------------------------------------------------------------
// generateShareToken
// ---------------------------------------------------------------------------

describe("generateShareToken", () => {
  it("should return a 21-character string", () => {
    const token = generateShareToken();
    expect(typeof token).toBe("string");
    expect(token).toHaveLength(21);
  });
});

// ---------------------------------------------------------------------------
// createBatch
// ---------------------------------------------------------------------------

const baseItem = {
  digestId: "digest-1",
  createdBy: "user-1",
  expiresAt: "2026-03-18T00:00:00Z",
};

describe("createBatch", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return empty array for empty input without calling the DB", async () => {
    const result = await createBatch([]);

    expect(result).toEqual([]);
    expect(mockGetSupabaseServerClient).not.toHaveBeenCalled();
  });

  it("should insert all items and return created records", async () => {
    const shares = [
      buildShare({ id: "share-1", brief_delivery_id: "digest-1" }),
      buildShare({ id: "share-2", brief_delivery_id: "digest-2" }),
    ];
    const chain = buildChain({ data: shares, error: null });
    mockClient(chain);

    const items = [
      { ...baseItem, digestId: "digest-1" },
      { ...baseItem, digestId: "digest-2" },
    ];
    const result = await createBatch(items);

    expect(result).toEqual(shares);
    expect(result).toHaveLength(2);

    const fromMock = mockGetSupabaseServerClient.mock.results[0].value
      .from as jest.Mock;
    expect(fromMock).toHaveBeenCalledWith("shares");
    expect(chain.insert).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          brief_delivery_id: "digest-1",
          created_by: "user-1",
        }),
        expect.objectContaining({
          brief_delivery_id: "digest-2",
          created_by: "user-1",
        }),
      ]),
    );
    expect(chain.select).toHaveBeenCalled();
  });

  it("should include developmentId in insert payload when provided", async () => {
    const share = buildShare({ signal_id: "dev-1" });
    const chain = buildChain({ data: [share], error: null });
    mockClient(chain);

    await createBatch([{ ...baseItem, developmentId: "dev-1" }]);

    expect(chain.insert).toHaveBeenCalledWith(
      expect.arrayContaining([expect.objectContaining({ signal_id: "dev-1" })]),
    );
  });

  it("should retry on unique constraint violation (code 23505) and succeed on retry", async () => {
    const share = buildShare();
    const collisionError = {
      code: "23505",
      message: "unique violation",
      details: null,
      hint: null,
    };

    // First attempt: collision. Second: success.
    const chain = buildChain({ data: null, error: null });
    chain.select
      .mockResolvedValueOnce({ data: null, error: collisionError })
      .mockResolvedValueOnce({ data: [share], error: null });
    mockClient(chain);

    const result = await createBatch([baseItem]);

    expect(result).toEqual([share]);
    expect(chain.select).toHaveBeenCalledTimes(2);
  });

  it("should throw DatabaseError on non-collision errors", async () => {
    const dbError = {
      code: "500",
      message: "connection refused",
      details: null,
      hint: null,
    };
    const chain = buildChain({ data: null, error: dbError });
    mockClient(chain);

    await expect(createBatch([baseItem])).rejects.toThrow(DatabaseError);
    await expect(createBatch([baseItem])).rejects.toThrow(
      "Failed to create share batch",
    );
  });

  it("should throw DatabaseError after exhausting retries on repeated collisions", async () => {
    const collisionError = {
      code: "23505",
      message: "unique violation",
      details: null,
      hint: null,
    };
    const chain = buildChain({ data: null, error: collisionError });
    mockClient(chain);

    // maxRetries=2 means 3 total attempts (0,1,2) — all collisions → exhausted
    await expect(createBatch([baseItem], 2)).rejects.toThrow(DatabaseError);
  });
});
