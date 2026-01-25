import { NextRequest, NextResponse } from "next/server";
import { generateMockDigest } from "@/lib/mockDigest";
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

export const dynamic = "force-dynamic";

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

  try {
    // Parse JSON body
    const body = await request.json();

    // Validate request with Zod
    const parsed = DigestRequestSchema.safeParse(body);

    if (!parsed.success) {
      // Return 400 with error envelope on validation failure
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

    // Transform new request format to old TopicConfig[] format for mock generator
    const localeString = mapCountryToLocale(locale.country);
    const timeframeString = mapTimeframe(timeframe);

    const topicConfigs: TopicConfig[] = topics.map((topic) => ({
      topic,
      locale: localeString,
      timeframe: timeframeString,
    }));

    // Generate mock digest
    const mockDigest = generateMockDigest(topicConfigs);

    // Transform old digest format to new DigestResponse format
    const digestResponse: DigestResponse = {
      id: mockDigest.id,
      stories: mockDigest.stories.map((story) => ({
        id: story.id,
        title: story.title,
        summary: story.summary ? [story.summary] : ["No summary available"],
        whyItMatters: story.whyItMatters
          ? [story.whyItMatters]
          : ["No explanation available"],
        sources:
          story.sources?.map((s) => ({
            url: s.url,
            title: undefined,
            publisher: s.name,
          })) ?? [],
        publishedAt: story.publishedAt,
      })),
      generatedAt: mockDigest.generatedAt,
    };

    // Validate response against schema (defensive programming)
    const validatedResponse = DigestResponseSchema.safeParse(digestResponse);

    if (!validatedResponse.success) {
      // This should never happen in mock mode, but handle it defensively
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

    // Return success envelope
    return NextResponse.json(createSuccessResponse(limitedResponse, requestId));
  } catch (error) {
    // Handle unexpected errors (e.g., malformed JSON)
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
