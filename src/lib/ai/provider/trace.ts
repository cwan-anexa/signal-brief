/**
 * Pipeline Trace Logger
 *
 * Writes full OpenAI API request/response artifacts to disk for inspection.
 * Enabled by PIPELINE_TRACE=1 environment variable.
 *
 * When traceId is provided (e.g. runId), all stages of the same pipeline run
 * are grouped under one folder:
 *
 *   .pipeline-traces/{traceId}/
 *     ├── evidence_pack/
 *     │   ├── request.json
 *     │   └── response.json
 *     ├── developments_core/
 *     │   ├── request.json
 *     │   └── response.json
 *     └── digest_output/
 *         ├── request.json
 *         └── response.json
 *
 * Without traceId, falls back to timestamp-based folders.
 *
 * Usage:
 *   PIPELINE_TRACE=1 pnpm dev
 *   PIPELINE_TRACE=1 RUN_SMOKE=1 npx jest "pipeline-smoke" --testTimeout=120000
 */

import { writeFile, mkdir } from "fs/promises";
import { join } from "path";

const TRACE_DIR = join(process.cwd(), ".pipeline-traces");

export function isTraceEnabled(): boolean {
  return process.env.PIPELINE_TRACE === "1";
}

function buildTraceFolder(schemaName: string, traceId?: string): string {
  if (traceId) {
    // Group all stages under the same traceId (e.g. runId)
    const shortId = traceId.replace(/-/g, "").slice(0, 12);
    return join(TRACE_DIR, shortId, schemaName);
  }
  // Fallback: timestamp-based (for calls outside the pipeline)
  const ts = new Date()
    .toISOString()
    .replace(/:/g, "-")
    .replace(/\.\d{3}Z$/, "");
  return join(TRACE_DIR, `${ts}_${schemaName}`);
}

/**
 * Writes the full OpenAI API request params and parsed response to disk.
 *
 * request.json  — exact params passed to openai.responses.parse()
 * response.json — parsed output + usage/model metadata from raw response
 */
export async function writeTrace(
  schemaName: string,
  apiParams: Record<string, unknown>,
  parsed: unknown,
  raw: unknown,
  traceId?: string,
): Promise<void> {
  if (!isTraceEnabled()) return;

  try {
    const folder = buildTraceFolder(schemaName, traceId);
    await mkdir(folder, { recursive: true });

    // Request: full openai.responses.parse() params
    await writeFile(
      join(folder, "request.json"),
      JSON.stringify(apiParams, null, 2),
      "utf-8",
    );

    // Response: parsed output + raw metadata (usage, model, id)
    const rawObj = raw as Record<string, unknown> | null;
    const responseMeta: Record<string, unknown> = {
      parsed,
    };
    if (rawObj) {
      if (rawObj.usage) responseMeta.usage = rawObj.usage;
      if (rawObj.model) responseMeta.model = rawObj.model;
      if (rawObj.id) responseMeta.id = rawObj.id;
      if (rawObj.status) responseMeta.status = rawObj.status;
    }

    await writeFile(
      join(folder, "response.json"),
      JSON.stringify(responseMeta, null, 2),
      "utf-8",
    );
  } catch {
    // Tracing is best-effort — never break the pipeline
  }
}
