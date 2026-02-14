"use client";

import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FollowUp } from "./types";

export interface FollowUpButtonsProps {
  followUps: FollowUp[];
  onFollowUpClick: (question: string) => void;
}

export function FollowUpButtons({
  followUps,
  onFollowUpClick,
}: FollowUpButtonsProps) {
  if (followUps.length === 0) {
    return null;
  }

  return (
    <div
      className="flex flex-wrap gap-2"
      data-testid="intelligence-followup-buttons"
    >
      {followUps.map((followUp, index) => (
        <Button
          key={`${followUp.question}-${index}`}
          variant="outline"
          size="sm"
          onClick={() => onFollowUpClick(followUp.question)}
          className="text-sm font-medium w-full sm:w-auto"
        >
          {followUp.question}
          {!followUp.contextAnswerable && (
            <Search className="size-3 text-muted-foreground" />
          )}
        </Button>
      ))}
    </div>
  );
}
