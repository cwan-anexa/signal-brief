/**
 * POST /api/briefs/[id]/regenerate-title
 *
 * Regenerates AI title from current watch settings without saving.
 * Returns { success: true, title: string }
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { findById } from "@/lib/db/repositories/brief-config-repository";
import { generateWatchTitle } from "@/lib/ai/generate-title";
import { getActor } from "@/lib/auth/get-user";
import {
  checkRateLimit,
  DIGEST_GENERATION_RATE_LIMITS,
} from "@/lib/rate-limit";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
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
    log.info({}, "regenerate_title_request");

    const supabase = await createServerClient();
    const { id } = await context.params;
    const brief = await findById(supabase, id);

    if (!brief) {
      return NextResponse.json(
        { success: false, error: "Brief not found" },
        { status: 404 },
      );
    }

    if (brief.owner_user_id !== userId) {
      return NextResponse.json(
        { success: false, error: "Forbidden" },
        { status: 403 },
      );
    }

    // Rate limit check
    const actor = await getActor();
    const rateLimitStatus = await checkRateLimit(
      actor,
      "title_generation",
      DIGEST_GENERATION_RATE_LIMITS,
    );
    if (rateLimitStatus.exceeded) {
      return NextResponse.json(
        { success: false, error: "Rate limit exceeded. Try again later." },
        { status: 429 },
      );
    }

    // Extract settings for title generation
    const settings = brief.settings as Record<string, unknown>;
    const watchFor = String(settings?.watchFor ?? brief.title ?? "");
    const industry = settings?.industry ? String(settings.industry) : null;
    const geographicFocus = settings?.geographicFocus
      ? String(settings.geographicFocus)
      : null;

    const title = await generateWatchTitle({
      watchFor,
      industry,
      geographicFocus,
    });

    return NextResponse.json({
      success: true,
      title,
    });
  } catch (error) {
    log.error(error, {}, "regenerate_title_failed");
    captureException(error, {
      context: "POST /api/briefs/[id]/regenerate-title",
    });
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}
