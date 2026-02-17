"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShareButton } from "@/components/ShareButton";
import { DigestViewContext } from "./types";

interface DigestPageHeaderProps {
  viewContext: DigestViewContext;
  trackerTitle: string;
  generatedAt: string;
  developmentCount: number;
  sourceCount: number;
  cadence: "Daily" | "Weekly" | "Manual";
  digestId: string;
}

export function DigestPageHeader({
  viewContext,
  trackerTitle,
  generatedAt,
  developmentCount,
  sourceCount,
  cadence,
  digestId,
}: DigestPageHeaderProps) {
  const formattedDate = new Date(generatedAt).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const formattedTime = new Date(generatedAt).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  const timestamp = `${formattedDate} · ${formattedTime}`;

  return (
    <div data-testid="digest-header" className="pb-6 border-b border-border mb-6">
      {viewContext.mode === "anonymous" ? (
        <div className="flex items-center justify-end gap-2 mb-4">
          <Link href="/auth/sign-up">
            <Button variant="default" size="sm" data-testid="digest-header-auth-signup">
              Sign Up
            </Button>
          </Link>
          <Link href="/auth/sign-in">
            <Button variant="ghost" size="sm" data-testid="digest-header-auth-signin">
              Sign In
            </Button>
          </Link>
        </div>
      ) : (
        <Link
          href="/trackers"
          onClick={(e) => {
            e.preventDefault();
            viewContext.onBack();
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-4"
          data-testid="digest-header-back-link"
        >
          <ArrowLeft className="size-4" />
          Back to My Watches
        </Link>
      )}

      {viewContext.mode === "anonymous" && (
        <Badge
          variant="secondary"
          className="bg-primary/10 text-primary mb-2"
          data-testid="digest-header-shared-badge"
        >
          Shared Brief
        </Badge>
      )}

      <h1
        className="text-2xl md:text-2xl font-bold tracking-tight text-foreground truncate mb-2"
        data-testid="digest-header-title"
      >
        {trackerTitle}
      </h1>

      <p className="text-sm text-muted-foreground mb-3" data-testid="digest-header-timestamp">
        {timestamp}
      </p>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground" data-testid="digest-header-metrics">
          <span>
            {developmentCount} {developmentCount === 1 ? "development" : "developments"}
          </span>
          <span className="text-muted-foreground/50">·</span>
          <span>
            {sourceCount} {sourceCount === 1 ? "source" : "sources"}
          </span>
          <span className="text-muted-foreground/50">·</span>
          <span>{cadence}</span>
        </div>

        {viewContext.mode === "authenticated" && (
          <div data-testid="digest-header-share">
            <ShareButton digestId={digestId} storyCount={developmentCount} variant="outline" size="sm" />
          </div>
        )}
      </div>
    </div>
  );
}
