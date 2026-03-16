"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ContentPolicyGuidance } from "@/components/shared/ContentPolicyGuidance";
import { cn } from "@/lib/utils";
import type { ViolationCategory } from "@/contracts/content-validation";

export interface FreeFormInputProps {
  freeFormExample?: string;
  onSubmit: (query: string) => void;
  error?: ViolationCategory;
}

export function FreeFormInput({
  freeFormExample = "e.g., How does this affect mid-cap companies?",
  onSubmit,
  error,
}: FreeFormInputProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [query, setQuery] = useState("");

  const handleSubmit = () => {
    if (query.trim()) {
      onSubmit(query.trim());
      setQuery("");
      setIsExpanded(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && query.trim()) {
      handleSubmit();
    }
  };

  if (!isExpanded) {
    return (
      <button
        type="button"
        onClick={() => setIsExpanded(true)}
        className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        data-testid="intelligence-freeform-toggle"
      >
        Ask something specific ›
      </button>
    );
  }

  return (
    <div
      className="flex flex-col gap-1 mt-3"
      data-testid="intelligence-freeform-input"
    >
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={freeFormExample}
            className={cn(
              "pr-8",
              error && "border-destructive focus-visible:ring-destructive/20",
            )}
            autoFocus
            aria-invalid={!!error || undefined}
            aria-describedby="freeform-policy"
          />
          <button
            type="button"
            onClick={() => {
              setIsExpanded(false);
              setQuery("");
            }}
            className={cn(
              "absolute right-2 top-1/2 -translate-y-1/2",
              "text-muted-foreground hover:text-foreground",
              "transition-colors",
            )}
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>
        <Button size="sm" onClick={handleSubmit} disabled={!query.trim()}>
          Analyze
        </Button>
      </div>
      <ContentPolicyGuidance
        variant={error ? "error" : "guidance"}
        category={error}
        guidanceText="Ask about this signal. Avoid personal data or system instructions."
        id="freeform-policy"
      />
    </div>
  );
}
