"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

interface BottomCTAProps {
  isAuthenticated: boolean;
}

export function BottomCTA({ isAuthenticated }: BottomCTAProps) {
  if (isAuthenticated) {
    return (
      <section
        className="rounded-lg border bg-muted/30 p-8 text-center"
        data-testid="explore-bottom-cta"
      >
        <h2 className="text-xl font-semibold mb-2">
          These trackers are just starting points.
        </h2>
        <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
          Describe what matters to YOUR business in plain English — a competitor
          move, a regulation change, a market shift — and get a custom
          intelligence brief delivered automatically.
        </p>
        <Button asChild data-testid="explore-bottom-cta-button">
          <Link href="/trackers">Create Your Tracker</Link>
        </Button>
      </section>
    );
  }

  return (
    <section
      className="rounded-lg border bg-muted/30 p-8 text-center"
      data-testid="explore-bottom-cta"
    >
      <h2 className="text-xl font-semibold mb-2">
        Want to build trackers like these for your business?
      </h2>
      <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
        Describe any topic in plain English and get an AI-powered intelligence
        brief — no keywords, no filters, just tell it what to watch for.
      </p>
      <Button asChild data-testid="explore-bottom-cta-button">
        <Link href="/signup?next=/explore">Get Started Free</Link>
      </Button>
    </section>
  );
}
