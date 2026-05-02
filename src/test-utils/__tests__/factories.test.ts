import {
  createMockSupabaseClient,
  createEmptySupabaseMock,
  createMockLogger,
  wireLoggerMock,
  createMockAuth,
  createMockRateLimitResult,
  createMockRateLimiter,
  makeBriefConfig,
  makeBrief,
  makeSignal,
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
      const result = await client
        .from("profiles")
        .select("*")
        .eq("id", "1")
        .single();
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
      const result = await mock.client
        .from("t")
        .select("*")
        .eq("id", "1")
        .single();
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
      const result = createMockRateLimitResult({
        exceeded: true,
        remaining: 0,
      });
      expect(result.exceeded).toBe(true);
      expect(result.remaining).toBe(0);
    });
  });

  describe("createMockRateLimiter", () => {
    it("returns checkRateLimit mock", async () => {
      const { checkRateLimit } = createMockRateLimiter();
      const result = await checkRateLimit("key", "action");
      expect(result.exceeded).toBe(false);
    });

    it("accepts exceeded override", async () => {
      const { checkRateLimit } = createMockRateLimiter({ exceeded: true });
      const result = await checkRateLimit("key", "action");
      expect(result.exceeded).toBe(true);
    });
  });
});

describe("Domain Fixtures", () => {
  describe("makeBriefConfig", () => {
    it("returns valid brief config with defaults", () => {
      const briefConfig = makeBriefConfig();
      expect(briefConfig.id).toBe("tracker-1");
      expect(briefConfig.is_active).toBe(true);
      expect(briefConfig.settings.industry).toBe("Technology");
    });

    it("accepts overrides", () => {
      const briefConfig = makeBriefConfig({
        is_active: false,
        title: "Custom",
      });
      expect(briefConfig.is_active).toBe(false);
      expect(briefConfig.title).toBe("Custom");
    });
  });

  describe("makeBrief", () => {
    it("returns valid brief with defaults", () => {
      const brief = makeBrief();
      expect(brief.id).toBe("digest-001");
      expect(brief.status).toBe("completed");
      expect(brief.content.signals).toHaveLength(1);
    });

    it("accepts overrides", () => {
      const brief = makeBrief({ brief_id: "tracker-99" });
      expect(brief.brief_id).toBe("tracker-99");
    });
  });

  describe("makeSignal", () => {
    it("returns valid signal with defaults", () => {
      const signal = makeSignal();
      expect(signal.id).toBe("dev-001");
      expect(signal.sources).toHaveLength(1);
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
    it("returns valid weekly slot by default", () => {
      const slot = makeSlot();
      expect(slot.slot_type).toBe("weekly");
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
async function client_query(
  client: ReturnType<typeof createMockSupabaseClient>["client"],
) {
  return await client.from("t").select("*").eq("id", "1").single();
}
