/**
 * Formatters Utility Tests
 * Tests for formatting functions
 *
 * @jest-environment jsdom
 */

import { describe, it, expect, beforeEach, afterEach } from "@jest/globals";
import { formatScheduledTime, formatFollowerCount } from "../formatters";

describe("formatScheduledTime", () => {
  let originalDate: typeof Date;

  beforeEach(() => {
    // Save original Date
    originalDate = global.Date;

    // Mock current time: Feb 12, 2026, 10:00 AM PST (18:00 UTC)
    const mockNow = new Date("2026-02-12T18:00:00Z");
    global.Date = class extends originalDate {
      constructor(...args: unknown[]) {
        if (args.length === 0) {
          super(mockNow.getTime());
        } else {
          super(...(args as ConstructorParameters<typeof Date>));
        }
      }

      static now() {
        return mockNow.getTime();
      }
    } as typeof Date;
  });

  afterEach(() => {
    // Restore original Date
    global.Date = originalDate;
  });

  it("returns 'Not scheduled' for null timestamp", () => {
    expect(formatScheduledTime(null)).toBe("Not scheduled");
  });

  it("formats today's date with 'Today at'", () => {
    // Same day: Feb 12, 2026, 2:00 PM UTC (14:00 UTC)
    const todayTime = "2026-02-12T14:00:00Z";
    const result = formatScheduledTime(todayTime);
    expect(result).toBe("Today at 2:00 PM");
  });

  it("formats tomorrow's date with 'Tomorrow at'", () => {
    // Next day: Feb 13, 2026, 2:00 PM UTC (14:00 UTC)
    const tomorrowTime = "2026-02-13T14:00:00Z";
    const result = formatScheduledTime(tomorrowTime);
    expect(result).toBe("Tomorrow at 2:00 PM");
  });

  it("formats dates within 6 days with day name", () => {
    // Feb 17, 2026 (5 days from now), 2:00 PM UTC (14:00 UTC)
    const futureTime = "2026-02-17T14:00:00Z";
    const result = formatScheduledTime(futureTime);
    expect(result).toBe("Tuesday at 2:00 PM");
  });

  it("formats dates beyond 6 days with abbreviated date", () => {
    // Feb 20, 2026 (8 days from now), 2:00 PM UTC (14:00 UTC)
    const futureTime = "2026-02-20T14:00:00Z";
    const result = formatScheduledTime(futureTime);
    expect(result).toBe("Feb 20 at 2:00 PM");
  });

  it("handles PM times correctly", () => {
    // Today at 11:30 PM UTC (23:30 UTC)
    const pmTime = "2026-02-12T23:30:00Z";
    const result = formatScheduledTime(pmTime);
    expect(result).toBe("Today at 11:30 PM");
  });

  it("handles midnight times correctly", () => {
    // Tomorrow at 8:00 AM UTC (08:00 UTC)
    const midnightTime = "2026-02-13T08:00:00Z";
    const result = formatScheduledTime(midnightTime);
    expect(result).toBe("Tomorrow at 8:00 AM");
  });

  it("handles noon times correctly", () => {
    // Today at 8:00 PM UTC (20:00 UTC)
    const noonTime = "2026-02-12T20:00:00Z";
    const result = formatScheduledTime(noonTime);
    expect(result).toBe("Today at 8:00 PM");
  });
});

describe("formatFollowerCount", () => {
  it("formats counts < 1000 without suffix", () => {
    expect(formatFollowerCount(0)).toBe("0");
    expect(formatFollowerCount(1)).toBe("1");
    expect(formatFollowerCount(99)).toBe("99");
    expect(formatFollowerCount(123)).toBe("123");
    expect(formatFollowerCount(999)).toBe("999");
  });

  it("formats counts 1k-10k with one decimal place", () => {
    expect(formatFollowerCount(1000)).toBe("1.0k");
    expect(formatFollowerCount(1234)).toBe("1.2k");
    expect(formatFollowerCount(1567)).toBe("1.6k");
    expect(formatFollowerCount(9999)).toBe("10.0k");
  });

  it("formats counts 10k-1M without decimal places", () => {
    expect(formatFollowerCount(10000)).toBe("10k");
    expect(formatFollowerCount(12345)).toBe("12k");
    expect(formatFollowerCount(99999)).toBe("99k");
    expect(formatFollowerCount(123456)).toBe("123k");
    expect(formatFollowerCount(999999)).toBe("999k");
  });

  it("formats counts >= 1M with one decimal place and M suffix", () => {
    expect(formatFollowerCount(1000000)).toBe("1.0M");
    expect(formatFollowerCount(1234567)).toBe("1.2M");
    expect(formatFollowerCount(9876543)).toBe("9.9M");
  });

  it("handles edge cases correctly", () => {
    expect(formatFollowerCount(999)).toBe("999");
    expect(formatFollowerCount(1000)).toBe("1.0k");
    expect(formatFollowerCount(9999)).toBe("10.0k");
    expect(formatFollowerCount(10000)).toBe("10k");
    expect(formatFollowerCount(999999)).toBe("999k");
    expect(formatFollowerCount(1000000)).toBe("1.0M");
  });
});
