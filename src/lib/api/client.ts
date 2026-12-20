import {
  DEMO_DASHBOARD_SUMMARY,
  DEMO_FINDINGS,
  DEMO_SCANS,
} from "@/data/demo/dashboard";
import type {
  AuditFinding,
  CreateScanPayload,
  CreateScanResponse,
  DashboardSummary,
  DataSourceMode,
  ScanRecord,
} from "@/types/audit";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "";

export function isBackendConfigured(): boolean {
  return API_BASE_URL.length > 0;
}

export function getScanStreamUrl(scanId: string): string | null {
  if (!API_BASE_URL) return null;
  return `${API_BASE_URL}/api/v1/scans/${encodeURIComponent(scanId)}/stream`;
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not configured.");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `API request failed (${response.status}): ${text || response.statusText}`
    );
  }

  return (await response.json()) as T;
}

/**
 * Fetches dashboard metrics from FastAPI when configured,
 * or returns clearly labeled demo data when disconnected.
 */
export async function getDashboardSummary(): Promise<DashboardSummary> {
  if (!isBackendConfigured()) {
    return DEMO_DASHBOARD_SUMMARY;
  }

  try {
    const data = await fetchJson<Omit<DashboardSummary, "source">>(
      "/api/v1/dashboard"
    );
    return { ...data, source: "api" };
  } catch {
    return DEMO_DASHBOARD_SUMMARY;
  }
}

export async function getScans(): Promise<{
  scans: ScanRecord[];
  source: DataSourceMode;
}> {
  if (!isBackendConfigured()) {
    return { scans: DEMO_SCANS, source: "demo" };
  }

  try {
    const scans = await fetchJson<ScanRecord[]>("/api/v1/scans");
    return { scans, source: "api" };
  } catch {
    return { scans: DEMO_SCANS, source: "demo" };
  }
}

export async function getScanDetail(scanId: string): Promise<{
  scan: ScanRecord | null;
  findings: AuditFinding[];
  source: DataSourceMode;
}> {
  if (!isBackendConfigured()) {
    const scan = DEMO_SCANS.find((s) => s.id === scanId) ?? DEMO_SCANS[0];
    return { scan, findings: DEMO_FINDINGS, source: "demo" };
  }

  try {
    const data = await fetchJson<{
      scan: ScanRecord;
      findings: AuditFinding[];
    }>(`/api/v1/scans/${encodeURIComponent(scanId)}`);
    return { ...data, source: "api" };
  } catch {
    return { scan: null, findings: DEMO_FINDINGS, source: "demo" };
  }
}

/**
 * Submits a new audit request to FastAPI if configured.
 * In demo mode, returns a preview-only response without claiming to analyze a live site.
 */
export async function createAuditScan(
  payload: CreateScanPayload
): Promise<CreateScanResponse> {
  if (!isBackendConfigured()) {
    return {
      scanId: "demo-preview",
      status: "queued",
      source: "demo",
      message:
        "FastAPI backend is not connected yet. Showing interactive demo workspace.",
    };
  }

  const data = await fetchJson<Omit<CreateScanResponse, "source">>(
    "/api/v1/scans",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );

  return {
    ...data,
    source: "api",
  };
}
