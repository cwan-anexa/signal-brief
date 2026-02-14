"use client";

/**
 * RecipeShowcaseInput Component
 *
 * Client component for "describe your own" custom tracker input.
 * Submits to signup page with encoded description parameter.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function RecipeShowcaseInput() {
  const [description, setDescription] = useState("");
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!description.trim()) {
      return;
    }

    // Encode description and navigate to signup
    const encoded = encodeURIComponent(description.trim());
    router.push(`/signup?description=${encoded}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col sm:flex-row gap-3"
      data-testid="recipe-showcase-input"
    >
      <Input
        type="text"
        placeholder="E.g., quantum computing breakthroughs affecting cloud providers"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="flex-1"
        data-testid="recipe-showcase-input-field"
      />
      <Button
        type="submit"
        disabled={!description.trim()}
        data-testid="recipe-showcase-submit"
      >
        Get Started Free
      </Button>
    </form>
  );
}
