"use client";

/**
 * Test Digest Form - Development Tool
 *
 * Client component for testing OpenAI digest generation with custom models
 * and reasoning strengths. Provides a two-column interface with input fields
 * on the left and JSON output with syntax highlighting on the right.
 */

import { useState, useTransition } from "react";
import { testDigestGeneration } from "@/app/actions/test-digest-actions";

interface FormData {
  trackerDescription: string;
  country: string;
  city: string;
  industry: string;
  role: string;
  companySize: string;
  model: string;
  reasoningStrength: "" | "low" | "medium" | "high";
  timeframe: "today" | "24h" | "7d";
  maxStories: number;
}

interface OutputData {
  data?: any;
  duration?: number;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
  error?: string;
  details?: string;
}

export function TestDigestForm() {
  const [isPending, startTransition] = useTransition();
  const [formData, setFormData] = useState<FormData>({
    trackerDescription: "AI developments in healthcare",
    country: "US",
    city: "San Francisco",
    industry: "Healthcare",
    role: "Executive",
    companySize: "201-500",
    model: "gpt-4o-mini",
    reasoningStrength: "",
    timeframe: "7d",
    maxStories: 5,
  });
  const [output, setOutput] = useState<OutputData | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      try {
        const result = await testDigestGeneration({
          trackerDescription: formData.trackerDescription,
          country: formData.country,
          city: formData.city || undefined,
          industry: formData.industry || undefined,
          role: formData.role || undefined,
          companySize: formData.companySize || undefined,
          model: formData.model,
          reasoningStrength: formData.reasoningStrength || undefined,
          timeframe: formData.timeframe,
          maxStories: formData.maxStories,
        });

        if (result.success) {
          setOutput({
            data: result.data,
            duration: result.duration,
            usage: result.usage,
          });
        } else {
          setOutput({
            error: result.error,
            details: result.details,
          });
        }
      } catch (error) {
        setOutput({
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    });
  };

  const handleClearOutput = () => {
    setOutput(null);
  };

  const handleCopyJSON = () => {
    if (output?.data) {
      navigator.clipboard.writeText(JSON.stringify(output.data, null, 2));
    }
  };

  const developmentCount = output?.data?.developments?.length ?? 0;
  const totalSources =
    output?.data?.developments?.reduce(
      (acc: number, dev: any) => acc + (dev.sourceCount ?? 0),
      0,
    ) ?? 0;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-7xl">
        <h1 className="mb-6 text-3xl font-bold text-gray-900">
          OpenAI Digest Generation Tester
        </h1>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left Column: Input Form */}
          <div className="rounded-lg border border-gray-200 bg-white p-6">
            <h2 className="mb-4 text-xl font-semibold text-gray-900">
              Input Configuration
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Tracker Configuration */}
              <div>
                <label
                  htmlFor="trackerDescription"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Tracker Description
                </label>
                <textarea
                  id="trackerDescription"
                  value={formData.trackerDescription}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      trackerDescription: e.target.value,
                    })
                  }
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  rows={3}
                  placeholder="e.g., AI developments in healthcare"
                  required
                />
              </div>

              {/* Locale */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="country"
                    className="mb-1 block text-sm font-medium text-gray-700"
                  >
                    Country (ISO 3166-1)
                  </label>
                  <input
                    type="text"
                    id="country"
                    value={formData.country}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        country: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="US"
                    maxLength={2}
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="city"
                    className="mb-1 block text-sm font-medium text-gray-700"
                  >
                    City (Optional)
                  </label>
                  <input
                    type="text"
                    id="city"
                    value={formData.city}
                    onChange={(e) =>
                      setFormData({ ...formData, city: e.target.value })
                    }
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="San Francisco"
                  />
                </div>
              </div>

              {/* Personalization Context */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-900">
                  Personalization Context
                </h3>
                <div>
                  <label
                    htmlFor="industry"
                    className="mb-1 block text-sm font-medium text-gray-700"
                  >
                    Industry
                  </label>
                  <input
                    type="text"
                    id="industry"
                    value={formData.industry}
                    onChange={(e) =>
                      setFormData({ ...formData, industry: e.target.value })
                    }
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Healthcare, Technology, Finance..."
                  />
                </div>
                <div>
                  <label
                    htmlFor="role"
                    className="mb-1 block text-sm font-medium text-gray-700"
                  >
                    Role
                  </label>
                  <input
                    type="text"
                    id="role"
                    value={formData.role}
                    onChange={(e) =>
                      setFormData({ ...formData, role: e.target.value })
                    }
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Executive, Manager, Engineer..."
                  />
                </div>
                <div>
                  <label
                    htmlFor="companySize"
                    className="mb-1 block text-sm font-medium text-gray-700"
                  >
                    Company Size
                  </label>
                  <input
                    type="text"
                    id="companySize"
                    value={formData.companySize}
                    onChange={(e) =>
                      setFormData({ ...formData, companySize: e.target.value })
                    }
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="1-10, 51-200, 1000+..."
                  />
                </div>
              </div>

              {/* AI Configuration */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-900">
                  AI Configuration
                </h3>
                <div>
                  <label
                    htmlFor="model"
                    className="mb-1 block text-sm font-medium text-gray-700"
                  >
                    Model
                  </label>
                  <input
                    type="text"
                    id="model"
                    value={formData.model}
                    onChange={(e) =>
                      setFormData({ ...formData, model: e.target.value })
                    }
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="gpt-4o-mini, gpt-4o, o1, o1-mini..."
                    required
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Enter any OpenAI model ID
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="reasoningStrength"
                    className="mb-1 block text-sm font-medium text-gray-700"
                  >
                    Reasoning Strength (Optional)
                  </label>
                  <select
                    id="reasoningStrength"
                    value={formData.reasoningStrength}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        reasoningStrength: e.target.value as
                          | ""
                          | "low"
                          | "medium"
                          | "high",
                      })
                    }
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">None</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                  <p className="mt-1 text-xs text-gray-500">
                    For reasoning models (o1, o1-mini)
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="timeframe"
                      className="mb-1 block text-sm font-medium text-gray-700"
                    >
                      Timeframe
                    </label>
                    <select
                      id="timeframe"
                      value={formData.timeframe}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          timeframe: e.target.value as "today" | "24h" | "7d",
                        })
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="today">Today</option>
                      <option value="24h">24 hours</option>
                      <option value="7d">7 days</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="maxStories"
                      className="mb-1 block text-sm font-medium text-gray-700"
                    >
                      Max Stories
                    </label>
                    <input
                      type="number"
                      id="maxStories"
                      value={formData.maxStories}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          maxStories: parseInt(e.target.value),
                        })
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      min={1}
                      max={10}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isPending ? "Generating..." : "Generate Digest"}
                </button>
                <button
                  type="button"
                  onClick={handleClearOutput}
                  className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Clear Output
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: JSON Output */}
          <div className="rounded-lg border border-gray-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">
                JSON Output
              </h2>
              {output?.data && (
                <button
                  onClick={handleCopyJSON}
                  className="rounded-md border border-gray-300 bg-white px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Copy JSON
                </button>
              )}
            </div>

            {/* Loading State */}
            {isPending && (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="mb-3 h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600 mx-auto"></div>
                  <p className="text-sm text-gray-600">Generating digest...</p>
                </div>
              </div>
            )}

            {/* Error State */}
            {!isPending && output?.error && (
              <div className="rounded-md bg-red-50 p-4">
                <h3 className="mb-2 text-sm font-semibold text-red-800">
                  Error
                </h3>
                <p className="text-sm text-red-700">{output.error}</p>
                {output.details && (
                  <p className="mt-2 text-xs text-red-600">{output.details}</p>
                )}
              </div>
            )}

            {/* Success State */}
            {!isPending && output?.data && (
              <div className="space-y-4">
                {/* Metrics */}
                <div className="grid grid-cols-2 gap-3 rounded-md bg-gray-50 p-4 text-sm">
                  <div>
                    <span className="font-semibold text-gray-700">
                      Duration:
                    </span>{" "}
                    <span className="text-gray-900">
                      {((output.duration ?? 0) / 1000).toFixed(1)}s
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-gray-700">
                      Developments:
                    </span>{" "}
                    <span className="text-gray-900">{developmentCount}</span>
                  </div>
                  {output.usage && (
                    <>
                      <div>
                        <span className="font-semibold text-gray-700">
                          Input Tokens:
                        </span>{" "}
                        <span className="text-gray-900">
                          {output.usage.inputTokens.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-gray-700">
                          Output Tokens:
                        </span>{" "}
                        <span className="text-gray-900">
                          {output.usage.outputTokens.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-gray-700">
                          Total Tokens:
                        </span>{" "}
                        <span className="text-gray-900">
                          {output.usage.totalTokens.toLocaleString()}
                        </span>
                      </div>
                    </>
                  )}
                  <div>
                    <span className="font-semibold text-gray-700">
                      Total Sources:
                    </span>{" "}
                    <span className="text-gray-900">{totalSources}</span>
                  </div>
                </div>

                {/* JSON Output with Syntax Highlighting */}
                <div className="overflow-auto rounded-md bg-gray-900 p-4">
                  <pre className="text-xs">
                    <code className="text-gray-100">
                      <SyntaxHighlightedJSON data={output.data} />
                    </code>
                  </pre>
                </div>
              </div>
            )}

            {/* Empty State */}
            {!isPending && !output && (
              <div className="flex items-center justify-center py-12 text-sm text-gray-500">
                No output yet. Fill in the form and click &quot;Generate
                Digest&quot; to test.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Simple JSON syntax highlighter component
 * Uses color-coded spans for different JSON token types
 */
function SyntaxHighlightedJSON({ data }: { data: any }) {
  const jsonString = JSON.stringify(data, null, 2);

  // Simple regex-based syntax highlighting
  const highlighted = jsonString.split("\n").map((line, i) => {
    // Highlight keys (strings before colons)
    let processedLine = line.replace(
      /"([^"]+)":/g,
      '<span class="text-blue-400">"$1"</span>:',
    );

    // Highlight string values (strings after colons or in arrays)
    processedLine = processedLine.replace(
      /: "([^"]*)"/g,
      ': <span class="text-green-400">"$1"</span>',
    );
    processedLine = processedLine.replace(
      /\["([^"]*)"/g,
      '[<span class="text-green-400">"$1"</span>',
    );

    // Highlight numbers
    processedLine = processedLine.replace(
      /: (\d+)/g,
      ': <span class="text-yellow-400">$1</span>',
    );

    // Highlight booleans and null
    processedLine = processedLine.replace(
      /: (true|false|null)/g,
      ': <span class="text-purple-400">$1</span>',
    );

    return <div key={i} dangerouslySetInnerHTML={{ __html: processedLine }} />;
  });

  return <>{highlighted}</>;
}
