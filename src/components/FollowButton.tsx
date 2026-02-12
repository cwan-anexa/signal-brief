"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Check, Plus, Loader2 } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase/browser";
import { useRouter } from "next/navigation";
import { trackTrackerFollowed, trackTrackerUnfollowed } from "@/lib/analytics";

interface FollowButtonProps {
  trackerId: string;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg";
  source?: "detail_page" | "followed_list";
  trackerTitle?: string;
  trackerCategory?: string;
}

type FollowState = "idle" | "loading" | "following" | "not-following";

export function FollowButton({
  trackerId,
  variant = "outline",
  size = "default",
  source = "detail_page",
  trackerTitle,
  trackerCategory,
}: FollowButtonProps) {
  const router = useRouter();
  const [followState, setFollowState] = useState<FollowState>("idle");
  const [isHovering, setIsHovering] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check initial follow status
  useEffect(() => {
    async function checkFollowStatus() {
      try {
        const supabase = createBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setIsAuthenticated(false);
          setFollowState("not-following");
          return;
        }

        setIsAuthenticated(true);

        // Check if user is following this tracker
        const { data: subscription } = await supabase
          .from("user_tracker_subscriptions")
          .select("id")
          .eq("user_id", user.id)
          .eq("tracker_id", trackerId)
          .single();

        setFollowState(subscription ? "following" : "not-following");
      } catch (err) {
        console.error("Error checking follow status:", err);
        setFollowState("not-following");
      }
    }

    checkFollowStatus();
  }, [trackerId]);

  async function handleFollow() {
    // If not authenticated, redirect to sign in
    if (!isAuthenticated) {
      router.push("/auth/sign-in");
      return;
    }

    // Clear any previous errors
    setError(null);

    // Optimistic update
    const previousState = followState;
    const isCurrentlyFollowing = followState === "following";
    setFollowState("loading");

    try {
      const endpoint = `/api/explore/${trackerId}/follow`;
      const method = isCurrentlyFollowing ? "DELETE" : "POST";

      const response = await fetch(endpoint, { method });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to update follow status");
      }

      // Update state based on action
      setFollowState(isCurrentlyFollowing ? "not-following" : "following");

      // Track follow/unfollow action
      if (trackerTitle && trackerCategory) {
        const trackingData = {
          tracker_id: trackerId,
          tracker_title: trackerTitle,
          category: trackerCategory,
          source,
        };

        if (isCurrentlyFollowing) {
          trackTrackerUnfollowed(trackingData);
        } else {
          trackTrackerFollowed(trackingData);
        }
      }
    } catch (err) {
      // Rollback on error
      setFollowState(previousState);
      const errorMessage =
        err instanceof Error ? err.message : "Failed to update follow status";
      setError(errorMessage);

      // Clear error after 5 seconds
      setTimeout(() => setError(null), 5000);
    }
  }

  // Determine button text and icon
  const isFollowing = followState === "following";
  const isLoading = followState === "loading";

  let buttonText = "Follow";
  let buttonIcon = <Plus className="h-4 w-4" />;

  if (isLoading) {
    buttonText = isFollowing ? "Unfollowing..." : "Following...";
    buttonIcon = <Loader2 className="h-4 w-4 animate-spin" />;
  } else if (isFollowing) {
    buttonText = isHovering ? "Unfollow" : "Following";
    buttonIcon = <Check className="h-4 w-4" />;
  }

  return (
    <div className="relative">
      <Button
        onClick={handleFollow}
        disabled={isLoading}
        variant={isFollowing && !isHovering ? "default" : variant}
        size={size}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
      >
        {buttonIcon}
        {buttonText}
      </Button>

      {/* Error message */}
      {error && (
        <div className="absolute top-full left-0 right-0 mt-2 rounded-md border border-destructive bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}
    </div>
  );
}
