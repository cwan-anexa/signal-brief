/**
 * Settings Extractor Unit Tests
 *
 * Tests the settings extractor module with comprehensive coverage of:
 * - Enriched settings with all fields
 * - Enriched settings with only required fields
 * - Missing watchFor field
 * - Null/undefined settings
 * - Geographic focus mapping
 */

import { describe, it, expect } from "@jest/globals";
import {
  extractDigestSettings,
  deriveCountryFromGeographicFocus,
  type NormalizedDigestSettings,
} from "../settings-extractor";

describe("Settings Extractor", () => {
  describe("extractDigestSettings", () => {
    it("should extract settings with all enriched fields", () => {
      const settings = {
        watchFor: "AI regulation developments in healthcare",
        whyItMatters: "Impacts our product roadmap and compliance strategy",
        industry: "Healthcare Technology",
        actionsFor: "Product team, Legal team",
        geographicFocus: "United States",
      };

      const result = extractDigestSettings(settings);

      expect(result).toEqual<NormalizedDigestSettings>({
        trackerDescription: "AI regulation developments in healthcare",
        enrichedContext: {
          whyItMatters: "Impacts our product roadmap and compliance strategy",
          industry: "Healthcare Technology",
          actionsFor: "Product team, Legal team",
          geographicFocus: "United States",
        },
        topics: ["AI regulation developments in healthcare"],
        locale: {
          country: "US",
        },
        timeframe: "today",
        maxStories: 5,
      });
    });

    it("should extract settings with only required fields and apply defaults", () => {
      const settings = {
        watchFor: "Climate policy changes",
        whyItMatters: "Affects investment strategy",
      };

      const result = extractDigestSettings(settings);

      expect(result).toEqual<NormalizedDigestSettings>({
        trackerDescription: "Climate policy changes",
        enrichedContext: {
          whyItMatters: "Affects investment strategy",
          industry: undefined,
          actionsFor: undefined,
          geographicFocus: undefined,
        },
        topics: ["Climate policy changes"],
        locale: {
          country: "US", // Default fallback
        },
        timeframe: "today",
        maxStories: 5,
      });
    });

    it("should throw descriptive error when watchFor is missing", () => {
      const settings = {
        whyItMatters: "Important context",
        industry: "Technology",
      };

      expect(() => extractDigestSettings(settings)).toThrow(
        "Invalid settings: 'watchFor' field is required and must be a non-empty string"
      );
    });

    it("should throw descriptive error when watchFor is empty string", () => {
      const settings = {
        watchFor: "",
        whyItMatters: "Important context",
      };

      expect(() => extractDigestSettings(settings)).toThrow(
        "Invalid settings: 'watchFor' field is required and must be a non-empty string"
      );
    });

    it("should throw descriptive error when watchFor is not a string", () => {
      const settings = {
        watchFor: 123,
        whyItMatters: "Important context",
      };

      expect(() => extractDigestSettings(settings)).toThrow(
        "Invalid settings: 'watchFor' field is required and must be a non-empty string"
      );
    });

    it("should throw error when settings is null", () => {
      expect(() => extractDigestSettings(null)).toThrow(
        "Invalid settings: must be a non-null object"
      );
    });

    it("should throw error when settings is undefined", () => {
      expect(() => extractDigestSettings(undefined)).toThrow(
        "Invalid settings: must be a non-null object"
      );
    });

    it("should throw error when settings is not an object", () => {
      expect(() => extractDigestSettings("invalid")).toThrow(
        "Invalid settings: must be a non-null object"
      );
    });

    it("should handle null optional fields correctly", () => {
      const settings = {
        watchFor: "Market trends",
        whyItMatters: "Investment decisions",
        industry: null,
        actionsFor: null,
        geographicFocus: null,
      };

      const result = extractDigestSettings(settings);

      expect(result.enrichedContext).toEqual({
        whyItMatters: "Investment decisions",
        industry: undefined,
        actionsFor: undefined,
        geographicFocus: undefined,
      });
      expect(result.locale.country).toBe("US"); // Falls back to US
    });

    it("should handle empty string for whyItMatters", () => {
      const settings = {
        watchFor: "Tech developments",
        whyItMatters: "",
      };

      const result = extractDigestSettings(settings);

      expect(result.enrichedContext.whyItMatters).toBe("");
    });

    it("should map geographic focus to country code", () => {
      const settings = {
        watchFor: "Brexit negotiations",
        whyItMatters: "Trade implications",
        geographicFocus: "United Kingdom",
      };

      const result = extractDigestSettings(settings);

      expect(result.locale.country).toBe("GB");
    });

    it("should fall back to US when geographic focus is not mappable", () => {
      const settings = {
        watchFor: "Global supply chain",
        whyItMatters: "Operations planning",
        geographicFocus: "Global",
      };

      const result = extractDigestSettings(settings);

      expect(result.locale.country).toBe("US");
    });
  });

  describe("deriveCountryFromGeographicFocus", () => {
    describe("US variations", () => {
      it('should map "US" to "US"', () => {
        expect(deriveCountryFromGeographicFocus("US")).toBe("US");
      });

      it('should map "USA" to "US"', () => {
        expect(deriveCountryFromGeographicFocus("USA")).toBe("US");
      });

      it('should map "United States" to "US"', () => {
        expect(deriveCountryFromGeographicFocus("United States")).toBe("US");
      });

      it('should map "united states" (lowercase) to "US"', () => {
        expect(deriveCountryFromGeographicFocus("united states")).toBe("US");
      });

      it('should map "  US  " (with whitespace) to "US"', () => {
        expect(deriveCountryFromGeographicFocus("  US  ")).toBe("US");
      });
    });

    describe("Canada variations", () => {
      it('should map "Canada" to "CA"', () => {
        expect(deriveCountryFromGeographicFocus("Canada")).toBe("CA");
      });

      it('should map "CANADA" to "CA"', () => {
        expect(deriveCountryFromGeographicFocus("CANADA")).toBe("CA");
      });

      it('should map "CA" to "CA"', () => {
        expect(deriveCountryFromGeographicFocus("CA")).toBe("CA");
      });

      it('should map "canada" (lowercase) to "CA"', () => {
        expect(deriveCountryFromGeographicFocus("canada")).toBe("CA");
      });
    });

    describe("UK variations", () => {
      it('should map "UK" to "GB"', () => {
        expect(deriveCountryFromGeographicFocus("UK")).toBe("GB");
      });

      it('should map "United Kingdom" to "GB"', () => {
        expect(deriveCountryFromGeographicFocus("United Kingdom")).toBe("GB");
      });

      it('should map "GB" to "GB"', () => {
        expect(deriveCountryFromGeographicFocus("GB")).toBe("GB");
      });

      it('should map "united kingdom" (lowercase) to "GB"', () => {
        expect(deriveCountryFromGeographicFocus("united kingdom")).toBe("GB");
      });
    });

    describe("unmappable values", () => {
      it('should return undefined for "Global"', () => {
        expect(deriveCountryFromGeographicFocus("Global")).toBeUndefined();
      });

      it('should return undefined for "Europe"', () => {
        expect(deriveCountryFromGeographicFocus("Europe")).toBeUndefined();
      });

      it('should return undefined for "Asia"', () => {
        expect(deriveCountryFromGeographicFocus("Asia")).toBeUndefined();
      });

      it('should return undefined for "France"', () => {
        expect(deriveCountryFromGeographicFocus("France")).toBeUndefined();
      });

      it("should return undefined for null", () => {
        expect(deriveCountryFromGeographicFocus(null)).toBeUndefined();
      });

      it("should return undefined for undefined", () => {
        expect(deriveCountryFromGeographicFocus(undefined)).toBeUndefined();
      });

      it('should return undefined for empty string', () => {
        expect(deriveCountryFromGeographicFocus("")).toBeUndefined();
      });

      it('should return undefined for whitespace-only string', () => {
        expect(deriveCountryFromGeographicFocus("   ")).toBeUndefined();
      });
    });

    describe("edge cases", () => {
      it("should be case-insensitive", () => {
        expect(deriveCountryFromGeographicFocus("uNiTeD sTaTeS")).toBe("US");
        expect(deriveCountryFromGeographicFocus("cAnAdA")).toBe("CA");
        expect(deriveCountryFromGeographicFocus("uK")).toBe("GB");
      });

      it("should handle leading/trailing whitespace", () => {
        expect(deriveCountryFromGeographicFocus("  United States  ")).toBe(
          "US"
        );
        expect(deriveCountryFromGeographicFocus("\tCanada\t")).toBe("CA");
        expect(deriveCountryFromGeographicFocus("\nUK\n")).toBe("GB");
      });
    });
  });
});
