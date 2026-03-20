import type { Signal } from "@/contracts/digest";

/**
 * Minimal AI-generated output from `generateBrief()`.
 *
 * This type represents ONLY the AI-generated fields, NOT the full API response.
 * It contains the raw AI output before being wrapped into a BriefResponse.
 *
 * To construct the full API response (BriefResponse), use `buildBriefResponse()`
 * from `@/lib/ai/brief-response-factory.ts`.
 *
 * @example
 * ```typescript
 * const generated = await generateBrief(query, locale, timeframe);
 * const response = buildBriefResponse(generated, tracker);
 * ```
 */
export interface GeneratedBriefContent {
  /** Unique digest ID */
  id: string;

  /** AI-generated key developments */
  developments: Signal[];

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
