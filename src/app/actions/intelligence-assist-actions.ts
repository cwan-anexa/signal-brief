"use server";

/**
 * Server Actions for Intelligence Assist
 *
 * Replaces HTTP endpoint /api/development/[id]/analyze with type-safe server actions.
 * Cannot be called externally - only from server components or client components.
 * More secure than public API endpoints - prevents bots/hackers from hitting OpenAI directly.
 */

import { createAIGateway } from "@/lib/ai/gateway";
import { validateContent } from "@/lib/services/content-validation-service";
import {
  IntelligenceAssistRequestSchema,
  type IntelligenceAssistResponse,
} from "@/contracts/intelligence-assist";
import { findById as findBriefById } from "@/lib/db/repositories/brief-repository";
import {
  deductCredits,
  refundCredits,
} from "@/lib/db/repositories/credit-repository";
import { getActor } from "@/lib/auth/get-user";
import { createServerClient } from "@/lib/supabase/server";
import * as rateLimit from "@/lib/rate-limit";
import { AI_ASSIST_RATE_LIMITS } from "@/lib/rate-limit";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import { setSentryRequestContext } from "@/lib/monitoring/sentry";
import { CREDIT_COSTS } from "@/lib/tier/limits";
import { AI_PIPELINE_VERSION } from "@/lib/ai/config";
import { QAResponseStage } from "@/lib/ai/pipelines/brief/v2/stages/qa-response";
import { findRunByBriefAndDate } from "@/lib/db/repositories/pipeline-repository";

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
        | "UPSTREAM_ERROR"
        | "CONTENT_POLICY_VIOLATION";
      requestId: string;
      used?: number;
      limit?: number;
      remaining?: number;
      creditsAvailable?: number;
    };

/**
 * Generate intelligent response for a development (Server Action)
 *
 * @param params - Request parameters
 * @returns Result with AI analysis or error
 */
export async function generateIntelligentResponse(params: {
  developmentId: string;
  briefId: string;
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
    // 1. Validate request — map briefId to digestId for backward-compat schema
    const parseResult = IntelligenceAssistRequestSchema.safeParse({
      ...params,
      digestId: params.briefId,
    });

    if (!parseResult.success) {
      log.error(parseResult.error, {}, "invalid_request");
      return {
        success: false,
        error: "Invalid request parameters",
        code: "BAD_REQUEST",
        requestId,
      };
    }

    const {
      developmentId,
      digestId: briefId,
      promptKey,
      query,
      tier,
      conversationHistory,
    } = parseResult.data;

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
      AI_ASSIST_RATE_LIMITS,
    );

    if (rateLimitStatus.exceeded) {
      log.warn(
        {
          used: rateLimitStatus.used,
          limit: rateLimitStatus.limit,
        },
        "rate_limit_exceeded",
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

    // Content policy validation on query
    const contentValidation = validateContent({ query });

    if (!contentValidation.valid) {
      return {
        success: false,
        error:
          "Your query may contain content that doesn't align with our usage guidelines. Please rephrase and try again.",
        code: "CONTENT_POLICY_VIOLATION" as const,
        requestId,
      };
    }

    // 4. Load digest and find development
    const digest = await findBriefById(briefId);

    if (!digest) {
      log.warn({ briefId }, "digest_not_found");
      return {
        success: false,
        error: "Digest not found",
        code: "NOT_FOUND",
        requestId,
      };
    }

    // Extract development from digest content (JSONB)
    const digestContent = digest.content as {
      signals?: Array<{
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

    const development = digestContent.signals?.find(
      (dev) => dev.id === developmentId,
    );

    if (!development) {
      log.warn({ developmentId, briefId }, "development_not_found");
      return {
        success: false,
        error: `Development ${developmentId} not found in digest ${briefId}`,
        code: "NOT_FOUND",
        requestId,
      };
    }

    // 5. Load tracker context
    const { data: tracker, error: trackerError } = await supabase
      .from("briefs")
      .select("description")
      .eq("id", digest.brief_id)
      .single();

    if (trackerError || !tracker) {
      log.error(
        trackerError,
        { trackerId: digest.brief_id },
        "tracker_not_found",
      );
      return {
        success: false,
        error: "Failed to load tracker context",
        code: "INTERNAL_ERROR",
        requestId,
      };
    }

    // 6. Load user profile (for personalization)
    let userProfile:
      | { industry?: string; role?: string; companySize?: string }
      | undefined;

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

    // 7. Deduct credits + call AI in same try block so refund always fires on failure
    const creditAction = tier === "instant" ? "ask" : "ask_live_web";
    let deductTransactionId: string | undefined;

    try {
      const deductResult = await deductCredits(
        supabase,
        userId,
        creditAction,
        developmentId,
        {
          digest_id: briefId,
          prompt_key: promptKey,
          tier,
        },
      );

      if (!deductResult.success) {
        log.warn(
          {
            error: deductResult.error,
            tier,
          },
          "insufficient_credits",
        );

        return {
          success: false,
          error: deductResult.error ?? "Insufficient credits",
          code: "INSUFFICIENT_CREDITS",
          creditsAvailable: deductResult.new_balance,
          requestId,
        };
      }

      deductTransactionId = deductResult.transaction_id ?? undefined;

      // 8. V2 path: fact-retrieval Q&A if a completed pipeline run exists
      if (AI_PIPELINE_VERSION === "v2") {
        const runDate = new Date().toISOString().slice(0, 10);
        const run = await findRunByBriefAndDate(digest.brief_id, runDate);
        if (run && run.status !== "error") {
          const qaStage = new QAResponseStage();
          const qaResult = await qaStage.execute({
            question: query,
            runId: run.id,
            scopeType: developmentId ? "development" : "digest",
            scopeId: developmentId,
            userProfile,
            conversationHistory,
          });

          const responseData: IntelligenceAssistResponse = {
            analysis: qaResult.analysis,
            implications: qaResult.implications,
            bottomLine: qaResult.bottomLine,
            webSources: undefined,
            followUps: qaResult.followUps,
            creditsUsed: CREDIT_COSTS[creditAction],
            creditsRemaining: deductResult.new_balance,
          };

          log.info(
            {
              tier,
              v2: true,
              runId: run.id,
              creditsUsed: CREDIT_COSTS[creditAction],
              creditsRemaining: deductResult.new_balance,
            },
            "action_succeeded",
          );

          return {
            success: true,
            data: responseData,
            requestId,
          };
        }
      }

      // 9. Fall through to V1 analysis pipeline
      const ai = createAIGateway();
      const analysisResult = await ai.generateAnalysis({
        development: {
          id: development.id,
          title: development.title,
          fullSummary: development.fullSummary,
          whyItMatters: development.whyItMatters,
          significance: development.significance,
          actionHint: development.actionHint,
          importance: development.importance,
          sources: development.sources?.map((s) => ({
            name: s.title ?? s.publisher ?? "Source",
            url: s.url,
          })),
        },
        trackerDescription: tracker.description || "Intelligence tracker",
        query,
        tier,
        userProfile,
        conversationHistory,
      });

      // 10. Return structured response
      const responseData: IntelligenceAssistResponse = {
        analysis: analysisResult.analysis,
        implications: analysisResult.implications,
        bottomLine: analysisResult.bottomLine,
        webSources: analysisResult.webSources,
        followUps: analysisResult.followUps,
        creditsUsed: CREDIT_COSTS[creditAction],
        creditsRemaining: deductResult.new_balance,
      };

      log.info(
        {
          tier,
          creditsUsed: CREDIT_COSTS[creditAction],
          creditsRemaining: deductResult.new_balance,
        },
        "action_succeeded",
      );

      return {
        success: true,
        data: responseData,
        requestId,
      };
    } catch (error) {
      // Refund credits on failure (only if deduction succeeded)
      if (deductTransactionId) {
        const refundResult = await refundCredits(
          supabase,
          userId,
          CREDIT_COSTS[creditAction],
          creditAction,
          developmentId,
          error instanceof Error
            ? error.message
            : "Unknown error during AI call",
          deductTransactionId,
        );

        if (!refundResult.success) {
          log.error(
            new Error(refundResult.error || "Refund failed"),
            {
              transaction_id: deductTransactionId,
              credits_lost: CREDIT_COSTS[creditAction],
            },
            "credit_refund_failed",
          );
        }
      }

      log.error(error, {}, "ai_call_failed");

      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate AI response",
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
