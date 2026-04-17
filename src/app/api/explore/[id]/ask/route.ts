/**
 * Ask Question About Curated Tracker API
 *
 * POST /api/explore/[id]/ask
 * - Requires authentication
 * - Ask question about curated tracker's cached evidence
 * - Costs 1 credit
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { getCuratedBriefConfigWithDelivery } from "@/lib/db/repositories/curated-brief-config-repository";
import { deductCredits } from "@/lib/db/repositories/credit-repository";
import { openai } from "@/lib/ai/client";
import { checkBurstLimit } from "@/lib/rate-limit";
import { getActor } from "@/lib/auth/get-user";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

/**
 * POST /api/explore/[id]/ask
 *
 * Ask question about curated tracker's cached evidence.
 * Costs 1 credit.
 *
 * Request body:
 * {
 *   question: string
 * }
 *
 * Response:
 * {
 *   success: true,
 *   data: {
 *     answer: string,
 *     creditsRemaining: number
 *   }
 * }
 *
 * Error responses:
 * - 401: Not authenticated
 * - 403: Insufficient credits
 * - 404: Tracker not found or no digest available
 * - 400: Invalid question
 */
export async function POST(request: NextRequest, routeContext: RouteContext) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: "POST",
    path: request.nextUrl.pathname,
  });
  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: "POST",
  });

  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 },
      );
    }

    setSentryRequestContext({
      requestId,
      path: request.nextUrl.pathname,
      method: "POST",
      userId,
    });
    log.info({}, "ask_question_request");

    // Burst rate limit check
    const actor = await getActor();
    const burstResult = await checkBurstLimit(actor, "ask");
    if (burstResult.exceeded) {
      return NextResponse.json(
        { success: false, error: "Rate limit exceeded. Try again later." },
        { status: 429 },
      );
    }

    const supabase = await createServerClient();
    const { id } = await routeContext.params;

    // Parse request body
    const body = await request.json();
    const { question } = body;

    // Validate question
    if (
      !question ||
      typeof question !== "string" ||
      question.trim().length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid question. Question must be a non-empty string.",
        },
        { status: 400 },
      );
    }

    // Get tracker with latest digest
    const result = await getCuratedBriefConfigWithDelivery(supabase, id);

    if (!result) {
      return NextResponse.json(
        {
          success: false,
          error: "Curated tracker not found",
        },
        { status: 404 },
      );
    }

    if (!result.latestDigest) {
      return NextResponse.json(
        {
          success: false,
          error: "No digest available for this tracker. Try again later.",
        },
        { status: 404 },
      );
    }

    // Deduct credits (1 credit for ask)
    const deductResult = await deductCredits(
      supabase,
      userId,
      "ask",
      result.latestDigest.id,
    );

    if (!deductResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: deductResult.error ?? "Insufficient credits",
          code: "INSUFFICIENT_CREDITS",
        },
        { status: 403 },
      );
    }

    // Extract evidence/sources from digest
    const digestContent = result.latestDigest.content as {
      signals?: Array<{
        title?: string;
        summary?: string[];
        whyItMatters?: string[];
        sources?: Array<{
          url?: string;
          title?: string;
          publisher?: string;
        }>;
      }>;
      summary?: string;
    };

    const digestSources = result.latestDigest.sources as Array<{
      url?: string;
      title?: string;
      content?: string;
    }> | null;

    // Build context from cached evidence
    const developments = digestContent.signals ?? [];
    const developmentSummaries = developments
      .map((dev, idx) => {
        const title = dev.title ?? "Development";
        const summary = dev.summary?.join(" ") ?? "";
        const whyItMatters = dev.whyItMatters?.join(" ") ?? "";
        return `${idx + 1}. ${title}\n${summary}\n${whyItMatters}`;
      })
      .join("\n\n");

    const sources =
      digestSources
        ?.map((source, idx) => {
          const title = source.title ?? "Source";
          const url = source.url ?? "";
          const content = source.content ?? "";
          return `Source ${idx + 1}: ${title} (${url})\n${content.slice(0, 500)}`;
        })
        .join("\n\n") ?? "";

    const context = `
Tracker: ${result.title}
Description: ${result.template_outcome ?? result.description ?? "No description"}

Latest Digest Summary:
${digestContent.summary ?? "No summary available"}

Key Developments:
${developmentSummaries}

Sources:
${sources.slice(0, 3000)} ${sources.length > 3000 ? "..." : ""}
`;

    // Call OpenAI with question + evidence
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a helpful assistant that answers questions about news digests. " +
            "Use the provided context to answer the user's question accurately and concisely. " +
            "If the context doesn't contain enough information to answer the question, say so. " +
            "Keep your answer brief and focused (2-4 sentences).",
        },
        {
          role: "user",
          content: `Context:\n${context}\n\nQuestion: ${question}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 300,
    });

    const answer =
      completion.choices[0]?.message?.content ?? "Unable to generate answer";

    return NextResponse.json({
      success: true,
      data: {
        answer,
        creditsRemaining: deductResult.new_balance,
      },
    });
  } catch (error) {
    log.error(error, {}, "ask_question_failed");
    captureException(error, { context: "POST /api/explore/[id]/ask" });
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
