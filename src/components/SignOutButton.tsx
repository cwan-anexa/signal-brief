"use client";

import { useClerk } from "@clerk/nextjs";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ONBOARDING_COOKIE_NAME } from "@/lib/routing";

/**
 * Sign Out Button Component
 *
 * Client component that handles user sign-out flow using Clerk.
 * Redirects to home page after successful sign-out.
 */
export function SignOutButton() {
  const { signOut } = useClerk();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    try {
      setIsSigningOut(true);
      // Clear onboarding cookie to prevent cross-account pollution
      // (cookie is httpOnly: false, so client-side deletion works)
      document.cookie = `${ONBOARDING_COOKIE_NAME}=; path=/; max-age=0`;
      await signOut({ redirectUrl: "/" });
    } catch (error) {
      console.error("Sign out error:", error);
      setIsSigningOut(false);
    }
  };

  return (
    <Button
      variant="outline"
      onClick={handleSignOut}
      disabled={isSigningOut}
      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
    >
      {isSigningOut ? "Signing out..." : "Sign Out"}
    </Button>
  );
}
