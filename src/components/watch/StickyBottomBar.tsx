"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface StickyBottomBarProps {
  visible: boolean;
  secondaryLabel: string;
  secondaryOnClick: () => void;
  primaryLabel: string;
  primaryOnClick?: () => void;
  primaryDisabled?: boolean;
  primaryType?: "button" | "submit";
  primaryFormId?: string;
}

export function StickyBottomBar({
  visible,
  secondaryLabel,
  secondaryOnClick,
  primaryLabel,
  primaryOnClick,
  primaryDisabled = false,
  primaryType = "button",
  primaryFormId,
}: StickyBottomBarProps) {
  if (!visible) return null;

  return (
    <div
      className={cn(
        "fixed bottom-0 left-0 right-0 z-40",
        "bg-background/95 backdrop-blur-sm border-t border-border",
        "px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]",
        "sm:hidden"
      )}
      data-testid="sticky-bottom-bar"
    >
      <div className="flex gap-3">
        <Button
          type="button"
          variant="ghost"
          className="flex-1"
          onClick={secondaryOnClick}
        >
          {secondaryLabel}
        </Button>
        <Button
          type={primaryType}
          form={primaryFormId}
          variant="default"
          className="flex-[2]"
          disabled={primaryDisabled}
          onClick={primaryOnClick}
        >
          {primaryLabel}
        </Button>
      </div>
    </div>
  );
}
