/**
 * GET /api/credits/transactions
 *
 * Returns user's credit transaction history with pagination.
 *
 * Query params:
 * - limit: number of transactions per page (default: 20, max: 100)
 * - offset: pagination offset (default: 0)
 * - action_type: filter by action type (optional)
 *
 * Response:
 * {
 *   transactions: CreditTransaction[],
 *   total: number,
 *   limit: number,
 *   offset: number
 * }
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerClient } from "@/lib/supabase/server";
import { getTransactionHistory } from "@/lib/db/repositories/credit-repository";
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

    // Parse query params
    const { searchParams } = request.nextUrl;
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);
    const offset = parseInt(searchParams.get("offset") || "0");
    const action_type = searchParams.get("action_type") || undefined;

    // Fetch transaction history
    const { transactions, total } = await getTransactionHistory(
      supabase,
      userId,
      { limit, offset, action_type },
    );

    return NextResponse.json({
      transactions,
      total,
      limit,
      offset,
    });
  } catch (error) {
    log.error(error, {}, "credits_transactions_fetch_failed");
    captureException(error, { context: "credits-transactions" });
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
