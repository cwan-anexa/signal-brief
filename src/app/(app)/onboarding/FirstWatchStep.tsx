"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { WatchForm } from "@/components/watch/WatchForm";
import type { WatchFormData } from "@/components/watch/WatchForm";
import { InspirationCard } from "./InspirationCard";
import { SuccessState } from "./SuccessState";
import { StickyBottomBar } from "@/components/watch/StickyBottomBar";
import { useStickyBar } from "@/hooks/use-sticky-bar";
import { getRecommendedCategories } from "@/lib/onboarding/watch-recommendations";
import { routes } from "@/lib/routing";
import { toast } from "sonner";

export interface FirstWatchStepProps {
  profileData: {
    industry: string | null;
    role: string | null;
    primaryMarket: string | null;
  };
  initialDescription?: string | null;
  onBack: () => void;
  onComplete: (watchId: string) => void;
}

interface CuratedTracker {
  id: string;
  title: string;
  description: string | null;
  template_category: string | null;
  last_brief_delivery_generated_at: string | null;
}

interface SuccessData {
  watchId: string;
  title: string;
  watchFor: string;
}

export function FirstWatchStep({
  profileData,
  initialDescription,
  onBack,
  onComplete,
}: FirstWatchStepProps) {
  const router = useRouter();
  const buttonRowRef = useRef<HTMLDivElement>(null);
  const showStickyBar = useStickyBar(buttonRowRef);

  // Form state
  const [formData, setFormData] = useState<Partial<WatchFormData>>({
    watchFor: initialDescription ?? "",
    whyItMatters: "",
  });

  // Success state
  const [successData, setSuccessData] = useState<SuccessData | null>(null);

  // Loading state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Inspiration cards state
  const [inspirationCards, setInspirationCards] = useState<CuratedTracker[]>(
    [],
  );
  const [isLoadingCards, setIsLoadingCards] = useState(true);

  // Fetch inspiration cards on mount
  useEffect(() => {
    const fetchInspirationCards = async () => {
      try {
        const res = await fetch("/api/explore/curated");
        if (!res.ok) {
          throw new Error("Failed to fetch curated trackers");
        }

        const data = await res.json();
        if (!data.success) {
          throw new Error(data.error ?? "Unknown error");
        }

        // Filter trackers by recommended categories for user's industry
        const recommendedCategories = getRecommendedCategories(
          profileData.industry,
        );
        const filtered = data.data.trackers.filter(
          (tracker: CuratedTracker) =>
            tracker.template_category &&
            recommendedCategories.includes(tracker.template_category),
        );

        // Take first 3 cards
        setInspirationCards(filtered.slice(0, 3));
      } catch (error) {
        console.error("Failed to fetch inspiration cards:", error);
        setInspirationCards([]);
      } finally {
        setIsLoadingCards(false);
      }
    };

    fetchInspirationCards();
  }, [profileData.industry]);

  // Handle "Use this" from inspiration card
  const handleUseThis = (watchFor: string, whyItMatters: string) => {
    setFormData((prev) => ({
      ...prev,
      watchFor,
      whyItMatters,
    }));
  };

  // Handle form submission
  const handleSubmit = async (data: WatchFormData) => {
    setIsSubmitting(true);
    setError(null);
    try {
      // Create watch with enriched settings and manual cadence
      const res = await fetch("/api/briefs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          settings: {
            watchFor: data.watchFor,
            whyItMatters: data.whyItMatters,
            industry: data.industry,
            actionsFor: data.actionsFor,
            geographicFocus: data.geographicFocus,
          },
          cadence: "manual",
          template_type: "custom",
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error ?? "Failed to create watch");
      }

      const result = await res.json();
      if (!result.success) {
        throw new Error(result.error ?? "Failed to create watch");
      }

      // Transition to success state
      setSuccessData({
        watchId: result.data.id,
        title: result.data.title,
        watchFor: data.watchFor,
      });
    } catch (err) {
      console.error("Failed to create watch:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create watch. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle rename in success state
  const handleRename = async (newTitle: string) => {
    if (!successData) return;

    try {
      const res = await fetch(`/api/briefs/${successData.watchId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: newTitle,
          title_source: "user_edited",
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to rename watch");
      }

      const result = await res.json();
      if (!result.success) {
        throw new Error(result.error ?? "Failed to rename watch");
      }

      // Update local state
      setSuccessData((prev) => (prev ? { ...prev, title: newTitle } : null));
    } catch (error) {
      console.error("Failed to rename watch:", error);
      throw error; // Re-throw for SuccessState to handle
    }
  };

  // Handle "Go to My Watches" button
  const handleGoToWatches = async () => {
    if (!successData) return;

    try {
      // Mark onboarding as complete
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          hasCompletedOnboarding: true,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to update profile");
      }

      // Call onComplete callback
      onComplete(successData.watchId);
    } catch (error) {
      console.error("Failed to complete onboarding:", error);
      toast.error("Something went wrong. Please try again.");
    }
  };

  // Handle escape hatch
  const handleBrowseWatches = async () => {
    try {
      // Mark onboarding as complete
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          hasCompletedOnboarding: true,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to update profile");
      }

      // Navigate to explore page
      router.push(routes.explore());
    } catch (error) {
      console.error("Failed to skip onboarding:", error);
      toast.error("Something went wrong. Please try again.");
    }
  };

  return (
    <div className="space-y-6" data-testid="first-watch-step">
      {/* Section Label */}
      <div className="space-y-1">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          YOUR FIRST BRIEF
        </div>
        <p className="text-sm text-muted-foreground">
          Describe what your business needs to track. You&apos;ll receive a
          structured brief with signals, analysis, and recommended actions
          tailored to your role.
        </p>
      </div>

      {/* Success State or Form */}
      {successData ? (
        <SuccessState
          watchId={successData.watchId}
          title={successData.title}
          watchFor={successData.watchFor}
          onRename={handleRename}
          onGoToWatches={handleGoToWatches}
        />
      ) : (
        <>
          {/* Error Banner */}
          {error && (
            <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* WatchForm */}
          <WatchForm
            formId="watch-onboarding-form"
            mode="onboarding"
            profileDefaults={{
              industry: profileData.industry,
              role: profileData.role,
              primaryMarket: profileData.primaryMarket,
            }}
            initialValues={formData}
            onSubmit={handleSubmit}
            submitLabel="Create Brief"
            showTitleField={false}
            showBriefPreview={true}
            showCadencePicker={false}
          />

          {/* Inspiration Cards Section */}
          {!isLoadingCards && inspirationCards.length > 0 && (
            <>
              {/* Divider */}
              <div className="flex items-center gap-4 my-8">
                <div className="flex-1 border-t border-border"></div>
                <div className="text-xs font-medium uppercase text-muted-foreground">
                  Need inspiration?
                </div>
                <div className="flex-1 border-t border-border"></div>
              </div>

              {/* Inspiration Cards */}
              <div className="space-y-3" data-testid="inspiration-cards">
                {inspirationCards.map((tracker) => (
                  <InspirationCard
                    key={tracker.id}
                    tracker={{
                      id: tracker.id,
                      title: tracker.title,
                      description: tracker.description,
                      template_category: tracker.template_category,
                      latestDigest: tracker.last_brief_delivery_generated_at
                        ? {
                            created_at:
                              tracker.last_brief_delivery_generated_at,
                          }
                        : null,
                    }}
                    onUseThis={handleUseThis}
                  />
                ))}
              </div>
            </>
          )}

          {/* Escape Hatch */}
          <div className="text-center text-sm text-muted-foreground mt-4">
            <button
              onClick={handleBrowseWatches}
              className="underline hover:text-foreground transition-colors"
              data-testid="browse-watches-link"
              type="button"
            >
              I&apos;ll browse briefs first
            </button>
          </div>

          {/* Button row sentinel for sticky bar */}
          <div ref={buttonRowRef} />

          {/* Sticky mobile bar */}
          <StickyBottomBar
            visible={showStickyBar}
            secondaryLabel="← Back"
            secondaryOnClick={onBack}
            primaryLabel="Create Brief"
            primaryType="submit"
            primaryFormId="watch-onboarding-form"
            primaryDisabled={isSubmitting}
          />
        </>
      )}
    </div>
  );
}
