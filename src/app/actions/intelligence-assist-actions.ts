"use server";

/**
 * Server Actions for Intelligence Assist
 *
 * Replaces HTTP endpoint /api/development/[id]/analyze with type-safe server actions.
 * Cannot be called externally - only from server components or client components.
 * More secure than public API endpoints - prevents bots/hackers from hitting OpenAI directly.
 */

import { openai } from "@/lib/ai/client";
import { buildIntelligenceAssistPrompt } from "@/lib/ai/prompts/intelligence-assist";
import {
  IntelligenceAssistRequestSchema,
  type IntelligenceAssistResponse,
  type FollowUp,
  type WebSource,
} from "@/contracts/intelligence-assist";
import { AI_MODEL } from "@/lib/ai/config";
import { findById as findDigestById } from "@/lib/db/repositories/digest-repository";
import {
  reserveCredits,
  confirmReservation,
  releaseReservation,
} from "@/lib/db/repositories/credit-repository";
import { getActor } from "@/lib/auth/get-user";
import { createServerClient } from "@/lib/supabase/server";
import * as rateLimit from "@/lib/rate-limit";
import { AI_ASSIST_RATE_LIMITS } from "@/lib/rate-limit";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import { setSentryRequestContext } from "@/lib/monitoring/sentry";

/**
 * Result type for intelligence assist action
 */
export type IntelligenceAssistResult =
  | {
      success: true;
      data: IntelligenceAssistResponse;
      requestId: string;
    }
  | {
      success: false;
      error: string;
      code:
        | "UNAUTHORIZED"
        | "RATE_LIMITED"
        | "BAD_REQUEST"
        | "NOT_FOUND"
        | "FORBIDDEN"
        | "INSUFFICIENT_CREDITS"
        | "INTERNAL_ERROR"
        | "UPSTREAM_ERROR";
      requestId: string;
      used?: number;
      limit?: number;
      remaining?: number;
      creditsAvailable?: number;
    };

/**
 * Helper to parse Intelligence Assist response from OpenAI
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
  // Parse structured response (ANALYSIS → IMPLICATIONS → BOTTOM LINE → WEB SOURCES → FOLLOW-UPS)
  const sections = {
    analysis: "",
    implications: [] as string[],
    bottomLine: "",
    webSources: [] as WebSource[],
    followUps: [] as FollowUp[],
  };

  // Extract ANALYSIS section
  const analysisMatch = response.match(/ANALYSIS[:\n]+([\s\S]*?)(?=IMPLICATIONS|BOTTOM LINE|WEB SOURCES|FOLLOW-?UPS?|$)/i);
  if (analysisMatch) {
    sections.analysis = analysisMatch[1].trim();
  }

  // Extract IMPLICATIONS section
  const implicationsMatch = response.match(/IMPLICATIONS[:\n]+([\s\S]*?)(?=BOTTOM LINE|WEB SOURCES|FOLLOW-?UPS?|$)/i);
  if (implicationsMatch) {
    const implText = implicationsMatch[1].trim();
    sections.implications = implText
      .split(/\n/)
      .map((line) => line.replace(/^[-•*]\s*/, "").trim())
      .filter((line) => line.length > 0);
  }

  // Extract BOTTOM LINE section
  const bottomLineMatch = response.match(/BOTTOM LINE[:\n]+([\s\S]*?)(?=WEB SOURCES|FOLLOW-?UPS?|$)/i);
  if (bottomLineMatch) {
    sections.bottomLine = bottomLineMatch[1].trim();
  }

  // Extract WEB SOURCES section (deep tier only)
  if (tier === "deep") {
    const webSourcesMatch = response.match(/WEB SOURCES[:\n]+([\s\S]*?)(?=FOLLOW-?UPS?|$)/i);
    if (webSourcesMatch) {
      const sourcesText = webSourcesMatch[1].trim();
      // Parse format: "- [Title](url) - Publisher"
      const sourceLines = sourcesText.split(/\n/).filter((line) => line.trim());
      sections.webSources = sourceLines
        .map((line) => {
          const match = line.match(/\[([^\]]+)\]\(([^)]+)\)(?:\s*-\s*(.+))?/);
          if (match) {
            const source: WebSource = {
              url: match[2],
              title: match[1],
              publisher: match[3]?.trim(),
            };
            return source;
          }
          return null;
        })
        .filter((s): s is WebSource => s !== null);
    }
  }

  // Extract FOLLOW-UPS section
  const followUpsMatch = response.match(/FOLLOW-?UPS?[:\n]+([\s\S]*?)$/i);
  if (followUpsMatch) {
    const followUpsText = followUpsMatch[1].trim();
    const followUpLines = followUpsText.split(/\n/).filter((line) => line.trim());
    sections.followUps = followUpLines.map((line) => {
      const cleanLine = line.replace(/^[-•*]\s*/, "").trim();
      // Check if marked as context-answerable
      const isContextAnswerable = cleanLine.includes("[Context]") || cleanLine.includes("(Context)");
      const question = cleanLine.replace(/\[Context\]|\(Context\)/gi, "").trim();
      return {
        question,
        contextAnswerable: isContextAnswerable,
      };
    });
  }

  // Fallback: if no structured sections found, use entire response as analysis
  if (!sections.analysis && !sections.bottomLine) {
    sections.analysis = response;
    sections.bottomLine = "See analysis above for details.";
  }

  return sections;
}

/**
 * Generate intelligent response for a development (Server Action)
 *
 * @param params - Request parameters
 * @returns Result with AI analysis or error
 */
export async function generateIntelligentResponse(params: {
  developmentId: string;
  digestId: string;
  promptKey: string;
  query: string;
  tier: "instant" | "deep";
  conversationHistory?: Array<{ role: "user" | "assistant"; content: string }>;
}): Promise<IntelligenceAssistResult> {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "SERVER_ACTION",
    path: "generateIntelligentResponse",
  });

  setSentryRequestContext({
    requestId,
    path: "generateIntelligentResponse",
    method: "SERVER_ACTION",
  });

  log.info({}, "action_invoked");

  try {
    // 1. Validate request
    const parseResult = IntelligenceAssistRequestSchema.safeParse(params);

    if (!parseResult.success) {
      log.error(parseResult.error, {}, "invalid_request");
      return {
        success: false,
        error: "Invalid request parameters",
        code: "BAD_REQUEST",
        requestId,
      };
    }

    const { developmentId, digestId, promptKey, query, tier, conversationHistory } = parseResult.data;

    const supabase = await createServerClient();
    const actor = await getActor();

    // 2. Check authentication
    if (actor.actorType === "anon") {
      log.warn({}, "unauthorized_attempt");
      return {
        success: false,
        error: "Unauthorized. Please log in to use Intelligence Assist.",
        code: "UNAUTHORIZED",
        requestId,
      };
    }

    const userId = actor.userId;

    setSentryRequestContext({
      requestId,
      path: "generateIntelligentResponse",
      method: "SERVER_ACTION",
      userId,
    });

    // 3. Check rate limit (protects against runaway OpenAI costs)
    const rateLimitStatus = await rateLimit.checkRateLimit(
      actor,
      "ai_assist",
      AI_ASSIST_RATE_LIMITS
    );

    if (rateLimitStatus.exceeded) {
      log.warn(
        {
          used: rateLimitStatus.used,
          limit: rateLimitStatus.limit,
        },
        "rate_limit_exceeded"
      );

      return {
        success: false,
        error: `Rate limit exceeded. You've used ${rateLimitStatus.used}/${rateLimitStatus.limit} AI queries today. Limit resets tomorrow.`,
        code: "RATE_LIMITED",
        used: rateLimitStatus.used,
        limit: rateLimitStatus.limit,
        remaining: rateLimitStatus.remaining,
        requestId,
      };
    }

    // 4. Load digest and find development
    const digest = await findDigestById(digestId);

    if (!digest) {
      log.warn({ digestId }, "digest_not_found");
      return {
        success: false,
        error: "Digest not found",
        code: "NOT_FOUND",
        requestId,
      };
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
      log.warn({ developmentId, digestId }, "development_not_found");
      return {
        success: false,
        error: `Development ${developmentId} not found in digest ${digestId}`,
        code: "NOT_FOUND",
        requestId,
      };
    }

    // 5. Load tracker context
    const { data: tracker, error: trackerError } = await supabase
      .from("trackers")
      .select("description")
      .eq("id", digest.tracker_id)
      .single();

    if (trackerError || !tracker) {
      log.error(trackerError, { trackerId: digest.tracker_id }, "tracker_not_found");
      return {
        success: false,
        error: "Failed to load tracker context",
        code: "INTERNAL_ERROR",
        requestId,
      };
    }

    // 6. Load user profile (for personalization)
    let userProfile: { industry?: string; role?: string; companySize?: string } | undefined;

    try {
      const { data: profile } = (await supabase
        .from("profiles")
        .select("user_context")
        .eq("user_id", userId)
        .single()) as {
        data: {
          user_context?: {
            industry?: string;
            role?: string;
            companySize?: string;
          } | null;
        } | null;
        error: unknown;
      };

      userProfile = profile?.user_context ?? undefined;
    } catch (error) {
      log.warn({ error }, "profile_load_failed");
      userProfile = undefined;
    }

    // 7. Reserve credits (1 for instant, 10 for deep)
    const creditAction = tier === "instant" ? "ask" : "ask_live_web";
    const reservationResult = await reserveCredits(
      supabase,
      userId,
      creditAction,
      developmentId,
      {
        digest_id: digestId,
        prompt_key: promptKey,
        tier,
      }
    );

    if (!reservationResult.success) {
      log.warn(
        {
          creditsAvailable: reservationResult.credits_available,
          tier,
        },
        "insufficient_credits"
      );

      return {
        success: false,
        error: reservationResult.error ?? "Insufficient credits",
        code: "INSUFFICIENT_CREDITS",
        creditsAvailable: reservationResult.credits_available,
        requestId,
      };
    }

    const reservationId = reservationResult.reservation_id!;

    try {
      // 8. Build prompt
      const prompt = buildIntelligenceAssistPrompt({
        development,
        trackerDescription: tracker.description || "Intelligence tracker",
        query,
        tier,
        userProfile,
        conversationHistory,
      });

      // 9. Call OpenAI (tier-specific)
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

      // 10. Confirm reservation (success)
      const confirmResult = await confirmReservation(supabase, reservationId, {
        development_id: developmentId,
        prompt_key: promptKey,
      });

      if (!confirmResult.success) {
        log.error(confirmResult.error, {}, "reservation_confirm_failed");
        // Non-fatal: continue with response
      }

      // 11. Record rate limit attempt (successful query)
      // Pass tier from earlier checkRateLimit to avoid redundant DB query
      rateLimit.recordAttempt(actor, "ai_assist", rateLimitStatus.tier);

      // 12. Return structured response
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

      log.info(
        {
          tier,
          creditsUsed: reservationResult.credits_reserved,
          creditsRemaining: responseData.creditsRemaining,
        },
        "action_succeeded"
      );

      return {
        success: true,
        data: responseData,
        requestId,
      };
    } catch (error) {
      // Release reservation on failure
      await releaseReservation(
        supabase,
        reservationId,
        error instanceof Error ? error.message : "Unknown error during OpenAI call"
      );

      log.error(error, {}, "openai_call_failed");

      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to generate AI response",
        code: "UPSTREAM_ERROR",
        requestId,
      };
    }
  } catch (error) {
    log.error(error, {}, "action_failed");

    return {
      success: false,
      error: error instanceof Error ? error.message : "Internal server error",
      code: "INTERNAL_ERROR",
      requestId,
    };
  }
}
