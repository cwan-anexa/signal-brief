/**
 * Geographic Focus Options Tests
 * Tests for geographic focus options structure and data integrity
 */

import { describe, it, expect } from "@jest/globals";
import {
  GEOGRAPHIC_FOCUS_OPTIONS,
  type GeographicOption,
} from "../geographic-focus-options";

describe("GEOGRAPHIC_FOCUS_OPTIONS", () => {
  it("exports a non-empty array of options", () => {
    expect(Array.isArray(GEOGRAPHIC_FOCUS_OPTIONS)).toBe(true);
    expect(GEOGRAPHIC_FOCUS_OPTIONS.length).toBeGreaterThan(0);
  });

  it("each option has value, label, group properties", () => {
    GEOGRAPHIC_FOCUS_OPTIONS.forEach((option) => {
      expect(option).toHaveProperty("value");
      expect(option).toHaveProperty("label");
      expect(option).toHaveProperty("group");

      expect(typeof option.value).toBe("string");
      expect(typeof option.label).toBe("string");
      expect(typeof option.group).toBe("string");
    });
  });

  it("groups are one of: global, region, country", () => {
    const validGroups: Array<GeographicOption["group"]> = [
      "global",
      "region",
      "country",
    ];

    GEOGRAPHIC_FOCUS_OPTIONS.forEach((option) => {
      expect(validGroups).toContain(option.group);
    });
  });

  it("contains exactly 1 global option", () => {
    const globalOptions = GEOGRAPHIC_FOCUS_OPTIONS.filter(
      (option) => option.group === "global"
    );

    expect(globalOptions.length).toBe(1);
    expect(globalOptions[0].value).toBe("GLOBAL");
    expect(globalOptions[0].label).toBe("Global (all markets)");
  });

  it("contains 5 region options", () => {
    const regionOptions = GEOGRAPHIC_FOCUS_OPTIONS.filter(
      (option) => option.group === "region"
    );

    expect(regionOptions.length).toBe(5);

    // Verify expected regions exist
    const regionValues = regionOptions.map((opt) => opt.value);
    expect(regionValues).toContain("REGION:NORTH_AMERICA");
    expect(regionValues).toContain("REGION:EUROPE");
    expect(regionValues).toContain("REGION:ASIA_PACIFIC");
    expect(regionValues).toContain("REGION:LATIN_AMERICA");
    expect(regionValues).toContain("REGION:MIDDLE_EAST_AFRICA");
  });

  it("contains 25 country options", () => {
    const countryOptions = GEOGRAPHIC_FOCUS_OPTIONS.filter(
      (option) => option.group === "country"
    );

    expect(countryOptions.length).toBe(25);
  });

  it("all values are unique", () => {
    const values = GEOGRAPHIC_FOCUS_OPTIONS.map((option) => option.value);
    const uniqueValues = new Set(values);

    expect(uniqueValues.size).toBe(values.length);
  });

  it("verifies known country codes are included", () => {
    const countryValues = GEOGRAPHIC_FOCUS_OPTIONS.filter(
      (opt) => opt.group === "country"
    ).map((opt) => opt.value);

    // Sample of expected top economies
    expect(countryValues).toContain("US");
    expect(countryValues).toContain("CN");
    expect(countryValues).toContain("JP");
    expect(countryValues).toContain("DE");
    expect(countryValues).toContain("GB");
    expect(countryValues).toContain("IN");
    expect(countryValues).toContain("FR");
  });

  it("verifies all labels are non-empty", () => {
    GEOGRAPHIC_FOCUS_OPTIONS.forEach((option) => {
      expect(option.label.length).toBeGreaterThan(0);
    });
  });

  it("verifies all values are non-empty", () => {
    GEOGRAPHIC_FOCUS_OPTIONS.forEach((option) => {
      expect(option.value.length).toBeGreaterThan(0);
    });
  });

  it("region values follow REGION: prefix convention", () => {
    const regionOptions = GEOGRAPHIC_FOCUS_OPTIONS.filter(
      (option) => option.group === "region"
    );

    regionOptions.forEach((option) => {
      expect(option.value).toMatch(/^REGION:/);
    });
  });

  it("country values use 2-letter ISO codes", () => {
    const countryOptions = GEOGRAPHIC_FOCUS_OPTIONS.filter(
      (option) => option.group === "country"
    );

    countryOptions.forEach((option) => {
      // Country codes should be 2 uppercase letters
      expect(option.value).toMatch(/^[A-Z]{2}$/);
    });
  });
});
