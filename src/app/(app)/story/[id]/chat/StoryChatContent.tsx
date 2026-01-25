"use client";

import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { type DigestRequest } from "@/contracts/digest";
import { type DigestStory } from "@/contracts/digest";
import { generateMockDigest, findStoryById } from "@/lib/mockDigest";
import { type TopicConfig, type Locale } from "@/contracts/news";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface StoryChatContentProps {
  storyId: string;
}

export function StoryChatContent({ storyId }: StoryChatContentProps) {
  const [story, setStory] = useState<DigestStory | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Load story on mount
  useEffect(() => {
    try {
      const prefsData = localStorage.getItem("prefs");
      if (!prefsData) {
        setError("No preferences found. Please set up your feed first.");
        setIsInitializing(false);
        return;
      }

      const preferences = JSON.parse(prefsData) as DigestRequest;

      if (!preferences.topics || preferences.topics.length === 0) {
        setError("Invalid preferences format.");
        setIsInitializing(false);
        return;
      }

      // Transform new format → TopicConfig[] for mock generator (temporary)
      const localeString = `en-${preferences.locale.country}` as Locale;

      const timeframeMap: Record<string, "1h" | "6h" | "24h" | "7d" | "30d"> = {
        'today': '24h',
        '24h': '24h',
        '7d': '7d',
      };

      const topicConfigs: TopicConfig[] = preferences.topics.map(topic => ({
        topic,
        locale: localeString,
        timeframe: timeframeMap[preferences.timeframe] || '24h',
      }));

      const digest = generateMockDigest(topicConfigs);
      const foundStory = findStoryById(digest, storyId);

      if (!foundStory) {
        setError("Story not found.");
        setIsInitializing(false);
        return;
      }

      setStory(foundStory);
    } catch (err) {
      console.error("Failed to load story:", err);
      setError("Failed to load story. Please try again.");
    } finally {
      setIsInitializing(false);
    }
  }, [storyId]);

  const handleSendMessage = async () => {
    const trimmedInput = input.trim();
    if (!trimmedInput || isLoading) return;

    // Add user message
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmedInput,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    // Simulate assistant reply with setTimeout
    setTimeout(() => {
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: `I understand you're asking about "${trimmedInput}". This is a simulated response. In the full implementation, I would analyze the story "${story?.title}" and provide detailed answers based on the content and sources.`,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setIsLoading(false);
      inputRef.current?.focus();
    }, 1500);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (isInitializing) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Loading Chat...</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12">
            <p className="text-muted-foreground">Loading story and chat...</p>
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
          <div className="flex gap-2">
            <Link href="/feed">
              <Button variant="outline">Back to Feed</Button>
            </Link>
            <Link href={`/story/${storyId}`}>
              <Button variant="outline">View Story</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-2xl">Ask Questions</CardTitle>
              <CardDescription className="mt-1 line-clamp-1">{story.title}</CardDescription>
            </div>
            <Link href={`/story/${storyId}`}>
              <Button variant="ghost" size="sm">
                Back to Story
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Chat Messages */}
          <div className="flex h-[400px] flex-col gap-4 overflow-y-auto rounded-lg border bg-muted/20 p-4">
            {messages.length === 0 ? (
              <div className="flex h-full items-center justify-center">
                <div className="text-center">
                  <p className="text-lg font-medium text-muted-foreground">No messages yet</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Ask a question about this story to get started.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "flex w-full",
                      message.role === "user" ? "justify-end" : "justify-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[80%] rounded-lg px-4 py-2",
                        message.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground"
                      )}
                    >
                      <p className="whitespace-pre-wrap break-words">{message.content}</p>
                      <p
                        className={cn(
                          "mt-1 text-xs",
                          message.role === "user"
                            ? "text-primary-foreground/70"
                            : "text-muted-foreground"
                        )}
                      >
                        {message.timestamp.toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="rounded-lg bg-muted px-4 py-2">
                      <div className="flex gap-1">
                        <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                        <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                        <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask a question about this story..."
              disabled={isLoading}
              className="flex-1"
            />
            <Button onClick={handleSendMessage} disabled={isLoading || !input.trim()}>
              Send
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
