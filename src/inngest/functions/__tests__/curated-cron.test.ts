/**
 * Curated Cron Inngest Function Tests
 *
 * Tests empty list handling, fan-out pattern, and step names
 * for the weekly curated tracker generation cron job.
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
import { curatedCronHandler } from "../curated-cron";

// Builds a Supabase mock that chains .from().select().eq().eq().eq()
// resolving with the given value on the final eq() call
function createSupabaseMock(resolveValue: { data: any; error: any }) {
  const mock = {
    from: jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue(resolveValue),
          }),
        }),
      }),
    }),
  };
  return mock;
}

describe("Curated Cron Inngest Function", () => {
  const mockLogger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };

  const RealDate = Date;

  beforeEach(() => {
    jest.clearAllMocks();
    (createLogger as jest.Mock<any>).mockReturnValue(mockLogger);
  });

  afterEach(() => {
    global.Date = RealDate;
  });

  // Helper to create a mock step that executes run() callbacks inline
  const createMockStep = () => ({
    run: jest.fn(async (_name: string, callback: () => any) => {
      return await callback();
    }),
    sendEvent: jest.fn(async (_name: string, _events: any) => {
      return;
    }),
  });

  describe("Empty List Handling", () => {
    it("should return successfully when no curated trackers exist", async () => {
      // Arrange
      const mockSupabase = createSupabaseMock({ data: [], error: null });
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(mockSupabase);

      const mockStep = createMockStep();

      // Act
      const result = await curatedCronHandler({ step: mockStep } as any);

      // Assert
      expect(result).toEqual({
        success: true,
        triggered: 0,
        message: "No curated trackers found",
      });

      // Step should have been called with the correct name
      expect(mockStep.run).toHaveBeenCalledWith(
        "get-curated-trackers",
        expect.any(Function),
      );

      // sendEvent should NOT be called when there are no trackers
      expect(mockStep.sendEvent).not.toHaveBeenCalled();

      // Logger should record the exit reason
      expect(mockLogger.info).toHaveBeenCalledWith(
        {},
        "no_curated_trackers_found_exiting",
      );
    });

    it("should handle null data from Supabase as empty list", async () => {
      // Arrange – Supabase can return null data on empty result sets
      const mockSupabase = createSupabaseMock({ data: null, error: null });
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(mockSupabase);

      const mockStep = createMockStep();

      // Act
      const result = await curatedCronHandler({ step: mockStep } as any);

      // Assert
      expect(result).toEqual({
        success: true,
        triggered: 0,
        message: "No curated trackers found",
      });

      expect(mockStep.sendEvent).not.toHaveBeenCalled();
    });
  });

  describe("Successful Fan-out", () => {
    it("should trigger digest generation for all curated trackers", async () => {
      // Arrange
      const mockTrackers = [
        {
          id: "curated-1",
          title: "AI Weekly",
          is_curated: true,
          generation_cadence: "weekly",
          is_active: true,
        },
        {
          id: "curated-2",
          title: "Crypto Weekly",
          is_curated: true,
          generation_cadence: "weekly",
          is_active: true,
        },
      ];

      const mockSupabase = createSupabaseMock({
        data: mockTrackers,
        error: null,
      });
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(mockSupabase);

      const mockStep = createMockStep();

      // Mock Date for a deterministic runDate
      const mockDate = new Date("2026-02-16T00:00:00.000Z");
      global.Date = class extends Date {
        constructor() {
          super();
          return mockDate as any;
        }
        static now() {
          return mockDate.getTime();
        }
      } as any;

      // Act
      const result = await curatedCronHandler({ step: mockStep } as any);

      // Assert return value
      expect(result).toEqual({
        success: true,
        triggered: 2,
        runDate: "2026-02-16",
        message: "Triggered brief generation for 2 curated brief config(s)",
      });

      // Fan-out events should use tracker.id directly
      expect(mockStep.sendEvent).toHaveBeenCalledWith("trigger-generations", [
        {
          name: "brief/generate.requested",
          data: {
            briefConfigId: "curated-1",
            runDate: "2026-02-16",
          },
        },
        {
          name: "brief/generate.requested",
          data: {
            briefConfigId: "curated-2",
            runDate: "2026-02-16",
          },
        },
      ]);

      // Logger should record successful fan-out
      expect(mockLogger.info).toHaveBeenCalledWith(
        { trackersCount: 2, runDate: "2026-02-16" },
        "brief_generation_events_triggered",
      );
    });

    it("should handle a single curated tracker", async () => {
      // Arrange
      const mockTrackers = [
        {
          id: "curated-solo",
          title: "Solo Curated",
          is_curated: true,
          generation_cadence: "weekly",
          is_active: true,
        },
      ];

      const mockSupabase = createSupabaseMock({
        data: mockTrackers,
        error: null,
      });
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(mockSupabase);

      const mockStep = createMockStep();

      const mockDate = new Date("2026-02-16T00:00:00.000Z");
      global.Date = class extends Date {
        constructor() {
          super();
          return mockDate as any;
        }
        static now() {
          return mockDate.getTime();
        }
      } as any;

      // Act
      const result = await curatedCronHandler({ step: mockStep } as any);

      // Assert
      expect(result).toEqual({
        success: true,
        triggered: 1,
        runDate: "2026-02-16",
        message: "Triggered brief generation for 1 curated brief config(s)",
      });

      expect(mockStep.sendEvent).toHaveBeenCalledWith("trigger-generations", [
        {
          name: "brief/generate.requested",
          data: {
            briefConfigId: "curated-solo",
            runDate: "2026-02-16",
          },
        },
      ]);
    });
  });

  describe("Step Names", () => {
    it("should use the correct step name when fetching curated trackers", async () => {
      // Arrange
      const mockSupabase = createSupabaseMock({ data: [], error: null });
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(mockSupabase);

      const mockStep = createMockStep();

      // Act
      await curatedCronHandler({ step: mockStep } as any);

      // Assert – step name must match exactly for Inngest idempotency
      expect(mockStep.run).toHaveBeenCalledWith(
        "get-curated-trackers",
        expect.any(Function),
      );
    });

    it("should use the correct step name when triggering fan-out events", async () => {
      // Arrange
      const mockTrackers = [
        {
          id: "curated-step-test",
          is_curated: true,
          generation_cadence: "weekly",
          is_active: true,
        },
      ];

      const mockSupabase = createSupabaseMock({
        data: mockTrackers,
        error: null,
      });
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(mockSupabase);

      const mockStep = createMockStep();

      // Act
      await curatedCronHandler({ step: mockStep } as any);

      // Assert – step name must match exactly for Inngest idempotency
      expect(mockStep.sendEvent).toHaveBeenCalledWith(
        "trigger-generations",
        expect.any(Array),
      );
    });
  });

  describe("Supabase Query Chain", () => {
    it("should query the trackers table with all three eq() filters", async () => {
      // Arrange
      const mockSupabase = createSupabaseMock({ data: [], error: null });
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(mockSupabase);

      const mockStep = createMockStep();

      // Act
      await curatedCronHandler({ step: mockStep } as any);

      // Assert – curated-cron queries briefs directly (not automation_slots)
      expect(mockSupabase.from).toHaveBeenCalledWith("briefs");

      const selectMock = mockSupabase.from.mock.results[0].value.select;
      expect(selectMock).toHaveBeenCalledWith("*");

      // First eq: is_curated = true
      const firstEq = selectMock.mock.results[0].value.eq;
      expect(firstEq).toHaveBeenCalledWith("is_curated", true);

      // Second eq: generation_cadence = "weekly"
      const secondEq = firstEq.mock.results[0].value.eq;
      expect(secondEq).toHaveBeenCalledWith("generation_cadence", "weekly");

      // Third eq: is_active = true
      const thirdEq = secondEq.mock.results[0].value.eq;
      expect(thirdEq).toHaveBeenCalledWith("is_active", true);
    });

    it("should throw when Supabase returns an error", async () => {
      // Arrange
      const dbError = new Error("DB connection failed");
      const mockSupabase = createSupabaseMock({ data: null, error: dbError });
      (getSupabaseServerClient as jest.Mock<any>).mockReturnValue(mockSupabase);

      const mockStep = createMockStep();

      // Act & Assert – error from DB should propagate
      await expect(
        curatedCronHandler({ step: mockStep } as any),
      ).rejects.toThrow("DB connection failed");

      expect(mockLogger.error).toHaveBeenCalled();
    });
  });
});
