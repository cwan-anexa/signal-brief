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

import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getCreditBalance } from "@/lib/db/repositories/credit-repository";

export async function GET() {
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

    // Fetch credit balance
    const balance = await getCreditBalance(supabase, user.id);

    if (!balance) {
      return NextResponse.json(
        { error: "Failed to fetch credit balance" },
        { status: 500 }
      );
    }

    return NextResponse.json(balance);
  } catch (error) {
    console.error("Error in GET /api/credits/balance:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
