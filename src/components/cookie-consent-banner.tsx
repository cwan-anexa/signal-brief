"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getAnalyticsConsent, setAnalyticsConsent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

export function CookieConsentBanner() {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setMounted(true);
    const consent = getAnalyticsConsent();
    if (consent === null) {
      setVisible(true);
    }
  }, []);

  function handleAccept() {
    setAnalyticsConsent("accepted");
    setVisible(false);
  }

  function handleDecline() {
    setAnalyticsConsent("declined");
    setVisible(false);
  }

  // Return null pre-mount to avoid SSR hydration mismatch.
  // waitForComponentLoad gracefully handles missing loading state.
  if (!mounted) {
    return null;
  }

  if (!visible) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      data-testid="cookie-consent-loaded"
      className={cn(
        "fixed bottom-0 left-0 right-0 z-50",
        "bg-card border-t shadow-lg",
        "px-4 py-4 md:px-6"
      )}
    >
      <div className="mx-auto max-w-screen-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          We use cookies to analyze site usage and improve your experience.{" "}
          <Link
            href="/privacy#cookies"
            className="underline underline-offset-4 hover:text-foreground transition-colors"
          >
            Learn more
          </Link>
        </p>
        <div className="flex flex-col md:flex-row gap-2 md:shrink-0">
          <Button
            variant="outline"
            className="h-11 md:h-9 w-full md:w-auto"
            onClick={handleDecline}
          >
            Decline
          </Button>
          <Button
            variant="default"
            className="h-11 md:h-9 w-full md:w-auto"
            onClick={handleAccept}
          >
            Accept All
          </Button>
        </div>
      </div>
    </div>
  );
}
