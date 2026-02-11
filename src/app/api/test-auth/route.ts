import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

/**
 * Test Auth Endpoint
 * Tests user creation and profile trigger
 * GET /api/test-auth?email=test@example.com&password=test123
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email") || `test-${Date.now()}@example.com`;
  const password = searchParams.get("password") || "password123";

  const results: any = {
    email,
    steps: [],
  };

  try {
    const supabase = await createServerClient();

    // Step 1: Try to create user
    results.steps.push({ step: 1, action: "Creating user..." });
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) {
      results.steps.push({
        step: 1,
        status: "FAILED",
        error: authError.message,
        code: authError.code,
      });
      return NextResponse.json(results, { status: 500 });
    }

    results.steps.push({
      step: 1,
      status: "SUCCESS",
      userId: authData.user?.id,
    });

    // Step 2: Check if profile was created
    if (authData.user?.id) {
      results.steps.push({ step: 2, action: "Checking profile creation..." });

      // Wait a bit for trigger to fire
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", authData.user.id)
        .single();

      if (profileError) {
        results.steps.push({
          step: 2,
          status: "FAILED",
          error: profileError.message,
          code: profileError.code,
          hint: profileError.hint,
        });
      } else {
        results.steps.push({
          step: 2,
          status: "SUCCESS",
          profile: profile,
        });
      }
    }

    // Step 3: Check trigger exists
    results.steps.push({ step: 3, action: "Checking trigger..." });
    const { data: triggerData, error: triggerError } = await supabase.rpc(
      "check_trigger_exists"
    );

    if (!triggerError && triggerData) {
      results.steps.push({ step: 3, status: "SUCCESS" });
    } else {
      results.steps.push({
        step: 3,
        status: "WARNING",
        note: "Could not verify trigger (RPC not defined)",
      });
    }

    return NextResponse.json(results);
  } catch (error) {
    results.steps.push({
      status: "ERROR",
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(results, { status: 500 });
  }
}
