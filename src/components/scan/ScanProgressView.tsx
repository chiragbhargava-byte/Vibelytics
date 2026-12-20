"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Database,
  FastForward,
  GitBranch,
  Globe,
  Layout,
  Loader2,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Server,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DemoModeBanner } from "@/components/layout/DemoModeBanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  getScanDetail,
  getScanStreamUrl,
  isBackendConfigured,
} from "@/lib/api/client";
import { validateGitHubRepo, validateWebsiteUrl } from "@/lib/validation";
import type { AnalysisEngineId, ScanRecord } from "@/types/audit";

interface EngineTimelineConfig {
  id: AnalysisEngineId;
  name: string;
  subtitle: string;
  icon: typeof Layout;
  startAt: number;
  finishAt: number;
  steps: string[];
  findingsCount: number;
}

const DEFAULT_DEMO_REPO = "https://github.com/acme-labs/pulseboard-saas";
const DEFAULT_DEMO_URL = "https://pulseboard-demo.vercel.app";

const ENGINE_TIMELINES: EngineTimelineConfig[] = [
  {
    id: "ui",
    name: "UI & Accessibility",
    subtitle: "DOM layout, CLS, contrast & focus states",
    icon: Layout,
    startAt: 0,
    finishAt: 42,
    steps: [
      "Inspecting responsive viewports & layout shift",
      "Auditing WCAG contrast & keyboard focus rings",
      "Checking hydration & async skeleton bounds",
    ],
    findingsCount: 2,
  },
  {
    id: "backend",
    name: "Backend & APIs",
    subtitle: "Route handlers, auth guards & rate limits",
    icon: Server,
    startAt: 14,
    finishAt: 68,
    steps: [
      "Mapping API routes & webhook handlers",
      "Verifying auth middleware & signature checks",
      "Evaluating rate-limiting & error leakage",
    ],
    findingsCount: 2,
  },
  {
    id: "database",
    name: "Database & Schema",
    subtitle: "RLS policies, indexes & tenant isolation",
    icon: Database,
    startAt: 28,
    finishAt: 84,
    steps: [
      "Parsing SQL migrations & Prisma schema",
      "Auditing Row Level Security tenant policies",
      "Checking composite indexes on hot queries",
    ],
    findingsCount: 2,
  },
  {
    id: "security",
    name: "Security & Secrets",
    subtitle: "Client secrets, CORS, CSP & injection vectors",
    icon: Lock,
    startAt: 36,
    finishAt: 100,
    steps: [
      "Scanning client bundles for NEXT_PUBLIC_ secrets",
      "Inspecting CORS & Content-Security-Policy headers",
      "Correlating cross-layer exploit paths",
    ],
    findingsCount: 2,
  },
];

interface ScanProgressViewProps {
  scanId?: string;
  repoUrl?: string;
  websiteUrl?: string;
}

export function ScanProgressView({
  scanId,
  repoUrl,
  websiteUrl,
}: ScanProgressViewProps) {
  const router = useRouter();
  const isLiveMode = isBackendConfigured() && Boolean(scanId);

  const resolvedTarget = React.useMemo(() => {
    const rawRepo = repoUrl?.trim();
    const rawUrl = websiteUrl?.trim();

    if (!rawRepo && !rawUrl) {
      return {
        repo: DEFAULT_DEMO_REPO,
        url: DEFAULT_DEMO_URL,
        isCustom: false,
        error: null as string | null,
      };
    }

    const repoValidation = rawRepo
      ? validateGitHubRepo(rawRepo)
      : { valid: true, normalized: DEFAULT_DEMO_REPO };
    const urlValidation = rawUrl
      ? validateWebsiteUrl(rawUrl)
      : { valid: true, normalized: DEFAULT_DEMO_URL };

    if (!repoValidation.valid || !urlValidation.valid) {
      return {
        repo: rawRepo || DEFAULT_DEMO_REPO,
        url: rawUrl || DEFAULT_DEMO_URL,
        isCustom: true,
        error:
          repoValidation.error ??
          urlValidation.error ??
          "Invalid scan target parameters.",
      };
    }

    return {
      repo: repoValidation.normalized ?? DEFAULT_DEMO_REPO,
      url: urlValidation.normalized ?? DEFAULT_DEMO_URL,
      isCustom: true,
      error: null as string | null,
    };
  }, [repoUrl, websiteUrl]);

  // Demo mode timer state
  const [tick, setTick] = React.useState(0);
  const [isRunning, setIsRunning] = React.useState(!isLiveMode && !resolvedTarget.error);
  const [simulatedError, setSimulatedError] = React.useState<string | null>(
    resolvedTarget.error
  );
  const [autoRedirectCancelled, setAutoRedirectCancelled] =
    React.useState(false);

  // Live API mode state
  const [liveScan, setLiveScan] = React.useState<ScanRecord | null>(null);
  const [liveError, setLiveError] = React.useState<string | null>(null);

  const fetchLiveSnapshot = React.useCallback(async () => {
    if (!scanId) return;
    try {
      const detail = await getScanDetail(scanId);
      if (detail.source === "api" && detail.scan) {
        setLiveScan(detail.scan);
        setLiveError(null);
      } else {
        setLiveError("Unable to load live scan from FastAPI backend.");
      }
    } catch (err) {
      setLiveError(
        err instanceof Error ? err.message : "Failed to fetch scan status."
      );
    }
  }, [scanId]);

  // Subscribe to FastAPI SSE stream in live mode
  React.useEffect(() => {
    if (!isLiveMode || !scanId) return;
    let cancelled = false;

    async function loadInitial() {
      if (!scanId) return;
      try {
        const detail = await getScanDetail(scanId);
        if (cancelled) return;
        if (detail.source === "api" && detail.scan) {
          setLiveScan(detail.scan);
          setLiveError(null);
        } else {
          setLiveError("Unable to load live scan from FastAPI backend.");
        }
      } catch (err) {
        if (cancelled) return;
        setLiveError(
          err instanceof Error ? err.message : "Failed to fetch scan status."
        );
      }
    }

    void loadInitial();

    const streamUrl = getScanStreamUrl(scanId);
    if (!streamUrl) {
      return () => {
        cancelled = true;
      };
    }

    const es = new EventSource(streamUrl);
    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as {
          type?: string;
          scan?: ScanRecord;
          engineId?: AnalysisEngineId;
          status?: "idle" | "running" | "completed" | "failed";
          progress?: number;
        };

        if (payload.type === "snapshot" && payload.scan) {
          setLiveScan(payload.scan);
          return;
        }

        if (payload.type === "engine_progress" && payload.engineId) {
          setLiveScan((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              status: "running",
              engines: prev.engines.map((eng) =>
                eng.id === payload.engineId
                  ? {
                      ...eng,
                      status: payload.status ?? eng.status,
                      progress: payload.progress ?? eng.progress,
                    }
                  : eng
              ),
            };
          });
          return;
        }

        if (
          payload.type === "scan_completed" ||
          payload.type === "scan_failed"
        ) {
          void loadInitial();
          es.close();
        }
      } catch {
        // Ignore malformed keep-alive or parse errors
      }
    };

    es.onerror = () => {
      es.close();
      void loadInitial();
    };

    return () => {
      cancelled = true;
      es.close();
    };
  }, [isLiveMode, scanId]);

  // Demo timer
  React.useEffect(() => {
    if (isLiveMode || !isRunning || tick >= 100 || simulatedError) return;
    const timer = window.setInterval(() => {
      setTick((prev) => Math.min(100, prev + 2));
    }, 120);
    return () => window.clearInterval(timer);
  }, [isLiveMode, isRunning, tick, simulatedError]);

  const activeError = isLiveMode ? liveError : simulatedError;
  const isCompleted = isLiveMode
    ? liveScan?.status === "completed"
    : tick >= 100 && !simulatedError;

  const overallPercent = isLiveMode
    ? liveScan?.engines.length
      ? Math.round(
          liveScan.engines.reduce((sum, e) => sum + e.progress, 0) /
            liveScan.engines.length
        )
      : 0
    : tick;

  const resultsHref = React.useMemo(() => {
    const params = new URLSearchParams({
      scanId: isLiveMode && scanId ? scanId : "scan-94a2",
      repo: liveScan?.repoUrl ?? resolvedTarget.repo,
      url: liveScan?.websiteUrl ?? resolvedTarget.url,
    });
    return `/results?${params.toString()}`;
  }, [isLiveMode, scanId, liveScan, resolvedTarget.repo, resolvedTarget.url]);

  React.useEffect(() => {
    if (!isCompleted || autoRedirectCancelled) return;
    const redirectTimer = window.setTimeout(() => {
      router.push(resultsHref);
    }, 1500);
    return () => window.clearTimeout(redirectTimer);
  }, [isCompleted, autoRedirectCancelled, router, resultsHref]);

  function handleRestart() {
    setSimulatedError(null);
    setAutoRedirectCancelled(false);
    setTick(0);
    setIsRunning(true);
  }

  function handleSkipToEnd() {
    setSimulatedError(null);
    setAutoRedirectCancelled(false);
    setTick(100);
    setIsRunning(false);
  }

  function handleResetToDefault() {
    setSimulatedError(null);
    setAutoRedirectCancelled(false);
    setTick(0);
    setIsRunning(true);
    router.replace("/scan");
  }

  const completedEngines = isLiveMode
    ? (liveScan?.engines.filter((e) => e.status === "completed").length ?? 0)
    : ENGINE_TIMELINES.filter((engine) => tick >= engine.finishAt).length;

  return (
    <AppShell
      title={isLiveMode ? "Live Scan Progress" : "Demo Scan Progress"}
      subtitle={
        isLiveMode
          ? "Real-time 4-engine pipeline via FastAPI SSE"
          : "Simulated 4-engine pipeline (UI, Backend, Database, Security)"
      }
      actions={
        <div className="flex items-center gap-2">
          <Badge variant="default" className="hidden sm:inline-flex">
            {isLiveMode ? "Live Audit" : "Demo Simulation"}
          </Badge>
          <Link href={resultsHref}>
            <Button size="sm" variant={isCompleted ? "default" : "outline"}>
              {isLiveMode ? "View Report" : "View Demo Report"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      }
    >
      <div className="mx-auto max-w-6xl space-y-5">
        <DemoModeBanner source={isLiveMode ? "api" : "demo"} />

        {activeError && (
          <div
            role="alert"
            className="flex flex-col justify-between gap-3 rounded-[6px] border border-[#b42318]/30 bg-[#fef3f2] p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#b42318]" />
              <div className="space-y-0.5">
                <p className="text-[13px] font-medium text-[#912018]">
                  {isLiveMode ? "Live Scan Error" : "Demo Scan Target Error"}
                </p>
                <p className="text-[13px] text-[#7a271a]">{activeError}</p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={isLiveMode ? () => void fetchLiveSnapshot() : handleResetToDefault}
            >
              {isLiveMode ? "Retry Status" : "Reset to Demo Target"}
            </Button>
          </div>
        )}

        <Card>
          <CardHeader className="flex flex-col gap-4 border-b border-[#00000014] sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>
                  {activeError
                    ? "Audit Halted"
                    : isCompleted
                      ? isLiveMode
                        ? "Live Audit Complete"
                        : "Demo Audit Complete"
                      : isLiveMode
                        ? "Running Live Audit..."
                        : isRunning
                          ? "Running Demo Simulation"
                          : "Demo Simulation Paused"}
                </CardTitle>
                <Badge
                  variant={
                    activeError
                      ? "destructive"
                      : isCompleted
                        ? "success"
                        : "blue"
                  }
                >
                  {completedEngines}/4 Engines
                </Badge>
                {resolvedTarget.isCustom && !activeError && (
                  <Badge variant="default">Submitted Target</Badge>
                )}
              </div>
              <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[12px] text-[#4D4D4D]">
                <span className="inline-flex items-center gap-1.5">
                  <GitBranch className="h-3 w-3 text-[#4D4D4D]" />
                  {(liveScan?.repoUrl ?? resolvedTarget.repo).replace(
                    /^https?:\/\//,
                    ""
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-3 w-3 text-[#4D4D4D]" />
                  {(liveScan?.websiteUrl ?? resolvedTarget.url).replace(
                    /^https?:\/\//,
                    ""
                  )}
                </span>
              </CardDescription>
            </div>

            {!isLiveMode && (
              <div className="flex flex-wrap items-center gap-2">
                {!isCompleted && !simulatedError && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsRunning((prev) => !prev)}
                  >
                    {isRunning ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        Resume
                      </>
                    )}
                  </Button>
                )}
                {!isCompleted && !simulatedError && (
                  <Button size="sm" variant="outline" onClick={handleSkipToEnd}>
                    <FastForward className="h-3.5 w-3.5" />
                    Complete
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={handleRestart}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Replay
                </Button>
              </div>
            )}
          </CardHeader>

          <CardContent className="space-y-2 pt-4">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[#4D4D4D]">
                {activeError
                  ? "Pipeline stopped"
                  : isCompleted
                    ? "Audit finished"
                    : isLiveMode
                      ? "Streaming progress from FastAPI..."
                      : isRunning
                        ? "Simulating analysis..."
                        : "Paused"}
              </span>
              <span className="font-mono text-[#171717] tabular-nums">
                {overallPercent}%
              </span>
            </div>
            <Progress value={overallPercent} />
          </CardContent>
        </Card>

        <div className="grid gap-5 md:grid-cols-2">
          {ENGINE_TIMELINES.map((engine) => {
            const Icon = engine.icon;
            const liveEngine = liveScan?.engines.find((e) => e.id === engine.id);

            const span = engine.finishAt - engine.startAt;
            const rawProgress = isLiveMode
              ? (liveEngine?.progress ?? 0)
              : tick <= engine.startAt
                ? 0
                : tick >= engine.finishAt
                  ? 100
                  : Math.round(((tick - engine.startAt) / span) * 100);

            const status: "queued" | "running" | "paused" | "completed" =
              isLiveMode
                ? liveEngine?.status === "completed"
                  ? "completed"
                  : liveEngine?.status === "running"
                    ? "running"
                    : "queued"
                : rawProgress >= 100
                  ? "completed"
                  : rawProgress === 0
                    ? "queued"
                    : isRunning && !simulatedError
                      ? "running"
                      : "paused";

            const findingsCount = isLiveMode
              ? (liveEngine?.issuesCount ?? 0)
              : engine.findingsCount;

            return (
              <Card
                key={engine.id}
                className={
                  status === "running" ? "ring-1 ring-[#0068D6]/40" : ""
                }
              >
                <CardHeader className="border-b border-[#00000014] pb-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-[#171717]" />
                      <div>
                        <CardTitle>{engine.name}</CardTitle>
                        <CardDescription className="text-[12px]">
                          {engine.subtitle}
                        </CardDescription>
                      </div>
                    </div>

                    {status === "completed" && (
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3" />
                        Done
                      </Badge>
                    )}
                    {status === "running" && (
                      <Badge variant="blue">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Running
                      </Badge>
                    )}
                    {status === "paused" && (
                      <Badge variant="warning">
                        <Pause className="h-3 w-3" />
                        Paused
                      </Badge>
                    )}
                    {status === "queued" && (
                      <Badge variant="secondary">
                        <Clock className="h-3 w-3" />
                        Queued
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 pt-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[13px] tabular-nums">
                      <span className="text-[#4D4D4D]">
                        {status === "completed"
                          ? `${findingsCount} ${isLiveMode ? "findings" : "demo findings"}`
                          : status === "running"
                            ? isLiveMode
                              ? "Checking target..."
                              : "Simulating checks..."
                            : status === "paused"
                              ? "Paused"
                              : "Waiting"}
                      </span>
                      <span className="font-mono text-[#171717]">
                        {rawProgress}%
                      </span>
                    </div>
                    <Progress
                      value={rawProgress}
                      indicatorClassName={
                        status === "running" ? "bg-[#0068D6]" : "bg-[#171717]"
                      }
                    />
                  </div>

                  <ol className="space-y-2 border-l border-[#00000014] pl-3.5">
                    {engine.steps.map((stepLabel, stepIdx) => {
                      const stepThresholdStart =
                        (stepIdx / engine.steps.length) * 100;
                      const stepThresholdDone =
                        ((stepIdx + 1) / engine.steps.length) * 100;

                      const stepDone = rawProgress >= stepThresholdDone;
                      const stepActive =
                        !stepDone &&
                        status === "running" &&
                        rawProgress >= stepThresholdStart;

                      return (
                        <li
                          key={stepLabel}
                          className="relative flex items-center text-[13px]"
                        >
                          <span
                            className={`-left-[18px] absolute h-1.5 w-1.5 rounded-full ${
                              stepDone
                                ? "bg-[#15803d]"
                                : stepActive
                                  ? "bg-[#0068D6]"
                                  : "bg-[#EBEBEB]"
                            }`}
                          />
                          <span
                            className={
                              stepDone
                                ? "text-[#171717]"
                                : stepActive
                                  ? "font-medium text-[#171717]"
                                  : "text-[#8F8F8F]"
                            }
                          >
                            {stepLabel}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {isCompleted && (
          <div
            role="status"
            aria-live="polite"
            className="vercel-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <p className="text-[15px] font-medium text-[#171717]">
                {isLiveMode
                  ? "Live audit complete"
                  : "Demo scan simulation complete"}
              </p>
              <p className="text-[14px] text-[#4D4D4D]">
                {autoRedirectCancelled
                  ? "Auto-redirect cancelled. Open the report whenever you're ready."
                  : "Opening the analysis report..."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!autoRedirectCancelled && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setAutoRedirectCancelled(true)}
                >
                  Stay on page
                </Button>
              )}
              <Link href={resultsHref}>
                <Button size="sm">
                  {isLiveMode ? "View Report" : "View Demo Report"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
