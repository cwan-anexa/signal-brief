/**
 * Structured Logger
 *
 * Provides JSON-formatted logging for API routes with request context propagation.
 * Designed for ingestion by log aggregators (Datadog, Logtail, CloudWatch).
 *
 * Key concepts:
 * - Every log line is JSON with consistent structure
 * - Request context (requestId, method, path) is attached to all logs
 * - Errors include stack traces for debugging
 * - Never logs PII (emails, tokens, request bodies, auth headers)
 */

type LogLevel = "info" | "warn" | "error";

interface LogContext {
  requestId: string;
  method: string;
  path: string;
}

interface LogFields {
  [key: string]: unknown;
}

interface Logger {
  info: (fields: LogFields, message: string) => void;
  warn: (fields: LogFields, message: string) => void;
  error: (error: unknown, fields: LogFields, message: string) => void;
}

/**
 * Creates a request-scoped logger with attached context
 *
 * @param context - Request context (requestId, method, path)
 * @returns Logger instance with info/warn/error methods
 *
 * @example
 * const log = createLogger({
 *   requestId: 'req-123',
 *   method: 'POST',
 *   path: '/api/digest/generate'
 * })
 *
 * log.info({}, 'request_received')
 * log.error(err, { userId: '123' }, 'validation_failed')
 */
export function createLogger(context: LogContext): Logger {
  const baseFields = {
    requestId: context.requestId,
    method: context.method,
    path: context.path,
  };

  function log(
    level: LogLevel,
    fields: LogFields,
    message: string,
    error?: unknown
  ) {
    const logEntry: Record<string, unknown> = {
      ts: new Date().toISOString(),
      level,
      ...baseFields,
      ...fields,
      msg: message,
    };

    // Add error details if present
    if (error) {
      if (error instanceof Error) {
        logEntry.error = {
          name: error.name,
          message: error.message,
          stack: error.stack,
        };
      } else {
        logEntry.error = {
          message: String(error),
        };
      }
    }

    // Output as JSON to stdout/stderr
    const output = JSON.stringify(logEntry);

    if (level === "error") {
      console.error(output);
    } else {
      console.log(output);
    }
  }

  return {
    info: (fields: LogFields, message: string) => {
      log("info", fields, message);
    },

    warn: (fields: LogFields, message: string) => {
      log("warn", fields, message);
    },

    error: (error: unknown, fields: LogFields, message: string) => {
      log("error", fields, message, error);
    },
  };
}
