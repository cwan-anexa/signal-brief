"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Check, Plus, Loader2 } from "lucide-react";
import { useSupabaseClient } from "@/lib/supabase/browser";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { trackBriefFollowed, trackBriefUnfollowed } from "@/lib/analytics";
import { routes } from "@/lib/routing";

interface FollowButtonProps {
  briefConfigId: string;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg";
  source?: "detail_page" | "followed_list" | "explore_card";
  trackerTitle?: string;
  trackerCategory?: string;
  onFollowChange?: (following: boolean) => void;
}

type FollowState = "idle" | "loading" | "following" | "not-following";

export function FollowButton({
  briefConfigId,
  variant = "outline",
  size = "default",
  source = "detail_page",
  trackerTitle,
  trackerCategory,
  onFollowChange,
}: FollowButtonProps) {
  const router = useRouter();
  const { userId, isLoaded } = useAuth();
  const supabase = useSupabaseClient();
  const [followState, setFollowState] = useState<FollowState>("idle");
  const [isRequestInFlight, setIsRequestInFlight] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check initial follow status
  useEffect(() => {
    async function checkFollowStatus() {
      try {
        // Wait for Clerk auth to load
        if (!isLoaded) return;

        if (!userId) {
          setFollowState("not-following");
          return;
        }

        // Check if user is following this tracker
        const { data: subscription } = await supabase
          .from("user_brief_subscriptions")
          .select("id")
          .eq("user_id", userId)
          .eq("brief_id", briefConfigId)
          .maybeSingle();

        setFollowState(subscription ? "following" : "not-following");
      } catch (err) {
        console.error("Error checking follow status:", err);
        setFollowState("not-following");
      }
    }

    checkFollowStatus();
  }, [briefConfigId, userId, isLoaded, supabase]);

  async function handleFollow() {
    if (isRequestInFlight) return;

    // If not authenticated, redirect to sign in
    if (!userId) {
      router.push(routes.loginWithNext("/explore"));
      return;
    }

    // Clear any previous errors
    setError(null);

    // Optimistic update
    const previousState = followState;
    const isCurrentlyFollowing = followState === "following";
    setFollowState("loading");
    setIsRequestInFlight(true);

    try {
      const endpoint = `/api/explore/${briefConfigId}/follow`;
      const method = isCurrentlyFollowing ? "DELETE" : "POST";

      const response = await fetch(endpoint, { method });

      if (!response.ok) {
        throw new Error(`Failed to update follow status: ${response.status}`);
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || "Failed to update follow status");
      }

      // Update state based on action
      const newFollowing = !isCurrentlyFollowing;
      setFollowState(newFollowing ? "following" : "not-following");

      // Notify parent of follow state change
      onFollowChange?.(newFollowing);

      // Track follow/unfollow action
      if (trackerTitle && trackerCategory) {
        const trackingData = {
          brief_id: briefConfigId,
          brief_title: trackerTitle,
          category: trackerCategory,
          source,
        };

        if (isCurrentlyFollowing) {
          trackBriefUnfollowed(trackingData);
        } else {
          trackBriefFollowed(trackingData);
        }
      }
      setIsRequestInFlight(false);
    } catch (err) {
      // Rollback on error
      setFollowState(previousState);
      setIsRequestInFlight(false);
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
  const isIdle = followState === "idle";

  let buttonText = "Follow";
  let buttonIcon = <Plus className="h-4 w-4" />;

  if (isIdle) {
    buttonText = "Loading...";
    buttonIcon = <Loader2 className="h-4 w-4 animate-spin" />;
  } else if (isLoading) {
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
        disabled={isLoading || isIdle || isRequestInFlight}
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
