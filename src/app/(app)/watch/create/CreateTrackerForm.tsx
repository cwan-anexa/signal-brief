"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { routes } from "@/lib/routing";

// Legacy locale and timeframe types for this form
// NOTE: This form should eventually be replaced by WatchForm with enriched settings
type Locale = "en-US" | "en-GB" | "es-ES" | "fr-FR" | "de-DE" | "it-IT" | "pt-BR" | "ja-JP" | "zh-CN" | "ko-KR";
type Timeframe = "1h" | "6h" | "24h" | "7d" | "30d";

const LOCALES: { value: Locale; label: string }[] = [
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "es-ES", label: "Spanish" },
  { value: "fr-FR", label: "French" },
  { value: "de-DE", label: "German" },
  { value: "it-IT", label: "Italian" },
  { value: "pt-BR", label: "Portuguese (BR)" },
  { value: "ja-JP", label: "Japanese" },
  { value: "zh-CN", label: "Chinese (Simplified)" },
  { value: "ko-KR", label: "Korean" },
];

const TIMEFRAMES: { value: Timeframe; label: string }[] = [
  { value: "1h", label: "Last hour" },
  { value: "6h", label: "Last 6 hours" },
  { value: "24h", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
];

type TopicState = {
  topic: string;
  locale: Locale;
  timeframe: Timeframe;
};

export default function CreateTrackerForm() {
  const router = useRouter();
  const [topic, setTopic] = useState<TopicState>({
    topic: "",
    locale: "en-US",
    timeframe: "24h",
  });
  const [error, setError] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateTopic = (field: keyof TopicState, value: string | Locale | Timeframe) => {
    setTopic((prev) => ({
      ...prev,
      [field]: value,
    }));
    // Clear error when user starts typing
    if (error) {
      setError("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    // Validate topic
    if (!topic.topic.trim()) {
      setError("Topic is required");
      setIsSubmitting(false);
      return;
    }

    if (topic.topic.length > 50) {
      setError("Topic must be 50 characters or less");
      setIsSubmitting(false);
      return;
    }

    // Extract country from locale
    const country = topic.locale.split('-')[1] || 'US';

    // Map old timeframe to new format
    const timeframeMap: Record<string, "today" | "24h" | "7d"> = {
      '1h': '24h',
      '6h': '24h',
      '24h': '24h',
      '7d': '7d',
      '30d': '7d',
    };

    // NOTE: This form is legacy and should be replaced by WatchForm with enriched settings
    // Build request body with enriched settings format
    const requestBody = {
      title: topic.topic.trim(),
      description: null,
      settings: {
        watchFor: topic.topic.trim(),
        whyItMatters: "",
        industry: "",
        actionsFor: "",
        geographicFocus: country.toLowerCase(),
      },
      template_type: "daily_digest",
    };

    // Call API
    try {
      const response = await fetch("/api/trackers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        if (response.status === 403) {
          setError("You've reached your tracker limit. Upgrade your plan to create more trackers.");
          setIsSubmitting(false);
          return;
        }
        throw new Error("Failed to create tracker");
      }

      // Navigate to trackers page on success
      router.push(routes.trackers());
    } catch (err) {
      console.error("Failed to create tracker:", err);
      setError("Failed to create tracker. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-16 sm:px-6 lg:px-8" data-testid="tracker-create-loaded">
      <div className="mx-auto max-w-2xl">
        <Card className="border-0 shadow-lg">
          <CardHeader className="space-y-4 text-center">
            <CardTitle className="text-3xl font-bold tracking-tight sm:text-4xl">
              Create Tracker
            </CardTitle>
            <CardDescription className="text-base text-muted-foreground">
              Create a custom tracker to monitor topics you care about
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-4 rounded-lg border p-4">
                <div className="space-y-2">
                  <label
                    htmlFor="topic"
                    className="text-sm font-medium leading-none"
                  >
                    Topic
                  </label>
                  <Input
                    id="topic"
                    type="text"
                    placeholder="e.g., Artificial Intelligence, Climate Change"
                    value={topic.topic}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value.length <= 50) {
                        updateTopic("topic", value);
                      }
                    }}
                    maxLength={50}
                    className={cn(
                      error && "border-destructive focus-visible:ring-destructive/20"
                    )}
                  />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className={cn(error && "text-destructive")}>
                      {error || ""}
                    </span>
                    <span>
                      {topic.topic.length}/50
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label
                      htmlFor="locale"
                      className="text-sm font-medium leading-none"
                    >
                      Locale
                    </label>
                    <Select
                      id="locale"
                      value={topic.locale}
                      onChange={(e) =>
                        updateTopic("locale", e.target.value as Locale)
                      }
                    >
                      {LOCALES.map((locale) => (
                        <option key={locale.value} value={locale.value}>
                          {locale.label}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="timeframe"
                      className="text-sm font-medium leading-none"
                    >
                      Timeframe
                    </label>
                    <Select
                      id="timeframe"
                      value={topic.timeframe}
                      onChange={(e) =>
                        updateTopic("timeframe", e.target.value as Timeframe)
                      }
                    >
                      {TIMEFRAMES.map((timeframe) => (
                        <option key={timeframe.value} value={timeframe.value}>
                          {timeframe.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-w-24"
                >
                  {isSubmitting ? "Saving..." : "Continue"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
