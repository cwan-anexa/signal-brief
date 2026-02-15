import { createServiceRoleClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password required" },
        { status: 400 }
      );
    }

    // Use service role for atomic operations
    const supabase = createServiceRoleClient();

    // Step 1: Create auth user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email for development
    });

    if (authError || !user) {
      console.error("Auth user creation failed:", authError);
      return NextResponse.json(
        { error: authError?.message || "Failed to create user" },
        { status: 400 }
      );
    }

    // Step 2: Create profile atomically
    const { error: profileError } = await supabase.from("profiles").insert({
      user_id: user.id,
      subscription_tier: "free",
      flex_credits_remaining: 40,
      flex_credits_monthly_allowance: 0,
      daily_slots: 0,
      weekly_slots: 0,
      history_retention_days: 14,
      email_delivery_enabled: false,
      has_completed_onboarding: false,
      first_brief_used: false,
      primary_market: null,
    });

    if (profileError) {
      console.error("Profile creation failed:", profileError);

      // CRITICAL: Cleanup - delete user if profile creation fails
      await supabase.auth.admin.deleteUser(user.id).catch((cleanupError) => {
        console.error(
          "Failed to cleanup user after profile error:",
          cleanupError
        );
      });

      return NextResponse.json(
        { error: "Failed to create user profile" },
        { status: 500 }
      );
    }

    // Success: Both user and profile created
    return NextResponse.json(
      {
        success: true,
        userId: user.id,
        email: user.email,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Signup endpoint error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
