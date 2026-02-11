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

import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getTransactionHistory } from "@/lib/db/repositories/credit-repository";

export async function GET(request: Request) {
  try {
    const supabase = await createServerClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse query params
    const { searchParams } = new URL(request.url);
    const limit = Math.min(
      parseInt(searchParams.get("limit") || "20"),
      100
    );
    const offset = parseInt(searchParams.get("offset") || "0");
    const action_type = searchParams.get("action_type") || undefined;

    // Fetch transaction history
    const { transactions, total } = await getTransactionHistory(
      supabase,
      user.id,
      { limit, offset, action_type }
    );

    return NextResponse.json({
      transactions,
      total,
      limit,
      offset,
    });
  } catch (error) {
    console.error("Error in GET /api/credits/transactions:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
