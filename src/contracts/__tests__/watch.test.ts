/**
 * Watch Contract Tests
 * Tests for watch/tracker creation schemas and validation
 */

import { describe, it, expect } from "@jest/globals";
import {
  WatchSettingsSchema,
  CreateWatchRequestSchema,
  CADENCE_OPTIONS,
  type CadenceType,
  type WatchSettings,
  type CreateWatchRequest,
} from "../watch";

describe("Watch Contracts", () => {
  describe("WatchSettingsSchema", () => {
    const validSettings: WatchSettings = {
      watchFor: "Track major AI regulatory announcements from the EU",
      whyItMatters: "Our compliance team needs to prepare for upcoming changes",
      industry: "Technology",
      actionsFor: "Executive Team",
      geographicFocus: "EU",
    };

    it("validates a complete WatchSettings object", () => {
      const result = WatchSettingsSchema.safeParse(validSettings);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(validSettings);
      }
    });

    it("requires watchFor field", () => {
      const { watchFor, ...incomplete } = validSettings;
      const result = WatchSettingsSchema.safeParse(incomplete);
      expect(result.success).toBe(false);
    });

    it("requires whyItMatters field", () => {
      const { whyItMatters, ...incomplete } = validSettings;
      const result = WatchSettingsSchema.safeParse(incomplete);
      expect(result.success).toBe(false);
    });

    it("rejects watchFor shorter than 10 characters", () => {
      const tooShort = {
        ...validSettings,
        watchFor: "Too short",
      };
      const result = WatchSettingsSchema.safeParse(tooShort);
      expect(result.success).toBe(false);
    });

    it("rejects watchFor longer than 200 characters", () => {
      const tooLong = {
        ...validSettings,
        watchFor: "a".repeat(201),
      };
      const result = WatchSettingsSchema.safeParse(tooLong);
      expect(result.success).toBe(false);
    });

    it("accepts watchFor exactly 200 characters", () => {
      const exactlyMax = {
        ...validSettings,
        watchFor: "a".repeat(200),
      };
      const result = WatchSettingsSchema.safeParse(exactlyMax);
      expect(result.success).toBe(true);
    });

    it("rejects whyItMatters shorter than 10 characters", () => {
      const tooShort = {
        ...validSettings,
        whyItMatters: "Too short",
      };
      const result = WatchSettingsSchema.safeParse(tooShort);
      expect(result.success).toBe(false);
    });

    it("rejects whyItMatters longer than 200 characters", () => {
      const tooLong = {
        ...validSettings,
        whyItMatters: "a".repeat(201),
      };
      const result = WatchSettingsSchema.safeParse(tooLong);
      expect(result.success).toBe(false);
    });

    it("accepts whyItMatters exactly 200 characters", () => {
      const exactlyMax = {
        ...validSettings,
        whyItMatters: "a".repeat(200),
      };
      const result = WatchSettingsSchema.safeParse(exactlyMax);
      expect(result.success).toBe(true);
    });

    it("allows nullable industry field", () => {
      const nullIndustry = {
        ...validSettings,
        industry: null,
      };
      const result = WatchSettingsSchema.safeParse(nullIndustry);
      expect(result.success).toBe(true);
    });

    it("allows nullable actionsFor field", () => {
      const nullActionsFor = {
        ...validSettings,
        actionsFor: null,
      };
      const result = WatchSettingsSchema.safeParse(nullActionsFor);
      expect(result.success).toBe(true);
    });

    it("allows nullable geographicFocus field", () => {
      const nullGeographicFocus = {
        ...validSettings,
        geographicFocus: null,
      };
      const result = WatchSettingsSchema.safeParse(nullGeographicFocus);
      expect(result.success).toBe(true);
    });

    it("rejects actionsFor longer than 100 characters", () => {
      const tooLong = {
        ...validSettings,
        actionsFor: "a".repeat(101),
      };
      const result = WatchSettingsSchema.safeParse(tooLong);
      expect(result.success).toBe(false);
    });

    it("rejects geographicFocus longer than 50 characters", () => {
      const tooLong = {
        ...validSettings,
        geographicFocus: "a".repeat(51),
      };
      const result = WatchSettingsSchema.safeParse(tooLong);
      expect(result.success).toBe(false);
    });

    it("accepts minimal valid settings with only required fields", () => {
      const minimal = {
        watchFor: "Track AI developments in healthcare sector",
        whyItMatters: "Important for our business strategy and growth",
        industry: null,
        actionsFor: null,
        geographicFocus: null,
      };
      const result = WatchSettingsSchema.safeParse(minimal);
      expect(result.success).toBe(true);
    });
  });

  describe("CreateWatchRequestSchema", () => {
    const validSettings: WatchSettings = {
      watchFor: "Track major AI regulatory announcements from the EU",
      whyItMatters: "Our compliance team needs to prepare for upcoming changes",
      industry: "Technology",
      actionsFor: "Executive Team",
      geographicFocus: "EU",
    };

    it("validates complete request with settings and cadence", () => {
      const validRequest: CreateWatchRequest = {
        settings: validSettings,
        cadence: "weekly",
        template_type: "custom",
      };
      const result = CreateWatchRequestSchema.safeParse(validRequest);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(validRequest);
      }
    });

    it("validates request with manual cadence", () => {
      const manualRequest = {
        settings: validSettings,
        cadence: "manual" as const,
        template_type: "custom",
      };
      const result = CreateWatchRequestSchema.safeParse(manualRequest);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.cadence).toBe("manual");
      }
    });

    it("defaults cadence to manual when not provided", () => {
      const noCadence = {
        settings: validSettings,
        template_type: "custom",
      };
      const result = CreateWatchRequestSchema.safeParse(noCadence);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.cadence).toBe("manual");
      }
    });

    it("defaults template_type to custom when not provided", () => {
      const noTemplateType = {
        settings: validSettings,
        cadence: "weekly" as const,
      };
      const result = CreateWatchRequestSchema.safeParse(noTemplateType);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.template_type).toBe("custom");
      }
    });

    it("rejects invalid cadence value", () => {
      const invalidCadence = {
        settings: validSettings,
        cadence: "hourly",
        template_type: "custom",
      };
      const result = CreateWatchRequestSchema.safeParse(invalidCadence);
      expect(result.success).toBe(false);
    });

    it("rejects request with invalid settings", () => {
      const invalidSettings = {
        settings: {
          watchFor: "Too short",
          whyItMatters: "Also short",
          industry: null,
          actionsFor: null,
          geographicFocus: null,
        },
        cadence: "weekly" as const,
        template_type: "custom",
      };
      const result = CreateWatchRequestSchema.safeParse(invalidSettings);
      expect(result.success).toBe(false);
    });

    it("requires settings field", () => {
      const noSettings = {
        cadence: "weekly",
        template_type: "custom",
      };
      const result = CreateWatchRequestSchema.safeParse(noSettings);
      expect(result.success).toBe(false);
    });
  });

  describe("CadenceType union", () => {
    it("rejects daily as cadence (removed in v3.1)", () => {
      const result = CreateWatchRequestSchema.safeParse({
        settings: {
          watchFor: "Track major AI regulatory announcements from the EU",
          whyItMatters:
            "Our compliance team needs to prepare for upcoming changes",
          industry: null,
          actionsFor: null,
          geographicFocus: null,
        },
        cadence: "daily",
        template_type: "custom",
      });
      expect(result.success).toBe(false);
    });

    it("accepts weekly as valid cadence", () => {
      const cadence: CadenceType = "weekly";
      expect(CADENCE_OPTIONS).toContain(cadence);
    });

    it("accepts manual as valid cadence", () => {
      const cadence: CadenceType = "manual";
      expect(CADENCE_OPTIONS).toContain(cadence);
    });

    it("CADENCE_OPTIONS contains exactly 2 values (daily removed in v3.1)", () => {
      expect(CADENCE_OPTIONS).toHaveLength(2);
      expect(CADENCE_OPTIONS).toEqual(["weekly", "manual"]);
    });

    it("rejects other strings via schema validation", () => {
      const invalidRequest = {
        settings: {
          watchFor: "Track major AI regulatory announcements from the EU",
          whyItMatters:
            "Our compliance team needs to prepare for upcoming changes",
          industry: null,
          actionsFor: null,
          geographicFocus: null,
        },
        cadence: "monthly",
        template_type: "custom",
      };
      const result = CreateWatchRequestSchema.safeParse(invalidRequest);
      expect(result.success).toBe(false);
    });
  });
});
