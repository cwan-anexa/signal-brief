"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { type DigestRequest, type DigestStory } from "@/contracts/digest";

interface StoryDetailContentProps {
  storyId: string;
}

export function StoryDetailContent({ storyId }: StoryDetailContentProps) {
  const [story, setStory] = useState<DigestStory | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadStory() {
      try {
        // Load preferences from localStorage
        const prefsData = localStorage.getItem("prefs");
        if (!prefsData) {
          setError("No preferences found. Please set up your feed first.");
          setIsLoading(false);
          return;
        }

        const preferences = JSON.parse(prefsData) as DigestRequest;

        if (!preferences.topics || preferences.topics.length === 0) {
          setError("Invalid preferences format.");
          setIsLoading(false);
          return;
        }

        // Fetch the real digest from the API (same as feed page)
        const response = await fetch('/api/digest/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(preferences),
        });

        if (!response.ok) {
          throw new Error('Failed to fetch digest');
        }

        const result = await response.json();

        if (!result.success || !result.data) {
          throw new Error(result.message || 'Failed to load digest');
        }

        const digest = result.data;

        // Find the story in the digest
        const foundStory = digest.stories?.find((s: DigestStory) => s.id === storyId);

        if (!foundStory) {
          setError("Story not found in current digest.");
          setIsLoading(false);
          return;
        }

        setStory(foundStory);
      } catch (err) {
        console.error("Failed to load story:", err);
        setError("Failed to load story. Please try again.");
      } finally {
        setIsLoading(false);
      }
    }

    loadStory();
  }, [storyId]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Loading Story...</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12">
            <p className="text-muted-foreground">Loading story details...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !story) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Story Not Found</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">{error || "The story you're looking for doesn't exist."}</p>
          <Link href="/feed">
            <Button variant="outline">Back to Feed</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const publishedDate = story.publishedAt ? new Date(story.publishedAt) : new Date();
  const formattedDate = publishedDate.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="space-y-6">
      <Card>
        {story.imageUrl && (
          <div className="relative h-64 w-full overflow-hidden rounded-t-xl sm:h-96">
            <img
              src={story.imageUrl}
              alt={story.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <CardHeader>
          <CardTitle className="text-3xl">{story.title}</CardTitle>
          <CardDescription className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <span>{story.sources[0]?.publisher ?? "Unknown Source"}</span>
              <span className="text-muted-foreground">•</span>
              <span>{formattedDate}</span>
            </div>
            {story.topics && story.topics.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {story.topics.map((topic) => (
                  <span
                    key={topic}
                    className="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {story.summary && story.summary.length > 0 && (
            <div>
              <h2 className="mb-3 text-xl font-semibold">Summary</h2>
              <ul className="list-disc space-y-2 pl-5 text-muted-foreground leading-relaxed">
                {story.summary.map((bullet, index) => (
                  <li key={index}>{bullet}</li>
                ))}
              </ul>
            </div>
          )}

          {story.whyItMatters && story.whyItMatters.length > 0 && (
            <div>
              <h2 className="mb-3 text-xl font-semibold">Why It Matters</h2>
              <ul className="list-disc space-y-2 pl-5 text-muted-foreground leading-relaxed">
                {story.whyItMatters.map((bullet, index) => (
                  <li key={index}>{bullet}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <h2 className="mb-3 text-xl font-semibold">Sources</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              The following sources were used to generate this summary:
            </p>
            <div className="space-y-2">
              {story.sources.map((source, index) => (
                <a
                  key={index}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-lg border p-4 transition-colors hover:bg-accent"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{source.publisher}</p>
                      <p className="text-sm text-muted-foreground">{source.url}</p>
                    </div>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-muted-foreground"
                    >
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                  </div>
                </a>
              ))}
            </div>
          </div>

          <div className="pt-4">
            <Link href={`/story/${storyId}/chat`}>
              <Button className="w-full sm:w-auto" size="lg">
                Ask a Question
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
