"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sparkles, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { generateDigestAction } from "@/app/actions/digest-actions";

interface GenerateNowButtonProps {
  trackerId: string;
  availableCredits: number;
  digestStatus?: "pending" | "processing" | "completed" | "failed" | null;
  className?: string;
  onGenerateComplete?: () => void;
}

const CREDITS_REQUIRED = 8;

export function GenerateNowButton({
  trackerId,
  availableCredits,
  digestStatus,
  className,
  onGenerateComplete,
}: GenerateNowButtonProps) {
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState(
    digestStatus === "processing" || digestStatus === "pending"
  );
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasEnoughCredits = availableCredits >= CREDITS_REQUIRED;

  async function handleGenerate() {
    if (!hasEnoughCredits) {
      setShowUpgradeDialog(true);
      return;
    }

    setIsGenerating(true);
    setError(null);
    let skipSpinnerReset = false;

    try {
      const result = await generateDigestAction(trackerId);

      if (!result.success) {
        if (result.code === "GENERATION_IN_PROGRESS") {
          // Already in progress — keep spinner on while SWR re-fetches and
          // returns digestStatus:"processing", which will re-initialize isGenerating:true
          skipSpinnerReset = true;
          if (onGenerateComplete) {
            onGenerateComplete();
          } else {
            router.refresh();
          }
          return;
        }
        throw new Error(result.error || "Failed to generate digest. Please try again.");
      }

      if (onGenerateComplete) {
        onGenerateComplete();
      } else {
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      if (!skipSpinnerReset) setIsGenerating(false);
    }
  }

  return (
    <>
      <Button
        onClick={handleGenerate}
        disabled={isGenerating}
        size="sm"
        variant="default"
        className={className}
        data-testid="generate-now-button"
      >
        {isGenerating ? (
          <>
            <Spinner className="size-4" />
            Generating...
          </>
        ) : (
          <>
            <Sparkles className="size-4" />
            Generate Now
          </>
        )}
      </Button>

      {/* Error Display */}
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {/* Upgrade Dialog */}
      <Dialog open={showUpgradeDialog} onOpenChange={setShowUpgradeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Not Enough Credits</DialogTitle>
            <DialogDescription>
              You need {CREDITS_REQUIRED} Flex Credits to generate a manual
              digest, but you only have {availableCredits} remaining.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 rounded-lg border bg-muted/50 p-4">
            <p className="text-sm font-medium">Why upgrade?</p>
            <ul className="space-y-1 text-sm text-muted-foreground">
              <li>• More Flex Credits for on-demand digests</li>
              <li>• Additional automation slots</li>
              <li>• Unlock more custom trackers</li>
            </ul>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowUpgradeDialog(false)}
            >
              Cancel
            </Button>
            <Link href="/pricing?returnUrl=/trackers">
              <Button>
                <TrendingUp className="size-4" />
                View Plans
              </Button>
            </Link>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
