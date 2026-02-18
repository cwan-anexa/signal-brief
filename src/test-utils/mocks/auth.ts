/**
 * Creates a mock auth result for Clerk's auth() function.
 * Use with: jest.mocked(auth).mockResolvedValue(createMockAuth({ userId: "user-123" }))
 *
 * Note: jest.setup.ts already mocks @clerk/nextjs/server globally with userId: null.
 * This factory is for per-test overrides only.
 */
export function createMockAuth(
  overrides: { userId?: string | null; getToken?: jest.Mock } = {}
) {
  return {
    userId: overrides.userId ?? "test-user-id",
    getToken: overrides.getToken ?? jest.fn().mockResolvedValue("test-token"),
    ...overrides,
  } as any;
}
