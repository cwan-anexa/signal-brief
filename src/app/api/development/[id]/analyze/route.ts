/**
 * Intelligence Assist API
 *
 * ⚠️ DEPRECATED - Use server action instead: src/app/actions/intelligence-assist-actions.ts
 * This public API endpoint will be removed in a future version.
 * Public endpoints can be abused by bots/hackers causing unnecessary OpenAI costs.
 * Server actions are only callable from within the app (more secure).
 *
 * POST /api/development/[id]/analyze
 * - Requires authentication (401 if anonymous)
 * - Analyzes a specific development from a digest
 * - Two tiers: Instant (1 credit, gpt-4o-mini) and Deep (10 credits, gpt-4o with web_search)
 * - Uses reserve-then-confirm credit pattern
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { findById as findDigestById } from "@/lib/db/repositories/digest-repository";
import {
  reserveCredits,
  confirmReservation,
  releaseReservation,
} from "@/lib/db/repositories/credit-repository";
import { openai } from "@/lib/ai/client";
import { buildIntelligenceAssistPrompt } from "@/lib/ai/prompts/intelligence-assist";
import {
  IntelligenceAssistRequestSchema,
  type IntelligenceAssistResponse,
  type FollowUp,
  type WebSource,
} from "@/contracts/intelligence-assist";
import { AI_MODEL } from "@/lib/ai/config";
import { z } from "zod";
import { getActor } from "@/lib/auth/get-user";
import * as rateLimit from "@/lib/rate-limit";
import { AI_ASSIST_RATE_LIMITS } from "@/lib/rate-limit";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

/**
 * POST /api/development/[id]/analyze
 *
 * Analyzes a development with Intelligence Assist.
 *
 * Request body:
 * {
 *   developmentId: string,
 *   digestId: string,
 *   promptKey: string,
 *   query: string,
 *   tier: "instant" | "deep",
 *   conversationHistory?: Array<{ role: "user" | "assistant", content: string }>
 * }
 *
 * Response:
 * {
 *   success: true,
 *   data: {
 *     analysis: string,
 *     implications?: string[],
 *     bottomLine: string,
 *     webSources?: Array<{ url, title, publisher? }>,
 *     followUps?: Array<{ question, contextAnswerable }>,
 *     creditsUsed: number,
 *     creditsRemaining: number
 *   }
 * }
 *
 * Error responses:
 * - 401: Not authenticated
 * - 400: Invalid request body or development not found
 * - 403: Insufficient credits
 * - 500: OpenAI API error
 */
export async function POST(
  request: NextRequest,
  routeContext: RouteContext
) {
  try {
    const supabase = await createServerClient();
    const { id: developmentId } = await routeContext.params;

    // 1. Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Please log in to use Intelligence Assist." },
        { status: 401 }
      );
    }

    // 2. Check rate limit (protects against runaway OpenAI costs)
    const actor = await getActor();
    const rateLimitStatus = await rateLimit.checkRateLimit(
      actor,
      "ai_assist",
      AI_ASSIST_RATE_LIMITS
    );

    if (rateLimitStatus.exceeded) {
      return NextResponse.json(
        {
          success: false,
          error: `Rate limit exceeded. You've used ${rateLimitStatus.used}/${rateLimitStatus.limit} AI queries today. Limit resets tomorrow.`,
          code: "RATE_LIMITED",
          used: rateLimitStatus.used,
          limit: rateLimitStatus.limit,
          remaining: rateLimitStatus.remaining,
        },
        { status: 429 }
      );
    }

    // 3. Parse and validate request body
    const body = await request.json();
    const parseResult = IntelligenceAssistRequestSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request body",
          details: parseResult.error.format(),
        },
        { status: 400 }
      );
    }

    const { digestId, promptKey, query, tier, conversationHistory } = parseResult.data;

    // Verify developmentId matches
    if (developmentId !== parseResult.data.developmentId) {
      return NextResponse.json(
        {
          success: false,
          error: "Development ID mismatch between URL and request body",
        },
        { status: 400 }
      );
    }

    // 3. Load digest and find development
    const digest = await findDigestById(digestId);

    if (!digest) {
      return NextResponse.json(
        {
          success: false,
          error: "Digest not found",
        },
        { status: 404 }
      );
    }

    // Extract development from digest content (JSONB)
    const digestContent = digest.content as {
      developments?: Array<{
        id: string;
        title: string;
        fullSummary?: string[];
        whyItMatters?: string[];
        significance?: string;
        actionHint?: string;
        importance?: "high" | "medium" | "low";
        sources?: Array<{
          url?: string;
          title?: string;
          publisher?: string;
        }>;
      }>;
    };

    const development = digestContent.developments?.find(
      (dev) => dev.id === developmentId
    );

    if (!development) {
      return NextResponse.json(
        {
          success: false,
          error: `Development ${developmentId} not found in digest ${digestId}`,
        },
        { status: 404 }
      );
    }

    // 4. Load tracker context (for prompt)
    const { data: tracker, error: trackerError } = await supabase
      .from("trackers")
      .select("description")
      .eq("id", digest.tracker_id)
      .single();

    if (trackerError || !tracker) {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to load tracker context",
        },
        { status: 500 }
      );
    }

    // 5. Load user profile (for personalization)
    // Note: These columns may not exist yet in the database schema
    // This is a future enhancement - safe to fail gracefully
    let userProfile: { industry?: string; role?: string; companySize?: string } | undefined;

    try {
      const { data: profile } = (await supabase
        .from("profiles")
        .select("industry, role, company_size")
        .eq("user_id", user.id)
        .single()) as {
        data: {
          industry?: string | null;
          role?: string | null;
          company_size?: string | null;
        } | null;
        error: unknown;
      };

      userProfile = profile
        ? {
            industry: profile.industry ?? undefined,
            role: profile.role ?? undefined,
            companySize: profile.company_size ?? undefined,
          }
        : undefined;
    } catch (error) {
      // Profile columns may not exist yet - continue without personalization
      console.warn("Could not load user profile for personalization:", error);
      userProfile = undefined;
    }

    // 6. Reserve credits (1 for instant, 10 for deep)
    const creditAction = tier === "instant" ? "ask" : "ask_live_web";
    const reservationResult = await reserveCredits(
      supabase,
      user.id,
      creditAction,
      developmentId,
      {
        digest_id: digestId,
        prompt_key: promptKey,
        tier,
      }
    );

    if (!reservationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: reservationResult.error ?? "Insufficient credits",
          code: "INSUFFICIENT_CREDITS",
          creditsAvailable: reservationResult.credits_available,
        },
        { status: 403 }
      );
    }

    const reservationId = reservationResult.reservation_id!;

    try {
      // 7. Build prompt
      const prompt = buildIntelligenceAssistPrompt({
        development,
        trackerDescription: tracker.description || "Intelligence tracker",
        query,
        tier,
        userProfile,
        conversationHistory,
      });

      // 8. Call OpenAI (tier-specific)
      let analysis: string;
      let implications: string[] | undefined;
      let bottomLine: string;
      let webSources: WebSource[] | undefined;
      let followUps: FollowUp[] | undefined;

      if (tier === "instant") {
        // Instant: gpt-4o-mini, context-only, max 1000 tokens
        const completion = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.3,
          max_tokens: 1000,
        });

        const response = completion.choices[0]?.message?.content ?? "";
        const parsed = parseIntelligenceResponse(response, tier);

        analysis = parsed.analysis;
        implications = parsed.implications;
        bottomLine = parsed.bottomLine;
        followUps = parsed.followUps;
      } else {
        // Deep: gpt-4o with web_search, max 2000 tokens
        const completion = await openai.chat.completions.create({
          model: AI_MODEL,
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.3,
          max_tokens: 2000,
          // @ts-expect-error - web_search tool is available in OpenAI Responses API
          tools: [{ type: "web_search" }],
        });

        const response = completion.choices[0]?.message?.content ?? "";
        const parsed = parseIntelligenceResponse(response, tier);

        analysis = parsed.analysis;
        implications = parsed.implications;
        bottomLine = parsed.bottomLine;
        webSources = parsed.webSources;
        followUps = parsed.followUps;
      }

      // 9. Confirm reservation (success)
      const confirmResult = await confirmReservation(supabase, reservationId, {
        development_id: developmentId,
        prompt_key: promptKey,
      });

      if (!confirmResult.success) {
        console.error("Failed to confirm credit reservation:", confirmResult.error);
        // Non-fatal: continue with response
      }

      // 10. Record rate limit attempt (successful query)
      // Pass tier from earlier checkRateLimit to avoid redundant DB query
      rateLimit.recordAttempt(actor, "ai_assist", rateLimitStatus.tier);

      // 11. Return structured response
      const responseData: IntelligenceAssistResponse = {
        analysis,
        implications,
        bottomLine,
        webSources,
        followUps,
        creditsUsed: reservationResult.credits_reserved,
        creditsRemaining: confirmResult.success
          ? confirmResult.new_balance
          : reservationResult.credits_available,
      };

      return NextResponse.json({
        success: true,
        data: responseData,
      });
    } catch (error) {
      // Release reservation on failure
      await releaseReservation(
        supabase,
        reservationId,
        error instanceof Error ? error.message : "Unknown error during OpenAI call"
      );

      console.error("Error calling OpenAI:", error);

      return NextResponse.json(
        {
          success: false,
          error: "Failed to generate analysis. Please try again.",
          details: error instanceof Error ? error.message : "Unknown error",
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error in POST /api/development/[id]/analyze:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}

/**
 * Parses the AI response into structured sections
 * Handles both instant and deep tier responses
 */
function parseIntelligenceResponse(
  response: string,
  tier: "instant" | "deep"
): {
  analysis: string;
  implications?: string[];
  bottomLine: string;
  webSources?: WebSource[];
  followUps?: FollowUp[];
} {
  // Extract sections using regex patterns (case-insensitive, flexible whitespace)
  const analysisMatch = response.match(/###?\s*ANALYSIS\s*[\r\n]+([\s\S]*?)(?=###?\s*(?:IMPLICATIONS|BOTTOM LINE|WEB SOURCES)|$)/i);
  const implicationsMatch = response.match(/###?\s*IMPLICATIONS.*?[\r\n]+([\s\S]*?)(?=###?\s*(?:BOTTOM LINE|WEB SOURCES)|$)/i);
  const bottomLineMatch = response.match(/###?\s*BOTTOM LINE\s*[\r\n]+([\s\S]*?)(?=###?\s*WEB SOURCES|$)/i);
  const webSourcesMatch = tier === "deep"
    ? response.match(/###?\s*WEB SOURCES\s*[\r\n]+([\s\S]*?)$/)
    : null;

  // Parse ANALYSIS section
  const analysis = analysisMatch
    ? analysisMatch[1].trim()
    : response.split("\n\n")[0] || "No analysis available";

  // Parse IMPLICATIONS section (bullet points)
  const implications = implicationsMatch
    ? implicationsMatch[1]
        .split("\n")
        .map((line) => line.replace(/^-\s*/, "").trim())
        .filter((line) => line.length > 0)
    : undefined;

  // Parse BOTTOM LINE section
  const bottomLine = bottomLineMatch
    ? bottomLineMatch[1].trim()
    : "See analysis above";

  // Parse WEB SOURCES section (deep tier only)
  const webSources = webSourcesMatch
    ? parseWebSources(webSourcesMatch[1])
    : undefined;

  // TODO: Parse follow-up suggestions (requires structured output from AI)
  // For now, return undefined - can be enhanced later
  const followUps = undefined;

  return {
    analysis,
    implications,
    bottomLine,
    webSources,
    followUps,
  };
}

/**
 * Parses web sources from text format
 * Expected format: [Publisher] Title (URL)
 */
function parseWebSources(text: string): WebSource[] {
  const sources: WebSource[] = [];
  const lines = text.split("\n").filter((line) => line.trim().length > 0);

  for (const line of lines) {
    // Match format: [Publisher] Title (URL)
    const match = line.match(/\[([^\]]+)\]\s*([^(]+)\(([^)]+)\)/);
    if (match) {
      sources.push({
        publisher: match[1].trim(),
        title: match[2].trim(),
        url: match[3].trim(),
      });
    } else {
      // Fallback: try to extract URL at least
      const urlMatch = line.match(/(https?:\/\/[^\s)]+)/);
      if (urlMatch) {
        sources.push({
          title: line.replace(urlMatch[1], "").trim() || "Web Source",
          url: urlMatch[1],
        });
      }
    }
  }

  return sources;
}
