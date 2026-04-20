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
  DEVELOPMENT_DETAIL_INPUT_FIXTURE,
  QA_RESPONSE_INPUT_FIXTURE,
} from "@/lib/ai/pipelines/brief/v2/__tests__/fixtures";
import {
  PLAYGROUND_MODEL,
  STAGE_MAX_OUTPUT_TOKENS,
} from "@/lib/ai/pipelines/brief/v2/playground/stage-configs";
import {
  buildEvidencePackSystemPrompt,
  buildEvidencePackUserMessage,
} from "@/lib/ai/pipelines/brief/v2/prompts/evidence-pack";
import {
  buildDevelopmentsCoreSystemPrompt,
  buildDevelopmentsCoreUserMessage,
} from "@/lib/ai/pipelines/brief/v2/prompts/developments-core";
import {
  buildBriefOutputSystemPrompt,
  buildBriefOutputUserMessage,
} from "@/lib/ai/pipelines/brief/v2/prompts/brief-output";
import {
  buildDevelopmentDetailSystemPrompt,
  buildDevelopmentDetailUserMessage,
} from "@/lib/ai/pipelines/brief/v2/prompts/development-detail";
import {
  buildQAResponseSystemPrompt,
  buildQAResponseUserMessage,
} from "@/lib/ai/pipelines/brief/v2/prompts/qa-response";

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
  timeframe: "7d",
  minSources: 8,
  maxSources: 20,
  maxFacts: 60,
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
          | {
              facts?: Array<{ factId?: string }>;
              sources?: Array<{ sourceId?: string }>;
            }
          | undefined;
        // B1 cache holds the per-development evidenceFactIds / sourceIds — B2
        // cards don't carry them. Mirrors the production filter at
        // stages/development-detail.ts:79-95.
        const b1 = cached["developments-core"] as
          | {
              developments?: Array<{
                developmentId: string;
                headlineNeutral?: string;
                previewBulletsNeutral?: string[];
                evidenceFactIds?: string[];
                sourceIds?: string[];
              }>;
            }
          | undefined;
        const card = brief.developmentCards?.[0];
        const missing: string[] = [];
        if (!card) missing.push("brief-output (no developmentCards)");
        if (!evidence?.facts || !evidence?.sources)
          missing.push("evidence-pack");
        if (!b1?.developments) missing.push("developments-core");

        // Find the matching B1 development for this card to know which
        // facts/sources actually support it.
        const matchingDev = b1?.developments?.find(
          (d) => d.developmentId === card?.developmentId,
        );
        const factIds = new Set(matchingDev?.evidenceFactIds ?? []);
        const sourceIds = new Set(matchingDev?.sourceIds ?? []);

        // If we don't know which facts support this development, fall back to
        // all facts (better than nothing) — surface a hint to the user.
        const useAllEvidence = factIds.size === 0 && sourceIds.size === 0;
        if (useAllEvidence && b1?.developments) {
          missing.push(
            `B1 development "${card?.developmentId}" not found — using full evidence (unfiltered)`,
          );
        }

        const filteredFacts = useAllEvidence
          ? (evidence?.facts ?? [])
          : (evidence?.facts ?? []).filter(
              (f) => f.factId && factIds.has(f.factId),
            );
        const filteredSources = useAllEvidence
          ? (evidence?.sources ?? [])
          : (evidence?.sources ?? []).filter(
              (s) => s.sourceId && sourceIds.has(s.sourceId),
            );

        // Use the B1 neutral headline + bullets if available — they carry the
        // factual content; B2's developmentId alone isn't a useful headline.
        const headline =
          matchingDev?.headlineNeutral ?? card?.developmentId ?? "";
        const bullets =
          matchingDev?.previewBulletsNeutral ?? (card ? card.fullSummary : []);

        return {
          input: {
            headline,
            bullets,
            facts: filteredFacts,
            sources: filteredSources,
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

/**
 * Build {systemPrompt, userPrompt} for a stage from a parsed JSON input.
 * Throws if the input is missing required fields — caller should catch.
 */
function buildPromptsFromInput(
  stage: PlaygroundStage,
  input: Record<string, unknown>,
): { systemPrompt: string; userPrompt: string } {
  switch (stage) {
    case "evidence-pack":
      return {
        systemPrompt: buildEvidencePackSystemPrompt(),
        userPrompt: buildEvidencePackUserMessage(
          String(input.trackerDescription ?? ""),
          String(input.geographicFocus ?? ""),
          String(input.timeframe ?? "7d"),
          Number(input.minSources ?? 8),
          Number(input.maxSources ?? 20),
          Number(input.maxFacts ?? 60),
        ),
      };
    case "developments-core":
      return {
        systemPrompt: buildDevelopmentsCoreSystemPrompt(),
        userPrompt: buildDevelopmentsCoreUserMessage(
          input.evidence as Parameters<
            typeof buildDevelopmentsCoreUserMessage
          >[0],
        ),
      };
    case "brief-output":
      return {
        systemPrompt: buildBriefOutputSystemPrompt(),
        userPrompt: buildBriefOutputUserMessage(
          input.developments as Parameters<
            typeof buildBriefOutputUserMessage
          >[0],
          input.topFacts as Parameters<typeof buildBriefOutputUserMessage>[1],
          input.userContext as Parameters<
            typeof buildBriefOutputUserMessage
          >[2],
        ),
      };
    case "development-detail":
      return {
        systemPrompt: buildDevelopmentDetailSystemPrompt(),
        userPrompt: buildDevelopmentDetailUserMessage(
          String(input.headline ?? ""),
          (input.bullets as string[]) ?? [],
          input.facts as Parameters<
            typeof buildDevelopmentDetailUserMessage
          >[2],
          input.sources as Parameters<
            typeof buildDevelopmentDetailUserMessage
          >[3],
          input.userContext as Parameters<
            typeof buildDevelopmentDetailUserMessage
          >[4],
        ),
      };
    case "qa-response":
      return {
        systemPrompt: buildQAResponseSystemPrompt(),
        userPrompt: buildQAResponseUserMessage(
          String(input.question ?? ""),
          input.facts as Parameters<typeof buildQAResponseUserMessage>[1],
          input.digestContext as Parameters<
            typeof buildQAResponseUserMessage
          >[2],
          input.conversationHistory as Parameters<
            typeof buildQAResponseUserMessage
          >[3],
        ),
      };
  }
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
  const [modelOverride, setModelOverride] = useState<string>("");
  const [maxTokensOverride, setMaxTokensOverride] = useState<string>("");
  // Default effort=medium: extraction-heavy stages (A/Q) and clustering stages
  // (B1/B2/C) all sit in the "medium is the sweet spot" band per Artificial
  // Analysis (Intelligence Index 67 vs 68 for high, ~1.8× cost) and the
  // gpt-5.4 task guide (extract→low-medium, synthesis→medium-high).
  const [reasoningEffort, setReasoningEffort] = useState<string>("medium");
  // Summary defaults to off — it's billed as output tokens. Flip to "auto"
  // when actively debugging the reasoning trace in the playground.
  const [reasoningSummary, setReasoningSummary] = useState<string>("");
  const [textVerbosity, setTextVerbosity] = useState<string>("high");
  const [webSearchOverride, setWebSearchOverride] = useState<
    "default" | "on" | "off"
  >("default");
  const [webSearchContextSize, setWebSearchContextSize] =
    useState<string>("high");
  const [maxToolCallsOverride, setMaxToolCallsOverride] = useState<string>("");
  const [timeoutSecondsOverride, setTimeoutSecondsOverride] =
    useState<string>("300");
  const [inputJson, setInputJson] = useState<string>(() =>
    getDefaultFixtureJson("evidence-pack"),
  );
  // Editable prompts seeded by the prompt builders. User can hand-edit; on
  // Run we send these verbatim and skip the server-side builders.
  const initialPrompts = (() => {
    try {
      const input = JSON.parse(getDefaultFixtureJson("evidence-pack"));
      return buildPromptsFromInput("evidence-pack", input);
    } catch {
      return { systemPrompt: "", userPrompt: "" };
    }
  })();
  const [systemPromptDraft, setSystemPromptDraft] = useState<string>(
    initialPrompts.systemPrompt,
  );
  const [userPromptDraft, setUserPromptDraft] = useState<string>(
    initialPrompts.userPrompt,
  );
  const [promptBuildError, setPromptBuildError] = useState<string | null>(null);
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

  // Rebuild prompts from the JSON input — used when stage/fixture changes
  // and when the user clicks the Rebuild button.
  function rebuildPromptsFor(targetStage: PlaygroundStage, json: string) {
    setPromptBuildError(null);
    try {
      const parsed = JSON.parse(json);
      const built = buildPromptsFromInput(targetStage, parsed);
      setSystemPromptDraft(built.systemPrompt);
      setUserPromptDraft(built.userPrompt);
    } catch (e) {
      setPromptBuildError(
        e instanceof Error ? e.message : "Could not build prompts from JSON",
      );
    }
  }

  // Stage change: reset everything and load default fixture
  function handleStageChange(newStage: PlaygroundStage) {
    setStage(newStage);
    setFixture("default");
    const json = getDefaultFixtureJson(newStage);
    setInputJson(json);
    rebuildPromptsFor(newStage, json);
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
      const json = JSON.stringify(fixtureData, null, 2);
      setInputJson(json);
      rebuildPromptsFor(stage, json);
      setParseError(null);
    }
  }

  // Run the stage
  async function handleRun() {
    setParseError(null);
    setError(null);

    // Input is only required when prompts haven't been hand-edited; we still
    // try to parse it so the server has a fallback if the user clears prompts.
    let parsed: unknown = undefined;
    try {
      if (inputJson.trim().length > 0) parsed = JSON.parse(inputJson);
    } catch (e) {
      setParseError(
        `JSON parse error: ${e instanceof Error ? e.message : String(e)}`,
      );
      return;
    }

    if (
      systemPromptDraft.trim().length === 0 ||
      userPromptDraft.trim().length === 0
    ) {
      setParseError(
        "System and user prompt must both be non-empty (rebuild from JSON or paste them).",
      );
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const trimmedModel = modelOverride.trim();
      const trimmedTokens = maxTokensOverride.trim();
      const tokensValue = trimmedTokens ? Number(trimmedTokens) : NaN;
      const res = await fetch("/api/dev/v2/run-stage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stage,
          input: parsed,
          systemPrompt: systemPromptDraft,
          userPrompt: userPromptDraft,
          ...(trimmedModel ? { model: trimmedModel } : {}),
          ...(Number.isFinite(tokensValue) && tokensValue > 0
            ? { maxOutputTokens: tokensValue }
            : {}),
          ...(reasoningEffort ? { reasoningEffort } : {}),
          ...(reasoningSummary ? { reasoningSummary } : {}),
          ...(textVerbosity ? { textVerbosity } : {}),
          ...(webSearchOverride !== "default"
            ? { enableWebSearch: webSearchOverride === "on" }
            : {}),
          ...(webSearchContextSize ? { webSearchContextSize } : {}),
          ...(() => {
            const trimmed = maxToolCallsOverride.trim();
            if (!trimmed) return {};
            const n = Number(trimmed);
            if (!Number.isFinite(n) || n < 1) return {};
            return { maxToolCalls: Math.floor(n) };
          })(),
          ...(() => {
            const trimmed = timeoutSecondsOverride.trim();
            if (!trimmed) return {};
            const seconds = Number(trimmed);
            if (!Number.isFinite(seconds) || seconds <= 0) return {};
            return { timeoutMs: Math.round(seconds * 1000) };
          })(),
        }),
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
    const json = JSON.stringify(built.input, null, 2);
    setStage(pipe.target);
    setFixture("default");
    setInputJson(json);
    rebuildPromptsFor(pipe.target, json);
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

          {/* Model override */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium" htmlFor="model-override">
              Model
            </label>
            <input
              id="model-override"
              type="text"
              className="border-input bg-background h-9 rounded-md border px-3 font-mono text-xs"
              placeholder={`default: ${PLAYGROUND_MODEL}`}
              value={modelOverride}
              onChange={(e) => setModelOverride(e.target.value)}
              spellCheck={false}
              autoComplete="off"
            />
            <p className="text-muted-foreground text-xs">
              Blank = default. Any OpenAI model name (gpt-4o-mini, gpt-5-nano…).
            </p>
          </div>

          {/* Max output tokens override */}
          <div className="flex flex-col gap-1">
            <label
              className="text-sm font-medium"
              htmlFor="max-tokens-override"
            >
              maxOutputTokens
            </label>
            <input
              id="max-tokens-override"
              type="number"
              min={100}
              max={32000}
              step={100}
              className="border-input bg-background h-9 rounded-md border px-3 font-mono text-xs"
              placeholder={`default: ${STAGE_MAX_OUTPUT_TOKENS[stage]}`}
              value={maxTokensOverride}
              onChange={(e) => setMaxTokensOverride(e.target.value)}
            />
          </div>

          {/* Reasoning effort (gpt-5 / o-series only) */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium" htmlFor="reasoning-effort">
              reasoning.effort
            </label>
            <Select
              value={reasoningEffort}
              onChange={(e) => setReasoningEffort(e.target.value)}
            >
              <option value="">default (omit)</option>
              <option value="none">none</option>
              <option value="minimal">minimal</option>
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
              <option value="xhigh">xhigh</option>
            </Select>
            <p className="text-muted-foreground text-xs">
              Reasoning models only (gpt-5*, o-series). Ignored elsewhere.
            </p>
          </div>

          {/* Reasoning summary */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium" htmlFor="reasoning-summary">
              reasoning.summary
            </label>
            <Select
              value={reasoningSummary}
              onChange={(e) => setReasoningSummary(e.target.value)}
            >
              <option value="">default (omit)</option>
              <option value="auto">auto</option>
              <option value="concise">concise</option>
              <option value="detailed">detailed</option>
            </Select>
          </div>

          {/* Text verbosity */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium" htmlFor="text-verbosity">
              text.verbosity
            </label>
            <Select
              value={textVerbosity}
              onChange={(e) => setTextVerbosity(e.target.value)}
            >
              <option value="">default (omit)</option>
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
            </Select>
          </div>

          {/* Web search tool toggle */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium" htmlFor="web-search">
              tools.web_search
            </label>
            <Select
              value={webSearchOverride}
              onChange={(e) =>
                setWebSearchOverride(e.target.value as "default" | "on" | "off")
              }
            >
              <option value="default">
                default ({stage === "evidence-pack" ? "on" : "off"})
              </option>
              <option value="on">force on</option>
              <option value="off">force off</option>
            </Select>
          </div>

          {/* Web search context size */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium" htmlFor="web-search-size">
              web_search.search_context_size
            </label>
            <Select
              value={webSearchContextSize}
              onChange={(e) => setWebSearchContextSize(e.target.value)}
            >
              <option value="">default (omit)</option>
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
            </Select>
            <p className="text-muted-foreground text-xs">
              Only applied when web_search is active.
            </p>
          </div>

          {/* Max tool calls cap */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium" htmlFor="max-tool-calls">
              max_tool_calls
            </label>
            <input
              id="max-tool-calls"
              type="number"
              min={1}
              max={20}
              step={1}
              className="border-input bg-background h-9 rounded-md border px-3 font-mono text-xs"
              placeholder="default: 3"
              value={maxToolCallsOverride}
              onChange={(e) => setMaxToolCallsOverride(e.target.value)}
            />
            <p className="text-muted-foreground text-xs">
              Cap tool calls per response. Only applied when tools are active.
            </p>
          </div>

          {/* Request timeout */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium" htmlFor="timeout-override">
              timeout (seconds)
            </label>
            <input
              id="timeout-override"
              type="number"
              min={1}
              max={600}
              step={10}
              className="border-input bg-background h-9 rounded-md border px-3 font-mono text-xs"
              placeholder="default: 60"
              value={timeoutSecondsOverride}
              onChange={(e) => setTimeoutSecondsOverride(e.target.value)}
            />
            <p className="text-muted-foreground text-xs">
              Bump for reasoning models / high web search context (e.g. 240).
            </p>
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
          {/* Editable prompts (sent verbatim on Run) */}
          <Card className="gap-0 py-0">
            <CardHeader className="border-b px-4 py-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">
                  Editable prompts
                  <Badge variant="secondary" className="ml-2 text-xs">
                    sent verbatim on Run
                  </Badge>
                </CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => rebuildPromptsFor(stage, inputJson)}
                  title="Re-derive system + user prompts from the current Input JSON"
                >
                  ↻ Rebuild from JSON
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 p-4">
              {promptBuildError && (
                <p className="text-destructive text-xs">{promptBuildError}</p>
              )}
              <div className="flex flex-col gap-1">
                <label
                  className="text-muted-foreground text-xs uppercase"
                  htmlFor="system-prompt-draft"
                >
                  System Prompt
                </label>
                <Textarea
                  id="system-prompt-draft"
                  className="font-mono text-xs min-h-[160px] resize-y"
                  value={systemPromptDraft}
                  onChange={(e) => setSystemPromptDraft(e.target.value)}
                  spellCheck={false}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label
                  className="text-muted-foreground text-xs uppercase"
                  htmlFor="user-prompt-draft"
                >
                  User Prompt
                </label>
                <Textarea
                  id="user-prompt-draft"
                  className="font-mono text-xs min-h-[200px] resize-y"
                  value={userPromptDraft}
                  onChange={(e) => setUserPromptDraft(e.target.value)}
                  spellCheck={false}
                />
              </div>
            </CardContent>
          </Card>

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
