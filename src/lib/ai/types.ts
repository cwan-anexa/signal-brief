import type { KeyDevelopment } from "@/contracts/digest";

/**
 * Minimal AI-generated output from `generateDigest()`.
 *
 * This type represents ONLY the AI-generated fields, NOT the full API response.
 * It contains the raw AI output before being wrapped into a DigestResponse.
 *
 * To construct the full API response (DigestResponse), use `buildDigestResponse()`
 * from `@/lib/ai/digest-response-factory.ts`.
 *
 * @example
 * ```typescript
 * const generated = await generateDigest(query, locale, timeframe);
 * const response = buildDigestResponse(generated, tracker);
 * ```
 */
export interface GeneratedDigestContent {
  /** Unique digest ID */
  id: string;

  /** AI-generated key developments */
  developments: KeyDevelopment[];

  /** Generation timestamp (ISO 8601 format) */
  generatedAt: string;

  /** Optional executive summary */
  summary?: {
    bottomLine: string;
    whyItMatters: string;
    actionNeeded: string;
    whatToWatch: string;
  };
}
