import { describe, it, expect } from "@jest/globals";
import * as fs from "fs";
import * as path from "path";
import { parseCuratedWatchesCsv } from "../../src/lib/curated/csv-parser";

describe("seed-curated-watches", () => {
  const csvPath = path.join(process.cwd(), "docs/data/curated-watches.csv");

  it("CSV file exists", () => {
    expect(fs.existsSync(csvPath)).toBe(true);
  });

  it("parses all 50 curated watches with 0 errors", () => {
    const content = fs.readFileSync(csvPath, "utf-8");
    const result = parseCuratedWatchesCsv(content);
    expect(result.errors).toHaveLength(0);
    expect(result.rows).toHaveLength(50);
  });

  it("each row has correct enriched settings structure", () => {
    const content = fs.readFileSync(csvPath, "utf-8");
    const { rows } = parseCuratedWatchesCsv(content);
    for (const row of rows) {
      expect(row.title).toBeTruthy();
      expect(row.watchFor.length).toBeGreaterThanOrEqual(10);
      expect(row.whyItMatters.length).toBeGreaterThanOrEqual(10);
      expect(row.industry).toBeTruthy();
      expect(row.actionsFor).toBeTruthy();
      expect(row.geographicFocus).toBeTruthy();
      expect(row.category).toBeTruthy();
      expect(typeof row.isFeatured).toBe("boolean");
    }
  });
});
