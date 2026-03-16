/**
 * GET /api/credits/balance
 *
 * Returns user's current credit balance, monthly allowance, and reset date.
 *
 * Response:
 * {
 *   remaining: number,
 *   monthly_allowance: number,
 *   reset_date: string | null
 * }
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { getCreditBalance } from "@/lib/db/repositories/credit-repository";
import { generateRequestId } from "@/lib/api-response";
import { createLogger } from "@/lib/logging/logger";
import {
  setSentryRequestContext,
  captureException,
} from "@/lib/monitoring/sentry";

export async function GET(request: NextRequest) {
  const requestId = generateRequestId();
  const log = createLogger({
    requestId,
    method: request.method,
    path: request.nextUrl.pathname,
  });
  setSentryRequestContext({
    requestId,
    path: request.nextUrl.pathname,
    method: request.method,
  });

  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    setSentryRequestContext({
      requestId,
      path: request.nextUrl.pathname,
      method: request.method,
      userId,
    });

    const supabase = await createServerClient();

    // Fetch credit balance
    const balance = await getCreditBalance(supabase, userId);

    if (!balance) {
      return NextResponse.json(
        { error: "Failed to fetch credit balance" },
        { status: 500 },
      );
    }

    return NextResponse.json(balance);
  } catch (error) {
    log.error(error, {}, "credits_balance_fetch_failed");
    captureException(error, { context: "credits-balance" });
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
