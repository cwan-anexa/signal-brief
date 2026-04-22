"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShareButton } from "@/components/ShareButton";
import { BriefViewContext } from "./types";

interface BriefPageHeaderProps {
  viewContext: BriefViewContext;
  trackerTitle: string;
  generatedAt: string;
  developmentCount: number;
  sourceCount: number;
  cadence: "Daily" | "Weekly" | "Manual";
  briefId: string;
}

export function BriefPageHeader({
  viewContext,
  trackerTitle,
  generatedAt,
  developmentCount,
  sourceCount,
  cadence,
  briefId,
}: BriefPageHeaderProps) {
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
    <div
      data-testid="brief-header"
      className="pb-6 border-b border-border mb-6"
    >
      {viewContext.mode === "anonymous" ? (
        <div className="flex items-center justify-end gap-2 mb-4">
          <Link href="/sign-up">
            <Button
              variant="default"
              size="sm"
              data-testid="brief-header-auth-signup"
            >
              Sign Up
            </Button>
          </Link>
          <Link href="/sign-in">
            <Button
              variant="ghost"
              size="sm"
              data-testid="brief-header-auth-signin"
            >
              Sign In
            </Button>
          </Link>
        </div>
      ) : (
        <Link
          href="/briefs"
          onClick={(e) => {
            e.preventDefault();
            viewContext.onBack();
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mb-4"
          data-testid="brief-header-back-link"
        >
          <ArrowLeft className="size-4" />
          Back to My Briefs
        </Link>
      )}

      {viewContext.mode === "anonymous" && (
        <Badge
          variant="secondary"
          className="bg-primary/10 text-primary mb-2"
          data-testid="brief-header-shared-badge"
        >
          Shared Brief
        </Badge>
      )}

      <h1
        className="text-2xl md:text-2xl font-bold tracking-tight text-foreground line-clamp-2 mb-2"
        data-testid="brief-header-title"
        title={trackerTitle}
      >
        {trackerTitle}
      </h1>

      <p
        className="text-sm text-muted-foreground mb-3"
        data-testid="brief-header-timestamp"
      >
        {timestamp}
      </p>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div
          className="flex items-center gap-1.5 text-sm text-muted-foreground"
          data-testid="brief-header-metrics"
        >
          <span>
            {developmentCount} {developmentCount === 1 ? "signal" : "signals"}
          </span>
          <span className="text-muted-foreground/50">·</span>
          <span>
            {sourceCount} {sourceCount === 1 ? "source" : "sources"}
          </span>
          <span className="text-muted-foreground/50">·</span>
          <span>{cadence}</span>
        </div>

        {viewContext.mode === "authenticated" && (
          <div data-testid="brief-header-share">
            <ShareButton
              briefId={briefId}
              storyCount={developmentCount}
              variant="outline"
              size="sm"
            />
          </div>
        )}
      </div>
    </div>
  );
}
