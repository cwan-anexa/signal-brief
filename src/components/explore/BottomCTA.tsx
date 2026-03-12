"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routing/routes";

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
          Need something specific to your business?
        </h2>
        <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
          Describe what matters in plain English — a competitor move, a
          regulation change, a market shift. We filter the noise and deliver
          what matters, automatically.
        </p>
        <Button asChild data-testid="explore-bottom-cta-button">
          <Link href="/briefs">Create Your Brief</Link>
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
        Want briefs like these for your business?
      </h2>
      <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
        Describe any topic in plain English and get a structured intelligence
        brief — no keywords, no filters, just describe what matters.
      </p>
      <Button asChild data-testid="explore-bottom-cta-button">
        <Link href={routes.signUpWithNext("/explore")}>Get Started Free</Link>
      </Button>
    </section>
  );
}
