import { INDUSTRY_OPTIONS } from "@/contracts/user-profile";

export interface CuratedWatchRow {
  title: string;
  watchFor: string;
  whyItMatters: string;
  industry: string;
  actionsFor: string;
  geographicFocus: string;
  category: string;
  isFeatured: boolean;
}

export interface CsvValidationError {
  row: number;
  field: string;
  message: string;
}

export interface ParseResult {
  rows: CuratedWatchRow[];
  errors: CsvValidationError[];
}

const EXPECTED_HEADERS = [
  "title",
  "watchFor",
  "whyItMatters",
  "industry",
  "actionsFor",
  "geographicFocus",
  "category",
  "is_featured",
];

const VALID_INDUSTRIES = new Set(INDUSTRY_OPTIONS);

/**
 * Parses a single CSV line handling quoted fields per RFC 4180
 * @param line The CSV line to parse
 * @returns Array of field values
 */
function parseCSVLine(line: string): string[] {
  const fields: string[] = [];
  let currentField = "";
  let insideQuotes = false;
  let i = 0;

  while (i < line.length) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (insideQuotes) {
      if (char === '"' && nextChar === '"') {
        // Escaped quote: "" becomes "
        currentField += '"';
        i += 2;
      } else if (char === '"') {
        // End of quoted field
        insideQuotes = false;
        i++;
      } else {
        // Regular character inside quotes
        currentField += char;
        i++;
      }
    } else {
      if (char === '"') {
        // Start of quoted field
        insideQuotes = true;
        i++;
      } else if (char === ",") {
        // Field separator
        fields.push(currentField);
        currentField = "";
        i++;
      } else {
        // Regular character
        currentField += char;
        i++;
      }
    }
  }

  // Add the last field
  fields.push(currentField);

  return fields;
}

/**
 * Validates a geographic focus value
 * Accepts: country codes (e.g., "US"), "GLOBAL", or "REGION:REGION_NAME"
 */
function isValidGeographicFocus(value: string): boolean {
  if (!value) return false;
  if (value === "GLOBAL") return true;
  if (value.startsWith("REGION:")) return true;
  // Simple country code check (2-3 uppercase letters)
  if (/^[A-Z]{2,3}$/.test(value)) return true;
  return false;
}

/**
 * Parses and validates a CSV file containing curated watch data
 * @param csvContent The raw CSV content as a string
 * @returns ParseResult with valid rows and any validation errors
 */
export function parseCuratedWatchesCsv(csvContent: string): ParseResult {
  const rows: CuratedWatchRow[] = [];
  const errors: CsvValidationError[] = [];

  const lines = csvContent.trim().split("\n");

  if (lines.length === 0) {
    errors.push({
      row: 0,
      field: "header",
      message: "CSV file is empty",
    });
    return { rows, errors };
  }

  // Parse and validate header
  const headerLine = lines[0];
  const headers = parseCSVLine(headerLine);

  if (headers.length !== EXPECTED_HEADERS.length) {
    errors.push({
      row: 0,
      field: "header",
      message: `Expected ${EXPECTED_HEADERS.length} columns, got ${headers.length}`,
    });
    return { rows, errors };
  }

  for (let i = 0; i < EXPECTED_HEADERS.length; i++) {
    if (headers[i] !== EXPECTED_HEADERS[i]) {
      errors.push({
        row: 0,
        field: "header",
        message: `Expected column ${i + 1} to be "${EXPECTED_HEADERS[i]}", got "${headers[i]}"`,
      });
    }
  }

  if (errors.length > 0) {
    return { rows, errors };
  }

  // Parse data rows
  for (let rowIndex = 1; rowIndex < lines.length; rowIndex++) {
    const line = lines[rowIndex].trim();
    if (!line) continue; // Skip empty lines

    const fields = parseCSVLine(line);
    const rowNumber = rowIndex + 1; // 1-based row number for user-friendly error messages

    if (fields.length !== EXPECTED_HEADERS.length) {
      errors.push({
        row: rowNumber,
        field: "row",
        message: `Expected ${EXPECTED_HEADERS.length} fields, got ${fields.length}`,
      });
      continue;
    }

    const [
      title,
      watchFor,
      whyItMatters,
      industry,
      actionsFor,
      geographicFocus,
      category,
      isFeaturedStr,
    ] = fields;

    // Validate title
    if (!title || title.trim() === "") {
      errors.push({
        row: rowNumber,
        field: "title",
        message: "Title is required and cannot be empty",
      });
    }

    // Validate watchFor
    if (watchFor.length < 10) {
      errors.push({
        row: rowNumber,
        field: "watchFor",
        message: `watchFor must be at least 10 characters, got ${watchFor.length}`,
      });
    }
    if (watchFor.length > 200) {
      errors.push({
        row: rowNumber,
        field: "watchFor",
        message: `watchFor must be at most 200 characters, got ${watchFor.length}`,
      });
    }

    // Validate whyItMatters
    if (whyItMatters.length < 10) {
      errors.push({
        row: rowNumber,
        field: "whyItMatters",
        message: `whyItMatters must be at least 10 characters, got ${whyItMatters.length}`,
      });
    }
    if (whyItMatters.length > 200) {
      errors.push({
        row: rowNumber,
        field: "whyItMatters",
        message: `whyItMatters must be at most 200 characters, got ${whyItMatters.length}`,
      });
    }

    // Validate industry
    if (!VALID_INDUSTRIES.has(industry as any)) {
      errors.push({
        row: rowNumber,
        field: "industry",
        message: `Invalid industry "${industry}". Must be one of: ${Array.from(VALID_INDUSTRIES).join(", ")}`,
      });
    }

    // Validate actionsFor
    if (!actionsFor || actionsFor.trim() === "") {
      errors.push({
        row: rowNumber,
        field: "actionsFor",
        message: "actionsFor is required and cannot be empty",
      });
    }
    if (actionsFor.length > 100) {
      errors.push({
        row: rowNumber,
        field: "actionsFor",
        message: `actionsFor must be at most 100 characters, got ${actionsFor.length}`,
      });
    }

    // Validate geographicFocus
    if (!isValidGeographicFocus(geographicFocus)) {
      errors.push({
        row: rowNumber,
        field: "geographicFocus",
        message: `Invalid geographic focus "${geographicFocus}". Must be a country code, "GLOBAL", or "REGION:NAME"`,
      });
    }
    if (geographicFocus.length > 50) {
      errors.push({
        row: rowNumber,
        field: "geographicFocus",
        message: `geographicFocus must be at most 50 characters, got ${geographicFocus.length}`,
      });
    }

    // Validate category
    if (!category || category.trim() === "") {
      errors.push({
        row: rowNumber,
        field: "category",
        message: "category is required and cannot be empty",
      });
    }

    // Validate is_featured
    if (isFeaturedStr !== "true" && isFeaturedStr !== "false") {
      errors.push({
        row: rowNumber,
        field: "is_featured",
        message: `is_featured must be "true" or "false", got "${isFeaturedStr}"`,
      });
    }

    // If no errors for this row, add it to the results
    const hasErrorsForThisRow = errors.some((e) => e.row === rowNumber);
    if (!hasErrorsForThisRow) {
      rows.push({
        title,
        watchFor,
        whyItMatters,
        industry,
        actionsFor,
        geographicFocus,
        category,
        isFeatured: isFeaturedStr === "true",
      });
    }
  }

  return { rows, errors };
}
