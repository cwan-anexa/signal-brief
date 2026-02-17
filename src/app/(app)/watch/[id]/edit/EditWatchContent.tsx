"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WatchForm } from "@/components/watch/WatchForm";
import type { WatchFormData } from "@/components/watch/WatchForm";
import { StickyBottomBar } from "@/components/watch/StickyBottomBar";
import { useStickyBar } from "@/hooks/use-sticky-bar";
import type { SubscriptionTier } from "@/lib/tier/limits";


interface EditWatchContentProps {
  tracker: {
    id: string;
    title: string;
    description: string | null;
    settings: unknown;
    title_source?: string | null;
  };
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
  currentCadence: "daily" | "weekly" | "manual";
}

function extractInitialValues(
  tracker: EditWatchContentProps["tracker"],
  profile: EditWatchContentProps["profileDefaults"]
): WatchFormData {
  const settings = (tracker.settings as Record<string, unknown>) ?? {};

  return {
    watchFor: String(settings?.watchFor ?? ""),
    whyItMatters: String(settings.whyItMatters ?? ""),
    industry: String(settings.industry ?? "") || profile.industry,
    actionsFor: String(settings.actionsFor ?? "") || null,
    geographicFocus: String(settings.geographicFocus ?? "") || profile.primaryMarket,
  };
}

export function EditWatchContent({
  tracker,
  profileDefaults,
  tierContext,
  currentCadence,
}: EditWatchContentProps) {
  const router = useRouter();
  const buttonRowRef = useRef<HTMLDivElement>(null);
  const showStickyBar = useStickyBar(buttonRowRef);

  const [title, setTitle] = useState(tracker.title);
  const [titleSource, setTitleSource] = useState(
    tracker.title_source ?? "user_provided"
  );
  const [hasRegenerated, setHasRegenerated] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [showSuccessBanner, setShowSuccessBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initialValues = extractInitialValues(tracker, profileDefaults);

  const handleRegenerateTitle = async () => {
    setIsRegenerating(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/trackers/${tracker.id}/regenerate-title`,
        {
          method: "POST",
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error ?? "Failed to regenerate title");
      }

      const data = await response.json();
      setTitle(data.title);
      setTitleSource("ai_generated");
      setHasRegenerated(true);
    } catch (err) {
      console.error("Error regenerating title:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to regenerate title. Please try again."
      );
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleSave = async (formData: WatchFormData) => {
    setError(null);
    try {
      const response = await fetch(`/api/trackers/${tracker.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          title_source: titleSource,
          cadence: formData.cadence ?? currentCadence,
          settings: {
            watchFor: formData.watchFor,
            whyItMatters: formData.whyItMatters,
            industry: formData.industry,
            actionsFor: formData.actionsFor,
            geographicFocus: formData.geographicFocus,
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error ?? "Failed to save changes");
      }

      // Show success banner for 3 seconds
      setShowSuccessBanner(true);
      setTimeout(() => {
        setShowSuccessBanner(false);
      }, 3000);
    } catch (err) {
      console.error("Failed to save changes:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save changes. Please try again."
      );
    }
  };

  return (
    <div data-testid="edit-watch-loaded" className="container mx-auto px-4 py-8">
      <Link
        href="/trackers"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Watches
      </Link>

      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-6">
        EDIT WATCH
      </div>

      {showSuccessBanner && (
        <div
          data-testid="save-success-banner"
          className="mb-6 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-4"
        >
          <p className="text-sm text-green-800 dark:text-green-200">
            Changes saved successfully
          </p>
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-md border border-destructive/50 bg-destructive/10 p-4">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      <div className="mb-6">
        <label
          htmlFor="watch-title"
          className="block text-sm font-medium mb-2"
        >
          Watch Title
        </label>
        <div className="flex gap-2">
          <Input
            id="watch-title"
            data-testid="edit-title-input"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setTitleSource("user_provided");
            }}
            placeholder="Enter watch title"
            className="flex-1"
          />
          {!hasRegenerated && (
            <Button
              data-testid="regenerate-title-button"
              onClick={handleRegenerateTitle}
              disabled={isRegenerating}
              variant="outline"
            >
              {isRegenerating ? "Regenerating..." : "Regenerate"}
            </Button>
          )}
        </div>
      </div>

      <WatchForm
        formId="watch-edit-form"
        mode="edit"
        showTitleField={false}
        showBriefPreview={true}
        showCadencePicker={true}
        initialValues={{ ...initialValues, cadence: currentCadence }}
        tierContext={tierContext}
        submitLabel="Save Changes"
        onSubmit={handleSave}
      />

      {/* Button row sentinel for sticky bar */}
      <div ref={buttonRowRef} />

      {/* Sticky mobile bar */}
      <StickyBottomBar
        visible={showStickyBar && !showSuccessBanner}
        secondaryLabel="Cancel"
        secondaryOnClick={() => router.push("/trackers")}
        primaryLabel="Save Changes"
        primaryType="submit"
        primaryFormId="watch-edit-form"
      />
    </div>
  );
}
