import {
  createMockSupabaseClient,
  createEmptySupabaseMock,
  createMockLogger,
  wireLoggerMock,
  createMockAuth,
  createMockRateLimitResult,
  createMockRateLimiter,
  makeTracker,
  makeDigest,
  makeDevelopment,
  makeProfile,
  makeSlot,
} from "../index";

describe("Mock Factories", () => {
  describe("createMockSupabaseClient", () => {
    it("returns client with chainable from()", () => {
      const { client } = createMockSupabaseClient();
      expect(client.from).toBeDefined();
      expect(typeof client.from).toBe("function");
    });

    it("chains select/eq/single correctly", async () => {
      const { client } = createMockSupabaseClient({
        data: { id: "1" },
        error: null,
      });
      const result = await client.from("profiles").select("*").eq("id", "1").single();
      expect(result).toEqual({ data: { id: "1" }, error: null });
    });

    it("resolveWith changes the result", async () => {
      const mock = createMockSupabaseClient();
      mock.resolveWith({ data: [{ id: "2" }], error: null });
      const result = await client_query(mock.client);
      expect(result).toEqual({ data: [{ id: "2" }], error: null });
    });

    it("resolveWithError sets error state", async () => {
      const mock = createMockSupabaseClient();
      mock.resolveWithError("Not found");
      const result = await mock.client.from("t").select("*").eq("id", "1").single();
      expect(result).toEqual({ data: null, error: { message: "Not found" } });
    });

    it("is thenable for non-terminal queries", async () => {
      const mock = createMockSupabaseClient({
        data: [{ id: "1" }],
        error: null,
      });
      const result = await mock.client.from("t").select("*").eq("id", "1");
      expect(result).toEqual({ data: [{ id: "1" }], error: null });
    });
  });

  describe("createEmptySupabaseMock", () => {
    it("returns empty object typed as SupabaseClient", () => {
      const mock = createEmptySupabaseMock();
      expect(mock).toEqual({});
    });
  });

  describe("createMockLogger", () => {
    it("returns logger with info, warn, error, debug", () => {
      const logger = createMockLogger();
      expect(logger.info).toBeDefined();
      expect(logger.warn).toBeDefined();
      expect(logger.error).toBeDefined();
      expect(logger.debug).toBeDefined();
    });

    it("methods are callable jest.fn()", () => {
      const logger = createMockLogger();
      logger.info("test");
      expect(logger.info).toHaveBeenCalledWith("test");
    });
  });

  describe("wireLoggerMock", () => {
    it("wires logger to mocked createLogger", () => {
      const mockedCreateLogger = jest.fn();
      const logger = wireLoggerMock(mockedCreateLogger);
      expect(mockedCreateLogger()).toBe(logger);
    });
  });

  describe("createMockAuth", () => {
    it("returns authenticated user by default", () => {
      const auth = createMockAuth();
      expect(auth.userId).toBe("test-user-id");
      expect(auth.getToken).toBeDefined();
    });

    it("accepts userId override", () => {
      const auth = createMockAuth({ userId: "user-456" });
      expect(auth.userId).toBe("user-456");
    });

    it("accepts null userId for unauthenticated", () => {
      const auth = createMockAuth({ userId: null });
      expect(auth.userId).toBeNull();
    });
  });

  describe("createMockRateLimitResult", () => {
    it("returns default non-exceeded result", () => {
      const result = createMockRateLimitResult();
      expect(result.exceeded).toBe(false);
      expect(result.remaining).toBe(10);
    });

    it("accepts overrides", () => {
      const result = createMockRateLimitResult({ exceeded: true, remaining: 0 });
      expect(result.exceeded).toBe(true);
      expect(result.remaining).toBe(0);
    });
  });

  describe("createMockRateLimiter", () => {
    it("returns checkRateLimit and recordAttempt mocks", async () => {
      const { checkRateLimit, recordAttempt } = createMockRateLimiter();
      const result = await checkRateLimit("key", "action");
      expect(result.exceeded).toBe(false);
      recordAttempt("key", "action");
      expect(recordAttempt).toHaveBeenCalled();
    });

    it("accepts exceeded override", async () => {
      const { checkRateLimit } = createMockRateLimiter({ exceeded: true });
      const result = await checkRateLimit("key", "action");
      expect(result.exceeded).toBe(true);
    });
  });
});

describe("Domain Fixtures", () => {
  describe("makeTracker", () => {
    it("returns valid tracker with defaults", () => {
      const tracker = makeTracker();
      expect(tracker.id).toBe("tracker-1");
      expect(tracker.is_active).toBe(true);
      expect(tracker.settings.industry).toBe("Technology");
    });

    it("accepts overrides", () => {
      const tracker = makeTracker({ is_active: false, title: "Custom" });
      expect(tracker.is_active).toBe(false);
      expect(tracker.title).toBe("Custom");
    });
  });

  describe("makeDigest", () => {
    it("returns valid digest with defaults", () => {
      const digest = makeDigest();
      expect(digest.id).toBe("digest-001");
      expect(digest.status).toBe("completed");
      expect(digest.content.developments).toHaveLength(1);
    });

    it("accepts overrides", () => {
      const digest = makeDigest({ tracker_id: "tracker-99" });
      expect(digest.tracker_id).toBe("tracker-99");
    });
  });

  describe("makeDevelopment", () => {
    it("returns valid development with defaults", () => {
      const dev = makeDevelopment();
      expect(dev.id).toBe("dev-001");
      expect(dev.sources).toHaveLength(1);
    });
  });

  describe("makeProfile", () => {
    it("returns free tier profile by default", () => {
      const profile = makeProfile();
      expect(profile.subscription_tier).toBe("free");
      expect(profile.email_delivery_enabled).toBe(false);
    });

    it("accepts tier override", () => {
      const profile = makeProfile({ subscription_tier: "pro" });
      expect(profile.subscription_tier).toBe("pro");
    });
  });

  describe("makeSlot", () => {
    it("returns valid daily slot by default", () => {
      const slot = makeSlot();
      expect(slot.slot_type).toBe("daily");
      expect(slot.is_active).toBe(true);
    });

    it("accepts overrides", () => {
      const slot = makeSlot({ slot_type: "weekly", is_active: false });
      expect(slot.slot_type).toBe("weekly");
      expect(slot.is_active).toBe(false);
    });
  });
});

// Helper for Supabase tests
async function client_query(client: ReturnType<typeof createMockSupabaseClient>["client"]) {
  return await client.from("t").select("*").eq("id", "1").single();
}
