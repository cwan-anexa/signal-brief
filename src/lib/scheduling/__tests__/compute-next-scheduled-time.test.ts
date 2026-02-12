import { computeNextScheduledTime } from "../compute-next-scheduled-time";

describe("computeNextScheduledTime", () => {
  describe("manual cadence", () => {
    it("should return null for manual trackers", () => {
      const result = computeNextScheduledTime("manual");
      expect(result).toBeNull();
    });

    it("should return null regardless of reference time", () => {
      const referenceTime = new Date("2026-02-12T10:00:00Z");
      const result = computeNextScheduledTime("manual", referenceTime);
      expect(result).toBeNull();
    });
  });

  describe("daily cadence", () => {
    it("should schedule for same day at 14:00 UTC if before 14:00 UTC", () => {
      // 10:00 UTC on Feb 12, 2026 (before 14:00 UTC)
      const referenceTime = new Date("2026-02-12T10:00:00Z");
      const result = computeNextScheduledTime("daily", referenceTime);

      expect(result).toBe("2026-02-12T14:00:00.000Z");
    });

    it("should schedule for next day at 14:00 UTC if after 14:00 UTC", () => {
      // 15:00 UTC on Feb 12, 2026 (after 14:00 UTC)
      const referenceTime = new Date("2026-02-12T15:00:00Z");
      const result = computeNextScheduledTime("daily", referenceTime);

      expect(result).toBe("2026-02-13T14:00:00.000Z");
    });

    it("should schedule for next day at 14:00 UTC if exactly at 14:00 UTC", () => {
      // Exactly 14:00 UTC on Feb 12, 2026
      const referenceTime = new Date("2026-02-12T14:00:00Z");
      const result = computeNextScheduledTime("daily", referenceTime);

      // Since the reference time is exactly at 14:00, it should schedule for next day
      // (the condition is nextRun <= now, so equality means next day)
      expect(result).toBe("2026-02-13T14:00:00.000Z");
    });

    it("should schedule for next day if at 14:00:01 UTC (one second after)", () => {
      // One second after 14:00 UTC on Feb 12, 2026
      const referenceTime = new Date("2026-02-12T14:00:01Z");
      const result = computeNextScheduledTime("daily", referenceTime);

      expect(result).toBe("2026-02-13T14:00:00.000Z");
    });

    it("should handle month boundaries correctly", () => {
      // 15:00 UTC on Feb 28, 2026 (last day of month)
      const referenceTime = new Date("2026-02-28T15:00:00Z");
      const result = computeNextScheduledTime("daily", referenceTime);

      expect(result).toBe("2026-03-01T14:00:00.000Z");
    });

    it("should handle year boundaries correctly", () => {
      // 15:00 UTC on Dec 31, 2026 (last day of year)
      const referenceTime = new Date("2026-12-31T15:00:00Z");
      const result = computeNextScheduledTime("daily", referenceTime);

      expect(result).toBe("2027-01-01T14:00:00.000Z");
    });
  });

  describe("weekly cadence", () => {
    it("should schedule for same Monday at 14:00 UTC if currently Monday before 14:00 UTC", () => {
      // Monday Feb 16, 2026, 10:00 UTC (before 14:00 UTC)
      const referenceTime = new Date("2026-02-16T10:00:00Z");
      const result = computeNextScheduledTime("weekly", referenceTime);

      expect(result).toBe("2026-02-16T14:00:00.000Z");
    });

    it("should schedule for next Monday at 14:00 UTC if currently Monday after 14:00 UTC", () => {
      // Monday Feb 16, 2026, 15:00 UTC (after 14:00 UTC)
      const referenceTime = new Date("2026-02-16T15:00:00Z");
      const result = computeNextScheduledTime("weekly", referenceTime);

      expect(result).toBe("2026-02-23T14:00:00.000Z");
    });

    it("should schedule for next Monday if currently Monday at exactly 14:00 UTC", () => {
      // Monday Feb 16, 2026, exactly 14:00 UTC
      const referenceTime = new Date("2026-02-16T14:00:00Z");
      const result = computeNextScheduledTime("weekly", referenceTime);

      // Since the condition is nextRun <= now, equality means next week
      expect(result).toBe("2026-02-23T14:00:00.000Z");
    });

    it("should schedule for next Monday at 14:00 UTC if currently Tuesday", () => {
      // Tuesday Feb 17, 2026, 10:00 UTC
      const referenceTime = new Date("2026-02-17T10:00:00Z");
      const result = computeNextScheduledTime("weekly", referenceTime);

      expect(result).toBe("2026-02-23T14:00:00.000Z");
    });

    it("should schedule for next Monday at 14:00 UTC if currently Wednesday", () => {
      // Wednesday Feb 18, 2026, 10:00 UTC
      const referenceTime = new Date("2026-02-18T10:00:00Z");
      const result = computeNextScheduledTime("weekly", referenceTime);

      expect(result).toBe("2026-02-23T14:00:00.000Z");
    });

    it("should schedule for next Monday at 14:00 UTC if currently Thursday", () => {
      // Thursday Feb 19, 2026, 10:00 UTC
      const referenceTime = new Date("2026-02-19T10:00:00Z");
      const result = computeNextScheduledTime("weekly", referenceTime);

      expect(result).toBe("2026-02-23T14:00:00.000Z");
    });

    it("should schedule for next Monday at 14:00 UTC if currently Friday", () => {
      // Friday Feb 20, 2026, 10:00 UTC
      const referenceTime = new Date("2026-02-20T10:00:00Z");
      const result = computeNextScheduledTime("weekly", referenceTime);

      expect(result).toBe("2026-02-23T14:00:00.000Z");
    });

    it("should schedule for next Monday at 14:00 UTC if currently Saturday", () => {
      // Saturday Feb 21, 2026, 10:00 UTC
      const referenceTime = new Date("2026-02-21T10:00:00Z");
      const result = computeNextScheduledTime("weekly", referenceTime);

      expect(result).toBe("2026-02-23T14:00:00.000Z");
    });

    it("should schedule for next Monday at 14:00 UTC if currently Sunday", () => {
      // Sunday Feb 22, 2026, 10:00 UTC
      const referenceTime = new Date("2026-02-22T10:00:00Z");
      const result = computeNextScheduledTime("weekly", referenceTime);

      expect(result).toBe("2026-02-23T14:00:00.000Z");
    });

    it("should handle month boundaries correctly", () => {
      // Saturday Feb 28, 2026 (last day of February)
      const referenceTime = new Date("2026-02-28T10:00:00Z");
      const result = computeNextScheduledTime("weekly", referenceTime);

      // Next Monday is March 2, 2026
      expect(result).toBe("2026-03-02T14:00:00.000Z");
    });

    it("should handle year boundaries correctly", () => {
      // Thursday Dec 31, 2026 (last day of year)
      const referenceTime = new Date("2026-12-31T10:00:00Z");
      const result = computeNextScheduledTime("weekly", referenceTime);

      // Next Monday is January 4, 2027
      expect(result).toBe("2027-01-04T14:00:00.000Z");
    });
  });

  describe("edge cases", () => {
    it("should handle leap year correctly for daily cadence", () => {
      // Feb 29, 2024 (leap year), 15:00 UTC
      const referenceTime = new Date("2024-02-29T15:00:00Z");
      const result = computeNextScheduledTime("daily", referenceTime);

      expect(result).toBe("2024-03-01T14:00:00.000Z");
    });

    it("should use current time if no reference time provided", () => {
      const before = new Date();
      const result = computeNextScheduledTime("daily");
      const after = new Date();

      expect(result).toBeTruthy();

      // Verify it's a valid ISO string
      const nextRun = new Date(result!);
      expect(nextRun.getTime()).toBeGreaterThan(before.getTime());
      expect(nextRun.getTime()).toBeLessThan(after.getTime() + 24 * 60 * 60 * 1000 + 1000); // Within 24 hours + 1 second buffer
    });

    it("should always return ISO 8601 format", () => {
      const referenceTime = new Date("2026-02-12T10:00:00Z");
      const result = computeNextScheduledTime("daily", referenceTime);

      // Verify ISO 8601 format (with milliseconds and Z suffix)
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    });
  });
});
