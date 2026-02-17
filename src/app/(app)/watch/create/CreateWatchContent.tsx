"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WatchForm } from "@/components/watch/WatchForm";
import type { WatchFormData } from "@/components/watch/WatchForm";
import { StickyBottomBar } from "@/components/watch/StickyBottomBar";
import { useStickyBar } from "@/hooks/use-sticky-bar";
import { InspirationSection } from "./InspirationSection";
import { CreateSuccessState } from "./CreateSuccessState";
import type { SubscriptionTier } from "@/lib/tier/limits";
import type { CadenceType } from "@/contracts/watch";

interface CreateWatchContentProps {
  profileDefaults: {
    industry: string | null;
    role: string | null;
    primaryMarket: string | null;
  };
  tierContext: {
    tier: SubscriptionTier;
    dailySlotsUsed: number;
    dailySlotsMax: number;
    weeklySlotsUsed: number;
    weeklySlotsMax: number;
    creditsRemaining: number;
  };
  watchCount: number;
  watchMax: number;
  atLimit: boolean;
}

interface SuccessData {
  watchId: string;
  title: string;
  watchFor: string;
  cadence: CadenceType;
}

export function CreateWatchContent({
  profileDefaults,
  tierContext,
  watchCount,
  watchMax,
  atLimit,
}: CreateWatchContentProps) {
  const router = useRouter();
  const buttonRowRef = useRef<HTMLDivElement>(null);
  const showStickyBar = useStickyBar(buttonRowRef);

  // Form state
  const [formData, setFormData] = useState<Partial<WatchFormData>>({
    watchFor: "",
    whyItMatters: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Success state
  const [successData, setSuccessData] = useState<SuccessData | null>(null);

  // Watch limit indicator
  const showLimitIndicator = watchCount >= watchMax * 0.8;

  const handleSubmit = async (data: WatchFormData) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/trackers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            watchFor: data.watchFor,
            whyItMatters: data.whyItMatters,
            industry: data.industry,
            actionsFor: data.actionsFor,
            geographicFocus: data.geographicFocus,
          },
          cadence: data.cadence ?? "manual",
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

      setSuccessData({
        watchId: result.data.id,
        title: result.data.title,
        watchFor: data.watchFor,
        cadence: (data.cadence ?? "manual") as CadenceType,
      });
    } catch (err) {
      console.error("Failed to create watch:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create watch. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRename = async (newTitle: string) => {
    if (!successData) return;

    const res = await fetch(`/api/trackers/${successData.watchId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle,
        title_source: "user_edited",
      }),
    });

    if (!res.ok) throw new Error("Failed to rename watch");

    const result = await res.json();
    if (!result.success) throw new Error(result.error ?? "Failed to rename");

    setSuccessData((prev) => (prev ? { ...prev, title: newTitle } : null));
  };

  const handleGoToWatches = () => {
    router.push("/trackers");
  };

  const handleCreateAnother = () => {
    setSuccessData(null);
    setFormData({ watchFor: "", whyItMatters: "" });
  };

  const handleUseThis = (watchFor: string, whyItMatters: string) => {
    setFormData((prev) => ({ ...prev, watchFor, whyItMatters }));
  };

  return (
    <div
      className="container mx-auto px-4 py-8"
      data-testid={successData ? "createwatch-success" : "createwatch-loaded"}
    >
      {/* Back navigation */}
      <Link
        href="/trackers"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Watches
      </Link>

      {/* Section label + limit indicator */}
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          CREATE WATCH
        </div>
        {showLimitIndicator && (
          <div className="text-xs text-muted-foreground">
            {watchCount} of {watchMax} watches
          </div>
        )}
      </div>

      {/* Description */}
      <p className="text-sm text-muted-foreground mb-6">
        Describe what your business needs to track. You&apos;ll receive a
        structured brief with signals, analysis, and recommended actions.
      </p>

      {successData ? (
        /* Success State */
        <CreateSuccessState
          watchId={successData.watchId}
          title={successData.title}
          watchFor={successData.watchFor}
          cadence={successData.cadence}
          onRename={handleRename}
          onGoToWatches={handleGoToWatches}
          onCreateAnother={handleCreateAnother}
        />
      ) : atLimit ? (
        /* At Limit - Upgrade Prompt */
        <div
          className="bg-card border border-border rounded-md p-6 text-center"
          data-testid="createwatch-limit-reached"
        >
          <p className="text-sm text-muted-foreground mb-4">
            You&apos;ve reached your watch limit ({watchMax} watches). Upgrade
            your plan to create more.
          </p>
          <Button asChild>
            <Link href="/pricing?returnUrl=/watch/create">See Plans →</Link>
          </Button>
        </div>
      ) : (
        /* Form */
        <>
          {error && (
            <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 mb-4">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
          <WatchForm
            formId="watch-create-form"
            mode="create"
            profileDefaults={profileDefaults}
            initialValues={formData}
            onSubmit={handleSubmit}
            submitLabel="Create Watch"
            showTitleField={false}
            showBriefPreview={true}
            showCadencePicker={tierContext.tier !== "free"}
            tierContext={tierContext}
          />

          <InspirationSection
            watchCount={watchCount}
            profileIndustry={profileDefaults.industry}
            onUseThis={handleUseThis}
          />

          {/* Button row sentinel for sticky bar */}
          <div ref={buttonRowRef} />

          {/* Sticky mobile bar */}
          <StickyBottomBar
            visible={showStickyBar && !successData}
            secondaryLabel="Cancel"
            secondaryOnClick={() => router.push("/trackers")}
            primaryLabel="Create Watch"
            primaryType="submit"
            primaryFormId="watch-create-form"
            primaryDisabled={isSubmitting}
          />
        </>
      )}
    </div>
  );
}
