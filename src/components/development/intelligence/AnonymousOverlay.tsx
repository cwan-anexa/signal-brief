"use client";

import { Button } from "@/components/ui/button";

export interface AnonymousOverlayProps {
  onSignUp: () => void;
}

export function AnonymousOverlay({ onSignUp }: AnonymousOverlayProps) {
  return (
    <div
      className="absolute inset-0 bg-background/95 backdrop-blur-sm flex items-center justify-center rounded-lg z-10"
      data-testid="intelligence-anonymous-overlay"
    >
      <div className="text-center max-w-md px-6">
        <h3 className="text-lg font-semibold text-foreground mb-2">
          Sign up to get Intelligence Assist
        </h3>
        <p className="text-sm text-muted-foreground mb-6">
          Get deeper analysis, quantified impacts, and personalized insights
          tailored to your industry and role.
        </p>
        <Button onClick={onSignUp} size="lg">
          Sign Up Free
        </Button>
      </div>
    </div>
  );
}
