import { createServerClient } from "@/lib/supabase/server";
import { clearOnboardingCookie } from "@/lib/routing";
import { NextResponse } from "next/server";

/**
 * Sign out API endpoint
 *
 * Handles user logout and clears auth cookies.
 * Used by SignOutButton component in settings.
 */
export async function POST() {
  try {
    const supabase = await createServerClient();

    // Sign out the user (this will clear Supabase auth cookies)
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Sign out error:", error);
      return NextResponse.json(
        { error: "Failed to sign out" },
        { status: 500 }
      );
    }

    // Success - clear onboarding cookie to prevent cross-account pollution
    const response = NextResponse.json({ success: true }, { status: 200 });
    clearOnboardingCookie(response);
    return response;
  } catch (error) {
    console.error("Signout endpoint error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
