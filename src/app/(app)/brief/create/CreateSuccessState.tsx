"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, X } from "lucide-react";
import type { CadenceType } from "@/contracts/watch";

export interface CreateSuccessStateProps {
  watchId: string;
  title: string;
  watchFor: string;
  cadence: CadenceType;
  onRename: (newTitle: string) => Promise<void>;
  onGoToWatches: () => void;
  onCreateAnother: () => void;
}

function getCadenceMessage(cadence: CadenceType): string {
  switch (cadence) {
    case "daily":
      return "Your first brief will arrive tomorrow at 6 AM.";
    case "weekly":
      return "Your first brief will arrive next Monday at 6 AM.";
    case "manual":
    default:
      return "Generate your first brief from the dashboard.";
  }
}

export function CreateSuccessState({
  watchId,
  title,
  watchFor,
  cadence,
  onRename,
  onGoToWatches,
  onCreateAnother,
}: CreateSuccessStateProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState(title);
  const [isSaving, setIsSaving] = useState(false);
  const [renameError, setRenameError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleRenameClick = () => {
    setEditedTitle(title);
    setIsEditing(true);
    setRenameError(null);
  };

  const handleCancel = () => {
    setEditedTitle(title);
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (editedTitle.trim() === "" || editedTitle === title) {
      handleCancel();
      return;
    }

    setIsSaving(true);
    setRenameError(null);
    try {
      await onRename(editedTitle);
      setIsEditing(false);
    } catch (error) {
      console.error("Failed to rename brief:", error);
      setRenameError("Failed to save. Please try again.");
      // Keep editing mode open so user can retry
    } finally {
      setIsSaving(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSave();
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleCancel();
    }
  };

  return (
    <div
      className="bg-card border border-border rounded-md p-6"
      data-testid="createwatch-success"
    >
      <div className="text-status-healthy text-sm font-semibold uppercase tracking-wider mb-4">
        ✓ BRIEF CREATED
      </div>

      <div className="space-y-3">
        <div className="flex items-start gap-2">
          {isEditing ? (
            <div className="flex-1 flex items-center gap-2">
              <Input
                ref={inputRef}
                type="text"
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isSaving}
                className="flex-1"
                data-testid="title-input"
              />
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="p-1 text-status-healthy hover:text-status-healthy/80 transition-colors"
                aria-label="Save"
                type="button"
              >
                <Check className="size-4" />
              </button>
              <button
                onClick={handleCancel}
                disabled={isSaving}
                className="p-1 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Cancel"
                type="button"
              >
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <div className="flex-1 flex items-start justify-between gap-2">
              <h3
                className="text-base font-semibold text-foreground"
                data-testid="success-title"
              >
                {title}
              </h3>
              <button
                onClick={handleRenameClick}
                className="text-xs text-muted-foreground underline cursor-pointer hover:text-foreground transition-colors"
                data-testid="rename-button"
                type="button"
              >
                Rename
              </button>
            </div>
          )}
        </div>
        {renameError && (
          <p className="text-xs text-destructive mt-1">{renameError}</p>
        )}

        <div className="bg-muted/50 border-l-3 border-accent rounded-md px-3 py-2">
          <div className="text-xs text-muted-foreground font-medium mb-1">
            Briefed on
          </div>
          <div className="text-sm italic line-clamp-3">{watchFor}</div>
        </div>

        <p className="text-sm text-muted-foreground" data-testid="cadence-message">
          {getCadenceMessage(cadence)}
        </p>
      </div>

      <div className="flex items-center justify-between mt-6">
        <Button
          variant="default"
          size="lg"
          onClick={onGoToWatches}
          data-testid="go-to-watches-button"
        >
          Go to My Briefs →
        </Button>
        <button
          type="button"
          onClick={onCreateAnother}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors underline"
          data-testid="create-another-button"
        >
          Create another brief ›
        </button>
      </div>
    </div>
  );
}
