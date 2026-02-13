"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

interface ExploreHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  isAuthenticated: boolean;
}

export function ExploreHeader({
  searchQuery,
  onSearchChange,
  isAuthenticated,
}: ExploreHeaderProps) {
  return (
    <section className="space-y-6" data-testid="explore-header">
      <div className="space-y-2">
        <h1 className="text-4xl font-bold">Explore Intelligence Briefs</h1>
        <p className="text-lg text-muted-foreground">
          Curated trackers built by our research team. Follow for updates,
          or clone and make them your own.
        </p>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search trackers..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10"
          data-testid="explore-search-input"
        />
      </div>

      {/* Anonymous banner */}
      {!isAuthenticated && (
        <div
          className="flex items-center justify-between rounded-lg border bg-muted/30 px-4 py-3"
          data-testid="explore-anon-banner"
        >
          <p className="text-sm text-muted-foreground">
            Tell us what to track in plain English. We filter the noise so
            you can focus on decisions.
          </p>
          <Button asChild size="sm">
            <Link href="/signup?next=/explore">Get Started Free</Link>
          </Button>
        </div>
      )}
    </section>
  );
}
