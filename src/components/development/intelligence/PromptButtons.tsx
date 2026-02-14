"use client";

import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SuggestedFollowUp } from "./types";

export interface PromptButtonsProps {
  isCuratedTracker: boolean;
  suggestedFollowUps?: SuggestedFollowUp[];
  onPromptClick: (promptKey: string) => void;
}

export function PromptButtons({
  isCuratedTracker,
  suggestedFollowUps = [],
  onPromptClick,
}: PromptButtonsProps) {
  // Fixed buttons with deep research recommended
  const fixedButtons = [
    {
      label: "What are we missing?",
      promptKey: "missing",
      showSearchIcon: true,
    },
    {
      label: "Quantify the impact",
      promptKey: "quantify",
      showSearchIcon: true,
    },
  ];

  // Contextual third button
  const contextualButton = isCuratedTracker
    ? {
        label: "Impact on my industry",
        promptKey: "industry",
        showSearchIcon: false,
      }
    : suggestedFollowUps[0]
      ? {
          label: suggestedFollowUps[0].label,
          promptKey: suggestedFollowUps[0].promptKey,
          showSearchIcon: !suggestedFollowUps[0].contextAnswerable,
        }
      : null;

  const buttons = contextualButton
    ? [contextualButton, ...fixedButtons]
    : fixedButtons;

  return (
    <div
      className="flex flex-wrap gap-2"
      data-testid="intelligence-prompt-buttons"
    >
      {buttons.map((button) => (
        <Button
          key={button.promptKey}
          variant="outline"
          size="sm"
          onClick={() => onPromptClick(button.promptKey)}
          className="text-sm font-medium w-full sm:w-auto"
        >
          {button.label}
          {button.showSearchIcon && (
            <Search className="size-3 text-muted-foreground" />
          )}
        </Button>
      ))}
    </div>
  );
}
