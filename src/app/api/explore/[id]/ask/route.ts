/**
 * Ask Question About Curated Tracker API
 *
 * POST /api/explore/[id]/ask
 * - Requires authentication
 * - Ask question about curated tracker's cached evidence
 * - Costs 1 credit
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getCuratedTrackerWithDigest } from "@/lib/db/repositories/curated-tracker-repository";
import { deductCredits } from "@/lib/db/repositories/credit-repository";
import { openai } from "@/lib/ai/client";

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
export async function POST(
  request: NextRequest,
  routeContext: RouteContext
) {
  try {
    const supabase = await createServerClient();
    const { id } = await routeContext.params;

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { question } = body;

    // Validate question
    if (!question || typeof question !== "string" || question.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid question. Question must be a non-empty string.",
        },
        { status: 400 }
      );
    }

    // Get tracker with latest digest
    const result = await getCuratedTrackerWithDigest(supabase, id);

    if (!result) {
      return NextResponse.json(
        {
          success: false,
          error: "Curated tracker not found",
        },
        { status: 404 }
      );
    }

    if (!result.latestDigest) {
      return NextResponse.json(
        {
          success: false,
          error: "No digest available for this tracker. Try again later.",
        },
        { status: 404 }
      );
    }

    // Deduct credits (1 credit for ask)
    const deductResult = await deductCredits(
      supabase,
      user.id,
      "ask",
      result.latestDigest.id
    );

    if (!deductResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: deductResult.error ?? "Insufficient credits",
          code: "INSUFFICIENT_CREDITS",
        },
        { status: 403 }
      );
    }

    // Extract evidence/sources from digest
    const digestContent = result.latestDigest.content as {
      developments?: Array<{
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
    const developments = digestContent.developments ?? [];
    const developmentSummaries = developments
      .map((dev, idx) => {
        const title = dev.title ?? "Development";
        const summary = dev.summary?.join(" ") ?? "";
        const whyItMatters = dev.whyItMatters?.join(" ") ?? "";
        return `${idx + 1}. ${title}\n${summary}\n${whyItMatters}`;
      })
      .join("\n\n");

    const sources = digestSources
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

    const answer = completion.choices[0]?.message?.content ?? "Unable to generate answer";

    return NextResponse.json({
      success: true,
      data: {
        answer,
        creditsRemaining: deductResult.new_balance,
      },
    });
  } catch (error) {
    console.error("Error in POST /api/explore/[id]/ask:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
