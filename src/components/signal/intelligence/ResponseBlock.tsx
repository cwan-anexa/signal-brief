"use client";

import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import type { IntelligenceResponse, Tier } from "./types";

export interface ResponseBlockProps {
  query: string;
  response: IntelligenceResponse;
  tier: Tier;
  onDeepen?: () => void;
}

export function ResponseBlock({
  query,
  response,
  tier,
  onDeepen,
}: ResponseBlockProps) {
  const isInstant = tier === "instant";
  const isDeep = tier === "deep";

  return (
    <div
      className={cn(
        "bg-muted/30 rounded-lg p-5 border mt-4 mb-4",
        isInstant && "border-border/50",
        isDeep && "border-primary/30"
      )}
      data-testid="intelligence-response-block"
    >
      {/* Header with query and tier badge */}
      <div className="mb-4 pb-3 border-b border-border/30">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              YOUR QUERY
            </div>
            <div className="text-sm font-medium text-foreground mt-1">
              {query}
            </div>
          </div>
          <div
            className={cn(
              "text-xs font-medium whitespace-nowrap shrink-0",
              isInstant && "text-muted-foreground",
              isDeep && "text-primary"
            )}
          >
            {isInstant ? "INSTANT ANALYSIS" : "DEEP RESEARCH 🔍"}
          </div>
        </div>
      </div>

      {/* Analysis section */}
      <div className="space-y-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            ANALYSIS
          </div>
          <div className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
            {response.analysis}
          </div>
        </div>

        {/* Implications section (optional) */}
        {response.implications && response.implications.length > 0 && (
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              IMPLICATIONS
            </div>
            <ul className="space-y-1.5 text-sm leading-relaxed text-foreground">
              {response.implications.map((implication, index) => (
                <li key={index} className="flex gap-2">
                  <span className="text-muted-foreground shrink-0">•</span>
                  <span>{implication}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Bottom line section */}
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            BOTTOM LINE
          </div>
          <div className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
            {response.bottomLine}
          </div>
        </div>

        {/* Web sources section (Deep Research only) */}
        {isDeep && response.webSources && response.webSources.length > 0 && (
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              WEB SOURCES
            </div>
            <ul className="space-y-1.5 text-sm text-foreground">
              {response.webSources.map((source, index) => (
                <li key={index} className="flex gap-2">
                  <span className="text-muted-foreground shrink-0">•</span>
                  <span>
                    {source.publisher}: &quot;{source.title}&quot; —{" "}
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      {new URL(source.url).hostname.replace("www.", "")}
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Deepen CTA (Instant Analysis only) */}
      {isInstant && onDeepen && (
        <div className="border-t border-border/30 pt-3 mt-3">
          <button
            type="button"
            onClick={onDeepen}
            data-testid="deepen-research-button"
            className="text-sm font-medium text-primary hover:text-primary/80 transition-colors flex items-center gap-1.5"
          >
            <Search className="size-3.5" />
            Deepen with web research · 10 credits
          </button>
        </div>
      )}
    </div>
  );
}
