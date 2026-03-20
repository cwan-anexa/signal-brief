/**
 * Weekly Cron Inngest Function Tests
 *
 * Tests empty list handling, inactive tracker filtering, fan-out pattern,
 * and event structure. Mirrors daily-cron.test.ts conventions.
 */

import {
  describe,
  it,
  expect,
  jest,
  beforeEach,
  afterEach,
} from "@jest/globals";

// Mock dependencies before importing the function
jest.mock("@/lib/db/client");
jest.mock("@/lib/logging/logger");

import { getSupabaseServerClient } from "@/lib/db/client";
import { createLogger } from "@/lib/logging/logger";
import { wireLoggerMock } from "@/test-utils";
import { weeklyCronHandler } from "../weekly-cron";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Creates a chainable Supabase mock that resolves with the given value on the
 *  second `.eq()` call (matching .eq("slot_type", ...).eq("is_active", ...)) */
function createSupabaseMock(resolveValue: { data: any; error: any }) {
  return {
    from: jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue(resolveValue),
        }),
      }),
    }),
  };
}

/** Creates a mock Inngest step that executes callbacks inline */
const createMockStep = () => ({
  run: jest.fn(async (_name: string, callback: () => any) => {
    return await callback();
  }),
  sendEvent: jest.fn(async (_name: string, _events: any) => {
    return;
  }),
});

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const activeSlot = (trackerId: string) => ({
  brief_id: trackerId,
  briefs: {
    id: trackerId,
    title: "Weekly Tracker",
    description: "Weekly updates",
    owner_user_id: "user-1",
    is_active: true,
    template_type: "competitor_moves",
    settings: { watchFor: "Track AI developments", geographicFocus: "US" },
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
});

const inactiveSlot = (trackerId: string) => ({
  brief_id: trackerId,
  briefs: {
    id: trackerId,
    title: "Inactive Tracker",
    description: "Inactive",
    owner_user_id: "user-1",
    is_active: false,
    template_type: "competitor_moves",
    settings: {},
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("Weekly Cron Inngest Function", () => {
  let mockLogger: ReturnType<typeof wireLoggerMock>;

  const RealDate = Date;

  beforeEach(() => {
    jest.clearAllMocks();
    mockLogger = wireLoggerMock(createLogger as jest.Mock);
  });

  afterEach(() => {
    global.Date = RealDate;
  });

  // -------------------------------------------------------------------------
  describe("Step Names", () => {
    it('should use "get-weekly-slots" for the DB query step', async () => {
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({ data: [], error: null }),
      );
      const mockStep = createMockStep();

      await weeklyCronHandler({ step: mockStep } as any);

      expect(mockStep.run).toHaveBeenCalledWith(
        "get-weekly-slots",
        expect.any(Function),
      );
    });

    it('should use "trigger-generations" for the fan-out step', async () => {
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({ data: [activeSlot("tracker-1")], error: null }),
      );
      const mockStep = createMockStep();

      await weeklyCronHandler({ step: mockStep } as any);

      expect(mockStep.sendEvent).toHaveBeenCalledWith(
        "trigger-generations",
        expect.any(Array),
      );
    });
  });

  // -------------------------------------------------------------------------
  describe("Empty Weekly Slots", () => {
    it("should return triggered: 0 when no slots exist", async () => {
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({ data: [], error: null }),
      );
      const mockStep = createMockStep();

      const result = await weeklyCronHandler({ step: mockStep } as any);

      expect(result).toEqual({
        success: true,
        triggered: 0,
        message: "No weekly automation slots found",
      });
      expect(mockStep.sendEvent).not.toHaveBeenCalled();
    });

    it("should return triggered: 0 when DB returns null data", async () => {
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({ data: null, error: null }),
      );
      const mockStep = createMockStep();

      const result = await weeklyCronHandler({ step: mockStep } as any);

      expect(result).toEqual({
        success: true,
        triggered: 0,
        message: "No weekly automation slots found",
      });
      expect(mockStep.sendEvent).not.toHaveBeenCalled();
    });

    it("should log no_weekly_slots_found_exiting when slots are empty", async () => {
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({ data: [], error: null }),
      );
      const mockStep = createMockStep();

      await weeklyCronHandler({ step: mockStep } as any);

      expect(mockLogger.info).toHaveBeenCalledWith(
        {},
        "no_weekly_slots_found_exiting",
      );
    });
  });

  // -------------------------------------------------------------------------
  describe("Inactive Tracker Filtering", () => {
    it("should return triggered: 0 when all tracker slots have inactive trackers", async () => {
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({
          data: [inactiveSlot("tracker-off-1"), inactiveSlot("tracker-off-2")],
          error: null,
        }),
      );
      const mockStep = createMockStep();

      const result = await weeklyCronHandler({ step: mockStep } as any);

      expect(result).toEqual({
        success: true,
        triggered: 0,
        message: "No active brief configs in weekly slots",
      });
      expect(mockStep.sendEvent).not.toHaveBeenCalled();
    });

    it("should only fan-out events for active trackers when mixed", async () => {
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({
          data: [
            activeSlot("tracker-active"),
            inactiveSlot("tracker-inactive"),
          ],
          error: null,
        }),
      );
      const mockStep = createMockStep();

      const mockDate = new RealDate("2026-02-15T00:00:00.000Z");
      global.Date = class extends RealDate {
        constructor() {
          super();
          return mockDate as any;
        }
        static now() {
          return mockDate.getTime();
        }
      } as any;

      const result = await weeklyCronHandler({ step: mockStep } as any);

      expect((result as any).triggered).toBe(1);
      expect(mockStep.sendEvent).toHaveBeenCalledWith("trigger-generations", [
        {
          name: "brief/generate.requested",
          data: { briefConfigId: "tracker-active", runDate: "2026-02-15" },
        },
      ]);
    });

    it("should log no_active_trackers_in_weekly_slots_exiting when all inactive", async () => {
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({
          data: [inactiveSlot("tracker-off")],
          error: null,
        }),
      );
      const mockStep = createMockStep();

      await weeklyCronHandler({ step: mockStep } as any);

      expect(mockLogger.info).toHaveBeenCalledWith(
        {},
        "no_active_trackers_in_weekly_slots_exiting",
      );
    });
  });

  // -------------------------------------------------------------------------
  describe("Successful Fan-out", () => {
    it("should trigger digest generation for all active slots", async () => {
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({
          data: [activeSlot("tracker-1"), activeSlot("tracker-2")],
          error: null,
        }),
      );
      const mockStep = createMockStep();

      const mockDate = new RealDate("2026-02-15T00:00:00.000Z");
      global.Date = class extends RealDate {
        constructor() {
          super();
          return mockDate as any;
        }
        static now() {
          return mockDate.getTime();
        }
      } as any;

      const result = await weeklyCronHandler({ step: mockStep } as any);

      expect(result).toEqual({
        success: true,
        triggered: 2,
        runDate: "2026-02-15",
        message:
          "Triggered brief generation for 2 brief config(s) in weekly slots",
      });

      expect(mockStep.sendEvent).toHaveBeenCalledWith("trigger-generations", [
        {
          name: "brief/generate.requested",
          data: { briefConfigId: "tracker-1", runDate: "2026-02-15" },
        },
        {
          name: "brief/generate.requested",
          data: { briefConfigId: "tracker-2", runDate: "2026-02-15" },
        },
      ]);
    });

    it("should handle a single active slot", async () => {
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({
          data: [activeSlot("tracker-solo")],
          error: null,
        }),
      );
      const mockStep = createMockStep();

      const mockDate = new RealDate("2026-02-15T00:00:00.000Z");
      global.Date = class extends RealDate {
        constructor() {
          super();
          return mockDate as any;
        }
        static now() {
          return mockDate.getTime();
        }
      } as any;

      const result = await weeklyCronHandler({ step: mockStep } as any);

      expect(result).toEqual({
        success: true,
        triggered: 1,
        runDate: "2026-02-15",
        message:
          "Triggered brief generation for 1 brief config(s) in weekly slots",
      });

      expect(mockStep.sendEvent).toHaveBeenCalledWith("trigger-generations", [
        {
          name: "brief/generate.requested",
          data: { briefConfigId: "tracker-solo", runDate: "2026-02-15" },
        },
      ]);
    });

    it("should log brief_generation_events_triggered with correct counts", async () => {
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({
          data: [activeSlot("tracker-1"), activeSlot("tracker-2")],
          error: null,
        }),
      );
      const mockStep = createMockStep();

      const mockDate = new RealDate("2026-02-15T00:00:00.000Z");
      global.Date = class extends RealDate {
        constructor() {
          super();
          return mockDate as any;
        }
        static now() {
          return mockDate.getTime();
        }
      } as any;

      await weeklyCronHandler({ step: mockStep } as any);

      expect(mockLogger.info).toHaveBeenCalledWith(
        { trackersCount: 2, runDate: "2026-02-15" },
        "brief_generation_events_triggered",
      );
    });
  });

  // -------------------------------------------------------------------------
  describe("Event Structure", () => {
    it("should format runDate as YYYY-MM-DD (January)", async () => {
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({
          data: [activeSlot("tracker-jan")],
          error: null,
        }),
      );
      const mockStep = createMockStep();

      const mockDate = new RealDate("2026-01-01T00:00:00.000Z");
      global.Date = class extends RealDate {
        constructor() {
          super();
          return mockDate as any;
        }
        static now() {
          return mockDate.getTime();
        }
      } as any;

      await weeklyCronHandler({ step: mockStep } as any);

      expect(mockStep.sendEvent).toHaveBeenCalledWith(
        "trigger-generations",
        expect.arrayContaining([
          expect.objectContaining({
            data: expect.objectContaining({ runDate: "2026-01-01" }),
          }),
        ]),
      );
    });

    it("should format runDate as YYYY-MM-DD (December)", async () => {
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({
          data: [activeSlot("tracker-dec")],
          error: null,
        }),
      );
      const mockStep = createMockStep();

      const mockDate = new RealDate("2026-12-31T00:00:00.000Z");
      global.Date = class extends RealDate {
        constructor() {
          super();
          return mockDate as any;
        }
        static now() {
          return mockDate.getTime();
        }
      } as any;

      await weeklyCronHandler({ step: mockStep } as any);

      expect(mockStep.sendEvent).toHaveBeenCalledWith(
        "trigger-generations",
        expect.arrayContaining([
          expect.objectContaining({
            data: expect.objectContaining({ runDate: "2026-12-31" }),
          }),
        ]),
      );
    });

    it("should use brief/generate.requested as the event name", async () => {
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({
          data: [activeSlot("tracker-evt")],
          error: null,
        }),
      );
      const mockStep = createMockStep();

      await weeklyCronHandler({ step: mockStep } as any);

      expect(mockStep.sendEvent).toHaveBeenCalledWith(
        "trigger-generations",
        expect.arrayContaining([
          expect.objectContaining({ name: "brief/generate.requested" }),
        ]),
      );
    });
  });

  // -------------------------------------------------------------------------
  describe("Database Error Handling", () => {
    it("should throw when Supabase returns an error", async () => {
      const dbError = new Error("Connection timeout");
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({ data: null, error: dbError }),
      );
      const mockStep = createMockStep();

      await expect(
        weeklyCronHandler({ step: mockStep } as any),
      ).rejects.toThrow("Connection timeout");

      expect(mockStep.sendEvent).not.toHaveBeenCalled();
    });

    it("should log failed_to_fetch_weekly_slots on DB error", async () => {
      const dbError = { message: "DB unavailable" };
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(
        createSupabaseMock({ data: null, error: dbError }),
      );
      const mockStep = createMockStep();

      await expect(
        weeklyCronHandler({ step: mockStep } as any),
      ).rejects.toEqual(dbError);

      expect(mockLogger.error).toHaveBeenCalledWith(
        dbError,
        { error: "DB unavailable" },
        "failed_to_fetch_weekly_slots",
      );
    });
  });

  // -------------------------------------------------------------------------
  describe("Supabase Query Shape", () => {
    it("should query automation_slots table with slot_type=weekly and is_active=true", async () => {
      const mockEqInner = jest
        .fn()
        .mockResolvedValue({ data: [], error: null });
      const mockEqOuter = jest.fn().mockReturnValue({ eq: mockEqInner });
      const mockSelect = jest.fn().mockReturnValue({ eq: mockEqOuter });
      const mockFrom = jest.fn().mockReturnValue({ select: mockSelect });

      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue({
        from: mockFrom,
      });

      const mockStep = createMockStep();
      await weeklyCronHandler({ step: mockStep } as any);

      expect(mockFrom).toHaveBeenCalledWith("automation_slots");
      expect(mockSelect).toHaveBeenCalledWith("brief_id, briefs(*)");
      expect(mockEqOuter).toHaveBeenCalledWith("slot_type", "weekly");
      expect(mockEqInner).toHaveBeenCalledWith("is_active", true);
    });
  });
});
