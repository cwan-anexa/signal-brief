"use client";

import { useState, useEffect, useCallback } from "react";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  type PlaygroundStage,
  type PlaygroundResult,
} from "@/lib/ai/pipelines/brief/v2/playground/run-stage";
import type { BriefOutputV2 } from "@/lib/ai/pipelines/brief/v2/schemas/brief-output";
import type { DevelopmentDetailOutput } from "@/lib/ai/pipelines/brief/v2/schemas/development-detail";
import { RenderedBriefPreview } from "./RenderedBriefPreview";
import { RenderedSignalPreview } from "./RenderedSignalPreview";
import {
  EVIDENCE_PACK_OUTPUT_FIXTURE,
  DEVELOPMENTS_CORE_OUTPUT_FIXTURE,
  BRIEF_OUTPUT_FIXTURE,
  DEVELOPMENT_DETAIL_INPUT_FIXTURE,
  QA_RESPONSE_INPUT_FIXTURE,
} from "@/lib/ai/pipelines/brief/v2/__tests__/fixtures";

// ---------------------------------------------------------------------------
// Types returned by trace API routes
// ---------------------------------------------------------------------------

interface TraceSummary {
  traceId: string;
  createdAt: string;
  stages: string[];
}

interface TraceStage {
  name: string;
  request: unknown;
  response: unknown;
}

interface TraceDetail {
  traceId: string;
  stages: TraceStage[];
}

// ---------------------------------------------------------------------------
// Fixture definitions per stage
// ---------------------------------------------------------------------------

const EVIDENCE_PACK_DEFAULT_INPUT = {
  trackerDescription:
    "Global AI regulation and major model releases affecting enterprise technology decisions",
  geographicFocus: "Global",
  timeframe: "24h",
  maxSources: 10,
  maxFacts: 40,
};

const STAGE_FIXTURES: Record<PlaygroundStage, Record<string, unknown>> = {
  "evidence-pack": {
    default: EVIDENCE_PACK_DEFAULT_INPUT,
  },
  "developments-core": {
    default: { evidence: EVIDENCE_PACK_OUTPUT_FIXTURE },
  },
  "brief-output": {
    default: {
      developments: DEVELOPMENTS_CORE_OUTPUT_FIXTURE,
      topFacts: EVIDENCE_PACK_OUTPUT_FIXTURE.facts,
      userContext: {
        industry: "Technology",
        role: "CTO",
        companySize: "201-1000",
      },
    },
  },
  "development-detail": {
    default: DEVELOPMENT_DETAIL_INPUT_FIXTURE,
  },
  "qa-response": {
    default: QA_RESPONSE_INPUT_FIXTURE,
  },
};

const STAGE_OPTIONS: { value: PlaygroundStage; label: string }[] = [
  { value: "evidence-pack", label: "A — Evidence Pack (web search)" },
  { value: "developments-core", label: "B1 — Developments Core" },
  { value: "brief-output", label: "B2 — Brief Output" },
  { value: "development-detail", label: "C — Development Detail" },
  { value: "qa-response", label: "Q — QA Response" },
];

// ---------------------------------------------------------------------------
// Stage piping: given the source stage's parsed output (+ any cached upstream
// outputs), build the JSON input the target stage expects.
// ---------------------------------------------------------------------------

type CachedOutputs = Partial<Record<PlaygroundStage, unknown>>;

interface PipeTarget {
  target: PlaygroundStage;
  label: string;
  build: (
    sourceOutput: unknown,
    cached: CachedOutputs,
  ) => { input: unknown; missing?: string[] };
}

const STAGE_PIPES: Partial<Record<PlaygroundStage, PipeTarget[]>> = {
  "evidence-pack": [
    {
      target: "developments-core",
      label: "Pipe → B1 (developments-core)",
      build: (out) => ({ input: { evidence: out } }),
    },
  ],
  "developments-core": [
    {
      target: "brief-output",
      label: "Pipe → B2 (brief-output)",
      build: (out, cached) => {
        const evidence = cached["evidence-pack"] as
          | { facts?: unknown[] }
          | undefined;
        const missing = evidence?.facts ? undefined : ["evidence-pack"];
        return {
          input: {
            developments: out,
            topFacts: evidence?.facts ?? [],
            userContext: {
              industry: "Technology",
              role: "CTO",
              companySize: "201-1000",
            },
          },
          missing,
        };
      },
    },
  ],
  "brief-output": [
    {
      target: "development-detail",
      label: "Pipe first card → C (development-detail)",
      build: (out, cached) => {
        const brief = out as BriefOutputV2;
        const evidence = cached["evidence-pack"] as
          | { facts?: unknown[]; sources?: unknown[] }
          | undefined;
        const card = brief.developmentCards?.[0];
        const missing: string[] = [];
        if (!card) missing.push("brief-output (no developmentCards)");
        if (!evidence?.facts || !evidence?.sources)
          missing.push("evidence-pack");
        return {
          input: {
            headline: card?.developmentId ?? "",
            bullets: card ? [card.fullSummary] : [],
            facts: evidence?.facts ?? [],
            sources: evidence?.sources ?? [],
            userContext: {
              industry: "Technology",
              role: "CTO",
              companySize: "201-1000",
            },
          },
          missing: missing.length ? missing : undefined,
        };
      },
    },
  ],
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getDefaultFixtureJson(stage: PlaygroundStage): string {
  const fixture = STAGE_FIXTURES[stage]["default"];
  return JSON.stringify(fixture, null, 2);
}

function formatNumber(n: number | undefined): string {
  if (n === undefined) return "—";
  return n.toLocaleString();
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

interface OutputPanelProps {
  title: string;
  content: string;
  collapsible?: boolean;
  badge?: string;
}

function OutputPanel({
  title,
  content,
  collapsible = false,
  badge,
}: OutputPanelProps) {
  const [collapsed, setCollapsed] = useState(collapsible);

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b px-4 py-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">
            {title}
            {badge && (
              <Badge variant="secondary" className="ml-2 text-xs">
                {badge}
              </Badge>
            )}
          </CardTitle>
          {collapsible && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs"
              onClick={() => setCollapsed((c) => !c)}
            >
              {collapsed ? "Expand" : "Collapse"}
            </Button>
          )}
        </div>
      </CardHeader>
      {!collapsed && (
        <CardContent className="p-0">
          <pre className="max-h-80 overflow-auto p-4 font-mono text-xs whitespace-pre">
            {content || "(empty)"}
          </pre>
        </CardContent>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function PlaygroundClient() {
  const [stage, setStage] = useState<PlaygroundStage>("evidence-pack");
  const [fixture, setFixture] = useState<string>("default");
  const [inputJson, setInputJson] = useState<string>(() =>
    getDefaultFixtureJson("evidence-pack"),
  );
  const [result, setResult] = useState<PlaygroundResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [recentTraces, setRecentTraces] = useState<TraceSummary[]>([]);
  const [selectedTrace, setSelectedTrace] = useState<TraceDetail | null>(null);
  const [loadingTrace, setLoadingTrace] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  // Per-stage cache of most recent successful parsed output — used for piping
  // downstream and (in the case of brief-output) seeding the Rendered tab.
  const [cachedOutputs, setCachedOutputs] = useState<CachedOutputs>({});
  const lastBriefOutput =
    (cachedOutputs["brief-output"] as BriefOutputV2 | undefined) ?? null;
  // Paste-JSON fallback for development-detail Rendered tab when no cached brief-output
  const [pastedBriefJson, setPastedBriefJson] = useState<string>("");
  const [pastedBriefOutput, setPastedBriefOutput] =
    useState<BriefOutputV2 | null>(null);
  const [pastedBriefError, setPastedBriefError] = useState<string | null>(null);

  // Load recent traces on mount
  const refreshTraces = useCallback(async () => {
    try {
      const res = await fetch("/api/dev/v2/traces");
      if (res.ok) {
        const data = (await res.json()) as { traces: TraceSummary[] };
        setRecentTraces(data.traces ?? []);
      }
    } catch {
      // Non-blocking — traces panel is supplementary
    }
  }, []);

  useEffect(() => {
    void refreshTraces();
  }, [refreshTraces]);

  // Stage change: reset everything and load default fixture
  function handleStageChange(newStage: PlaygroundStage) {
    setStage(newStage);
    setFixture("default");
    setInputJson(getDefaultFixtureJson(newStage));
    setResult(null);
    setError(null);
    setParseError(null);
    setSelectedTrace(null);
    setPastedBriefJson("");
    setPastedBriefOutput(null);
    setPastedBriefError(null);
  }

  // Fixture dropdown change: populate inputJson
  function handleFixtureChange(fixtureName: string) {
    setFixture(fixtureName);
    const fixtureData = STAGE_FIXTURES[stage][fixtureName];
    if (fixtureData !== undefined) {
      setInputJson(JSON.stringify(fixtureData, null, 2));
      setParseError(null);
    }
  }

  // Run the stage
  async function handleRun() {
    setParseError(null);
    setError(null);

    let parsed: unknown;
    try {
      parsed = JSON.parse(inputJson);
    } catch (e) {
      setParseError(
        `JSON parse error: ${e instanceof Error ? e.message : String(e)}`,
      );
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch("/api/dev/v2/run-stage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage, input: parsed }),
      });

      const body = (await res.json()) as
        | { success: true; data: PlaygroundResult }
        | { success: false; code: string; message: string };

      if (!body.success) {
        setError(`[${body.code}] ${body.message}`);
      } else {
        setResult(body.data);
        // Cache parsed output keyed by stage — enables Pipe → buttons
        // and seeds the Rendered tab for development-detail.
        if (body.data.parsed !== undefined) {
          setCachedOutputs((prev) => ({
            ...prev,
            [stage]: body.data.parsed,
          }));
        }
        void refreshTraces();
      }
    } catch (e) {
      setError(`Network error: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setLoading(false);
    }
  }

  // Pipe the current parsed output into the input of `pipe.target` and switch
  // the active stage. Uses cachedOutputs to fill any extra upstream data the
  // target stage needs (e.g. B2 needs evidence-pack facts alongside B1).
  function handlePipe(pipe: PipeTarget) {
    if (!result || result.parsed === undefined) return;
    const built = pipe.build(result.parsed, cachedOutputs);
    setStage(pipe.target);
    setFixture("default");
    setInputJson(JSON.stringify(built.input, null, 2));
    setResult(null);
    setError(null);
    setParseError(null);
    setSelectedTrace(null);
    if (built.missing && built.missing.length > 0) {
      setParseError(
        `Heads up — no cached ${built.missing.join(", ")} run; piped with empty placeholders. Run those stages first for a real chain.`,
      );
    }
  }

  // Load a trace by clicking in the recent runs list
  async function handleSelectTrace(traceId: string) {
    if (selectedTrace?.traceId === traceId) {
      setSelectedTrace(null);
      return;
    }
    setLoadingTrace(true);
    try {
      const res = await fetch(`/api/dev/v2/traces/${traceId}`);
      if (res.ok) {
        const data = (await res.json()) as TraceDetail;
        setSelectedTrace(data);
      }
    } catch {
      // Ignore
    } finally {
      setLoadingTrace(false);
    }
  }

  // Fixture options for current stage
  const fixtureOptions = Object.keys(STAGE_FIXTURES[stage]);

  return (
    <div className="min-h-screen">
      {/* Cost warning banner */}
      <Alert
        variant="destructive"
        className="rounded-none border-x-0 border-t-0"
      >
        <AlertTitle className="font-semibold">Dev tool — real cost</AlertTitle>
        <AlertDescription>
          Every run hits real OpenAI (~$0.001–$0.02 per stage). Trace files
          persist in{" "}
          <code className="font-mono text-xs">
            .pipeline-traces/playground-*/
          </code>
          .
        </AlertDescription>
      </Alert>

      {/* Page header */}
      <div className="border-b px-6 py-4">
        <h1 className="text-lg font-semibold">Pipeline Playground</h1>
        <p className="text-muted-foreground text-sm">
          Run a single V2 pipeline stage with arbitrary JSON input. Edit input,
          click Run, inspect prompts and output.
        </p>
      </div>

      {/* Main two-column layout */}
      <div className="flex min-h-[calc(100vh-180px)] gap-0">
        {/* Left column — controls */}
        <div className="flex w-72 shrink-0 flex-col gap-4 border-r p-4">
          {/* Stage selector */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Stage</label>
            <Select
              value={stage}
              onChange={(e) =>
                handleStageChange(e.target.value as PlaygroundStage)
              }
            >
              {STAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>

          {/* Fixture selector */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Fixture</label>
            <Select
              value={fixture}
              onChange={(e) => handleFixtureChange(e.target.value)}
            >
              {fixtureOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
          </div>

          {/* Input JSON textarea */}
          <div className="flex flex-1 flex-col gap-1">
            <label className="text-sm font-medium">Input JSON</label>
            <Textarea
              className="font-mono text-xs min-h-[320px] flex-1 resize-none"
              value={inputJson}
              onChange={(e) => {
                setInputJson(e.target.value);
                setParseError(null);
              }}
              spellCheck={false}
              placeholder="{}"
            />
            {parseError && (
              <p className="text-destructive text-xs">{parseError}</p>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <Button
              onClick={() => void handleRun()}
              disabled={loading}
              className="flex-1"
            >
              {loading ? "Running…" : "Run"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setInputJson("");
                setResult(null);
                setError(null);
                setParseError(null);
              }}
            >
              Clear
            </Button>
          </div>

          {/* Recent runs */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Recent runs</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={() => void refreshTraces()}
              >
                Refresh
              </Button>
            </div>
            {recentTraces.length === 0 ? (
              <p className="text-muted-foreground text-xs">No traces yet.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {recentTraces.slice(0, 10).map((t) => (
                  <li key={t.traceId}>
                    <button
                      className="hover:bg-accent w-full rounded px-2 py-1 text-left font-mono text-xs"
                      onClick={() => void handleSelectTrace(t.traceId)}
                    >
                      <span
                        className={
                          selectedTrace?.traceId === t.traceId
                            ? "text-primary font-semibold"
                            : ""
                        }
                      >
                        {t.traceId}
                      </span>
                      <div className="text-muted-foreground text-xs">
                        {new Date(t.createdAt).toLocaleTimeString()} ·{" "}
                        {t.stages.join(", ")}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right column — output panels */}
        <div className="flex flex-1 flex-col gap-4 overflow-auto p-4">
          {/* API error banner */}
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Run failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {result ? (
            <>
              {/* Usage row */}
              <div className="text-muted-foreground flex items-center gap-3 text-xs">
                <Badge variant="outline">{result.model}</Badge>
                <span>
                  {formatNumber(result.usage?.inputTokens ?? undefined)} in /{" "}
                  {formatNumber(result.usage?.outputTokens ?? undefined)} out
                </span>
                <span>{result.latencyMs.toLocaleString()} ms</span>
                <span className="font-mono">{result.traceId}</span>
              </div>

              {/* Output tabs: Prompts | Parsed | Raw | Rendered */}
              <Tabs defaultValue="parsed">
                <TabsList>
                  <TabsTrigger value="prompts">Prompts</TabsTrigger>
                  <TabsTrigger value="parsed">Parsed</TabsTrigger>
                  <TabsTrigger value="raw">Raw</TabsTrigger>
                  <TabsTrigger value="rendered">Rendered</TabsTrigger>
                </TabsList>

                <TabsContent
                  value="prompts"
                  className="flex flex-col gap-4 mt-4"
                >
                  <OutputPanel
                    title="System Prompt"
                    content={result.systemPrompt}
                  />
                  <OutputPanel
                    title="User Prompt"
                    content={result.userPrompt}
                  />
                </TabsContent>

                <TabsContent
                  value="parsed"
                  className="mt-4 flex flex-col gap-3"
                >
                  <OutputPanel
                    title="Parsed Output"
                    content={JSON.stringify(result.parsed, null, 2)}
                    badge={result.schemaName}
                  />
                  {STAGE_PIPES[result.stage] && (
                    <div className="flex flex-wrap gap-2">
                      {STAGE_PIPES[result.stage]!.map((pipe) => (
                        <Button
                          key={pipe.target}
                          variant="outline"
                          size="sm"
                          onClick={() => handlePipe(pipe)}
                        >
                          {pipe.label}
                        </Button>
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="raw" className="mt-4">
                  <OutputPanel
                    title="Raw Response"
                    content={JSON.stringify(result.raw, null, 2)}
                    collapsible
                  />
                </TabsContent>

                <TabsContent value="rendered" className="mt-4">
                  {result.stage === "brief-output" ? (
                    <RenderedBriefPreview
                      briefOutput={result.parsed as BriefOutputV2}
                    />
                  ) : result.stage === "development-detail" ? (
                    (() => {
                      // Use cached brief-output or fall back to paste textarea
                      const briefOutput = lastBriefOutput ?? pastedBriefOutput;
                      if (!briefOutput) {
                        return (
                          <div className="flex flex-col gap-3">
                            <p className="text-muted-foreground text-xs">
                              To render the signal detail, paste the parent{" "}
                              <strong>brief-output</strong> JSON below. Run{" "}
                              <strong>B2 — Brief Output</strong> first to
                              auto-populate this.
                            </p>
                            <Textarea
                              className="font-mono text-xs min-h-[200px] resize-none"
                              placeholder="Paste brief-output JSON here…"
                              value={pastedBriefJson}
                              onChange={(e) => {
                                setPastedBriefJson(e.target.value);
                                setPastedBriefError(null);
                                try {
                                  const p = JSON.parse(
                                    e.target.value,
                                  ) as BriefOutputV2;
                                  setPastedBriefOutput(p);
                                } catch {
                                  setPastedBriefOutput(null);
                                  if (e.target.value.trim()) {
                                    setPastedBriefError(
                                      "Invalid JSON — paste the full brief-output object.",
                                    );
                                  }
                                }
                              }}
                              spellCheck={false}
                            />
                            {pastedBriefError && (
                              <p className="text-destructive text-xs">
                                {pastedBriefError}
                              </p>
                            )}
                          </div>
                        );
                      }
                      const detailOutput =
                        result.parsed as DevelopmentDetailOutput;
                      const firstCard =
                        briefOutput.developmentCards.find(
                          (c) => c.developmentId === detailOutput.developmentId,
                        ) ?? briefOutput.developmentCards[0];
                      return (
                        <RenderedSignalPreview
                          developmentCard={firstCard}
                          detailOutput={detailOutput}
                        />
                      );
                    })()
                  ) : (
                    <div className="rounded border px-4 py-6 text-center text-sm text-muted-foreground">
                      This stage has no rendered page equivalent — review Parsed
                      instead.
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </>
          ) : (
            !loading && (
              <div className="text-muted-foreground flex flex-1 items-center justify-center text-sm">
                Select a stage, edit the input JSON, then click Run.
              </div>
            )
          )}

          {loading && (
            <div className="text-muted-foreground flex flex-1 items-center justify-center text-sm">
              Running stage — waiting for OpenAI…
            </div>
          )}

          {/* Trace viewer */}
          {selectedTrace && (
            <Card className="gap-0 py-0">
              <CardHeader className="border-b px-4 py-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="font-mono text-sm">
                    Trace: {selectedTrace.traceId}
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs"
                    onClick={() => setSelectedTrace(null)}
                  >
                    Close
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {loadingTrace ? (
                  <p className="text-muted-foreground p-4 text-sm">
                    Loading trace…
                  </p>
                ) : (
                  <div className="divide-y">
                    {selectedTrace.stages.map((s) => (
                      <div key={s.name} className="p-4">
                        <p className="mb-2 font-mono text-xs font-semibold">
                          {s.name}
                        </p>
                        <pre className="max-h-64 overflow-auto font-mono text-xs whitespace-pre">
                          {JSON.stringify(
                            { request: s.request, response: s.response },
                            null,
                            2,
                          )}
                        </pre>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
