/**
 * Daily Cron Inngest Function Tests
 *
 * Tests empty list handling, fan-out pattern, and event structure
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import type { Mock } from "jest-mock";

// Mock dependencies before importing the function
jest.mock("@/lib/db/repositories/tracker-repository");
jest.mock("@/lib/logging/logger");

// Mock Inngest client with createFunction
jest.mock("@/inngest/client", () => ({
  inngest: {
    createFunction: jest.fn((config, event, handler) => ({
      id: config.id,
      fn: handler,
      config,
      event,
    })),
  },
}));

import * as trackerRepo from "@/lib/db/repositories/tracker-repository";
import { createLogger } from "@/lib/logging/logger";

describe("Daily Cron Inngest Function", () => {
  // Mock logger
  const mockLogger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };

  // Store original Date
  const RealDate = Date;

  beforeEach(() => {
    jest.clearAllMocks();
    (createLogger as Mock).mockReturnValue(mockLogger);
  });

  afterEach(() => {
    // Restore original Date after each test
    global.Date = RealDate;
  });

  // Helper to create mock step with both run and sendEvent
  const createMockStep = () => {
    const mockStep = {
      run: jest.fn(async (_name: string, callback: () => any) => {
        return await callback();
      }),
      sendEvent: jest.fn(async (_name: string, _events: any) => {
        return;
      }),
    };
    return mockStep;
  };

  describe("Empty List Handling", () => {
    it("should return successfully when no active trackers exist", async () => {
      // Arrange
      (trackerRepo.findActive as Mock).mockResolvedValue([]);

      const mockStep = createMockStep();

      // Import the function dynamically (to ensure mocks are in place)
      const dailyCronFunction = (await import("../daily-cron")).default;
      const handler = dailyCronFunction.fn;

      // Act
      const result = await handler({ step: mockStep } as any);

      // Assert
      expect(result).toEqual({
        success: true,
        triggered: 0,
        message: "No active trackers found",
      });

      // Should call get-active-trackers step
      expect(mockStep.run).toHaveBeenCalledWith("get-active-trackers", expect.any(Function));

      // Should NOT call sendEvent
      expect(mockStep.sendEvent).not.toHaveBeenCalled();

      // Verify logger was called
      expect(mockLogger.info).toHaveBeenCalledWith(
        {},
        "no_active_trackers_found_exiting"
      );
    });
  });

  describe("Successful Fan-out", () => {
    it("should trigger digest generation for all active trackers", async () => {
      // Arrange
      const mockTrackers = [
        {
          id: "tracker-1",
          title: "Tech News",
          description: "Tech updates",
          owner_user_id: "user-1",
          is_active: true,
          template_type: "competitor_moves",
          settings: { topics: ["AI"], locale: "en-US" },
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-01-01T00:00:00Z",
        },
        {
          id: "tracker-2",
          title: "Market News",
          description: "Market updates",
          owner_user_id: "user-2",
          is_active: true,
          template_type: "competitor_moves",
          settings: { topics: ["Finance"], locale: "en-US" },
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-01-01T00:00:00Z",
        },
      ];

      (trackerRepo.findActive as Mock).mockResolvedValue(mockTrackers);

      const mockStep = createMockStep();

      // Mock Date to get consistent runDate
      const mockDate = new Date("2026-01-31T06:00:00.000Z");
      global.Date = class extends Date {
        constructor() {
          super();
          return mockDate as any;
        }
        static now() {
          return mockDate.getTime();
        }
      } as any;

      // Import the function dynamically
      const dailyCronFunction = (await import("../daily-cron")).default;
      const handler = dailyCronFunction.fn;

      // Act
      const result = await handler({ step: mockStep } as any);

      // Assert
      expect(result).toEqual({
        success: true,
        triggered: 2,
        runDate: "2026-01-31",
        message: "Triggered digest generation for 2 tracker(s)",
      });

      // Should call get-active-trackers step
      expect(mockStep.run).toHaveBeenCalledWith("get-active-trackers", expect.any(Function));

      // Should call sendEvent with correct events
      expect(mockStep.sendEvent).toHaveBeenCalledWith(
        "trigger-generations",
        [
          {
            name: "digest/generate.requested",
            data: {
              trackerId: "tracker-1",
              runDate: "2026-01-31",
            },
          },
          {
            name: "digest/generate.requested",
            data: {
              trackerId: "tracker-2",
              runDate: "2026-01-31",
            },
          },
        ]
      );

      // Verify logger was called
      expect(mockLogger.info).toHaveBeenCalledWith(
        {
          trackersCount: 2,
          runDate: "2026-01-31",
        },
        "digest_generation_events_triggered"
      );
    });

    it("should handle single active tracker", async () => {
      // Arrange
      const mockTrackers = [
        {
          id: "tracker-solo",
          title: "Solo Tracker",
          description: "Only tracker",
          owner_user_id: "user-1",
          is_active: true,
          template_type: "competitor_moves",
          settings: { topics: ["Crypto"], locale: "en-CA" },
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-01-01T00:00:00Z",
        },
      ];

      (trackerRepo.findActive as Mock).mockResolvedValue(mockTrackers);

      const mockStep = createMockStep();

      // Mock Date to get consistent runDate
      const mockDate = new Date("2026-02-15T06:00:00.000Z");
      global.Date = class extends Date {
        constructor() {
          super();
          return mockDate as any;
        }
        static now() {
          return mockDate.getTime();
        }
      } as any;

      // Import the function dynamically
      const dailyCronFunction = (await import("../daily-cron")).default;
      const handler = dailyCronFunction.fn;

      // Act
      const result = await handler({ step: mockStep } as any);

      // Assert
      expect(result).toEqual({
        success: true,
        triggered: 1,
        runDate: "2026-02-15",
        message: "Triggered digest generation for 1 tracker(s)",
      });

      // Should call sendEvent with single event
      expect(mockStep.sendEvent).toHaveBeenCalledWith(
        "trigger-generations",
        [
          {
            name: "digest/generate.requested",
            data: {
              trackerId: "tracker-solo",
              runDate: "2026-02-15",
            },
          },
        ]
      );
    });
  });

  describe("Event Structure", () => {
    it("should format runDate as YYYY-MM-DD for January", async () => {
      // Arrange
      const mockTrackers = [
        {
          id: "tracker-xyz",
          title: "Test Tracker",
          description: "Test",
          owner_user_id: "user-1",
          is_active: true,
          template_type: "competitor_moves",
          settings: { topics: ["Test"], locale: "en-US" },
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-01-01T00:00:00Z",
        },
      ];

      (trackerRepo.findActive as Mock).mockResolvedValue(mockTrackers);

      const mockStep = createMockStep();

      // Mock Date for January 1st
      const mockDate = new Date("2026-01-01T06:00:00.000Z");
      global.Date = class extends Date {
        constructor() {
          super();
          return mockDate as any;
        }
        static now() {
          return mockDate.getTime();
        }
      } as any;

      // Import the function dynamically
      const dailyCronFunction = (await import("../daily-cron")).default;
      const handler = dailyCronFunction.fn;

      // Act
      await handler({ step: mockStep } as any);

      // Assert
      expect(mockStep.sendEvent).toHaveBeenCalledWith(
        "trigger-generations",
        expect.arrayContaining([
          expect.objectContaining({
            data: expect.objectContaining({
              runDate: "2026-01-01",
            }),
          }),
        ])
      );
    });

    it("should format runDate as YYYY-MM-DD for December", async () => {
      // Arrange
      const mockTrackers = [
        {
          id: "tracker-xyz",
          title: "Test Tracker",
          description: "Test",
          owner_user_id: "user-1",
          is_active: true,
          template_type: "competitor_moves",
          settings: { topics: ["Test"], locale: "en-US" },
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-01-01T00:00:00Z",
        },
      ];

      (trackerRepo.findActive as Mock).mockResolvedValue(mockTrackers);

      const mockStep = createMockStep();

      // Mock Date for December 31st
      const mockDate = new Date("2026-12-31T06:00:00.000Z");
      global.Date = class extends Date {
        constructor() {
          super();
          return mockDate as any;
        }
        static now() {
          return mockDate.getTime();
        }
      } as any;

      // Import the function dynamically
      const dailyCronFunction = (await import("../daily-cron")).default;
      const handler = dailyCronFunction.fn;

      // Act
      await handler({ step: mockStep } as any);

      // Assert
      expect(mockStep.sendEvent).toHaveBeenCalledWith(
        "trigger-generations",
        expect.arrayContaining([
          expect.objectContaining({
            data: expect.objectContaining({
              runDate: "2026-12-31",
            }),
          }),
        ])
      );
    });

    it("should include correct event name for digest generation", async () => {
      // Arrange
      const mockTrackers = [
        {
          id: "tracker-event-test",
          title: "Event Test Tracker",
          description: "Test event structure",
          owner_user_id: "user-1",
          is_active: true,
          template_type: "competitor_moves",
          settings: { topics: ["Events"], locale: "en-US" },
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-01-01T00:00:00Z",
        },
      ];

      (trackerRepo.findActive as Mock).mockResolvedValue(mockTrackers);

      const mockStep = createMockStep();

      // Import the function dynamically
      const dailyCronFunction = (await import("../daily-cron")).default;
      const handler = dailyCronFunction.fn;

      // Act
      await handler({ step: mockStep } as any);

      // Assert - Verify event name matches digest generation trigger
      expect(mockStep.sendEvent).toHaveBeenCalledWith(
        "trigger-generations",
        expect.arrayContaining([
          expect.objectContaining({
            name: "digest/generate.requested",
          }),
        ])
      );
    });
  });
});
