"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface FreeFormInputProps {
  freeFormExample?: string;
  onSubmit: (query: string) => void;
}

export function FreeFormInput({
  freeFormExample = "e.g., How does this affect mid-cap companies?",
  onSubmit,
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
      className="flex flex-col sm:flex-row gap-2 mt-3"
      data-testid="intelligence-freeform-input"
    >
      <div className="relative flex-1">
        <Input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={freeFormExample}
          className="pr-8"
          autoFocus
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
            "transition-colors"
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
  );
}
