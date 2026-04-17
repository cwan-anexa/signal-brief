/**
 * Daily Cron Inngest Function Tests
 *
 * Tests empty list handling, inactive tracker filtering, fan-out pattern,
 * event structure, step names, and DB error handling.
 *
 * Uses @inngest/test InngestTestEngine against the real default export.
 * Supabase is mocked via jest.mock("@/lib/db/client").
 */

import {
  describe,
  it,
  expect,
  jest,
  beforeEach,
  afterEach,
} from "@jest/globals";
import { InngestTestEngine } from "@inngest/test";

// Mock dependencies before importing the function
jest.mock("@/lib/db/client");
jest.mock("@/lib/logging/logger");

import { getSupabaseServerClient } from "@/lib/db/client";
import { createLogger } from "@/lib/logging/logger";
import { wireLoggerMock } from "@/test-utils";
import dailyCron from "../daily-cron";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Build a chainable Supabase query mock whose final .eq() resolves to `result`. */
function buildSupabaseMock(result: { data: unknown[] | null; error: unknown }) {
  const mockEq2 = jest.fn().mockResolvedValue(result);
  const mockEq1 = jest.fn().mockReturnValue({ eq: mockEq2 });
  const mockSelect = jest.fn().mockReturnValue({ eq: mockEq1 });
  const mockFrom = jest.fn().mockReturnValue({ select: mockSelect });

  (getSupabaseServerClient as jest.Mock<any>).mockReturnValue({
    from: mockFrom,
  });

  return { mockFrom, mockSelect, mockEq1, mockEq2 };
}

/** Minimal slot object shape returned by the automation_slots join query. */
function makeSlot(trackerId: string, isActive: boolean) {
  return {
    brief_id: trackerId,
    briefs: {
      id: trackerId,
      title: `Tracker ${trackerId}`,
      description: "desc",
      owner_user_id: "user-1",
      is_active: isActive,
      template_type: "competitor_moves",
      settings: { watchFor: "test", geographicFocus: "US" },
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  };
}

/**
 * Override global.Date so that `new Date().toISOString()` returns from the given
 * ISO string. Returns the real Date class for teardown.
 */
function mockDate(isoString: string): typeof Date {
  const original = global.Date;
  const fixed = new original(isoString);
  global.Date = class extends original {
    constructor() {
      super();
      return fixed as any;
    }
    static now() {
      return fixed.getTime();
    }
    static override parse(s: string) {
      return original.parse(s);
    }
  } as any;
  return original;
}

// ---------------------------------------------------------------------------
// Test setup
// ---------------------------------------------------------------------------

let mockLogger: ReturnType<typeof wireLoggerMock>;

const RealDate = Date;

describe("Daily Cron Inngest Function", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLogger = wireLoggerMock(createLogger as jest.Mock);
  });

  afterEach(() => {
    global.Date = RealDate;
  });

  // InngestTestEngine MUST be created fresh per-test because it caches step
  // results internally in mockHandlerCache across executions. Sharing an
  // engine between tests causes stale step data from an earlier run to bleed
  // into subsequent tests.
  function makeEngine() {
    return new InngestTestEngine({ function: dailyCron });
  }

  // -------------------------------------------------------------------------
  // 1. Empty slots
  // -------------------------------------------------------------------------
  describe("Empty slots", () => {
    it("returns success with triggered:0 when no daily automation slots exist", async () => {
      buildSupabaseMock({ data: [], error: null });

      const { result } = await makeEngine().execute();

      expect(result).toEqual({
        success: true,
        triggered: 0,
        message: "No daily automation slots found",
      });
    });

    it("does not call step.sendEvent when there are no slots", async () => {
      buildSupabaseMock({ data: [], error: null });

      const { ctx } = await makeEngine().execute();

      expect(ctx.step.sendEvent).not.toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // 2. Slots with inactive trackers filtered out
  // -------------------------------------------------------------------------
  describe("Inactive tracker filtering", () => {
    it("returns triggered:0 when all slots have inactive trackers", async () => {
      buildSupabaseMock({
        data: [
          makeSlot("tracker-inactive-1", false),
          makeSlot("tracker-inactive-2", false),
        ],
        error: null,
      });

      const { result } = await makeEngine().execute();

      expect(result).toEqual({
        success: true,
        triggered: 0,
        message: "No active brief configs in daily slots",
      });
    });

    it("does not call step.sendEvent when all trackers are inactive", async () => {
      buildSupabaseMock({
        data: [makeSlot("tracker-inactive", false)],
        error: null,
      });

      const { ctx } = await makeEngine().execute();

      expect(ctx.step.sendEvent).not.toHaveBeenCalled();
    });

    it("filters out null tracker entries (orphaned slots)", async () => {
      buildSupabaseMock({
        data: [{ brief_id: "orphan", briefs: null }],
        error: null,
      });

      const { result } = await makeEngine().execute();

      expect(result).toEqual({
        success: true,
        triggered: 0,
        message: "No active brief configs in daily slots",
      });
    });
  });

  // -------------------------------------------------------------------------
  // 3. Successful fan-out
  // -------------------------------------------------------------------------
  describe("Successful fan-out", () => {
    it("triggers brief/generate.requested events for all active slots", async () => {
      buildSupabaseMock({
        data: [makeSlot("tracker-1", true), makeSlot("tracker-2", true)],
        error: null,
      });
      mockDate("2026-01-31T06:00:00.000Z");

      // Mock the sendEvent step so @inngest/test does not attempt a real API call
      const { result } = await makeEngine().execute({
        steps: [{ id: "trigger-generations", handler: () => undefined }],
      });

      expect(result).toEqual({
        success: true,
        triggered: 2,
        runDate: "2026-01-31",
        message:
          "Triggered brief generation for 2 brief config(s) in daily slots",
      });
    });

    it("handles a single active slot correctly", async () => {
      buildSupabaseMock({
        data: [makeSlot("tracker-solo", true)],
        error: null,
      });
      mockDate("2026-02-15T06:00:00.000Z");

      const { result } = await makeEngine().execute({
        steps: [{ id: "trigger-generations", handler: () => undefined }],
      });

      expect(result).toEqual({
        success: true,
        triggered: 1,
        runDate: "2026-02-15",
        message:
          "Triggered brief generation for 1 brief config(s) in daily slots",
      });
    });
  });

  // -------------------------------------------------------------------------
  // 4. Event structure
  // -------------------------------------------------------------------------
  describe("Event structure", () => {
    it("sends events with correct name and data shape", async () => {
      buildSupabaseMock({
        data: [makeSlot("tracker-abc", true)],
        error: null,
      });
      mockDate("2026-03-10T06:00:00.000Z");

      // Mock the sendEvent step so @inngest/test does not attempt a real API call
      const { ctx } = await makeEngine().execute({
        steps: [{ id: "trigger-generations", handler: () => undefined }],
      });

      expect(ctx.step.sendEvent).toHaveBeenCalledWith(
        "trigger-generations",
        expect.arrayContaining([
          expect.objectContaining({
            name: "brief/generate.requested",
            data: {
              briefConfigId: "tracker-abc",
              runDate: "2026-03-10",
            },
          }),
        ]),
      );
    });

    it("formats runDate as YYYY-MM-DD (zero-padded months)", async () => {
      buildSupabaseMock({
        data: [makeSlot("tracker-date-test", true)],
        error: null,
      });
      // January = month 01
      mockDate("2026-01-01T06:00:00.000Z");

      // Mock the sendEvent step so @inngest/test does not attempt a real API call
      const { ctx } = await makeEngine().execute({
        steps: [{ id: "trigger-generations", handler: () => undefined }],
      });

      expect(ctx.step.sendEvent).toHaveBeenCalledWith(
        "trigger-generations",
        expect.arrayContaining([
          expect.objectContaining({
            data: expect.objectContaining({ runDate: "2026-01-01" }),
          }),
        ]),
      );
    });

    it("formats runDate correctly for December (month 12)", async () => {
      buildSupabaseMock({
        data: [makeSlot("tracker-dec", true)],
        error: null,
      });
      mockDate("2026-12-31T06:00:00.000Z");

      // Mock the sendEvent step so @inngest/test does not attempt a real API call
      const { ctx } = await makeEngine().execute({
        steps: [{ id: "trigger-generations", handler: () => undefined }],
      });

      expect(ctx.step.sendEvent).toHaveBeenCalledWith(
        "trigger-generations",
        expect.arrayContaining([
          expect.objectContaining({
            data: expect.objectContaining({ runDate: "2026-12-31" }),
          }),
        ]),
      );
    });
  });

  // -------------------------------------------------------------------------
  // 5. Step names match implementation
  // -------------------------------------------------------------------------
  describe("Step names", () => {
    it('calls step.run with "get-daily-slots"', async () => {
      buildSupabaseMock({ data: [], error: null });

      const { ctx } = await makeEngine().execute();

      expect(ctx.step.run).toHaveBeenCalledWith(
        "get-daily-slots",
        expect.any(Function),
      );
    });

    it('calls step.sendEvent with "trigger-generations" when active slots exist', async () => {
      buildSupabaseMock({
        data: [makeSlot("tracker-step-name", true)],
        error: null,
      });

      // Mock the sendEvent step so @inngest/test does not attempt a real API call
      const { ctx } = await makeEngine().execute({
        steps: [{ id: "trigger-generations", handler: () => undefined }],
      });

      expect(ctx.step.sendEvent).toHaveBeenCalledWith(
        "trigger-generations",
        expect.any(Array),
      );
    });
  });

  // -------------------------------------------------------------------------
  // 6. DB error handling
  // -------------------------------------------------------------------------
  describe("DB error handling", () => {
    it("throws when Supabase query returns an error", async () => {
      const dbError = new Error("connection timeout");
      buildSupabaseMock({ data: null, error: dbError });

      const { error } = await makeEngine().execute();

      expect(error).toBeDefined();
      expect((error as Error).message).toMatch(/connection timeout/);
    });
  });
});
