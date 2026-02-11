"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { type Locale, type Timeframe } from "@/contracts/news";
import { DigestRequestSchema, type DigestRequest } from "@/contracts/digest";
import { cn } from "@/lib/utils";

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

export default function OnboardingPage() {
  const router = useRouter();
  const [topics, setTopics] = useState<TopicState[]>([
    { topic: "", locale: "en-US", timeframe: "24h" },
    { topic: "", locale: "en-US", timeframe: "24h" },
  ]);
  const [errors, setErrors] = useState<{ [key: number]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateTopic = (index: number, field: keyof TopicState, value: string | Locale | Timeframe) => {
    setTopics((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
    // Clear error for this topic when user starts typing
    if (errors[index]) {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated[index];
        return updated;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});

    // Filter out empty topics
    const validTopicNames: string[] = [];
    const newErrors: { [key: number]: string } = {};

    topics.forEach((topicState, index) => {
      if (topicState.topic.trim()) {
        if (topicState.topic.length > 50) {
          newErrors[index] = "Topic must be 50 characters or less";
        } else {
          validTopicNames.push(topicState.topic.trim());
        }
      }
    });

    // Validate at least one topic
    if (validTopicNames.length === 0) {
      setErrors({ 0: "At least one topic is required" });
      setIsSubmitting(false);
      return;
    }

    // Extract locale and timeframe from first topic (all should be same)
    const firstTopic = topics[0];
    const country = firstTopic.locale.split('-')[1] || 'US';

    // Map old timeframe to new format
    const timeframeMap: Record<string, "today" | "24h" | "7d"> = {
      '1h': '24h',
      '6h': '24h',
      '24h': '24h',
      '7d': '7d',
      '30d': '7d',
    };

    // Build new DigestRequest format
    const preferences: DigestRequest = {
      topics: validTopicNames,
      locale: { country },
      timeframe: timeframeMap[firstTopic.timeframe] || '24h',
      maxStories: 5,
    };

    // Validate with new schema
    const result = DigestRequestSchema.safeParse(preferences);
    if (!result.success) {
      // Set general error
      setErrors({ 0: result.error.issues[0]?.message || "Validation failed" });
      setIsSubmitting(false);
      return;
    }

    // Persist to localStorage (directly, no versioning)
    try {
      localStorage.setItem("prefs", JSON.stringify(result.data));

      // Navigate to trackers
      router.push("/trackers");
    } catch (error) {
      console.error("Failed to save preferences:", error);
      setErrors({ 0: "Failed to save preferences. Please try again." });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <Card className="border-0 shadow-lg">
          <CardHeader className="space-y-4 text-center">
            <CardTitle className="text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome to News Aggregator
            </CardTitle>
            <CardDescription className="text-base text-muted-foreground">
              Let&apos;s get you set up with personalized news digests. Configure up to 2 topics to get started.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {topics.map((topicState, index) => (
                <div
                  key={index}
                  className="space-y-4 rounded-lg border p-4"
                >
                  <div className="space-y-2">
                    <label
                      htmlFor={`topic-${index}`}
                      className="text-sm font-medium leading-none"
                    >
                      Topic {index + 1}
                    </label>
                    <Input
                      id={`topic-${index}`}
                      type="text"
                      placeholder="e.g., Artificial Intelligence, Climate Change"
                      value={topicState.topic}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value.length <= 50) {
                          updateTopic(index, "topic", value);
                        }
                      }}
                      maxLength={50}
                      className={cn(
                        errors[index] && "border-destructive focus-visible:ring-destructive/20"
                      )}
                    />
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className={cn(errors[index] && "text-destructive")}>
                        {errors[index] || ""}
                      </span>
                      <span>
                        {topicState.topic.length}/50
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label
                        htmlFor={`locale-${index}`}
                        className="text-sm font-medium leading-none"
                      >
                        Locale
                      </label>
                      <Select
                        id={`locale-${index}`}
                        value={topicState.locale}
                        onChange={(e) =>
                          updateTopic(index, "locale", e.target.value as Locale)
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
                        htmlFor={`timeframe-${index}`}
                        className="text-sm font-medium leading-none"
                      >
                        Timeframe
                      </label>
                      <Select
                        id={`timeframe-${index}`}
                        value={topicState.timeframe}
                        onChange={(e) =>
                          updateTopic(index, "timeframe", e.target.value as Timeframe)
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
              ))}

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
