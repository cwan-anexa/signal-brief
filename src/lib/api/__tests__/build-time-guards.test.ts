import {
  shouldSkipBuildTimeDbFetch,
  buildTimeSkipReason,
} from "../build-time-guards";

describe("shouldSkipBuildTimeDbFetch", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.SKIP_BUILD_DB_FETCH;
    delete process.env.VERCEL;
    delete process.env.CI;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("skips when SKIP_BUILD_DB_FETCH=true regardless of URL", () => {
    process.env.SKIP_BUILD_DB_FETCH = "true";
    expect(shouldSkipBuildTimeDbFetch("https://prod.supabase.co")).toBe(true);
    expect(shouldSkipBuildTimeDbFetch("http://127.0.0.1:54321")).toBe(true);
  });

  it("skips when running on Vercel with a localhost Supabase URL", () => {
    process.env.VERCEL = "1";
    expect(shouldSkipBuildTimeDbFetch("http://127.0.0.1:54321")).toBe(true);
    expect(shouldSkipBuildTimeDbFetch("http://localhost:54321")).toBe(true);
  });

  it("skips when running on CI with a localhost Supabase URL", () => {
    process.env.CI = "true";
    expect(shouldSkipBuildTimeDbFetch("http://127.0.0.1:54321")).toBe(true);
  });

  it("skips when URL is missing on Vercel/CI (treated as unreachable)", () => {
    process.env.VERCEL = "1";
    expect(shouldSkipBuildTimeDbFetch(undefined)).toBe(true);
  });

  it("does NOT skip when running on Vercel/CI with a real Supabase URL", () => {
    process.env.VERCEL = "1";
    expect(shouldSkipBuildTimeDbFetch("https://abc.supabase.co")).toBe(false);
  });

  it("does NOT skip in local dev with a localhost URL", () => {
    expect(shouldSkipBuildTimeDbFetch("http://127.0.0.1:54321")).toBe(false);
  });

  it("does NOT skip in local dev with a prod URL", () => {
    expect(shouldSkipBuildTimeDbFetch("https://abc.supabase.co")).toBe(false);
  });
});

describe("buildTimeSkipReason", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.SKIP_BUILD_DB_FETCH;
    delete process.env.VERCEL;
    delete process.env.CI;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("explains explicit opt-out", () => {
    process.env.SKIP_BUILD_DB_FETCH = "true";
    expect(buildTimeSkipReason("http://127.0.0.1:54321")).toContain(
      "SKIP_BUILD_DB_FETCH=true",
    );
  });

  it("explains Vercel + localhost case with the bad URL value", () => {
    process.env.VERCEL = "1";
    const reason = buildTimeSkipReason("http://127.0.0.1:54321");
    expect(reason).toContain("Vercel");
    expect(reason).toContain("127.0.0.1:54321");
    expect(reason).toContain("NEXT_PUBLIC_SUPABASE_URL");
  });
});
