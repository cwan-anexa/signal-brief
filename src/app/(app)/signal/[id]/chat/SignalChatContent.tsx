"use client";

import { useState, useEffect, useRef } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { type KeyDevelopment } from "@/contracts/digest";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface SignalChatContentProps {
  signalId: string;
  digestId?: string;
}

export function SignalChatContent({
  signalId,
  digestId,
}: SignalChatContentProps) {
  const [development, setDevelopment] = useState<KeyDevelopment | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isRequestInFlightRef = useRef(false);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Load signal on mount
  useEffect(() => {
    async function loadSignal() {
      // Prevent duplicate requests (React 19 Strict Mode double-mount)
      if (isRequestInFlightRef.current) {
        return;
      }
      isRequestInFlightRef.current = true;

      try {
        if (!digestId) {
          // No digestId provided - cannot load signal without digest context
          setError("This chat must be accessed from a brief page.");
          setIsInitializing(false);
          return;
        }

        // Fetch existing digest by ID
        const response = await fetch(`/api/brief/${digestId}`);
        if (!response.ok) {
          throw new Error("Failed to fetch brief");
        }
        const result = await response.json();
        if (!result.success || !result.data) {
          throw new Error(result.message || "Failed to load brief");
        }
        const digest = result.data;

        const foundDevelopment = digest.signals?.find(
          (d: KeyDevelopment) => d.id === signalId,
        );

        if (!foundDevelopment) {
          setError("Signal not found.");
          setIsInitializing(false);
          return;
        }

        setDevelopment(foundDevelopment);
      } catch (err) {
        console.error("Failed to load signal:", err);
        setError("Failed to load signal. Please try again.");
      } finally {
        setIsInitializing(false);
        isRequestInFlightRef.current = false;
      }
    }

    loadSignal();
  }, [signalId, digestId]);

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
        content: `I understand you're asking about "${trimmedInput}". This is a simulated response. In the full implementation, I would analyze the signal "${development?.title}" and provide detailed answers based on the content and sources.`,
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
            <p className="text-muted-foreground">Loading signal and chat...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !development) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Signal Not Found</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            {error || "The signal you're looking for doesn't exist."}
          </p>
          <div className="flex gap-2">
            <Link href="/feed">
              <Button variant="outline">Back to Feed</Button>
            </Link>
            <Link
              href={`/signal/${signalId}${digestId ? `?digestId=${digestId}` : ""}`}
            >
              <Button variant="outline">View Signal</Button>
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
              <CardDescription className="mt-1 line-clamp-1">
                {development.title}
              </CardDescription>
            </div>
            <Link
              href={`/signal/${signalId}${digestId ? `?digestId=${digestId}` : ""}`}
            >
              <Button variant="ghost" size="sm">
                Back to Signal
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
                  <p className="text-lg font-medium text-muted-foreground">
                    No messages yet
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Ask a question about this signal to get started.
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
                      message.role === "user" ? "justify-end" : "justify-start",
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[80%] rounded-lg px-4 py-2",
                        message.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground",
                      )}
                    >
                      <p className="whitespace-pre-wrap break-words">
                        {message.content}
                      </p>
                      <p
                        className={cn(
                          "mt-1 text-xs",
                          message.role === "user"
                            ? "text-primary-foreground/70"
                            : "text-muted-foreground",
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
              placeholder="Ask a question about this signal..."
              disabled={isLoading}
              className="flex-1"
            />
            <Button
              onClick={handleSendMessage}
              disabled={isLoading || !input.trim()}
            >
              Send
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
