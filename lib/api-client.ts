import type {
  CreateScanPayload,
  CreateScanResponse,
  ScanDetailResponse,
} from './engine-types';

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? '').replace(/\/$/, '');

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}

export function getScanStreamUrl(scanId: string): string {
  return apiUrl(`/api/v1/scans/${encodeURIComponent(scanId)}/stream`);
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let detail = response.statusText;
    try {
      const body = (await response.json()) as { detail?: string; error?: string };
      if (typeof body.detail === 'string') detail = body.detail;
      else if (body.error) detail = body.error;
    } catch {
      const text = await response.text().catch(() => '');
      if (text) detail = text;
    }
    throw new Error(detail || `API request failed (${response.status})`);
  }

  return (await response.json()) as T;
}

export async function createAuditScan(payload: CreateScanPayload): Promise<CreateScanResponse> {
  return fetchJson<CreateScanResponse>('/api/v1/scans', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getScanDetail(scanId: string): Promise<ScanDetailResponse> {
  return fetchJson<ScanDetailResponse>(`/api/v1/scans/${encodeURIComponent(scanId)}`);
}

export async function getApiHealth(): Promise<{ status: string; service?: string }> {
  return fetchJson('/api/v1/health');
}
