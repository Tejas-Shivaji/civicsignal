import type {
  AnalyzeResponse,
  Category,
  CreateComplaintPayload,
  DashboardSummary,
  HealthInfo,
  Ticket,
  TicketListResponse,
  TicketStatus,
} from './types';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:8000')
).replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as {
      detail?: string | Array<{ loc?: Array<string | number>; msg?: string }>;
    };
    if (typeof data.detail === 'string' && data.detail.trim()) {
      return data.detail;
    }
    if (Array.isArray(data.detail) && data.detail.length > 0) {
      return data.detail
        .map((item) => {
          const field = item.loc?.slice(-1)[0];
          return field ? `${String(field)}: ${item.msg || 'Invalid value'}` : item.msg || 'Invalid input';
        })
        .join('; ');
    }
  } catch {
    // ignore JSON parse failure
  }
  return `Request failed (${res.status})`;
}

export async function analyzeEvidence(formData: FormData): Promise<AnalyzeResponse> {
  const res = await fetch(`${API_BASE_URL}/analyze`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    throw new ApiError(await parseError(res), res.status);
  }
  return (await res.json()) as AnalyzeResponse;
}

export async function createComplaint(payload: CreateComplaintPayload): Promise<Ticket> {
  const res = await fetch(`${API_BASE_URL}/complaints`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new ApiError(await parseError(res), res.status);
  }
  return (await res.json()) as Ticket;
}

export async function listComplaints(params?: {
  limit?: number;
  offset?: number;
  status?: TicketStatus | '';
  category?: Category | '';
  is_sample?: boolean | null;
}): Promise<TicketListResponse> {
  const query = new URLSearchParams();
  if (params?.limit !== undefined) query.set('limit', String(params.limit));
  if (params?.offset !== undefined) query.set('offset', String(params.offset));
  if (params?.status) query.set('status', params.status);
  if (params?.category) query.set('category', params.category);
  if (params?.is_sample !== null && params?.is_sample !== undefined) {
    query.set('is_sample', String(params.is_sample));
  }
  const qs = query.toString();
  const res = await fetch(`${API_BASE_URL}/complaints${qs ? `?${qs}` : ''}`);
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as TicketListResponse;
}

export async function getComplaint(ticketId: string): Promise<Ticket> {
  const res = await fetch(`${API_BASE_URL}/complaints/${encodeURIComponent(ticketId)}`);
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as Ticket;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const res = await fetch(`${API_BASE_URL}/dashboard/summary`);
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as DashboardSummary;
}

export async function getHealth(): Promise<HealthInfo> {
  const res = await fetch(`${API_BASE_URL}/health`);
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as HealthInfo;
}

export async function updateComplaintStatus(
  ticketId: string,
  status: TicketStatus,
  demoToken: string,
): Promise<Ticket> {
  const res = await fetch(`${API_BASE_URL}/complaints/${encodeURIComponent(ticketId)}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'X-Demo-Token': demoToken,
    },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as Ticket;
}

export async function verifyResolution(
  reportId: string,
  afterImage: File,
  demoToken: string,
): Promise<Ticket> {
  const formData = new FormData();
  formData.append('after_image', afterImage);
  const res = await fetch(
    `${API_BASE_URL}/api/reports/${encodeURIComponent(reportId)}/verify-resolution`,
    {
      method: 'POST',
      headers: {
        'X-Demo-Token': demoToken,
      },
      body: formData,
    },
  );
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return (await res.json()) as Ticket;
}

export function getPhotoUrl(photoPath: string | null): string | null {
  if (!photoPath) return null;
  if (photoPath.startsWith('http://') || photoPath.startsWith('https://')) {
    return photoPath;
  }
  return `${API_BASE_URL}${photoPath}`;
}
