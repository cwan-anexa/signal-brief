/**
 * Factory for creating mock NextRequest objects with nextUrl populated.
 *
 * Routes call request.nextUrl.pathname for logging/Sentry context.
 * Tests that pass `{} as any` or plain objects fail with:
 *   TypeError: Cannot read properties of undefined (reading 'pathname')
 *
 * Usage:
 *   const mockRequest = createMockRequest("http://localhost/api/explore/123/follow");
 *   const mockRequest = createMockRequest("http://localhost/api/briefs/123", {
 *     json: jest.fn().mockResolvedValue({ cadence: "daily" }),
 *   });
 */
export function createMockRequest(
  url: string,
  overrides: Record<string, unknown> = {},
): Request & { nextUrl: URL; method: string } {
  const parsedUrl = new URL(url);
  return {
    method: "GET",
    nextUrl: parsedUrl,
    ...overrides,
  } as unknown as Request & { nextUrl: URL; method: string };
}
