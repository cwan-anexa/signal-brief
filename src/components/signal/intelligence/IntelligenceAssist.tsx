"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SectionLabel } from "@/components/signal/SectionLabel";
import { PromptButtons } from "./PromptButtons";
import { FreeFormInput } from "./FreeFormInput";
import { ResponseBlock } from "./ResponseBlock";
import { FollowUpButtons } from "./FollowUpButtons";
import { AnonymousOverlay } from "./AnonymousOverlay";
import { generateIntelligentResponse } from "@/app/actions/intelligence-assist-actions";
import type { IntelligenceResponse, SuggestedFollowUp, Tier } from "./types";
import { routes } from "@/lib/routing";

export interface IntelligenceAssistProps {
  developmentId: string;
  briefId: string;
  isCuratedTracker: boolean;
  suggestedFollowUps?: SuggestedFollowUp[];
  freeFormExample?: string;
  isAuthenticated: boolean;
}

interface ResponseWithQuery {
  query: string;
  response: IntelligenceResponse;
  tier: Tier;
}

export function IntelligenceAssist({
  developmentId,
  briefId,
  isCuratedTracker,
  suggestedFollowUps,
  freeFormExample,
  isAuthenticated,
}: IntelligenceAssistProps) {
  const router = useRouter();
  const [responses, setResponses] = useState<ResponseWithQuery[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showOverlay, setShowOverlay] = useState(false);

  const handleQuery = async (
    query: string,
    tier: Tier = "instant",
    replaceLastIndex?: number,
  ) => {
    // Show overlay if not authenticated
    if (!isAuthenticated) {
      setShowOverlay(true);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Call server action instead of API endpoint
      const result = await generateIntelligentResponse({
        developmentId,
        briefId,
        promptKey: query, // Use query as promptKey for tracking
        query,
        tier,
        conversationHistory: undefined, // TODO: Support conversation history
      });

      if (!result.success) {
        // Handle error cases
        if (result.code === "UNAUTHORIZED") {
          setShowOverlay(true);
          return;
        }
        throw new Error(result.error);
      }

      const newResponse: ResponseWithQuery = {
        query,
        response: result.data,
        tier,
      };

      setResponses((prev) => {
        if (replaceLastIndex !== undefined) {
          // Replace the response at the specified index (for deepen flow)
          const newResponses = [...prev];
          newResponses[replaceLastIndex] = newResponse;
          return newResponses;
        } else {
          // Add new response
          const updated = [...prev, newResponse];
          // Keep max 5 visible
          return updated.slice(-5);
        }
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handlePromptClick = (promptKey: string) => {
    // Map prompt keys to queries
    const queryMap: Record<string, string> = {
      missing: "What are we missing?",
      quantify: "Quantify the impact",
      industry: "Impact on my industry",
    };

    const query = queryMap[promptKey] || promptKey;
    handleQuery(query);
  };

  const handleDeepen = (index: number) => {
    const response = responses[index];
    if (response) {
      handleQuery(response.query, "deep", index);
    }
  };

  const handleFollowUpClick = (question: string) => {
    handleQuery(question);
  };

  const handleSignUp = () => {
    router.push(routes.signup());
  };

  // Get follow-ups from the most recent response
  const latestFollowUps = responses[responses.length - 1]?.response.followUps;

  return (
    <section
      className="relative mt-10"
      data-testid="intelligence-assist-section"
    >
      {showOverlay && <AnonymousOverlay onSignUp={handleSignUp} />}

      <SectionLabel label="Intelligence Assist" />
      <p className="text-sm text-muted-foreground mb-4">
        Get deeper analysis on this signal.
      </p>

      <PromptButtons
        isCuratedTracker={isCuratedTracker}
        suggestedFollowUps={suggestedFollowUps}
        onPromptClick={handlePromptClick}
      />

      {/* Loading state */}
      {loading && (
        <div className="mt-4 text-sm text-muted-foreground">Analyzing...</div>
      )}

      {/* Error state */}
      {error && (
        <div className="mt-4 text-sm text-destructive">Error: {error}</div>
      )}

      {/* Responses */}
      {responses.map((item, index) => (
        <div key={index}>
          <ResponseBlock
            query={item.query}
            response={item.response}
            tier={item.tier}
            onDeepen={
              item.tier === "instant" ? () => handleDeepen(index) : undefined
            }
          />

          {/* Follow-ups after the most recent response */}
          {index === responses.length - 1 && latestFollowUps && (
            <div className="mt-3">
              <FollowUpButtons
                followUps={latestFollowUps}
                onFollowUpClick={handleFollowUpClick}
              />
            </div>
          )}
        </div>
      ))}

      {/* Free-form input at the bottom */}
      <div className="mt-3">
        <FreeFormInput
          freeFormExample={freeFormExample}
          onSubmit={(query) => handleQuery(query)}
        />
      </div>
    </section>
  );
}
