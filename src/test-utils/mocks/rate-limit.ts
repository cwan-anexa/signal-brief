interface RateLimitResult {
  exceeded: boolean;
  used: number;
  limit: number;
  remaining: number;
  tier: { daily: number };
}

export function createMockRateLimitResult(
  overrides: Partial<RateLimitResult> = {}
): RateLimitResult {
  const defaults: RateLimitResult = {
    exceeded: false,
    used: 0,
    limit: 10,
    remaining: 10,
    tier: { daily: 10 },
  };
  return { ...defaults, ...overrides };
}

/**
 * Creates mock functions for checkRateLimit and recordAttempt.
 * Use with: jest.mock("@/lib/rate-limit")
 */
export function createMockRateLimiter(
  resultOverrides: Partial<RateLimitResult> = {}
) {
  const result = createMockRateLimitResult(resultOverrides);
  return {
    checkRateLimit: jest.fn().mockResolvedValue(result),
    recordAttempt: jest.fn(),
    result,
  };
}
