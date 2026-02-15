import { describe, it, expect } from "@jest/globals";
import { parseCuratedWatchesCsv } from "../csv-parser";
import * as fs from "fs";
import * as path from "path";

describe("parseCuratedWatchesCsv", () => {
  it("should parse valid CSV with all correct rows", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Test Watch,This is a valid watch for field,This is why it matters,Technology,CEO,US,Technology,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toEqual({
      title: "Test Watch",
      watchFor: "This is a valid watch for field",
      whyItMatters: "This is why it matters",
      industry: "Technology",
      actionsFor: "CEO",
      geographicFocus: "US",
      category: "Technology",
      isFeatured: true,
    });
  });

  it("should properly parse quoted fields containing commas", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Test Watch,"Let me know when A, B, or C happens","We need this because X, Y, and Z",Technology,CEO,US,Technology,false`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].watchFor).toBe("Let me know when A, B, or C happens");
    expect(result.rows[0].whyItMatters).toBe(
      "We need this because X, Y, and Z"
    );
    expect(result.rows[0].isFeatured).toBe(false);
  });

  it("should properly parse quoted fields containing escaped quotes", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Test Watch,"Alert when ""AI agents"" are deployed","Companies using ""AI"" to cut costs",Technology,CEO,US,Technology,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].watchFor).toBe('Alert when "AI agents" are deployed');
    expect(result.rows[0].whyItMatters).toBe('Companies using "AI" to cut costs');
  });

  it("should return validation error for watchFor too short", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Test Watch,Too short,This is why it matters enough text,Technology,CEO,US,Technology,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toHaveLength(0);
    expect(result.errors).toContainEqual({
      row: 2,
      field: "watchFor",
      message: "watchFor must be at least 10 characters, got 9",
    });
  });

  it("should return validation error for watchFor too long", () => {
    const tooLongText = "a".repeat(201);
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Test Watch,${tooLongText},This is why it matters enough text,Technology,CEO,US,Technology,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toHaveLength(0);
    expect(result.errors).toContainEqual({
      row: 2,
      field: "watchFor",
      message: "watchFor must be at most 200 characters, got 201",
    });
  });

  it("should return validation error for invalid industry", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Test Watch,This is a valid watch for field,This is why it matters,InvalidIndustry,CEO,US,Technology,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toHaveLength(0);
    expect(result.errors).toContainEqual(
      expect.objectContaining({
        row: 2,
        field: "industry",
        message: expect.stringContaining('Invalid industry "InvalidIndustry"'),
      })
    );
  });

  it("should return validation error for missing title", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
,This is a valid watch for field,This is why it matters,Technology,CEO,US,Technology,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toHaveLength(0);
    expect(result.errors).toContainEqual({
      row: 2,
      field: "title",
      message: "Title is required and cannot be empty",
    });
  });

  it("should return validation error for invalid is_featured value", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Test Watch,This is a valid watch for field,This is why it matters,Technology,CEO,US,Technology,yes`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toHaveLength(0);
    expect(result.errors).toContainEqual({
      row: 2,
      field: "is_featured",
      message: 'is_featured must be "true" or "false", got "yes"',
    });
  });

  it("should handle empty CSV with just header", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toEqual([]);
    expect(result.errors).toEqual([]);
  });

  it("should return error for wrong header columns", () => {
    const csv = `title,wrongColumn,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toEqual([]);
    expect(result.errors).toContainEqual({
      row: 0,
      field: "header",
      message: 'Expected column 2 to be "watchFor", got "wrongColumn"',
    });
  });

  it("should parse the actual curated-watches.csv file with exactly 50 valid rows and 0 errors", () => {
    const csvPath = path.join(
      __dirname,
      "../../../..",
      "docs/data/curated-watches.csv"
    );
    const csvContent = fs.readFileSync(csvPath, "utf-8");

    const result = parseCuratedWatchesCsv(csvContent);

    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(50);

    // Verify a few specific rows to ensure parsing is correct
    const firstRow = result.rows[0];
    expect(firstRow.title).toBe("US AI Regulation Patchwork");
    expect(firstRow.industry).toBe("Technology");
    expect(firstRow.isFeatured).toBe(true);
    expect(firstRow.geographicFocus).toBe("US");

    const lastRow = result.rows[49];
    expect(lastRow.title).toBe("Small Business Credit Squeeze");
    expect(lastRow.industry).toBe("Other");
    expect(lastRow.isFeatured).toBe(false);
    expect(lastRow.actionsFor).toBe("Owner");
  });

  it("should validate whyItMatters minimum length", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Test Watch,This is a valid watch for field,Too short,Technology,CEO,US,Technology,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toHaveLength(0);
    expect(result.errors).toContainEqual({
      row: 2,
      field: "whyItMatters",
      message: "whyItMatters must be at least 10 characters, got 9",
    });
  });

  it("should validate whyItMatters maximum length", () => {
    const tooLongText = "a".repeat(201);
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Test Watch,This is a valid watch for field,${tooLongText},Technology,CEO,US,Technology,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toHaveLength(0);
    expect(result.errors).toContainEqual({
      row: 2,
      field: "whyItMatters",
      message: "whyItMatters must be at most 200 characters, got 201",
    });
  });

  it("should validate actionsFor is not empty", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Test Watch,This is a valid watch for field,This is why it matters,Technology,,US,Technology,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toHaveLength(0);
    expect(result.errors).toContainEqual({
      row: 2,
      field: "actionsFor",
      message: "actionsFor is required and cannot be empty",
    });
  });

  it("should validate actionsFor maximum length", () => {
    const tooLongText = "a".repeat(101);
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Test Watch,This is a valid watch for field,This is why it matters,Technology,${tooLongText},US,Technology,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toHaveLength(0);
    expect(result.errors).toContainEqual({
      row: 2,
      field: "actionsFor",
      message: "actionsFor must be at most 100 characters, got 101",
    });
  });

  it("should validate category is not empty", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Test Watch,This is a valid watch for field,This is why it matters,Technology,CEO,US,,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toHaveLength(0);
    expect(result.errors).toContainEqual({
      row: 2,
      field: "category",
      message: "category is required and cannot be empty",
    });
  });

  it("should accept valid geographic focus formats", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Watch 1,This is a valid watch for field,This is why it matters,Technology,CEO,US,Technology,true
Watch 2,This is a valid watch for field,This is why it matters,Technology,CEO,GLOBAL,Technology,true
Watch 3,This is a valid watch for field,This is why it matters,Technology,CEO,REGION:NORTH_AMERICA,Technology,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(3);
    expect(result.rows[0].geographicFocus).toBe("US");
    expect(result.rows[1].geographicFocus).toBe("GLOBAL");
    expect(result.rows[2].geographicFocus).toBe("REGION:NORTH_AMERICA");
  });

  it("should return validation error for invalid geographic focus", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Test Watch,This is a valid watch for field,This is why it matters,Technology,CEO,invalid_format,Technology,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toHaveLength(0);
    expect(result.errors).toContainEqual(
      expect.objectContaining({
        row: 2,
        field: "geographicFocus",
        message: expect.stringContaining("Invalid geographic focus"),
      })
    );
  });

  it("should validate geographicFocus maximum length", () => {
    const tooLongText = "REGION:" + "A".repeat(50);
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
Test Watch,This is a valid watch for field,This is why it matters,Technology,CEO,${tooLongText},Technology,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toHaveLength(0);
    expect(result.errors).toContainEqual(
      expect.objectContaining({
        row: 2,
        field: "geographicFocus",
        message: expect.stringContaining("must be at most 50 characters"),
      })
    );
  });

  it("should handle multiple validation errors in a single row", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
,Short,Short,InvalidIndustry,,invalid,category,invalid`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toHaveLength(0);
    // Should have errors for: title, watchFor, whyItMatters, industry, actionsFor, geographicFocus, is_featured
    expect(result.errors.length).toBeGreaterThan(5);
    expect(result.errors.every((e) => e.row === 2)).toBe(true);
  });

  it("should continue parsing after encountering invalid rows", () => {
    const csv = `title,watchFor,whyItMatters,industry,actionsFor,geographicFocus,category,is_featured
,Short,Short,InvalidIndustry,,invalid,category,invalid
Valid Watch,This is a valid watch for field,This is why it matters,Technology,CEO,US,Technology,true`;

    const result = parseCuratedWatchesCsv(csv);

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].title).toBe("Valid Watch");
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors.every((e) => e.row === 2)).toBe(true);
  });
});
