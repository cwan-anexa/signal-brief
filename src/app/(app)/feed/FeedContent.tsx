"use client";

import { useEffect, useState } from "react";
import { type DigestRequest } from "@/contracts/news";
import { EmptyState } from "./EmptyState";
import { DigestView } from "./DigestView";

export function FeedContent() {
  const [preferences, setPreferences] = useState<DigestRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Read preferences from localStorage
    try {
      const prefsData = localStorage.getItem("prefs");
      if (prefsData) {
        const prefs = JSON.parse(prefsData);
        if (prefs.v1) {
          setPreferences(prefs.v1);
        }
      }
    } catch (error) {
      console.error("Failed to load preferences:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!preferences || preferences.topics.length === 0) {
    return <EmptyState />;
  }

  return <DigestView preferences={preferences} />;
}
