import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/types";

export function createMockSupabaseClient(
  defaultResult: { data: unknown; error: unknown } = { data: null, error: null }
) {
  let currentResult = defaultResult;

  const chain: Record<string, jest.Mock> = {};

  const terminalMethods = ["single", "maybeSingle"];
  const chainMethods = [
    "select",
    "eq",
    "neq",
    "in",
    "insert",
    "update",
    "delete",
    "order",
    "limit",
    "range",
    "gte",
    "lte",
    "is",
    "match",
    "upsert",
  ];

  for (const method of chainMethods) {
    chain[method] = jest.fn().mockReturnValue(chain);
  }

  for (const method of terminalMethods) {
    chain[method] = jest
      .fn()
      .mockImplementation(() => Promise.resolve(currentResult));
  }

  // Make chain thenable for queries without terminal .single()
  (chain as Record<string, unknown>)["then"] = (
    resolve: (v: unknown) => unknown
  ) => resolve(currentResult);

  const mockFrom = jest.fn().mockReturnValue(chain);
  const mockRpc = jest.fn();

  const client = {
    from: mockFrom,
    rpc: mockRpc,
  } as unknown as SupabaseClient<Database>;

  return {
    client,
    chain,
    mockFrom,
    mockRpc,
    resolveWith(result: { data: unknown; error: unknown }) {
      currentResult = result;
    },
    resolveWithError(message: string) {
      currentResult = { data: null, error: { message } };
    },
  };
}

export function createEmptySupabaseMock() {
  return {} as SupabaseClient<Database>;
}
