"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Share2, Check, Copy, ExternalLink } from "lucide-react";
import { trackShareCreated } from "@/lib/analytics";

interface ShareButtonProps {
  briefId: string;
  storyCount: number;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg" | "icon";
}

interface ShareState {
  status: "idle" | "loading" | "success" | "error";
  shareUrl?: string;
  expiresAt?: string;
  errorMessage?: string;
}

export function ShareButton({
  briefId,
  storyCount,
  variant = "outline",
  size = "default",
}: ShareButtonProps) {
  const [shareState, setShareState] = useState<ShareState>({ status: "idle" });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    setShareState({ status: "loading" });
    setDialogOpen(true);

    try {
      const response = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ briefId }),
      });

      const result = await response.json();

      if (result.success) {
        setShareState({
          status: "success",
          shareUrl: result.data.url,
          expiresAt: result.data.expiresAt,
        });

        // Track successful share creation
        trackShareCreated({
          brief_delivery_id: briefId,
          share_token: result.data.token,
          story_count: storyCount,
        });
      } else {
        setShareState({
          status: "error",
          errorMessage: result.message || "Failed to create share link",
        });
      }
    } catch (error) {
      setShareState({
        status: "error",
        errorMessage:
          error instanceof Error
            ? error.message
            : "Failed to create share link",
      });
    }
  }

  async function handleCopy() {
    if (!shareState.shareUrl) return;

    try {
      await navigator.clipboard.writeText(shareState.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  }

  function handleOpenShare() {
    if (shareState.shareUrl) {
      window.open(shareState.shareUrl, "_blank");
    }
  }

  function handleClose() {
    setDialogOpen(false);
    // Reset state after dialog closes
    setTimeout(() => {
      setShareState({ status: "idle" });
      setCopied(false);
    }, 300);
  }

  function calculateDaysRemaining(expiresAt?: string): number {
    if (!expiresAt) return 7;
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffMs = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  }

  return (
    <>
      <Button
        onClick={handleShare}
        disabled={shareState.status === "loading"}
        variant={variant}
        size={size}
      >
        <Share2 className="h-4 w-4 mr-2" />
        {shareState.status === "loading" ? "Creating..." : "Share"}
      </Button>

      <Dialog open={dialogOpen} onOpenChange={handleClose}>
        <DialogContent data-testid="share-modal">
          <DialogHeader>
            <DialogTitle>
              {shareState.status === "loading" && "Creating Share Link..."}
              {shareState.status === "success" && "Share Link Created"}
              {shareState.status === "error" && "Failed to Create Share Link"}
            </DialogTitle>
            <DialogDescription>
              {shareState.status === "loading" &&
                "Generating your share link..."}
              {shareState.status === "success" &&
                "Copy the link below to share this brief with others"}
              {shareState.status === "error" && shareState.errorMessage}
            </DialogDescription>
          </DialogHeader>

          {shareState.status === "loading" && (
            <div
              className="flex justify-center py-8"
              data-testid="share-modal-creating"
            >
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          )}

          {shareState.status === "success" && shareState.shareUrl && (
            <div className="space-y-4" data-testid="share-modal-success">
              <div className="flex items-center gap-2 rounded-lg border bg-muted p-3">
                <code className="flex-1 text-sm break-all">
                  {shareState.shareUrl}
                </code>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handleCopy}
                  variant="outline"
                  className="flex-1"
                >
                  {copied ? (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="mr-2 h-4 w-4" />
                      Copy Link
                    </>
                  )}
                </Button>
                <Button
                  onClick={handleOpenShare}
                  variant="outline"
                  className="flex-1"
                >
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Open
                </Button>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                This link will expire in{" "}
                {calculateDaysRemaining(shareState.expiresAt)} days
              </p>
            </div>
          )}

          {shareState.status === "error" && (
            <div className="py-4" data-testid="share-modal-error">
              <Button
                onClick={handleClose}
                variant="outline"
                className="w-full"
              >
                Close
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
