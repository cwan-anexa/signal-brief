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

interface GenerateNowButtonProps {
  trackerId: string;
  availableCredits: number;
  className?: string;
  onGenerateComplete?: () => void;
}

const CREDITS_REQUIRED = 8;

export function GenerateNowButton({
  trackerId,
  availableCredits,
  className,
  onGenerateComplete,
}: GenerateNowButtonProps) {
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState(false);
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasEnoughCredits = availableCredits >= CREDITS_REQUIRED;

  async function handleGenerate() {
    // Check credits before generating
    if (!hasEnoughCredits) {
      setShowUpgradeDialog(true);
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch("/api/digest/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ tracker_id: trackerId }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message || "Failed to generate digest. Please try again."
        );
      }

      // Success - refresh tracker data to show new digest
      if (onGenerateComplete) {
        onGenerateComplete();
      } else {
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsGenerating(false);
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
            <Link href="/pricing">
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
