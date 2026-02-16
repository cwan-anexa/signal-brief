"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

/**
 * Sign Out Button Component
 *
 * Client component that handles user sign-out flow:
 * 1. Calls /api/auth/signout to clear auth session and cookies
 * 2. Redirects to login page on success
 */
export function SignOutButton() {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    try {
      setIsSigningOut(true);

      const response = await fetch("/api/auth/signout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to sign out");
      }

      // Hard navigation to login - clears client-side cache and stale auth state
      // Must use window.location (not router.push) after auth state changes
      window.location.href = "/login";
    } catch (error) {
      console.error("Sign out error:", error);
      alert("Failed to sign out. Please try again.");
    } finally {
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
