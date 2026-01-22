"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type DigestRequest } from "@/contracts/news";

export default function FeedPage() {
  const [preferences, setPreferences] = useState<DigestRequest | null>(null);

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
    }
  }, []);

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Your Feed</h1>
          <p className="mt-2 text-muted-foreground">
            Personalized news digests tailored to your interests
          </p>
        </div>

        {/* Display persisted preferences for verification */}
        {preferences && preferences.topics.length > 0 && (
          <Card className="mb-8 border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="text-lg">Your Topics (from localStorage)</CardTitle>
              <CardDescription>
                These are your persisted preferences from onboarding
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {preferences.topics.map((topic, index) => (
                  <div
                    key={index}
                    className="rounded-md border bg-background p-3 text-sm"
                  >
                    <div className="font-medium">{topic.topic}</div>
                    <div className="mt-1 flex gap-4 text-xs text-muted-foreground">
                      <span>Locale: {topic.locale}</span>
                      <span>Timeframe: {topic.timeframe}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {!preferences && (
          <Card className="mb-8 border-muted">
            <CardContent className="pt-6">
              <p className="text-center text-sm text-muted-foreground">
                No preferences found. Complete onboarding to get started.
              </p>
            </CardContent>
          </Card>
        )}
        
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="h-48">
              <CardHeader>
                <CardTitle className="text-lg">Story {i}</CardTitle>
                <CardDescription>Placeholder story card</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Story content will appear here...
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
