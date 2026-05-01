/**
 * Title Generation Rate Limit — Integration Test (T6)
 *
 * Verifies that POST /api/briefs returns 429 + RATE_LIMITED once a free-tier
 * user exhausts their daily title-generation quota (limit = 20).
 *
 * Strategy:
 * - Real `checkRateLimit` (not mocked) runs via the in-memory fallback store.
 * - `title_generation` is in REQUIRES_REDIS, which normally fail-closes in
 *   NODE_ENV=test.  We override NODE_ENV to "development" for this file so
 *   the in-memory path activates (matching the dev-mode contract).
 * - All other heavy dependencies (Supabase, Clerk, AI gateway) are mocked.
 *
 * @jest-environment node
 */

import { POST } from "../route";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import * as briefConfigRepo from "@/lib/db/repositories/brief-config-repository";
import * as profileRepo from "@/lib/db/repositories/profile-repository";
import * as slotRepo from "@/lib/db/repositories/automation-slot-repository";
import { createAIGateway } from "@/lib/ai/gateway";
import * as rateLimit from "@/lib/rate-limit";
import { createMockRequest } from "@/test-utils";

// ---------------------------------------------------------------------------
// Mocks — everything except rate-limit
// ---------------------------------------------------------------------------

jest.mock("@clerk/nextjs/server");
jest.mock("@/lib/supabase/server");
jest.mock("@/lib/db/repositories/brief-config-repository");
jest.mock("@/lib/db/repositories/profile-repository");
jest.mock("@/lib/db/repositories/automation-slot-repository");
jest.mock("@/lib/ai/gateway");
jest.mock("@/lib/services/content-validation-service", () => ({
  validateContent: jest.fn().mockReturnValue({ valid: true, violations: [] }),
}));

// Disable burst limiter (Redis-based; always fail-open when Redis=null)
// and force in-memory daily rate-limit path by returning null from Redis.
jest.mock("@/lib/redis", () => ({
  getRedisClient: jest.fn().mockReturnValue(null),
}));

// Mock getActor to return a stable UserActor.  Using a unique userId ensures
// this test's in-memory counter is isolated from other test files.
jest.mock("@/lib/auth/get-user", () => ({
  getActor: jest.fn().mockResolvedValue({
    actorType: "user",
    userId: "free-title-gen-integration-user",
  }),
}));

// ---------------------------------------------------------------------------
// Test setup
// ---------------------------------------------------------------------------

const TEST_USER_ID = "free-title-gen-integration-user";

const validBody = {
  settings: {
    watchFor: "Track EU AI Act regulatory updates",
    whyItMatters: "Compliance team prep",
    industry: "Technology",
    actionsFor: "Executive Team",
    geographicFocus: "EU",
  },
  cadence: "manual",
};

function buildRequest() {
  return createMockRequest("http://localhost/api/briefs", {
    json: jest.fn().mockResolvedValue(validBody),
  });
}

describe("POST /api/briefs — title_generation rate limit (integration)", () => {
  let originalNodeEnv: string;

  beforeAll(() => {
    // title_generation is in REQUIRES_REDIS — override NODE_ENV so the
    // in-memory fallback activates (see rate-limit.ts lines 244-263).
    originalNodeEnv = process.env.NODE_ENV ?? "test";
    Object.defineProperty(process.env, "NODE_ENV", {
      value: "development",
      writable: true,
      configurable: true,
    });
  });

  afterAll(() => {
    Object.defineProperty(process.env, "NODE_ENV", {
      value: originalNodeEnv,
      writable: true,
      configurable: true,
    });
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    // Reset the in-memory counter for our test actor so tests don't bleed.
    await rateLimit.resetRateLimit({
      actorType: "user",
      userId: TEST_USER_ID,
    });
    rateLimit.clearTierCache();

    // Auth: authenticated free-tier user
    jest.mocked(auth).mockResolvedValue({ userId: TEST_USER_ID } as any);
    jest.mocked(createServerClient).mockResolvedValue({} as any);

    // Profile: free tier — rate-limit reads subscription tier via this
    jest.mocked(profileRepo.getSubscriptionTier).mockResolvedValue("free");
    jest
      .mocked(profileRepo.getOrCreate)
      .mockResolvedValue({ user_id: TEST_USER_ID } as any);

    // Brief creation: always allowed
    jest.mocked(briefConfigRepo.canCreateBriefConfigCheck).mockResolvedValue({
      allowed: true,
      currentCount: 0,
      maxAllowed: Infinity,
      tier: "free",
      reason: undefined,
    } as any);
    jest.mocked(briefConfigRepo.create).mockResolvedValue({
      id: "brief-new",
      owner_user_id: TEST_USER_ID,
      title: "Track EU AI Act regulatory updates",
      generation_cadence: null,
    } as any);

    // Slot repo: no existing slots
    jest.mocked(slotRepo.countSlotsByType).mockResolvedValue(0);

    // AI gateway: returns a title instantly
    const mockAI = {
      generateTitle: jest.fn().mockResolvedValue("EU AI Act Tracker"),
    };
    jest.mocked(createAIGateway).mockReturnValue(mockAI as any);
  });

  it("allows the first 20 requests and returns 2xx each time", async () => {
    const FREE_LIMIT = 20;

    for (let i = 1; i <= FREE_LIMIT; i++) {
      const response = await POST(buildRequest());
      // Route returns 201 on brief creation
      expect(response.status).toBeGreaterThanOrEqual(200);
      expect(response.status).toBeLessThan(300);
    }
  });

  it("returns 429 with RATE_LIMITED code on the 21st request", async () => {
    const FREE_LIMIT = 20;

    // Exhaust the limit
    for (let i = 0; i < FREE_LIMIT; i++) {
      await POST(buildRequest());
    }

    // 21st request should be rejected
    const response = await POST(buildRequest());
    const data = await response.json();

    expect(response.status).toBe(429);
    expect(data.success).toBe(false);
    expect(data.code).toBe("RATE_LIMITED");
    expect(data.message).toContain("Daily title generation limit exceeded");
  });

  it("rate-limit response includes requestId", async () => {
    const FREE_LIMIT = 20;
    for (let i = 0; i < FREE_LIMIT; i++) {
      await POST(buildRequest());
    }

    const response = await POST(buildRequest());
    const data = await response.json();

    expect(response.status).toBe(429);
    expect(data.requestId).toBeDefined();
    expect(typeof data.requestId).toBe("string");
  });
});
