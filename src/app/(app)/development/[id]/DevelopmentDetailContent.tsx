"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { type DigestRequest, type KeyDevelopment } from "@/contracts/digest";

interface DevelopmentDetailContentProps {
  developmentId: string;
}

export function DevelopmentDetailContent({ developmentId }: DevelopmentDetailContentProps) {
  const [development, setDevelopment] = useState<KeyDevelopment | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDevelopment() {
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

        // Find the development in the digest
        const foundDevelopment = digest.developments?.find((d: KeyDevelopment) => d.id === developmentId);

        if (!foundDevelopment) {
          setError("Development not found in current digest.");
          setIsLoading(false);
          return;
        }

        setDevelopment(foundDevelopment);
      } catch (err) {
        console.error("Failed to load development:", err);
        setError("Failed to load development. Please try again.");
      } finally {
        setIsLoading(false);
      }
    }

    loadDevelopment();
  }, [developmentId]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Loading Development...</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12">
            <p className="text-muted-foreground">Loading development details...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !development) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Development Not Found</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">{error || "The development you're looking for doesn't exist."}</p>
          <Link href="/feed">
            <Button variant="outline">Back to Feed</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const publishedDate = development.publishedAt ? new Date(development.publishedAt) : new Date();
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
        {development.imageUrl && (
          <div className="relative h-64 w-full overflow-hidden rounded-t-xl sm:h-96">
            <img
              src={development.imageUrl}
              alt={development.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <CardTitle className="text-3xl flex-1">{development.title}</CardTitle>
            <Badge variant="secondary" className="shrink-0">
              Based on {development.sourceCount} {development.sourceCount === 1 ? 'source' : 'sources'}
            </Badge>
          </div>
          <CardDescription className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <span>{development.sources[0]?.publisher ?? "Unknown Source"}</span>
              <span className="text-muted-foreground">•</span>
              <span>{formattedDate}</span>
            </div>
            {development.topics && development.topics.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {development.topics.map((topic) => (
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
          {development.fullSummary && development.fullSummary.length > 0 && (
            <div>
              <h2 className="mb-3 text-xl font-semibold">Summary</h2>
              <ul className="list-disc space-y-2 pl-5 text-muted-foreground leading-relaxed">
                {development.fullSummary.map((bullet, index) => (
                  <li key={index}>{bullet}</li>
                ))}
              </ul>
            </div>
          )}

          {development.whyItMatters && development.whyItMatters.length > 0 && (
            <div>
              <h2 className="mb-3 text-xl font-semibold">Why It Matters</h2>
              <ul className="list-disc space-y-2 pl-5 text-muted-foreground leading-relaxed">
                {development.whyItMatters.map((bullet, index) => (
                  <li key={index}>{bullet}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <h2 className="mb-3 text-xl font-semibold">Sources</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              This development is based on {development.sourceCount} {development.sourceCount === 1 ? 'source' : 'sources'}:
            </p>
            <div className="space-y-2">
              {development.sources.map((source, index) => (
                <a
                  key={index}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-lg border p-4 transition-colors hover:bg-accent"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{source.publisher || "Unknown Publisher"}</p>
                      {source.title && (
                        <p className="text-sm text-muted-foreground truncate">{source.title}</p>
                      )}
                      <p className="text-xs text-muted-foreground/70 truncate mt-1">{source.url}</p>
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
                      className="text-muted-foreground shrink-0 ml-4"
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
            <Link href={`/development/${developmentId}/chat`}>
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
