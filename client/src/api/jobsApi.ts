import type { JobDetail, JobSummary } from '../types';

const BASE_URL = '/api/jobs';

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => undefined);
  if (!res.ok) {
    const message = (data as { error?: string } | undefined)?.error ?? `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export async function createJob(urls: string[]): Promise<{ jobId: string }> {
  const res = await fetch(BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ urls }),
  });
  return parseJsonOrThrow(res);
}

export async function fetchJobs(): Promise<JobSummary[]> {
  const res = await fetch(BASE_URL);
  return parseJsonOrThrow(res);
}

export async function fetchJobDetail(id: string, signal?: AbortSignal): Promise<JobDetail> {
  const res = await fetch(`${BASE_URL}/${id}`, { signal });
  return parseJsonOrThrow(res);
}

export async function cancelJob(id: string): Promise<JobDetail> {
  const res = await fetch(`${BASE_URL}/${id}`, { method: 'DELETE' });
  return parseJsonOrThrow(res);
}
