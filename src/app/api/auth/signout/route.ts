import { createServerClient } from "@/lib/supabase/server";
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

    // Success - session cookie auto-clears on browser close
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Signout endpoint error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
