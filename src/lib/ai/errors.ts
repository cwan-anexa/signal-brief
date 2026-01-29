/**
 * AI Error Handling - Error Types and Retry Logic
 *
 * This module provides robust error handling for AI operations:
 * 1. Error taxonomy (rate limits, timeouts, auth, etc.)
 * 2. Retry logic with exponential backoff
 * 3. User-friendly error messages
 *
 * Key Design Principles:
 * - Classify errors by cause (network, auth, rate limit, etc.)
 * - Retry only transient failures (429, 500, 503, timeouts)
 * - Convert technical errors to user-friendly messages
 * - Preserve original error for debugging
 */

/**
 * Error codes for AI operations
 * Used to classify failures and determine retry strategy
 */
export enum AiErrorCode {
  /** Rate limit exceeded (429) - retryable */
  RATE_LIMITED = "RATE_LIMITED",

  /** Request timeout - retryable */
  TIMEOUT = "TIMEOUT",

  /** Upstream service error (500, 503) - retryable */
  UPSTREAM_5XX = "UPSTREAM_5XX",

  /** Invalid request (400) - not retryable */
  BAD_REQUEST = "BAD_REQUEST",

  /** Authentication/authorization failure (401, 403) - not retryable */
  AUTH = "AUTH",

  /** Unknown/unexpected error - not retryable by default */
  UNKNOWN = "UNKNOWN",
}

/**
 * Structured AI error with classification and retry metadata
 */
export class AiError extends Error {
  /** Error classification code */
  public readonly code: AiErrorCode;

  /** HTTP status code (if applicable) */
  public readonly status?: number;

  /** Whether this error should trigger a retry */
  public readonly retryable: boolean;

  /** Original error (for debugging) */
  public readonly cause?: Error;

  constructor(
    message: string,
    options: {
      code: AiErrorCode;
      status?: number;
      retryable?: boolean;
      cause?: Error;
    }
  ) {
    super(message);
    this.name = "AiError";
    this.code = options.code;
    this.status = options.status;
    this.retryable = options.retryable ?? isRetryableCode(options.code);
    this.cause = options.cause;

    // Maintain proper stack trace in V8 engines
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AiError);
    }
  }
}

/**
 * Determine if an error code is retryable
 */
function isRetryableCode(code: AiErrorCode): boolean {
  return [
    AiErrorCode.RATE_LIMITED,
    AiErrorCode.TIMEOUT,
    AiErrorCode.UPSTREAM_5XX,
  ].includes(code);
}

/**
 * Convert HTTP status code to AiErrorCode
 */
function statusToErrorCode(status: number): AiErrorCode {
  if (status === 429) return AiErrorCode.RATE_LIMITED;
  if (status === 401 || status === 403) return AiErrorCode.AUTH;
  if (status === 400) return AiErrorCode.BAD_REQUEST;
  if (status >= 500) return AiErrorCode.UPSTREAM_5XX;
  return AiErrorCode.UNKNOWN;
}

/**
 * Get user-friendly error message for an error code
 */
function getUserMessage(code: AiErrorCode): string {
  switch (code) {
    case AiErrorCode.RATE_LIMITED:
      return "Too many requests. Please try again in a moment.";
    case AiErrorCode.TIMEOUT:
      return "Request timed out. Please try again.";
    case AiErrorCode.UPSTREAM_5XX:
      return "AI service is temporarily unavailable. Please try again.";
    case AiErrorCode.BAD_REQUEST:
      return "Invalid request. Please check your input.";
    case AiErrorCode.AUTH:
      return "Authentication failed. Please contact support.";
    case AiErrorCode.UNKNOWN:
      return "An unexpected error occurred. Please try again.";
  }
}

/**
 * Convert unknown error to AiError with classification
 */
export function toAiError(error: unknown): AiError {
  if (error instanceof AiError) {
    return error;
  }

  // Handle timeout errors (AbortError)
  if (error instanceof Error && error.name === "AbortError") {
    return new AiError(getUserMessage(AiErrorCode.TIMEOUT), {
      code: AiErrorCode.TIMEOUT,
      retryable: true,
      cause: error,
    });
  }

  // Handle OpenAI SDK errors (have status property)
  if (
    error &&
    typeof error === "object" &&
    "status" in error &&
    typeof error.status === "number"
  ) {
    const status = error.status;
    const code = statusToErrorCode(status);
    const cause = error instanceof Error ? error : undefined;

    return new AiError(getUserMessage(code), {
      code,
      status,
      retryable: isRetryableCode(code),
      cause,
    });
  }

  // Generic error fallback
  const cause = error instanceof Error ? error : undefined;
  return new AiError(getUserMessage(AiErrorCode.UNKNOWN), {
    code: AiErrorCode.UNKNOWN,
    retryable: false,
    cause,
  });
}

/**
 * Calculate exponential backoff delay with jitter
 *
 * Formula: baseDelay * (2 ^ attempt) + random jitter
 * - attempt 0: 250ms + jitter (0-50ms) = 250-300ms
 * - attempt 1: 500ms + jitter (0-100ms) = 500-600ms
 * - attempt 2: 1000ms + jitter (0-200ms) = 1000-1200ms
 *
 * Jitter prevents thundering herd when many clients retry simultaneously
 */
export function calculateBackoff(attempt: number, baseDelay: number): number {
  const exponentialDelay = baseDelay * Math.pow(2, attempt);
  const jitter = Math.random() * exponentialDelay * 0.2; // 20% jitter
  return Math.floor(exponentialDelay + jitter);
}

/**
 * Sleep for specified milliseconds
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
