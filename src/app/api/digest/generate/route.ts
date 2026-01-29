import { NextRequest, NextResponse } from "next/server";
import { generateMockDigest } from "@/lib/mockDigest";
import { generateDigest } from "@/lib/ai/generate-digest";
import {
  DigestRequestSchema,
  DigestResponseSchema,
  type DigestRequest,
  type DigestResponse,
} from "@/contracts/digest";
import type { TopicConfig, Locale } from "@/contracts/news";
import {
  generateRequestId,
  createSuccessResponse,
  createErrorResponse,
} from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import { serverEnv } from "@/lib/env";
import { AiError, AiErrorCode } from "@/lib/ai/errors";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * Maps country code to locale string for mock data generation
 * Defaults to English for simplicity in mock mode
 */
function mapCountryToLocale(country: string): Locale {
  const countryToLocale: Record<string, Locale> = {
    US: "en-US",
    GB: "en-GB",
    CA: "en-US", // Use en-US as fallback for Canada
    ES: "es-ES",
    FR: "fr-FR",
    DE: "de-DE",
    IT: "it-IT",
    BR: "pt-BR",
    JP: "ja-JP",
    CN: "zh-CN",
    KR: "ko-KR",
  };

  return countryToLocale[country] ?? "en-US";
}

/**
 * Maps new timeframe format to old format for mock generator
 */
function mapTimeframe(timeframe: DigestRequest["timeframe"]) {
  const timeframeMap = {
    today: "24h",
    "24h": "24h",
    "7d": "7d",
  } as const;

  return timeframeMap[timeframe];
}

/**
 * POST /api/digest/generate
 * Generates a news digest based on user preferences
 */
export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });

  log.info({}, "request_received");

  try {
    // Parse JSON body
    const body = await request.json();

    // Validate request with Zod
    const parsed = DigestRequestSchema.safeParse(body);

    if (!parsed.success) {
      // Return 400 with error envelope on validation failure
      log.warn(
        { validationErrors: parsed.error.flatten().fieldErrors },
        "request_validation_failed"
      );

      return NextResponse.json(
        createErrorResponse(
          "BAD_REQUEST",
          "Invalid request body",
          requestId,
          {
            validationErrors: parsed.error.flatten().fieldErrors,
          }
        ),
        { status: 400 }
      );
    }

    const { topics, locale, timeframe, maxStories } = parsed.data;

    // Check if OpenAI API key is configured
    const useRealAI = !!serverEnv.OPENAI_API_KEY;

    let digestResponse: DigestResponse;

    if (useRealAI) {
      // Use real AI digest generation
      log.info({}, "using_real_ai_digest_generation");

      digestResponse = await generateDigest({
        topics,
        locale,
        timeframe,
        maxStories,
        requestId,
      });
    } else {
      // Fallback to mock data if no API key
      log.warn({}, "openai_key_missing_using_mock_data");

      // Transform new request format to old TopicConfig[] format for mock generator
      const localeString = mapCountryToLocale(locale.country);
      const timeframeString = mapTimeframe(timeframe);

      const topicConfigs: TopicConfig[] = topics.map((topic) => ({
        topic,
        locale: localeString,
        timeframe: timeframeString,
      }));

      // Generate mock digest (already in DigestResponse format)
      digestResponse = generateMockDigest(topicConfigs);
    }

    // Validate response against schema (defensive programming)
    const validatedResponse = DigestResponseSchema.safeParse(digestResponse);

    if (!validatedResponse.success) {
      // This should never happen in mock mode, but handle it defensively
      log.error(
        validatedResponse.error,
        {},
        "schema_validation_failed"
      );

      return NextResponse.json(
        createErrorResponse(
          "SCHEMA_MISMATCH",
          "Generated digest does not match response schema",
          requestId,
          {
            validationErrors: validatedResponse.error.flatten().fieldErrors,
          }
        ),
        { status: 500 }
      );
    }

    // Limit stories to maxStories
    const limitedResponse: DigestResponse = {
      ...validatedResponse.data,
      stories: validatedResponse.data.stories.slice(0, maxStories),
    };

    log.info(
      {
        topicCount: topics.length,
        storyCount: limitedResponse.stories.length,
        locale: locale.country,
        timeframe,
      },
      "request_succeeded"
    );

    // Return success envelope
    return NextResponse.json(createSuccessResponse(limitedResponse, requestId));
  } catch (error) {
    // Handle AI-specific errors with appropriate status codes
    if (error instanceof AiError) {
      log.error(
        error,
        {
          errorCode: error.code,
          errorStatus: error.status,
          retryable: error.retryable,
        },
        "ai_generation_failed"
      );

      // Map AI error codes to HTTP status codes and API error codes
      switch (error.code) {
        case AiErrorCode.RATE_LIMITED:
          return NextResponse.json(
            createErrorResponse(
              "RATE_LIMITED",
              error.message,
              requestId
            ),
            { status: 429 }
          );

        case AiErrorCode.TIMEOUT:
          return NextResponse.json(
            createErrorResponse(
              "UPSTREAM_ERROR",
              error.message,
              requestId
            ),
            { status: 504 }
          );

        case AiErrorCode.UPSTREAM_5XX:
          return NextResponse.json(
            createErrorResponse(
              "UPSTREAM_ERROR",
              error.message,
              requestId
            ),
            { status: 502 }
          );

        case AiErrorCode.BAD_REQUEST:
          return NextResponse.json(
            createErrorResponse(
              "BAD_REQUEST",
              error.message,
              requestId
            ),
            { status: 400 }
          );

        case AiErrorCode.AUTH:
          // Auth errors are server configuration issues, not client errors
          return NextResponse.json(
            createErrorResponse(
              "INTERNAL_ERROR",
              "Service configuration error. Please contact support.",
              requestId
            ),
            { status: 500 }
          );

        case AiErrorCode.UNKNOWN:
        default:
          return NextResponse.json(
            createErrorResponse(
              "INTERNAL_ERROR",
              error.message,
              requestId
            ),
            { status: 500 }
          );
      }
    }

    // Handle unexpected errors (e.g., malformed JSON, Zod validation)
    log.error(error, {}, "request_failed");

    return NextResponse.json(
      createErrorResponse(
        "INTERNAL_ERROR",
        error instanceof Error ? error.message : "Unknown error occurred",
        requestId
      ),
      { status: 500 }
    );
  }
}
