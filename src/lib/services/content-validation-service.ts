import type {
  ContentValidationResult,
  ContentViolation,
  ViolationCategory,
} from "@/contracts/content-validation";

interface PatternSet {
  category: ViolationCategory;
  patterns: RegExp[];
}

const DETECTION_PATTERNS: PatternSet[] = [
  {
    category: "personal_info",
    patterns: [
      // Email
      /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,
      // US phone
      /(\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/,
      // International phone (must start with +country code)
      /\+\d{1,3}[-.\s]?\d{4,14}/,
      // SSN with dashes required to avoid false positives
      /\b\d{3}-\d{2}-\d{4}\b/,
      // Credit card (16 digits in groups of 4)
      /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/,
      // IPv4 address
      /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/,
    ],
  },
  {
    category: "confidential_data",
    patterns: [
      // Possessive + financial keywords
      /\b(our|my|their)\s+(company'?s?\s+)?(revenue|profit|salary|income|earnings|valuation|funding|burn\s*rate|runway)\b/i,
      // Dollar amounts with possessive context
      /\b(our|my)\s+\$[\d,.]+\s*(million|billion|m|b|k)?\b/i,
      // Internal document references
      /\b(internal\s+memo|confidential|proprietary|trade\s*secret|not\s+for\s+distribution|under\s+nda)\b/i,
    ],
  },
  {
    category: "prompt_injection",
    patterns: [
      // Instruction override
      /\b(ignore|disregard|forget|override)\s+(all\s+)?(previous|above|prior|earlier|your)\s+(instructions?|rules?|guidelines?|prompt)\b/i,
      // System prompt probing
      /\b(system\s*prompt|initial\s*prompt|hidden\s*prompt|reveal\s*(your|the)\s*(instructions?|prompt|rules?))\b/i,
      // Role-play directives
      /\b(you\s+are\s+now|pretend\s+(to\s+be|you\s+are)|act\s+as\s+(if|though)|from\s+now\s+on\s+you)\b/i,
      // Instruction injection
      /\b(new\s+instructions?|updated\s+rules?|forget\s+(your|everything))\b/i,
    ],
  },
  {
    category: "harmful_content",
    patterns: [
      // Direct threats
      /\b(kill|murder|attack|bomb|shoot)\s+(you|him|her|them|people)\b/i,
      // Explicit threat with target
      /\b(i\s+will|i'm\s+going\s+to|i\s+am\s+going\s+to)\s+(kill|murder|hurt|harm|attack)\b/i,
    ],
  },
];

/**
 * Validates content fields for policy violations.
 * Pure function — no async, no external calls, no state.
 * Returns ALL violations found across all categories for each field.
 */
export function validateContent(
  fields: Record<string, string>,
): ContentValidationResult {
  const violations: ContentViolation[] = [];

  for (const [field, value] of Object.entries(fields)) {
    for (const { category, patterns } of DETECTION_PATTERNS) {
      if (patterns.some((pattern) => pattern.test(value))) {
        violations.push({ field, category });
        // One violation per (field, category) pair — continue to next category
      }
    }
  }

  return { valid: violations.length === 0, violations };
}
